/**
 * CATCH v3 — Realtime Socket.IO & WebSocket Layer
 * - Zero unauthenticated userId spoofing: socket.authUser is set ONLY after verifying a DB session token.
 * - Cross-room WebRTC signaling is strictly blocked.
 * - Stickers are validated against shared catalog AND player ownership.
 * - Character voice emotes broadcast to ALL players at the table.
 */

const WebSocket = require('ws');
const catalog = require('../shared/catalog');
const monitor = require('./monitor');

function createRealtime({ io, server, db, engine }) {
  const userSockets = new Map(); // userId -> Set<socket>
  // Failed room-code guesses, keyed by IP+account so reconnecting with a
  // fresh socket does not reset the budget (room-code brute-force guard).
  const failedRoomJoins = new Map(); // key -> [timestamps]
  const connectionBuckets = new Map(); // ip -> [timestamps]

  function socketIp(socket) {
    const fwd = socket.handshake?.headers?.['x-forwarded-for'];
    if (typeof fwd === 'string' && fwd.trim()) return fwd.split(',')[0].trim().slice(0, 64);
    return String(socket.handshake?.address || 'unknown').slice(0, 64);
  }

  function pruneBucket(map, key, windowMs, now) {
    const alive = (map.get(key) || []).filter(t => now - t < windowMs);
    if (alive.length) map.set(key, alive); else map.delete(key);
    return alive;
  }
  const wsSockets = new Map();
  const wsRooms = new Map();

  function trackUserSocket(userId, socket) {
    if (!userId) return;
    if (!userSockets.has(userId)) userSockets.set(userId, new Set());
    userSockets.get(userId).add(socket);
  }

  function untrackUserSocket(userId, socket) {
    if (!userId || !userSockets.has(userId)) return;
    const set = userSockets.get(userId);
    set.delete(socket);
    if (!set.size) userSockets.delete(userId);
  }

  function getAnyUserSocket(userId) {
    const set = userSockets.get(Number(userId));
    if (!set || !set.size) return null;
    for (const s of set) return s;
    return null;
  }

  function emitToUser(userId, event, data) {
    const set = userSockets.get(Number(userId));
    if (!set) return;
    for (const s of set) {
      try { s.emit(event, data); } catch (e) {}
    }
  }

  function emitToRoom(roomCode, event, data) {
    io.to(roomCode).emit(event, data);
    if (wsRooms.has(roomCode)) {
      for (const wsSock of wsRooms.get(roomCode)) {
        try { wsSock.emit(event, data); } catch (e) {}
      }
    }
  }

  function emitToPlayer(playerId, event, data) {
    if (typeof playerId === 'string' && playerId.startsWith('ws_')) {
      const wsSock = wsSockets.get(playerId);
      if (wsSock) try { wsSock.emit(event, data); } catch (e) {}
      return;
    }
    io.to(playerId).emit(event, data);
  }

  function broadcastRoomState(room) {
    if (!room) return;
    const seen = new Set();
    const roomSet = io.sockets.adapter.rooms.get(room.code);
    if (roomSet) {
      for (const sId of roomSet) {
        const s = io.sockets.sockets.get(sId);
        if (s) { seen.add(sId); try { s.emit('room_state', engine.getPlayerView(room, sId)); } catch (e) {} }
      }
    }
    for (const p of room.players) {
      if (!p.isBot && !seen.has(p.id)) {
        if (String(p.id).startsWith('ws_')) {
          const wsSock = wsSockets.get(p.id);
          if (wsSock) try { wsSock.emit('room_state', engine.getPlayerView(room, p.id)); } catch (e) {}
        } else {
          const s = io.sockets.sockets.get(p.id);
          if (s) try { s.emit('room_state', engine.getPlayerView(room, p.id)); } catch (e) {}
        }
      }
    }
  }

  function kickUser(userId, { exceptSocketId = null, exceptToken = null, reason = 'multiple_logins', message = 'تم فتح هذا الحساب من جهاز آخر! تم تسجيل الخروج تلقائياً.', preserveSeat = false } = {}) {
    const uid = Number(userId);
    if (!uid) return;
    // preserveSeat: the same user is reconnecting on a new socket and their
    // seat was already rebound to it — kicking the old socket must not
    // remove the seat/hand/turn from the room.
    // When keeping the current session by token, its seat must survive too.
    let keepSocketId = exceptSocketId;
    if (!keepSocketId && exceptToken) {
      const set0 = userSockets.get(uid);
      if (set0) for (const s of set0) if (s.authToken === exceptToken) { keepSocketId = s.id; break; }
    }
    if (!preserveSeat) engine.removeRoomsByUserId(uid, keepSocketId, reason === 'banned' ? 'تم حظر الحساب' : 'دخول من جهاز آخر');

    const toKick = new Set();
    const set = userSockets.get(uid);
    if (set) {
      for (const s of set) {
        if (s.id !== exceptSocketId && !(exceptToken && s.authToken === exceptToken)) toKick.add(s);
      }
    }
    for (const s of toKick) {
      s.kicked = true;
      untrackUserSocket(uid, s);
      s.authUserId = null;
      s.authToken = null;
      engine.removeFromMatchmaking(s.id);
      try {
        s.emit(reason === 'banned' ? 'banned_notice' : 'session_terminated', { reason, message });
      } catch (e) {}
      setTimeout(() => { try { s.disconnect?.(true); } catch (e) {} }, 600);
    }
  }

  function syncUpdatedUserToRoom(user) {
    if (!user) return;
    for (const room of engine.rooms.values()) {
      const p = room.players.find(pl => pl.userId === user.id);
      if (p) {
        p.name = user.username;
        p.avatar = user.avatar;
        p.activeFrame = user.active_frame;
        p.activeCardBack = user.active_card_back;
        p.exp = user.exp;
        p.level = user.level;
        broadcastRoomState(room);
      }
    }
  }

  function registerSocketHandlers(socket) {
    let lastWin = 0;
    let countInWin = 0;
    function allowEvent(maxPerSec = 12) {
      const now = Date.now();
      if (now - lastWin > 1000) { lastWin = now; countInWin = 1; return true; }
      countInWin += 1;
      if (countInWin > maxPerSec) {
        socket.emit('error_message', 'طلبات سريعة جداً، هدّي شوية!');
        return false;
      }
      return true;
    }

    // Longer-window budget for sensitive (non-gameplay) events, per event
    // name, so e.g. room creation cannot be scripted even at a slow drip.
    // Gameplay events keep only the per-second guard above: normal play
    // (including fast turns and voice signaling) is unaffected.
    const sensitiveBuckets = new Map();
    function allowSensitive(name, max, windowMs = 60 * 1000) {
      const now = Date.now();
      const alive = pruneBucket(sensitiveBuckets, name, windowMs, now);
      if (alive.length >= max) {
        socket.emit('error_message', 'محاولات كتير، استنى شوية وحاول تاني.');
        return false;
      }
      alive.push(now);
      sensitiveBuckets.set(name, alive);
      return true;
    }

    function roomJoinKey(who) {
      return `${socketIp(socket)}:${who || 'anon'}`;
    }
    function roomJoinBlocked(who) {
      return pruneBucket(failedRoomJoins, roomJoinKey(who), 5 * 60 * 1000, Date.now()).length >= 10;
    }
    function recordFailedRoomJoin(who) {
      const key = roomJoinKey(who);
      const alive = pruneBucket(failedRoomJoins, key, 5 * 60 * 1000, Date.now());
      alive.push(Date.now());
      failedRoomJoins.set(key, alive);
    }

    // Accept codes typed with spaces/hyphens or lowercase, old 4-char codes
    // included: normalization only cleans the input, lookup is exact.
    function normalizeRoomCode(raw) {
      return String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
    }

    function sanitizeGuestName(raw, fallback) {
      const clean = String(raw || '').replace(/[<>&"'`]/g, '').trim().slice(0, 16);
      if (catalog.isReservedOwnerName(clean)) return fallback;
      return clean || fallback;
    }

    async function resolveAuthUser(providedToken) {
      const tok = providedToken || socket.authToken || socket.handshake?.auth?.token;
      if (!tok || typeof tok !== 'string') return null;
      const user = await db.getUserByToken(tok);
      if (!user) return null;
      if (socket.authUserId && socket.authUserId !== user.id) {
        untrackUserSocket(socket.authUserId, socket);
      }
      socket.authUserId = user.id;
      socket.authToken = tok;
      trackUserSocket(user.id, socket);
      return user;
    }

    // Ping gauge
    socket.on('ping_check', (ts) => {
      if (!allowEvent(5)) return;
      if (typeof ts === 'number') socket.emit('pong_check', ts);
    });

    function reemitPendingPrompt(socket, room, seat) {
      if (seat.pendingHatEntaPrompt) {
        const asker = room.players[seat.pendingHatEntaPrompt.askerIdx];
        socket.emit('hat_enta_counter_prompt', { askerName: asker?.name || '', requestedNumber: seat.pendingHatEntaPrompt.requestedNumber });
      } else if (seat.pendingLiarPrompt) {
        const asker = room.players[seat.pendingLiarPrompt.askerIdx];
        socket.emit('liar_decision_prompt', { askerName: asker?.name || '', requestedNumber: seat.pendingLiarPrompt.requestedNumber, count: 1 });
      } else if (seat.pendingBosBosa) {
        const target = room.players[seat.pendingBosBosa.targetIdx];
        socket.emit('bos_bosa_choose', { targetName: seat.pendingBosBosa.targetName, handCount: target?.hand.length || 0 });
      }
    }

    // Strict token-verified session binding
    socket.on('set_user_session', async ({ sessionToken } = {}) => {
      if (!allowEvent(6)) return;
      if (!allowSensitive('set_user_session', 20)) return;
      if (!sessionToken || typeof sessionToken !== 'string') {
        socket.emit('session_terminated', { reason: 'missing_token', message: 'الجلسة غير صالحة، يرجى تسجيل الدخول.' });
        return;
      }
      const user = await db.getUserByToken(sessionToken);
      if (!user) {
        socket.emit('session_terminated', { reason: 'invalid_session', message: 'انتهت صلاحية جلستك أو تم تسجيل الدخول من جهاز آخر.' });
        return;
      }
      // Reconnect path: rebind any existing seat (hand/turn/prompt intact)
      // to this socket BEFORE kicking older sockets, and preserve the seat.
      const rebound = engine.rebindUserSeat(user.id, socket.id);
      kickUser(user.id, { exceptSocketId: socket.id, preserveSeat: rebound.length > 0 });
      if (socket.authUserId && socket.authUserId !== user.id) untrackUserSocket(socket.authUserId, socket);
      socket.authUserId = user.id;
      socket.authToken = sessionToken;
      trackUserSocket(user.id, socket);
      socket.emit('user_updated', user);
      for (const { room, seat } of rebound) {
        socket.currentRoomCode = room.code;
        socket.join(room.code);
        socket.emit('reconnect_success', { code: room.code, name: seat.name });
        reemitPendingPrompt(socket, room, seat);
        broadcastRoomState(room);
      }
    });

    socket.on('clear_user_session', () => {
      if (!allowEvent(6)) return;
      if (socket.authUserId) untrackUserSocket(socket.authUserId, socket);
      socket.authUserId = null;
      socket.authToken = null;
      engine.removeFromMatchmaking(socket.id);
    });

    // Create private room (registered account required for coin-stake tables!)
    socket.on('create_room', async ({ tier, maxPlayers } = {}) => {
      if (!allowEvent(4)) return;
      if (!allowSensitive('create_room', 12)) return;
      const user = await resolveAuthUser();
      if (!user) {
        socket.emit('room_error', { message: 'سجّل حساباً مجانياً لإنشاء طاولة أونلاين واللعب مع صحابك!' });
        return;
      }
      const tierCfg = catalog.getTierConfig(tier);
      // No balance gate here: if the table ends up with bots it is free.
      // An all-human table enforces the fee at start (startGameInstance).
      engine.removeRoomsByUserId(user.id, null, 'انتقل لطاولة جديدة');
      const room = engine.createRoom({ hostSocketId: socket.id, user, tier: tierCfg.id, maxPlayers });
      socket.currentRoomCode = room.code;
      socket.join(room.code);
      socket.emit('room_created', { code: room.code });
      broadcastRoomState(room);
    });

    // Bot Training (free practice for both guests and registered players — 0 coin/gem farming!)
    socket.on('create_bot_room', async ({ name, avatar, guestId, wantedPlayers } = {}) => {
      if (!allowEvent(4)) return;
      if (!allowSensitive('create_bot_room', 12)) return;
      const user = await resolveAuthUser();
      if (user) engine.removeRoomsByUserId(user.id, null, 'بدأ تدريب جديد');
      const room = engine.createRoom({
        hostSocketId: socket.id,
        user,
        guestName: sanitizeGuestName(name, 'ضيف كاتش'),
        guestAvatar: avatar || '/avatars/saeedi.png',
        isBotTraining: true,
        maxPlayers: Math.min(8, Math.max(4, Math.floor(Number(wantedPlayers) || 4)))
      });
      if (!user && guestId) room.players[0].guestId = String(guestId).slice(0, 64);
      socket.currentRoomCode = room.code;
      socket.join(room.code);
      while (room.players.length < room.maxPlayers) engine.addBotToRoom(room);
      await engine.startGameInstance(room);
    });

    // Matchmaking (registered account + sufficient balance required!)
    socket.on('join_matchmaking', async ({ tier, wantedPlayers, fillWithBots } = {}) => {
      if (!allowEvent(4)) return;
      if (!allowSensitive('join_matchmaking', 30)) return;
      const user = await resolveAuthUser();
      if (!user) {
        socket.emit('matchmaking_error', { message: 'سجّل حساباً مجانياً لدخول الأونلاين والربح وحفظ مستواك!' });
        return;
      }
      const tierCfg = catalog.getTierConfig(tier);
      if (user.coins < tierCfg.fee) {
        socket.emit('matchmaking_error', { message: `رصيدك (${user.coins} عملة) غير كافٍ لدخول ${tierCfg.name}! تحتاج ${tierCfg.fee} عملة.` });
        return;
      }
      engine.enqueueMatchmaking({ socket, user, tier: tierCfg.id, wantedPlayers, fillWithBots: Boolean(fillWithBots) });
    });

    socket.on('cancel_matchmaking', () => {
      if (!allowEvent(6)) return;
      engine.removeFromMatchmaking(socket.id);
      socket.emit('matchmaking_status', { status: 'cancelled' });
    });

    // Join room (auth verified — no userId hijacking!)
    socket.on('join_room', async ({ code } = {}) => {
      if (!allowEvent(5)) return;
      if (!allowSensitive('join_room', 30)) return;
      const user = await resolveAuthUser();
      if (!user) {
        socket.emit('error_message', 'سجّل حساباً مجانياً للانضمام لطاولات الأونلاين!');
        return;
      }
      if (roomJoinBlocked(user.id)) {
        socket.emit('error_message', 'محاولات دخول كتير بكود غلط، استنى 5 دقايق وحاول تاني.');
        return;
      }
      const rCode = normalizeRoomCode(code);
      const room = engine.rooms.get(rCode);
      if (!room) { recordFailedRoomJoin(user.id); socket.emit('error_message', 'كود الغرفة غير موجود!'); return; }

      const existing = room.players.find(p => p.userId === user.id);
      if (existing) {
        engine.rebindSeat(room, existing, socket.id);
        socket.currentRoomCode = rCode;
        socket.join(rCode);
        socket.emit('reconnect_success', { code: rCode, name: existing.name });
        reemitPendingPrompt(socket, room, existing);
        broadcastRoomState(room);
        return;
      }

      if (room.status !== 'lobby') { socket.emit('error_message', 'الجولة بدأت بالفعل في هذه الغرفة!'); return; }
      if (room.players.length >= room.maxPlayers) { socket.emit('error_message', 'الغرفة ممتلئة!'); return; }

      // No balance gate on join: bot-filled tables are free, and an
      // all-human table enforces the fee at start with a clear message.

      engine.removeRoomsByUserId(user.id, null, 'انضم لطاولة أخرى');
      socket.currentRoomCode = rCode;
      socket.join(rCode);
      room.players.push(engine.makePlayer({ id: socket.id, user }));
      engine.pushLog(room, `انضم ${user.username} إلى الغرفة.`);
      broadcastRoomState(room);
    });

    // Strict token-verified reconnect
    socket.on('reconnect_room', async ({ code, guestId } = {}) => {
      if (!allowEvent(5)) return;
      if (!allowSensitive('reconnect_room', 30)) return;
      const user = await resolveAuthUser();
      const who = user ? user.id : (guestId ? `guest:${String(guestId).slice(0, 64)}` : 'anon');
      if (roomJoinBlocked(who)) { socket.emit('reconnect_failed', { reason: 'too_many_attempts' }); return; }
      const rCode = normalizeRoomCode(code);
      const room = engine.rooms.get(rCode);
      if (!room) { recordFailedRoomJoin(who); socket.emit('reconnect_failed', { reason: 'room_not_found' }); return; }
      if (room.status === 'gameover') { socket.emit('reconnect_failed', { reason: 'game_already_over' }); return; }

      const existing = user
        ? room.players.find(p => p.userId === user.id)
        : (guestId ? room.players.find(p => p.guestId && p.guestId === String(guestId).slice(0, 64)) : null);
      if (!existing) { recordFailedRoomJoin(who); socket.emit('reconnect_failed', { reason: 'player_not_found' }); return; }
      engine.rebindSeat(room, existing, socket.id);
      socket.currentRoomCode = rCode;
      socket.join(rCode);
      socket.emit('reconnect_success', { code: rCode, name: existing.name });
      reemitPendingPrompt(socket, room, existing);
      broadcastRoomState(room);
    });

    socket.on('invite_friend_to_room', async ({ friendId, roomCode } = {}) => {
      if (!allowEvent(3)) return;
      if (!allowSensitive('invite_friend_to_room', 30)) return;
      const user = await resolveAuthUser();
      if (!user) return;
      const fId = Number(friendId);
      const room = engine.findRoomBySocket(socket);
      const targetCode = room?.code || normalizeRoomCode(roomCode);
      if (!fId || !targetCode || !engine.rooms.has(targetCode)) return;
      const targetRoom = engine.rooms.get(targetCode);
      if (targetRoom.status !== 'lobby') { socket.emit('error_message', 'الجولة بدأت بالفعل، الدعوة متاحة قبل بدء الجولة بس.'); return; }
      if (targetRoom.players.length >= targetRoom.maxPlayers) { socket.emit('error_message', 'الغرفة ممتلئة!'); return; }
      const friendsData = await db.getFriendsData(user.id);
      if (!(friendsData.friends || []).some(f => Number(f.id) === fId)) {
        socket.emit('error_message', 'تقدر تدعو أصدقاءك بس من قائمة الأصدقاء.');
        return;
      }
      emitToUser(fId, 'table_invite_received', {
        roomCode: targetCode,
        tier: engine.rooms.get(targetCode).tier,
        fromName: user.username,
        fromAvatar: user.avatar,
        fromFrame: user.active_frame
      });
    });

    // Lobby Controls
    socket.on('add_bot', () => {
      if (!allowEvent(6)) return;
      const room = engine.findRoomBySocket(socket);
      if (!room || room.status !== 'lobby' || room.players[0]?.id !== socket.id) return;
      if (!engine.addBotToRoom(room)) { socket.emit('error_message', 'الغرفة ممتلئة!'); return; }
      broadcastRoomState(room);
    });

    socket.on('remove_bot', () => {
      if (!allowEvent(6)) return;
      const room = engine.findRoomBySocket(socket);
      if (!room || room.status !== 'lobby' || room.players[0]?.id !== socket.id) return;
      const idx = room.players.map(p => p.isBot).lastIndexOf(true);
      if (idx !== -1) { room.players.splice(idx, 1); broadcastRoomState(room); }
    });

    socket.on('update_room_settings', ({ turnSpeed, winTarget } = {}) => {
      if (!allowEvent(5)) return;
      const room = engine.findRoomBySocket(socket);
      if (!room || room.status !== 'lobby' || room.players[0]?.id !== socket.id) return;
      if (['fast', 'normal', 'relaxed'].includes(turnSpeed)) room.turnSpeed = turnSpeed;
      if (['full_deck', 'first_to_3'].includes(winTarget)) room.winTarget = winTarget;
      broadcastRoomState(room);
    });

    socket.on('start_game', async () => {
      if (!allowEvent(3)) return;
      if (!allowSensitive('start_game', 20)) return;
      const room = engine.findRoomBySocket(socket);
      if (!room || room.status !== 'lobby' || room.players[0]?.id !== socket.id) return;
      if (room.starting) { socket.emit('error_message', 'الجولة بتبدأ دلوقتي، استنى ثانية!'); return; }
      if (room.players.length < room.minPlayers) {
        socket.emit('error_message', 'الحد الأدنى لبدء اللعبة 4 لاعبين! أضف بوتات لإكمال الطاولة.');
        return;
      }
      await engine.startGameInstance(room, { isRematch: false });
    });

    // Rematch needs every connected human's approval before fees are
    // charged — any player toggles their own readiness, not just the host.
    socket.on('rematch', async ({ ready } = {}) => {
      if (!allowEvent(3)) return;
      if (!allowSensitive('rematch', 20)) return;
      const room = engine.findRoomBySocket(socket);
      if (!room || room.status !== 'gameover') return;
      const res = await engine.setRematchReady(room, socket.id, ready !== false);
      if (res && res.ok === false && res.error) socket.emit('error_message', res.error);
    });

    socket.on('rematch_cancel', async () => {
      if (!allowEvent(3)) return;
      const room = engine.findRoomBySocket(socket);
      if (!room || room.status !== 'gameover') return;
      await engine.setRematchReady(room, socket.id, false);
    });

    // Gameplay Events
    socket.on('ask_number', ({ targetIdx, value } = {}) => {
      if (!allowEvent(8)) return;
      const room = engine.findRoomBySocket(socket);
      if (!room || room.status !== 'playing') return;
      if (engine.hasPendingPrompt(room)) { socket.emit('error_message', 'استنى، فيه قرار معلّق على الطاولة لازم يخلص الأول!'); return; }
      if (engine.isTransitionLocked(room)) { socket.emit('error_message', 'استنى لحظة، الدور بيتنقل دلوقتي!'); return; }
      const pIdx = room.players.findIndex(p => p.id === socket.id);
      if (pIdx !== room.currentIdx) return;
      const num = Number(value);
      const tIdx = Number(targetIdx);
      if (!Number.isInteger(num) || num < 0 || num > 12) return;
      const player = room.players[pIdx];
      if (!player.hand.some(c => c.type === 'number' && c.value === num)) {
        socket.emit('error_message', 'لا يمكنك طلب رقم لا تملكه في إيدك (إلا بكارت اسبيشيال).');
        return;
      }
      const res = engine.handleAsk(room, pIdx, tIdx, num);
      if (!res.ok) socket.emit('error_message', res.error);
    });

    socket.on('draw_card', () => {
      if (!allowEvent(6)) return;
      const room = engine.findRoomBySocket(socket);
      if (!room || room.status !== 'playing') return;
      if (engine.hasPendingPrompt(room)) { socket.emit('error_message', 'استنى، فيه قرار معلّق على الطاولة لازم يخلص الأول!'); return; }
      if (engine.isTransitionLocked(room)) { socket.emit('error_message', 'استنى لحظة، الدور بيتنقل دلوقتي!'); return; }
      const pIdx = room.players.findIndex(p => p.id === socket.id);
      if (pIdx !== room.currentIdx) return;
      const player = room.players[pIdx];
      if (player.hand.some(c => c.type === 'number')) {
        socket.emit('error_message', 'ممنوع تسحب كارت ومعاك أرقام في إيدك!');
        return;
      }
      if (room.deck.length > 0) {
        player.hand.push(room.deck.shift());
        engine.pushLog(room, `${player.name} سحب كارت وانتهى دوره.`);
        engine.applySetCheck(room, player);
      } else {
        room.emptyDeckPassCount += 1;
        engine.pushLog(room, `الديك خلص — تمرير دور ${player.name}.`);
      }
      if (!engine.checkGameOver(room)) engine.advanceTurn(room);
      else broadcastRoomState(room);
    });

    socket.on('play_action_card', ({ cardId, targetIdx, value, copiedAction, swapTwoOthers, target1Idx, target2Idx } = {}) => {
      if (!allowEvent(8)) return;
      const room = engine.findRoomBySocket(socket);
      if (!room || room.status !== 'playing') return;
      if (engine.hasPendingPrompt(room)) { socket.emit('error_message', 'استنى، فيه قرار معلّق على الطاولة لازم يخلص الأول!'); return; }
      if (engine.isTransitionLocked(room)) { socket.emit('error_message', 'استنى لحظة، الدور بيتنقل دلوقتي!'); return; }
      const pIdx = room.players.findIndex(p => p.id === socket.id);
      if (pIdx === -1) return;
      const player = room.players[pIdx];
      const card = player.hand.find(c => c.id === cardId);
      if (!card || card.type === 'number') return;

      const isOutOfTurnAllowed = catalog.OUT_OF_TURN_ACTION_CARDS.includes(card.type);
      if (pIdx !== room.currentIdx && !isOutOfTurnAllowed) {
        socket.emit('error_message', 'هذا الكارت يُلعب في دورك فقط!');
        return;
      }
      const res = engine.handlePlayAction(room, player, card, { targetIdx, value, copiedAction, swapTwoOthers, target1Idx, target2Idx });
      if (!res.ok) socket.emit('error_message', res.error);
    });

    socket.on('bos_bosa_pick', ({ cardIndex } = {}) => {
      if (!allowEvent(6)) return;
      const room = engine.findRoomBySocket(socket);
      if (!room || room.status !== 'playing') return;
      const player = room.players.find(p => p.id === socket.id);
      if (!player?.pendingBosBosa) return;
      engine.resolveBosBosaPick(room, player, cardIndex);
    });

    socket.on('use_joker', ({ cardId, value } = {}) => {
      if (!allowEvent(5)) return;
      const room = engine.findRoomBySocket(socket);
      if (!room || room.status !== 'playing') return;
      if (engine.hasPendingPrompt(room)) { socket.emit('error_message', 'استنى، فيه قرار معلّق على الطاولة لازم يخلص الأول!'); return; }
      if (engine.isTransitionLocked(room)) { socket.emit('error_message', 'استنى لحظة، الدور بيتنقل دلوقتي!'); return; }
      const pIdx = room.players.findIndex(p => p.id === socket.id);
      if (pIdx !== room.currentIdx) {
        socket.emit('error_message', 'تفعيل الجوكر متاح في دورك فقط!');
        return;
      }
      const player = room.players[pIdx];
      const joker = player.hand.find(c => c.type === 'joker' && (!cardId || c.id === cardId));
      if (!joker) { socket.emit('error_message', 'ليس معك كارت جوكر!'); return; }
      const res = engine.executeJokerSet(room, player, joker, value);
      if (!res.ok) socket.emit('error_message', res.error);
    });

    socket.on('claim_natural_set', ({ number } = {}) => {
      if (!allowEvent(5)) return;
      const room = engine.findRoomBySocket(socket);
      if (!room || room.status !== 'playing') return;
      if (engine.hasPendingPrompt(room)) { socket.emit('error_message', 'استنى، فيه قرار معلّق على الطاولة لازم يخلص الأول!'); return; }
      if (engine.isTransitionLocked(room)) { socket.emit('error_message', 'استنى لحظة، الدور بيتنقل دلوقتي!'); return; }
      const pIdx = room.players.findIndex(p => p.id === socket.id);
      if (pIdx === -1) return;
      const player = room.players[pIdx];
      const val = Number(number);
      if (!Number.isInteger(val) || val < 0 || val > 12) return;
      const matching = player.hand.filter(c => c.type === 'number' && c.value === val);
      if (matching.length < 4) { socket.emit('error_message', 'لازم يكون معاك 4 كروت كاملة من نفس الرقم!'); return; }
      const removeIds = new Set(matching.slice(0, 4).map(c => c.id));
      player.hand = player.hand.filter(c => !removeIds.has(c.id));
      player.sets.push(val);
      room.emptyDeckPassCount = 0;
      engine.pushLog(room, `${player.name} نزل لِمّة سرية كاملة!`);
      engine.clearNumberFromBotMemory(room, val);
      emitToRoom(room.code, 'set_completed_anim', { pIdx, pName: player.name, pAvatar: player.avatar, isJoker: false });
      const ended = engine.checkGameOver(room);
      if (!ended && pIdx === room.currentIdx) engine.startTurnTimer(room);
      broadcastRoomState(room);
    });

    socket.on('liar_decision', ({ lie } = {}) => {
      if (!allowEvent(5)) return;
      const room = engine.findRoomBySocket(socket);
      if (!room || room.status !== 'playing') return;
      const pIdx = room.players.findIndex(p => p.id === socket.id);
      const target = room.players[pIdx];
      if (!target?.pendingLiarPrompt) return;
      const { askerIdx, requestedNumber } = target.pendingLiarPrompt;
      target.pendingLiarPrompt = null;
      if (room.liarTimer) { clearTimeout(room.liarTimer); room.liarTimer = null; }
      if (lie) engine.executeLiarLie(room, askerIdx, pIdx, requestedNumber);
      else engine.executeTruthfulTransfer(room, askerIdx, pIdx, requestedNumber);
    });

    socket.on('counter_with_hat_enta', () => {
      if (!allowEvent(5)) return;
      const room = engine.findRoomBySocket(socket);
      if (!room || room.status !== 'playing') return;
      const pIdx = room.players.findIndex(p => p.id === socket.id);
      const p = room.players[pIdx];
      if (!p?.pendingHatEntaPrompt) return;
      const { askerIdx, requestedNumber } = p.pendingHatEntaPrompt;
      engine.executeHatEntaCounter(room, pIdx, askerIdx, requestedNumber);
    });

    socket.on('ignore_hat_enta', () => {
      if (!allowEvent(5)) return;
      const room = engine.findRoomBySocket(socket);
      if (!room || room.status !== 'playing') return;
      const pIdx = room.players.findIndex(p => p.id === socket.id);
      const p = room.players[pIdx];
      if (!p?.pendingHatEntaPrompt) return;
      if (room.hatEntaTimer) { clearTimeout(room.hatEntaTimer); room.hatEntaTimer = null; }
      const { askerIdx, requestedNumber } = p.pendingHatEntaPrompt;
      p.pendingHatEntaPrompt = null;
      engine.continueNormalAskAfterHatEnta(room, askerIdx, pIdx, requestedNumber);
    });

    socket.on('submit_joker_guess', ({ targetPlayerId } = {}) => {
      if (!allowEvent(5)) return;
      const room = engine.findRoomBySocket(socket);
      if (!room || room.status !== 'joker_showdown' || !room.activeJokerChallenge) return;
      if (room.activeJokerChallenge.holder.id !== socket.id) return;
      engine.resolveJokerChallenge(room, targetPlayerId);
    });

    socket.on('skip_joker_guess', () => {
      if (!allowEvent(5)) return;
      const room = engine.findRoomBySocket(socket);
      if (!room || room.status !== 'joker_showdown' || !room.activeJokerChallenge) return;
      if (room.activeJokerChallenge.holder.id !== socket.id) return;
      engine.resolveJokerChallenge(room, null);
    });

    // Social & Stickers (rate-limited, catalog & ownership verified!)
    socket.on('quick_chat', ({ text, emoji } = {}) => {
      if (!allowEvent(3)) return;
      const room = engine.findRoomBySocket(socket);
      if (!room) return;
      const senderIdx = room.players.findIndex(p => p.id === socket.id);
      if (senderIdx === -1) return;
      const cleanText = String(text || '').replace(/[<>&"'`]/g, '').trim().slice(0, 45);
      const cleanEmoji = String(emoji || '💬').slice(0, 4);
      if (!cleanText) return;
      emitToRoom(room.code, 'chat_bubble', { pIdx: senderIdx, playerId: socket.id, name: room.players[senderIdx].name, text: cleanText, emoji: cleanEmoji });
    });

    socket.on('send_reaction', ({ emoji } = {}) => {
      if (!allowEvent(4)) return;
      const room = engine.findRoomBySocket(socket);
      if (!room) return;
      const sender = room.players.find(p => p.id === socket.id);
      if (!sender) return;
      const allowedEmojis = new Set(['👍', '👏', '😂', '🔥', '😡', '😭', '😱', '👋', '🤡', '💀']);
      const safeEmoji = allowedEmojis.has(emoji) ? emoji : '🔥';
      emitToRoom(room.code, 'reaction_received', { playerId: socket.id, playerName: sender.name, emoji: safeEmoji });
    });

    socket.on('send_meme_sticker', async ({ stickerId } = {}) => {
      if (!allowEvent(3)) return;
      const room = engine.findRoomBySocket(socket);
      if (!room) return;
      const sender = room.players.find(p => p.id === socket.id);
      if (!sender) return;
      const sticker = catalog.STICKERS.find(s => s.id === stickerId);
      if (!sticker) { socket.emit('error_message', 'الملصق غير موجود'); return; }
      if (sticker.packId !== 'free') {
        if (!sender.userId) { socket.emit('error_message', 'سجّل حساباً وافتح باكدج الاستيكرات لاستخدامها!'); return; }
        const u = await db.getUserById(sender.userId);
        if (!u || !u.unlocked_packs.includes(sticker.packId)) {
          socket.emit('error_message', 'يجب شراء باكدج هذا الاستيكر أولاً من المتجر!');
          return;
        }
      }
      emitToRoom(room.code, 'meme_sticker_broadcast', {
        playerId: socket.id,
        playerName: sender.name,
        stickerId: sticker.id,
        stickerUrl: sticker.image,
        stickerText: sticker.quote,
        actor: sticker.actor,
        sound: sticker.sound
      });
    });

    // Report a player at the same table (stored for admin review).
    socket.on('report_player', ({ targetPlayerId, reason } = {}) => {
      if (!allowEvent(2)) return;
      if (!allowSensitive('report_player', 10)) return;
      const room = engine.findRoomBySocket(socket);
      if (!room) return;
      const reporter = room.players.find(p => p.id === socket.id);
      const target = room.players.find(p => p.id === targetPlayerId);
      if (!reporter || !target || target.id === reporter.id || target.isBot) return;
      monitor.recordReport({
        reporterName: reporter.name,
        reporterUserId: reporter.userId || null,
        targetName: target.name,
        targetUserId: target.userId || null,
        roomCode: room.code,
        reason: String(reason || '').replace(/[<>&"'`]/g, '').trim().slice(0, 120)
      });
      socket.emit('report_received', { targetName: target.name });
    });

    // Character Voice Emote — Broadcast so EVERY player at the table hears it!
    socket.on('char_voice_emote', () => {
      if (!allowEvent(2)) return;
      const room = engine.findRoomBySocket(socket);
      if (!room) return;
      const sender = room.players.find(p => p.id === socket.id);
      if (!sender) return;
      const charId = catalog.getCharIdFromAvatar(sender.avatar) || 'saeedi';
      emitToRoom(room.code, 'char_voice_emote', { playerId: socket.id, playerName: sender.name, charId });
    });

    // WebRTC Signaling — Strictly restricted to players in the SAME room!
    socket.on('webrtc_signal', ({ targetId, signalData } = {}) => {
      if (!allowEvent(25)) return;
      if (!targetId || !signalData) return;
      const room = engine.findRoomBySocket(socket);
      if (!room) return;
      const bothInRoom = room.players.some(p => p.id === socket.id) && room.players.some(p => p.id === targetId && !p.isBot);
      if (!bothInRoom) return;
      emitToPlayer(targetId, 'webrtc_signal', { senderId: socket.id, signalData });
    });

    socket.on('webrtc_voice_state', ({ isMuted, isSpeaking } = {}) => {
      if (!allowEvent(10)) return;
      const room = engine.findRoomBySocket(socket);
      if (!room) return;
      emitToRoom(room.code, 'webrtc_voice_state', { playerId: socket.id, isMuted: Boolean(isMuted), isSpeaking: Boolean(isSpeaking) });
    });

    socket.on('leave_room', () => {
      if (!allowEvent(6)) return;
      engine.removeFromMatchmaking(socket.id);
      const room = engine.findRoomBySocket(socket);
      if (!room) { socket.emit('left_room_success'); return; }
      const p = room.players.find(pl => pl.id === socket.id);
      if (p) {
        if (p.disconnectTimer) { clearTimeout(p.disconnectTimer); p.disconnectTimer = null; }
        p.connected = false;
        if (room.status === 'lobby') {
          room.players = room.players.filter(pl => pl.id !== socket.id);
          if (!room.players.length) { engine.clearRoomTimers(room); engine.rooms.delete(room.code); }
          else if (p.isHost) { room.players[0].isHost = true; room.hostId = room.players[0].id; }
        } else {
          const humansLeft = room.players.some(pl => !pl.isBot && pl.connected && pl.id !== socket.id);
          if (!humansLeft) { engine.clearRoomTimers(room); engine.rooms.delete(room.code); }
          else {
            p.isBot = true; p.name = `${p.name} (بوت)`;
            if (room.players[room.currentIdx]?.id === socket.id) engine.scheduleBotTurn(room, 1400);
          }
        }
        if (engine.rooms.has(room.code)) broadcastRoomState(room);
      }
      socket.leave(room.code);
      socket.currentRoomCode = null;
      socket.emit('left_room_success');
    });

    socket.on('disconnect', () => {
      if (socket.authUserId) untrackUserSocket(socket.authUserId, socket);
      if (socket.kicked) return;
      engine.removeFromMatchmaking(socket.id);
      const room = engine.findRoomBySocket(socket);
      if (!room) return;
      const p = room.players.find(pl => pl.id === socket.id);
      if (!p) return;
      p.connected = false;
      broadcastRoomState(room);
      // If everyone still present already approved a rematch, start it
      // without charging the disconnected seat.
      if (room.status === 'gameover') engine.maybeStartRematch(room).catch(() => {});
      if (p.disconnectTimer) clearTimeout(p.disconnectTimer);
      p.disconnectTimer = setTimeout(() => {
        if (p.connected || !engine.rooms.has(room.code)) return;
        if (room.status === 'lobby') {
          room.players = room.players.filter(pl => pl.id !== p.id);
          if (!room.players.length) { engine.clearRoomTimers(room); engine.rooms.delete(room.code); return; }
          if (p.isHost) { room.players[0].isHost = true; room.hostId = room.players[0].id; }
        } else {
          const humansLeft = room.players.some(pl => !pl.isBot && pl.connected);
          if (!humansLeft) { engine.clearRoomTimers(room); engine.rooms.delete(room.code); return; }
          p.isBot = true; p.name = `${p.name} (بوت)`;
          if (room.players[room.currentIdx]?.id === p.id) engine.scheduleBotTurn(room, 1400);
        }
        broadcastRoomState(room);
      }, 25000);
    });
  }

  // Connection flood guard (generous: shared NATs and reconnect storms).
  io.use((socket, next) => {
    const ip = socketIp(socket);
    const now = Date.now();
    const alive = pruneBucket(connectionBuckets, ip, 60 * 1000, now);
    if (alive.length >= 120) return next(new Error('rate_limited'));
    alive.push(now);
    connectionBuckets.set(ip, alive);
    next();
  });

  io.on('connection', (socket) => registerSocketHandlers(socket));

  // Hardened Godot Native WebSocket Bridge (maxPayload 64KB)
  const wss = new WebSocket.Server({ noServer: true, maxPayload: 64 * 1024 });
  server.on('upgrade', (req, socket, head) => {
    try {
      const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
      if (url.pathname === '/ws') {
        wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));
      }
    } catch (e) {}
  });

  wss.on('connection', (ws, req) => {
    const wsId = 'ws_' + Math.random().toString(36).slice(2, 10);
    const handlers = {};
    const wsSock = {
      id: wsId,
      isWs: true,
      handshake: { auth: {}, address: req?.socket?.remoteAddress || 'unknown', headers: req?.headers || {} },
      emit(event, data) { if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ event, data })); },
      join(code) { if (!wsRooms.has(code)) wsRooms.set(code, new Set()); wsRooms.get(code).add(wsSock); },
      leave(code) { if (wsRooms.has(code)) { wsRooms.get(code).delete(wsSock); if (!wsRooms.get(code).size) wsRooms.delete(code); } },
      on(event, fn) { handlers[event] = fn; },
      disconnect() { try { ws.close(); } catch (e) {} }
    };
    wsSockets.set(wsId, wsSock);
    ws.on('message', (raw) => {
      try {
        const parsed = JSON.parse(raw.toString());
        const event = parsed.event || parsed.type;
        if (handlers[event]) handlers[event](parsed.data || {});
      } catch (e) {}
    });
    ws.on('close', () => {
      if (handlers.disconnect) handlers.disconnect();
      wsSockets.delete(wsId);
    });
    registerSocketHandlers(wsSock);
  });

  return { emitToRoom, emitToPlayer, emitToUser, broadcastRoomState, kickUser, syncUpdatedUserToRoom, isUserOnline: (uid) => userSockets.has(Number(uid)), getAnyUserSocket };
}

module.exports = { createRealtime };
