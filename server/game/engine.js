/**
 * CATCH v3 — Authoritative Game Engine
 * Fixes all rule contradictions, exploits, soft-locks, unmanaged timers, and payload mismatches.
 */

const crypto = require('crypto');
const catalog = require('../../shared/catalog');

const BOT_POOL = [
  { name: 'الحاج فزّاع', avatar: '/avatars/saeedi.png', frame: 'gold', cardBack: 'classic' },
  { name: 'عم عبده القهوجي', avatar: '/avatars/qahwagy.png', frame: 'silver', cardBack: 'gold_pharaoh' },
  { name: 'كابتن حمادة', avatar: '/avatars/fan.png', frame: 'neon', cardBack: 'crystal_blue' },
  { name: 'الحاجة أم حسن', avatar: '/avatars/grandma.png', frame: 'ramadan', cardBack: 'ruby_velvet' },
  { name: 'سيد فرخة', avatar: '/avatars/kid.png', frame: 'ice', cardBack: 'purple_radial' },
  { name: 'عم حسن النوبي', avatar: '/avatars/nubian.png', frame: 'pharaoh', cardBack: 'gold_pharaoh' },
  { name: 'ريّس بحري', avatar: '/avatars/fisherman.png', frame: 'diamond', cardBack: 'crystal_blue' }
];

function buildDeck() {
  let id = 0;
  const cards = [];
  for (let n = 0; n <= 10; n++) {
    for (let c = 0; c < 4; c++) cards.push({ id: `c_${id++}`, type: 'number', value: n });
  }
  for (let c = 0; c < 4; c++) cards.push({ id: `c_${id++}`, type: 'number', value: 11, label: 'كا' });
  for (let c = 0; c < 4; c++) cards.push({ id: `c_${id++}`, type: 'number', value: 12, label: 'تش' });
  for (const [t, meta] of Object.entries(catalog.ACTION_CARDS_META)) {
    for (let c = 0; c < meta.count; c++) cards.push({ id: `c_${id++}`, type: t, value: null });
  }
  return cards;
}

function shuffle(arr) {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function numLabel(n) {
  if (n === 11) return 'كا';
  if (n === 12) return 'تش';
  return String(n);
}

function detectSets(hand) {
  const map = {};
  for (const c of hand) {
    if (c.type === 'number') (map[c.value] = map[c.value] || []).push(c);
  }
  return Object.entries(map)
    .filter(([, cs]) => cs.length >= 4)
    .map(([v, cs]) => ({ value: Number(v), cards: cs.slice(0, 4) }));
}

function detectJokerSets(hand) {
  const jokers = hand.filter(c => c.type === 'joker');
  if (!jokers.length) return [];
  const map = {};
  for (const c of hand) {
    if (c.type === 'number') (map[c.value] = map[c.value] || []).push(c);
  }
  return Object.entries(map)
    .filter(([, cs]) => cs.length >= 3)
    .map(([v, cs]) => ({ value: Number(v), cards: cs.slice(0, 3), joker: jokers[0] }));
}

function getPlayerSetsScore(player) {
  if (!player || !Array.isArray(player.sets)) return 0;
  const bonus = (player.sets.includes(11) && player.sets.includes(12)) ? 1 : 0;
  return player.sets.length + bonus;
}

function nextTurnIndex(currentIdx, direction, total) {
  return ((currentIdx + direction) % total + total) % total;
}

function isValidCardNumber(val) {
  return Number.isInteger(val) && val >= 0 && val <= 12;
}

function isValidPlayerIdx(room, idx) {
  return Number.isInteger(idx) && idx >= 0 && idx < room.players.length;
}

function isValidHerbaiyaTarget(room, copiedType) {
  if (typeof copiedType !== 'string') return false;
  if (copiedType === 'herbaiya' || copiedType === 'number') return false;
  if (!catalog.ACTION_CARDS_META[copiedType]) return false;
  return room.discardPile.some(c => c.type === copiedType);
}

class GameEngine {
  constructor({ db, emitToRoom, emitToPlayer, broadcastRoomState, onUserUpdated }) {
    this.db = db;
    this.emitToRoom = emitToRoom;
    this.emitToPlayer = emitToPlayer;
    this.broadcastRoomState = broadcastRoomState;
    this.onUserUpdated = onUserUpdated || (() => {});
    this.rooms = new Map();
    this.matchmakingQueue = [];
    this.matchmakingInterval = null;
  }

  generateRoomCode() {
    // 6 chars from a 32-symbol unambiguous alphabet (~1B combos, was 4 chars /
    // ~1M) — still short enough to read aloud and type. Join/reconnect accept
    // any existing code, so invites with an older shorter code keep working
    // for as long as that room exists.
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    for (let attempt = 0; attempt < 50; attempt++) {
      let code = '';
      for (let i = 0; i < 6; i++) code += chars[crypto.randomInt(0, chars.length)];
      if (!this.rooms.has(code)) return code;
    }
    return crypto.randomBytes(4).toString('hex').toUpperCase();
  }

  makePlayer({ id, user = null, name, avatar, isHost = false, isBot = false, isGuest = false }) {
    const avObj = catalog.getAvatarByIdOrImage(user ? user.avatar : avatar);
    const exp = user ? (user.exp || 0) : 0;
    const lv = catalog.getLevelInfo(exp);
    return {
      id,
      userId: user ? user.id : null,
      isGuest: Boolean(isGuest && !user && !isBot),
      name: user ? user.username : (name || 'لاعب'),
      avatar: avObj.image,
      activeFrame: user ? (user.active_frame || 'none') : 'none',
      activeCardBack: user ? (user.active_card_back || 'classic') : 'classic',
      exp,
      level: lv.level,
      isHost,
      isBot,
      connected: true,
      hand: [],
      sets: [],
      immune: false,
      immuneOpponentTurnsLeft: 0,
      hatShield: false,
      kdabShield: false,
      skipNext: false,
      extraTurns: 0,
      successCount: 0,
      kdabBluffs: 0,
      pendingHatEntaPrompt: null,
      pendingLiarPrompt: null,
      pendingBosBosa: null,
      mustDiscardKdab: false,
      botMemory: { knownPlayerCards: {} },
      disconnectTimer: null
    };
  }

  createRoom({ hostSocketId, user = null, guestName = 'ضيف', guestAvatar = '/avatars/saeedi.png', tier = 'casual', isBotTraining = false, maxPlayers = 8 }) {
    const safeTier = catalog.TABLE_TIERS.some(t => t.id === tier) ? tier : 'casual';
    const code = this.generateRoomCode();
    const room = {
      code,
      tier: isBotTraining ? 'casual' : safeTier,
      isBotTraining: Boolean(isBotTraining),
      isPublic: false,
      hostId: hostSocketId,
      status: 'lobby',
      minPlayers: 4,
      maxPlayers: Math.min(8, Math.max(4, Number(maxPlayers) || 8)),
      turnSpeed: 'normal',
      winTarget: 'full_deck',
      players: [
        this.makePlayer({
          id: hostSocketId,
          user,
          name: guestName,
          avatar: guestAvatar,
          isHost: true,
          isGuest: !user
        })
      ],
      deck: [],
      discardPile: [],
      lastPlayedCard: null,
      currentIdx: 0,
      direction: 1,
      turnDeadline: 0,
      timers: new Set(),
      turnTimerInterval: null,
      botTimer: null,
      actionTimeout: null,
      hatEntaTimer: null,
      liarTimer: null,
      bosBosaTimer: null,
      jokerTimer: null,
      lastActionTime: 0,
      isAdvancing: false,
      starting: false,
      emptyDeckPassCount: 0,
      kefayaTargets: new Set(),
      jokerUsers: [],
      pendingJokerChallenges: [],
      activeJokerChallenge: null,
      winner: null,
      winnerIds: [],
      winnerPrize: null,
      collectedFees: 0,
      prizePoolCoins: 0,
      rematchReadyIds: [],
      rematchDeadline: 0,
      rematchTimer: null,
      tiebreakerIds: null,
      tiebreakerRound: 0,
      tiebreakerTimer: null,
      matchSeq: 0,
      logs: ['تم إنشاء الغرفة بنجاح. في انتظار اللاعبين...'],
      lastEvent: null
    };
    this.rooms.set(code, room);
    return room;
  }

  clearRoomTimers(room) {
    if (!room) return;
    if (room.botTimer) { clearTimeout(room.botTimer); room.botTimer = null; }
    if (room.turnTimerInterval) { clearInterval(room.turnTimerInterval); room.turnTimerInterval = null; }
    if (room.actionTimeout) { clearTimeout(room.actionTimeout); room.actionTimeout = null; }
    if (room.hatEntaTimer) { clearTimeout(room.hatEntaTimer); room.hatEntaTimer = null; }
    if (room.liarTimer) { clearTimeout(room.liarTimer); room.liarTimer = null; }
    if (room.bosBosaTimer) { clearTimeout(room.bosBosaTimer); room.bosBosaTimer = null; }
    if (room.jokerTimer) { clearTimeout(room.jokerTimer); room.jokerTimer = null; }
    if (room.tiebreakerTimer) { clearTimeout(room.tiebreakerTimer); room.tiebreakerTimer = null; }
    if (room.rematchTimer) { clearTimeout(room.rematchTimer); room.rematchTimer = null; }
    for (const t of room.timers) {
      clearTimeout(t);
    }
    room.timers.clear();
    for (const p of room.players) {
      if (p.disconnectTimer) { clearTimeout(p.disconnectTimer); p.disconnectTimer = null; }
    }
  }

  scheduleManaged(room, fn, ms) {
    const t = setTimeout(() => {
      room.timers.delete(t);
      if (this.rooms.has(room.code)) fn();
    }, ms);
    room.timers.add(t);
    return t;
  }

  scheduleActionTimeout(room, fn, ms) {
    if (room.actionTimeout) { clearTimeout(room.actionTimeout); room.actionTimeout = null; }
    room.actionTimeout = setTimeout(() => {
      room.actionTimeout = null;
      if (!this.rooms.has(room.code)) return;
      // A transition timer must never fire underneath a pending prompt
      // (hat-enta / liar / bos-bosa): defer until the prompt resolves.
      if (this.hasPendingPrompt(room)) { this.scheduleActionTimeout(room, fn, 800); return; }
      if (room.status === 'playing' || room.status === 'joker_showdown') fn();
    }, ms);
  }

  pushLog(room, text) {
    room.logs.push(text);
    if (room.logs.length > 60) room.logs = room.logs.slice(-40);
  }

  addBotToRoom(room) {
    if (room.players.length >= room.maxPlayers) return null;
    const botCount = room.players.filter(p => p.isBot).length;
    const tpl = BOT_POOL[botCount % BOT_POOL.length];
    const bot = {
      id: `bot_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      userId: null,
      isGuest: false,
      name: tpl.name,
      avatar: tpl.avatar,
      activeFrame: tpl.frame,
      activeCardBack: tpl.cardBack,
      exp: (botCount + 2) * 1800,
      level: catalog.getLevelInfo((botCount + 2) * 1800).level,
      isHost: false,
      isBot: true,
      connected: true,
      hand: [],
      sets: [],
      immune: false,
      immuneOpponentTurnsLeft: 0,
      hatShield: false,
      kdabShield: false,
      skipNext: false,
      extraTurns: 0,
      successCount: 0,
      kdabBluffs: 0,
      pendingHatEntaPrompt: null,
      pendingLiarPrompt: null,
      pendingBosBosa: null,
      mustDiscardKdab: false,
      botMemory: { knownPlayerCards: {} },
      disconnectTimer: null
    };
    room.players.push(bot);
    this.pushLog(room, `تمت إضافة بوت: ${bot.name}`);
    return bot;
  }

  broadcastActionAnnouncement(room, ann) {
    room.lastActionTime = Date.now();
    this.emitToRoom(room.code, 'action_announcement', {
      cardType: ann.cardType || 'action',
      cardValue: ann.cardValue,
      title: ann.title || 'أكشن!',
      actorName: ann.actorName || '',
      actorAvatar: ann.actorAvatar || '/avatars/saeedi.png',
      targetName: ann.targetName || null,
      targetAvatar: ann.targetAvatar || null,
      desc: ann.desc || '',
      sound: ann.sound || 'impact',
      duration: ann.duration || 3200
    });
  }

  updateBotMemoryOnSuccess(room, askerIdx, targetIdx, num) {
    const asker = room.players[askerIdx];
    if (!asker) return;
    for (const p of room.players) {
      if (p.isBot) {
        if (!p.botMemory) p.botMemory = { knownPlayerCards: {} };
        if (!p.botMemory.knownPlayerCards[asker.id]) p.botMemory.knownPlayerCards[asker.id] = new Set();
        p.botMemory.knownPlayerCards[asker.id].add(num);
      }
    }
  }

  updateBotMemoryOnCatch(room, targetIdx, num) {
    const target = room.players[targetIdx];
    if (!target) return;
    for (const p of room.players) {
      if (p.isBot && p.botMemory?.knownPlayerCards?.[target.id]) {
        p.botMemory.knownPlayerCards[target.id].delete(num);
      }
    }
  }

  clearNumberFromBotMemory(room, val) {
    for (const bot of room.players) {
      if (bot.isBot && bot.botMemory?.knownPlayerCards) {
        for (const pid of Object.keys(bot.botMemory.knownPlayerCards)) {
          bot.botMemory.knownPlayerCards[pid].delete(val);
        }
      }
    }
  }

  applySetCheck(room, targetPlayer = null) {
    let changed = true;
    let targetCompletedSet = false;
    while (changed) {
      changed = false;
      for (const player of room.players) {
        if (!player.isBot) continue;
        const normalSets = detectSets(player.hand);
        if (normalSets.length > 0) {
          const s = normalSets[0];
          const removeIds = new Set(s.cards.map(c => c.id));
          player.hand = player.hand.filter(c => !removeIds.has(c.id));
          player.sets.push(s.value);
          room.emptyDeckPassCount = 0; // progress resets empty-deck passes
          this.pushLog(room, `${player.name} قفل لِمّة سرية جديدة!`);
          this.emitToRoom(room.code, 'set_completed_anim', {
            pIdx: room.players.indexOf(player), pName: player.name, pAvatar: player.avatar, isJoker: false
          });
          this.clearNumberFromBotMemory(room, s.value);
          if (targetPlayer && player.id === targetPlayer.id) targetCompletedSet = true;
          changed = true;
          break;
        }
        const jokerSets = detectJokerSets(player.hand);
        if (jokerSets.length > 0) {
          const s = jokerSets[0];
          const removeIds = new Set([...s.cards.map(c => c.id), s.joker.id]);
          player.hand = player.hand.filter(c => !removeIds.has(c.id));
          player.sets.push(s.value);
          room.emptyDeckPassCount = 0;
          room.discardPile.push(s.joker);
          room.jokerUsers.push({
            playerId: player.id, playerName: player.name, playerAvatar: player.avatar, value: s.value, busted: false
          });
          // Joker secrecy: public log/animation identical to a natural set.
          this.pushLog(room, `${player.name} قفل لِمّة سرية جديدة!`);
          this.emitToRoom(room.code, 'set_completed_anim', {
            pIdx: room.players.indexOf(player), pName: player.name, pAvatar: player.avatar, isJoker: false
          });
          this.clearNumberFromBotMemory(room, s.value);
          if (targetPlayer && player.id === targetPlayer.id) targetCompletedSet = true;
          changed = true;
          break;
        }
      }
    }
    return targetCompletedSet;
  }

  isTiebreakerParticipant(room, player) {
    return !room.tiebreakerIds || room.tiebreakerIds.includes(player.id);
  }

  tiebreakerParticipants(room) {
    return room.players.filter(p => this.isTiebreakerParticipant(room, p));
  }

  getPlayerView(room, socketId) {
    const myIdx = room.players.findIndex(p => p.id === socketId);
    return {
      code: room.code,
      matchSeq: room.matchSeq,
      tier: room.tier,
      isBotTraining: room.isBotTraining,
      winnerPrize: room.winnerPrize || null,
      collectedFees: room.collectedFees || 0,
      prizePoolCoins: room.prizePoolCoins || 0,
      rematchReadyIds: room.rematchReadyIds || [],
      rematchDeadline: room.rematchDeadline || 0,
      status: room.status,
      minPlayers: room.minPlayers,
      maxPlayers: room.maxPlayers,
      turnSpeed: room.turnSpeed,
      winTarget: room.winTarget,
      deckCount: room.deck.length,
      discardCount: room.discardPile.length,
      discardPile: room.discardPile.slice(-40),
      lastPlayedCard: room.lastPlayedCard,
      currentIdx: room.currentIdx,
      direction: room.direction,
      turnTimeRemaining: Math.max(0, Math.ceil((room.turnDeadline - Date.now()) / 1000)),
      logs: room.logs.slice(-30),
      lastEvent: room.lastEvent,
      winner: room.winner,
      winnerIds: room.winnerIds || [],
      tiebreakerIds: room.tiebreakerIds || null,
      tiebreakerRound: room.tiebreakerRound || 0,
      jokerUsers: room.status === 'gameover' ? room.jokerUsers : [],
      jokerChallenge: room.status === 'joker_showdown' && room.activeJokerChallenge ? {
        challengerId: room.activeJokerChallenge.holder.id,
        challengerName: room.activeJokerChallenge.holder.name,
        challengerAvatar: room.activeJokerChallenge.holder.avatar,
        orphanValue: room.activeJokerChallenge.orphanValue,
        isChallengerMe: room.activeJokerChallenge.holder.id === socketId,
        possibleTargets: room.players
          .filter(p => p.id !== room.activeJokerChallenge.holder.id)
          .map(p => ({ id: p.id, name: p.name, avatar: p.avatar, activeFrame: p.activeFrame, setsCount: p.sets.length }))
      } : null,
      isMyTurn: room.status === 'playing' && room.players[room.currentIdx]?.id === socketId,
      myPlayerIndex: myIdx,
      players: room.players.map(p => {
        const isSelf = p.id === socketId;
        return {
          id: p.id,
          userId: p.userId,
          isGuest: p.isGuest,
          name: p.name,
          avatar: p.avatar,
          activeFrame: p.activeFrame || 'none',
          activeCardBack: p.activeCardBack || 'classic',
          exp: p.exp || 0,
          level: p.level || 1,
          isHost: p.isHost,
          isBot: p.isBot,
          connected: p.connected,
          cardCount: p.hand.length,
          setsCount: p.sets.length,
          sets: (isSelf || room.status === 'gameover' || room.status === 'tiebreaker') ? p.sets : p.sets.map(() => '?'),
          score: getPlayerSetsScore(p),
          immune: p.immune,
          hatShield: Boolean(p.hatShield),
          kdabShield: Boolean(p.kdabShield),
          skipNext: p.skipNext,
          hand: isSelf ? p.hand : undefined
        };
      })
    };
  }

  _resetMatchFields(room, { tiebreaker = false } = {}) {
    room.deck = shuffle(buildDeck());
    room.discardPile = [];
    room.lastPlayedCard = null;
    room.status = 'playing';
    room.currentIdx = Math.max(0, room.players.findIndex(p => this.isTiebreakerParticipant(room, p)));
    room.direction = 1;
    room.emptyDeckPassCount = 0;
    room.kefayaTargets = new Set();
    room.jokerUsers = [];
    room.pendingJokerChallenges = [];
    room.activeJokerChallenge = null;
    room.winner = null;
    room.winnerIds = [];
    room.winnerPrize = null;
    room.rematchReadyIds = [];
    room.rematchDeadline = 0;
    if (!tiebreaker) { room.tiebreakerIds = null; room.tiebreakerRound = 0; }
    room.matchSeq = (room.matchSeq || 0) + 1;
    room.isAdvancing = false;

    for (const p of room.players) {
      const participant = this.isTiebreakerParticipant(room, p);
      p.hand = participant ? room.deck.splice(0, 5) : [];
      if (participant) p.sets = [];
      p.immune = false;
      p.immuneOpponentTurnsLeft = 0;
      p.hatShield = false;
      p.kdabShield = false;
      p.skipNext = false;
      p.extraTurns = 0;
      p.successCount = 0;
      p.kdabBluffs = 0;
      p.pendingLiarPrompt = null;
      p.pendingHatEntaPrompt = null;
      p.pendingBosBosa = null;
      p.mustDiscardKdab = false;
      p.botMemory = { knownPlayerCards: {} };
    }
  }

  // A table with original bots is free practice: no entry fee is charged
  // from anyone (and no coin/gem prizes are paid). A disconnected human
  // seat taken over by a bot keeps its userId and does not make it free.
  hasOriginalBots(room) {
    return room.players.some(p => p.isBot && !p.userId);
  }

  async _collectEntryFees(room) {
    if (room.isBotTraining || this.hasOriginalBots(room)) {
      return { ok: true, charged: [], free: true, collectedFees: 0 };
    }
    const tierCfg = catalog.getTierConfig(room.tier);
    const charged = [];
    const failedPlayers = [];

    for (const p of room.players) {
      if (p.isBot) continue;
      if (!p.userId) {
        failedPlayers.push({ p, reason: 'سجّل حساباً مجانياً لدخول الطاولات المدفوعة!' });
        continue;
      }
      const res = await this.db.deductTableFeeStrict(p.userId, tierCfg.fee, `entry_${room.tier}_${room.code}`);
      if (!res.ok) {
        failedPlayers.push({ p, reason: res.error });
      } else {
        charged.push({ p, user: res.user });
      }
    }

    if (failedPlayers.length > 0) {
      // Refund everyone who was charged if match cannot start!
      for (const entry of charged) {
        const refunded = await this.db.refundTableFee(entry.p.userId, tierCfg.fee, `refund_${room.code}`);
        if (refunded) this.onUserUpdated(entry.p.userId, refunded);
      }
      return { ok: false, failedPlayers };
    }

    for (const entry of charged) {
      this.onUserUpdated(entry.p.userId, entry.user);
      this.emitToPlayer(entry.p.id, 'table_fee_deducted', {
        fee: tierCfg.fee,
        tier: room.tier,
        tableName: tierCfg.name,
        newCoins: entry.user.coins
      });
    }
    return { ok: true, charged, free: false, collectedFees: charged.length * tierCfg.fee };
  }

  async startGameInstance(room, { isRematch = false } = {}) {
    // Synchronous lock BEFORE any await: a double start/rematch tap (or a
    // second socket) can never collect the entry fee twice.
    if (room.starting) return { ok: false, error: 'الجولة بتبدأ دلوقتي، استنى ثانية!' };
    const seatUserIds = room.players.filter(p => p.userId).map(p => p.userId);
    const seatSocketIds = room.players.filter(p => !p.isBot).map(p => p.id);
    if (new Set(seatUserIds).size !== seatUserIds.length || new Set(seatSocketIds).size !== seatSocketIds.length) {
      return { ok: false, error: 'فيه مقعد مكرر على الطاولة، اخرج وادخل تاني.' };
    }
    room.starting = true;
    try {
    this.clearRoomTimers(room);
    const feeCheck = await this._collectEntryFees(room);
    if (!feeCheck.ok) {
      const msg = feeCheck.failedPlayers.map(f => `${f.p.name}: ${f.reason}`).join(' | ');
      this.emitToRoom(room.code, 'error_message', `تعذر بدء الجولة — ${msg}`);
      return { ok: false, error: msg };
    }

    this._resetMatchFields(room);
    const tierCfg = catalog.getTierConfig(room.tier);
    // Prize pool = fees actually collected from humans, minus the rake.
    room.collectedFees = feeCheck.collectedFees || 0;
    room.prizePoolCoins = catalog.computePrizePool(room.collectedFees, tierCfg.rakePct);
    room.logs = isRematch
      ? [`ريماتش جديد! ${feeCheck.free ? 'طاولة بوتات: الدخول مجاني ومكافآت تدريب بس.' : `تم خصم رسوم الدخول (${tierCfg.fee} عملة) وجائزة الفائز ${room.prizePoolCoins} عملة.`}`]
      : [`بدأت اللعبة بـ ${room.players.length} لاعبين!${feeCheck.free ? ' (طاولة بوتات: دخول مجاني ومكافآت تدريب بس)' : ` تم خصم ${tierCfg.fee} عملة وجائزة الفائز ${room.prizePoolCoins} عملة.`}`];
    room.lastEvent = { type: isRematch ? 'rematch_started' : 'game_started' };

    this.applySetCheck(room);
    this.broadcastRoomState(room);

    const firstP = room.players[0];
    if (!firstP.hand.some(c => c.type === 'number') && !firstP.hand.some(c => c.type !== 'number' && !['hat_enta', 'kdab'].includes(c.type)) && room.deck.length > 0) {
      firstP.hand.push(room.deck.shift());
      this.pushLog(room, `${firstP.name} معندوش كروت لعب في إيده، سحب كارت وتمرّر الدور.`);
      this.advanceTurn(room);
    } else {
      this.startTurnTimer(room);
      if (firstP.isBot) this.scheduleBotTurn(room, 1800);
    }
    if (!room.isBotTraining && this.hasOriginalBots(room)) {
      this.pushLog(room, 'الطاولة فيها بوتات: الدخول مجاني ومكافآت الجولة دي مكافآت تدريب بس.');
    }
    return { ok: true };
    } finally {
      room.starting = false;
    }
  }

  // --- REMATCH READY (2026-12-29): every connected human must approve
  // before any entry fee is charged; the host alone cannot start it. ---
  rematchHumans(room) {
    return room.players.filter(p => !p.isBot && p.connected);
  }

  async setRematchReady(room, playerId, ready = true) {
    if (!room || room.status !== 'gameover') return { ok: false, error: 'الريماتش متاح بعد انتهاء الجولة بس' };
    const player = room.players.find(p => p.id === playerId);
    if (!player || player.isBot) return { ok: false, error: 'لاعب غير موجود على الطاولة' };
    if (room.starting) return { ok: false, error: 'الريماتش بيبدأ دلوقتي، استنى ثانية!' };
    const readySet = new Set(room.rematchReadyIds || []);
    if (ready) readySet.add(playerId); else readySet.delete(playerId);
    room.rematchReadyIds = [...readySet];
    if (room.rematchReadyIds.length && !room.rematchTimer) {
      room.rematchDeadline = Date.now() + 60000;
      room.rematchTimer = setTimeout(() => {
        room.rematchTimer = null;
        room.rematchDeadline = 0;
        if (room.status === 'gameover' && room.rematchReadyIds.length) {
          room.rematchReadyIds = [];
          this.pushLog(room, 'انتهى وقت موافقة الريماتش، اتلغى من غير خصم أي رسوم.');
          this.emitToRoom(room.code, 'error_message', 'انتهى وقت موافقة الريماتش (60 ثانية) — اتلغى من غير خصم رسوم. دوسوا جاهز تاني لو عايزين تلعبوا.');
          this.broadcastRoomState(room);
        }
      }, 60000);
    }
    if (!room.rematchReadyIds.length && room.rematchTimer) {
      clearTimeout(room.rematchTimer); room.rematchTimer = null; room.rematchDeadline = 0;
    }
    this.broadcastRoomState(room);
    return this.maybeStartRematch(room);
  }

  async maybeStartRematch(room) {
    if (!room || room.status !== 'gameover' || room.starting) return { ok: true, started: false };
    const humans = this.rematchHumans(room);
    if (!humans.length) return { ok: true, started: false };
    const readySet = new Set(room.rematchReadyIds || []);
    if (!humans.every(p => readySet.has(p.id))) return { ok: true, started: false };
    // Everyone present approved. Disconnected seats never approved a new
    // fee, so they leave the table instead of being charged.
    const dropped = room.players.filter(p => !p.connected);
    if (dropped.length) {
      room.players = room.players.filter(p => p.connected);
      for (const p of dropped) {
        this.pushLog(room, `خرج ${p.name} من الطاولة (مش متصل وقت الريماتش).`);
        this.emitToPlayer(p.id, 'left_room_success');
      }
      if (room.players.length && !room.players.some(p => p.isHost)) {
        room.players[0].isHost = true;
        room.hostId = room.players[0].id;
      }
    }
    if (room.players.length < room.minPlayers) {
      room.rematchReadyIds = [];
      if (room.rematchTimer) { clearTimeout(room.rematchTimer); room.rematchTimer = null; }
      room.rematchDeadline = 0;
      this.emitToRoom(room.code, 'error_message', 'الريماتش اتلغى: اللاعبين المتصلين أقل من 4، ومفيش رسوم اتخصمت.');
      this.broadcastRoomState(room);
      return { ok: false, started: false };
    }
    if (room.rematchTimer) { clearTimeout(room.rematchTimer); room.rematchTimer = null; }
    room.rematchDeadline = 0;
    const started = await this.startGameInstance(room, { isRematch: true });
    return { ok: started.ok, started: started.ok };
  }

  startTiebreakerRound(room) {
    if (room.status !== 'tiebreaker') return { ok: false };
    const tied = this.tiebreakerParticipants(room);
    if (tied.length < 2) { room.tiebreakerIds = null; return this.finalizeGameOver(room); }
    this.clearRoomTimers(room);
    this._resetMatchFields(room, { tiebreaker: true });
    room.logs = [`جولة حسم ${room.tiebreakerRound} بين المتعادلين: ${tied.map(p => p.name).join(' و ')} — من غير رسوم إضافية، والباقي بيتفرج.`];
    room.lastEvent = { type: 'tiebreaker_started', tiebreakerRound: room.tiebreakerRound, tiebreakerIds: room.tiebreakerIds };
    this.applySetCheck(room);
    this.broadcastRoomState(room);
    const firstIdx = room.currentIdx;
    const firstP = room.players[firstIdx];
    if (!firstP.hand.some(c => c.type === 'number') && !firstP.hand.some(c => c.type !== 'number' && !['hat_enta', 'kdab'].includes(c.type)) && room.deck.length > 0) {
      firstP.hand.push(room.deck.shift());
      this.pushLog(room, `${firstP.name} معندوش كروت لعب في إيده، سحب كارت وتمرّر الدور.`);
      this.advanceTurn(room);
    } else {
      this.startTurnTimer(room);
      if (firstP.isBot) this.scheduleBotTurn(room, 1800);
    }
    return { ok: true };
  }

  startTurnTimer(room) {
    if (room.turnTimerInterval) { clearInterval(room.turnTimerInterval); room.turnTimerInterval = null; }
    if (room.status !== 'playing') return;
    const seconds = room.turnSpeed === 'fast' ? 20 : room.turnSpeed === 'relaxed' ? 60 : 45;
    room.turnDeadline = Date.now() + seconds * 1000;

    room.turnTimerInterval = setInterval(() => {
      if (!this.rooms.has(room.code) || room.status !== 'playing') {
        clearInterval(room.turnTimerInterval);
        room.turnTimerInterval = null;
        return;
      }
      if (room.actionTimeout || room.hatEntaTimer || room.liarTimer || room.bosBosaTimer) {
        room.turnDeadline = Date.now() + seconds * 1000;
        return;
      }
      const curP = room.players[room.currentIdx];
      if (curP && curP.isBot && !room.botTimer) this.scheduleBotTurn(room, 800);
      const remaining = Math.max(0, Math.ceil((room.turnDeadline - Date.now()) / 1000));
      this.emitToRoom(room.code, 'timer_tick', { remaining, total: seconds });
      if (remaining <= 0) {
        clearInterval(room.turnTimerInterval);
        room.turnTimerInterval = null;
        this.handleTurnTimeout(room);
      }
    }, 1000);
  }

  handleTurnTimeout(room) {
    if (room.status !== 'playing' || room.actionTimeout || room.hatEntaTimer || room.liarTimer || room.bosBosaTimer) return;
    const curP = room.players[room.currentIdx];
    if (!curP) return;
    this.pushLog(room, `انتهى وقت دور ${curP.name}! تم السحب وتمرير الدور.`);
    if (room.deck.length > 0) {
      curP.hand.push(room.deck.shift());
      this.applySetCheck(room, curP);
    } else {
      room.emptyDeckPassCount += 1;
    }
    this.advanceTurn(room);
  }

  advanceTurn(room) {
    if (!room || room.status !== 'playing' || room.isAdvancing) return;
    room.isAdvancing = true;
    try {
      if (room.botTimer) { clearTimeout(room.botTimer); room.botTimer = null; }
      if (room.turnTimerInterval) { clearInterval(room.turnTimerInterval); room.turnTimerInterval = null; }
      if (room.actionTimeout) { clearTimeout(room.actionTimeout); room.actionTimeout = null; }

      const curP = room.players[room.currentIdx];
      if (curP && curP.extraTurns > 0) {
        curP.extraTurns -= 1;
        curP.successCount = 0;
        // Proactive kefaya survives into the extra turn (first success ends it).
        this.pushLog(room, `دور إضافي لـ ${curP.name} (العب تاني)!`);
        if (this.checkGameOver(room)) { this.broadcastRoomState(room); return; }
        this.broadcastRoomState(room);
        this.startTurnTimer(room);
        if (curP.isBot) this.scheduleBotTurn(room, 1800);
        return;
      }

      const n = room.players.length;
      let nextIdx = nextTurnIndex(room.currentIdx, room.direction, n);
      let skipGuard = 0;
      while ((!this.isTiebreakerParticipant(room, room.players[nextIdx]) || room.players[nextIdx].skipNext) && skipGuard < n * 2) {
        skipGuard += 1;
        const skipped = room.players[nextIdx];
        if (!this.isTiebreakerParticipant(room, skipped)) {
          nextIdx = nextTurnIndex(nextIdx, room.direction, n);
          continue;
        }
        skipped.skipNext = false;
        this.pushLog(room, `${skipped.name} تخطى دوره (مش شايفك)!`);
        this.broadcastActionAnnouncement(room, {
          cardType: 'msh_shaifak', title: 'تخطي الدور!', actorName: skipped.name, actorAvatar: skipped.avatar,
          targetName: skipped.name, targetAvatar: skipped.avatar,
          desc: `تم تخطي دور ${skipped.name} بكارت مش شايفك!`, sound: 'impact', duration: 2200
        });
        nextIdx = nextTurnIndex(nextIdx, room.direction, n);
      }

      // Immunity lasts one full round: it blocks each opponent's turn
      // once, expiring as the last opponent's turn ends. (Extra turns of
      // the immune player and skipped turns do not consume it.)
      for (const pl of room.players) {
        if (pl.immune && pl !== curP) {
          pl.immuneOpponentTurnsLeft -= 1;
          if (pl.immuneOpponentTurnsLeft <= 0) {
            pl.immune = false;
            pl.immuneOpponentTurnsLeft = 0;
            this.pushLog(room, `انتهت مناعة ${pl.name} بعد راوند كامل.`);
          }
        }
      }
      // Kefaya expires when its target's turn ENDS, not when it begins:
      // a proactive kefaya played before their turn must still cap it.
      room.kefayaTargets.delete(room.currentIdx);
      room.currentIdx = nextIdx;
      const nextP = room.players[nextIdx];
      nextP.successCount = 0;

      if (nextP.mustDiscardKdab) {
        const spent = nextP.hand.filter(c => c.type === 'kdab' && c.spent);
        if (spent.length) {
          const spentIds = new Set(spent.map(c => c.id));
          nextP.hand = nextP.hand.filter(c => !spentIds.has(c.id));
          room.discardPile.push(...spent);
          room.lastPlayedCard = spent[spent.length - 1];
          this.pushLog(room, `سقط كارت الكداب من يد ${nextP.name} على الأرض!`);
        }
        nextP.mustDiscardKdab = false;
      }

      this.pushLog(room, `دور: ${nextP.name}`);
      if (this.checkGameOver(room)) { this.broadcastRoomState(room); return; }

      const hasNumbers = nextP.hand.some(c => c.type === 'number');
      const hasPlayableActions = nextP.hand.some(c => c.type !== 'number' && !['hat_enta', 'kdab'].includes(c.type));

      if (!hasNumbers && !hasPlayableActions) {
        if (room.deck.length > 0) {
          nextP.hand.push(room.deck.shift());
          this.pushLog(room, `${nextP.name} معندوش كروت لعب! سحب كارت تلقائياً وتمرّر الدور.`);
          this.applySetCheck(room, nextP);
          this.broadcastRoomState(room);
          this.scheduleActionTimeout(room, () => this.advanceTurn(room), 1800);
          return;
        }
        // Deck is empty and player cannot play: safely advance & avoid soft-lock!
        room.emptyDeckPassCount += 1;
        this.pushLog(room, `${nextP.name} معندوش كروت لعب والديك خلص — تمرير الدور.`);
        if (this.checkGameOver(room)) { this.broadcastRoomState(room); return; }
        this.broadcastRoomState(room);
        this.scheduleActionTimeout(room, () => this.advanceTurn(room), 900);
        return;
      }

      this.broadcastRoomState(room);
      this.startTurnTimer(room);
      if (nextP.isBot) this.scheduleBotTurn(room);
    } finally {
      room.isAdvancing = false;
    }
  }

  findPendingJokerChallenges(room) {
    const challenges = [];
    for (const jEntry of room.jokerUsers || []) {
      if (jEntry.busted || jEntry.resolvedChallenge) continue;
      for (let i = 0; i < room.players.length; i++) {
        const p = room.players[i];
        if (p.id !== jEntry.playerId && p.hand.some(c => c.type === 'number' && c.value === jEntry.value)) {
          challenges.push({ jokerEntry: jEntry, holder: p, holderIdx: i, orphanValue: jEntry.value });
          break;
        }
      }
    }
    return challenges;
  }

  checkGameOver(room) {
    if (room.status === 'gameover' || room.status === 'joker_showdown' || room.status === 'tiebreaker') return true;
    if (room.winTarget === 'first_to_3' && this.tiebreakerParticipants(room).some(p => getPlayerSetsScore(p) >= 3)) {
      const challenges = this.findPendingJokerChallenges(room);
      if (challenges.length > 0) { this.startJokerShowdown(room, challenges); return true; }
      this.finalizeGameOver(room);
      return true;
    }

    const remainingNumbers = this.tiebreakerParticipants(room).flatMap(p => p.hand.filter(c => c.type === 'number'));
    if (room.deck.length === 0) {
      const allOrphans = remainingNumbers.length > 0 && remainingNumbers.every(c => room.jokerUsers.some(j => j.value === c.value));
      const emptyPasses = room.emptyDeckPassCount >= this.tiebreakerParticipants(room).length;
      if (remainingNumbers.length === 0 || allOrphans || emptyPasses) {
        const challenges = this.findPendingJokerChallenges(room);
        if (challenges.length > 0) { this.startJokerShowdown(room, challenges); return true; }
        this.finalizeGameOver(room);
        return true;
      }
    }
    return false;
  }

  startJokerShowdown(room, challenges) {
    if (room.turnTimerInterval) { clearInterval(room.turnTimerInterval); room.turnTimerInterval = null; }
    room.status = 'joker_showdown';
    room.pendingJokerChallenges = challenges || this.findPendingJokerChallenges(room);
    if (!room.pendingJokerChallenges.length) { this.finalizeGameOver(room); return; }

    const active = room.pendingJokerChallenges.shift();
    room.activeJokerChallenge = active;
    const { holder, orphanValue } = active;
    this.pushLog(room, `مواجهة الجوكر الأخيرة! ${holder.name} معاه الكارت اليتيم [${numLabel(orphanValue)}].`);
    this.broadcastActionAnnouncement(room, {
      cardType: 'joker', title: 'مواجهة الجوكر الأخيرة!', actorName: holder.name, actorAvatar: holder.avatar,
      desc: `${holder.name} معاه كارت يتيم رقم [${numLabel(orphanValue)}] — يخمن مين استخدم الجوكر!`, sound: 'impact', duration: 4000
    });
    this.broadcastRoomState(room);

    if (!holder.isBot) {
      // Human holder AFK must not freeze the table forever in joker_showdown.
      if (room.jokerTimer) clearTimeout(room.jokerTimer);
      room.jokerTimer = setTimeout(() => {
        room.jokerTimer = null;
        if (room.status === 'joker_showdown' && room.activeJokerChallenge === active) {
          this.pushLog(room, `انتهى وقت تخمين الجوكر عند ${holder.name}.`);
          this.resolveJokerChallenge(room, null);
        }
      }, 30000);
    }
    if (holder.isBot) {
      this.scheduleManaged(room, () => {
        if (room.status !== 'joker_showdown' || room.activeJokerChallenge !== active) return;
        const others = room.players.filter(p => p.id !== holder.id);
        if (!others.length) return this.resolveJokerChallenge(room, null);
        // Fair guess only: uniform random among the other players.
        // (No hidden-information bias toward the real joker user.)
        const picked = others[crypto.randomInt(0, others.length)].id;
        this.resolveJokerChallenge(room, picked);
      }, 2800);
    }
  }

  resolveJokerChallenge(room, targetPlayerId) {
    if (!room.activeJokerChallenge) return;
    if (room.jokerTimer) { clearTimeout(room.jokerTimer); room.jokerTimer = null; }
    const { holder, orphanValue, jokerEntry } = room.activeJokerChallenge;
    const actualId = jokerEntry.playerId;
    const lbl = numLabel(orphanValue);
    jokerEntry.resolvedChallenge = true;

    if (!targetPlayerId) {
      this.pushLog(room, `${holder.name} تخطى تخمين الجوكر رقم [${lbl}].`);
      this.emitToRoom(room.code, 'joker_showdown_result', { success: false, skipped: true, challengerName: holder.name, valLabel: lbl });
    } else if (targetPlayerId === actualId) {
      const actualP = room.players.find(p => p.id === actualId);
      jokerEntry.busted = true;
      jokerEntry.bustedBy = holder.name;
      if (actualP) {
        const sIdx = actualP.sets.indexOf(orphanValue);
        if (sIdx !== -1) actualP.sets.splice(sIdx, 1);
      }
      holder.sets.push(orphanValue);
      this.pushLog(room, `قفشة الجوكر! ${holder.name} كشف ${actualP?.name || ''} وخد اللِمّة [${lbl}]!`);
      this.emitToRoom(room.code, 'joker_showdown_result', { success: true, challengerName: holder.name, accusedName: actualP?.name || '', valLabel: lbl });
    } else {
      const accusedP = room.players.find(p => p.id === targetPlayerId);
      const actualP = room.players.find(p => p.id === actualId);
      let penaltyGiven = false;
      if (holder.sets.length > 0 && actualP) {
        actualP.sets.push(holder.sets.pop());
        penaltyGiven = true;
      }
      this.pushLog(room, `تخمين غلط من ${holder.name}! صاحب الجوكر الحقيقي ${actualP?.name || ''}.`);
      this.emitToRoom(room.code, 'joker_showdown_result', {
        success: false, challengerName: holder.name, accusedName: accusedP?.name || '',
        actualName: actualP?.name || '', penaltyGiven, valLabel: lbl
      });
    }

    room.activeJokerChallenge = null;
    this.broadcastRoomState(room);
    this.scheduleActionTimeout(room, () => {
      if (room.pendingJokerChallenges.length > 0) this.startJokerShowdown(room, room.pendingJokerChallenges);
      else this.finalizeGameOver(room);
    }, 3500);
  }

  finalizeGameOver(room) {
    if (room.status === 'gameover' || room.status === 'tiebreaker') return true;
    this.clearRoomTimers(room);

    const contenders = this.tiebreakerParticipants(room);
    const maxScore = Math.max(...contenders.map(p => getPlayerSetsScore(p)));
    const winners = contenders.filter(p => getPlayerSetsScore(p) === maxScore);

    // Official rule: a tie for first place is settled by another round
    // between the tied players only, repeated until one leader remains.
    // No extra entry fee, and rewards are paid once at the very end.
    if (winners.length > 1) {
      room.status = 'tiebreaker';
      room.tiebreakerIds = winners.map(w => w.id);
      room.tiebreakerRound = (room.tiebreakerRound || 0) + 1;
      room.winner = null;
      room.winnerIds = [];
      room.winnerPrize = null;
      const names = winners.map(w => `${w.name} (${getPlayerSetsScore(w)} لِمّة)`).join(' و ');
      this.pushLog(room, `تعادل في الصدارة بين ${names}! جولة حسم ${room.tiebreakerRound} بين المتعادلين تبدأ بعد ثواني، من غير رسوم إضافية.`);
      room.lastEvent = { type: 'tiebreaker', tiebreakerRound: room.tiebreakerRound, tiebreakerIds: room.tiebreakerIds };
      this.broadcastRoomState(room);
      room.tiebreakerTimer = setTimeout(() => {
        room.tiebreakerTimer = null;
        if (this.rooms.has(room.code) && room.status === 'tiebreaker') this.startTiebreakerRound(room);
      }, 8000);
      return true;
    }

    room.status = 'gameover';
    room.winnerIds = winners.map(w => w.id);
    room.winner = winners.map(w => `${w.name} (${getPlayerSetsScore(w)} لِمّة)`).join(' و ');

    const tierCfg = catalog.getTierConfig(room.tier);
    // A table with (original) bots was free to enter and pays training
    // rewards only. A disconnected human seat taken over by a bot keeps
    // its userId and does not downgrade the table.
    const effectiveTraining = room.isBotTraining || this.hasOriginalBots(room);
    // Winner's coins come only from fees actually collected (pool - rake);
    // losers get 0 coins. Tiebreaker rounds charge no extra fee and the
    // pool collected at match start is paid once, here.
    const prizeCoins = effectiveTraining ? 0 : (room.prizePoolCoins || 0);
    room.winnerPrize = effectiveTraining
      ? { coins: 0, gems: 0, exp: catalog.EXP_REWARDS.botTraining, tier: 'training' }
      : { coins: prizeCoins, gems: tierCfg.winGems, exp: tierCfg.expWin, tier: room.tier };

    this.pushLog(room, `انتهت الجولة! الفائز: ${room.winner}`);
    room.lastEvent = { type: 'gameover', winner: room.winner, winnerIds: room.winnerIds };

    // Persist rewards, stats, EXP & daily quest progress strictly on the server!
    Promise.all(room.players.map(async (p) => {
      // Original bots have no userId; a disconnected human seat played by
      // a bot still owns its result (and prize) on its account.
      if (!p.userId) return;
      const isWinner = room.winnerIds.includes(p.id);
      try {
        const result = await this.db.recordMatchResult(p.userId, {
          tier: room.tier,
          isWinner,
          setsWon: p.sets.length,
          kdabBluffs: p.kdabBluffs || 0,
          isBotTraining: effectiveTraining,
          prizeCoins: isWinner ? prizeCoins : 0,
          roomCode: room.code
        });
        if (result?.user) {
          p.exp = result.user.exp;
          p.level = result.user.level;
          this.onUserUpdated(p.userId, result.user);
          this.emitToPlayer(p.id, 'match_rewards', {
            isWinner,
            coins: result.deltaCoins,
            gems: result.deltaGems,
            exp: result.deltaExp,
            baseExp: result.baseExp,
            accessoryBonusPct: result.accessoryBonusPct || 0,
            accessoryBonusExp: result.accessoryBonusExp || 0,
            levelUpRewards: result.levelUpRewards || [],
            level: result.user.level,
            isBotTraining: effectiveTraining
          });
        }
      } catch (err) {
        console.error('Error recording match result:', err.message);
      }
    })).catch(() => {});

    this.db.logMatchHistory({
      roomCode: room.code,
      tier: room.tier,
      winnerIds: room.winnerIds,
      playerCount: room.players.length,
      isBotTraining: room.isBotTraining
    }).catch(() => {});

    this.broadcastRoomState(room);
    return true;
  }

  scheduleBotTurn(room, delayOverride) {
    if (room.botTimer) { clearTimeout(room.botTimer); room.botTimer = null; }
    const botIdx = room.currentIdx;
    const bot = room.players[botIdx];
    if (!bot || !bot.isBot || room.status !== 'playing') return;

    const baseDelay = room.turnSpeed === 'fast' ? 1800 : room.turnSpeed === 'relaxed' ? 3500 : 2500;
    const delayMs = delayOverride || (baseDelay + crypto.randomInt(0, 600));

    room.botTimer = setTimeout(() => {
      room.botTimer = null;
      if (!this.rooms.has(room.code) || room.currentIdx !== botIdx || room.status !== 'playing') return;
      if (room.actionTimeout || room.hatEntaTimer || room.liarTimer || room.bosBosaTimer) {
        this.scheduleBotTurn(room, 1200);
        return;
      }

      const actions = bot.hand.filter(c => c.type !== 'number' && !['hat_enta', 'kdab', 'joker', 'herbaiya'].includes(c.type));
      // If a bot action is rejected (e.g. bos-bosa without a target) the bot
      // must never stall the table: draw/pass and advance instead.
      const botPlay = (card, opts) => {
        const res = this.handlePlayAction(room, bot, card, opts);
        if (res && res.ok === false) {
          if (room.deck.length > 0) { bot.hand.push(room.deck.shift()); this.applySetCheck(room, bot); }
          else room.emptyDeckPassCount += 1;
          if (!this.checkGameOver(room)) this.advanceTurn(room);
        }
        return res;
      };
      const nums = bot.hand.filter(c => c.type === 'number');

      const leader = room.players
        .map((p, idx) => ({ p, idx }))
        .filter(t => t.idx !== botIdx && !t.p.immune && t.p.hand.length > 0)
        .sort((a, b) => getPlayerSetsScore(b.p) - getPlayerSetsScore(a.p))[0];

      if (leader && getPlayerSetsScore(leader.p) >= (room.winTarget === 'first_to_3' ? 2 : 3)) {
        const stop = actions.find(c => ['msh_shaifak', 'kefaya_3leik', 'sayad'].includes(c.type));
        if (stop) { botPlay(stop, { targetIdx: leader.idx }); return; }
      }

      const selfAction = actions.find(c => ['el3ab_tani', 'mana3a', 'magnatees'].includes(c.type));
      if (selfAction && Math.random() < 0.55) {
        if (selfAction.type === 'magnatees' && nums.length > 0) {
          const freq = {}; nums.forEach(c => freq[c.value] = (freq[c.value] || 0) + 1);
          const bestVal = Number(Object.entries(freq).sort((a, b) => b[1] - a[1])[0][0]);
          botPlay(selfAction, { value: bestVal });
          return;
        }
        if (selfAction.type !== 'magnatees') {
          botPlay(selfAction);
          return;
        }
      }

      if (nums.length > 0) {
        const myNums = new Set(nums.map(c => c.value));
        const known = bot.botMemory?.knownPlayerCards || {};
        for (const [pId, numSet] of Object.entries(known)) {
          const oppIdx = room.players.findIndex(p => p.id === pId);
          if (oppIdx !== -1 && oppIdx !== botIdx && !room.players[oppIdx].immune && room.players[oppIdx].hand.length > 0) {
            for (const val of numSet) {
              if (myNums.has(val)) { this.handleAsk(room, botIdx, oppIdx, val); return; }
            }
          }
        }
        const freq = {}; nums.forEach(c => freq[c.value] = (freq[c.value] || 0) + 1);
        const chosenNum = Number(Object.entries(freq).sort((a, b) => b[1] - a[1])[0][0]);
        const targets = room.players.map((p, idx) => ({ p, idx })).filter(t => t.idx !== botIdx && !t.p.immune && t.p.hand.length > 0);
        if (targets.length > 0) {
          targets.sort((a, b) => b.p.hand.length - a.p.hand.length);
          this.handleAsk(room, botIdx, targets[0].idx, chosenNum);
          return;
        }
      }

      const safeAction = actions.find(c => !['special', 'magnatees'].includes(c.type));
      if (safeAction) {
        const opts = {};
        if (['bos_bosa', 'sayad', 'msh_shaifak', 'kefaya_3leik', 'badl_edain'].includes(safeAction.type)) {
          const cands = room.players.map((p, idx) => ({ p, idx }))
            .filter(t => t.idx !== botIdx && !t.p.immune && t.p.hand.length > 0)
            .sort((a, b) => b.p.hand.length - a.p.hand.length);
          if (!cands.length && safeAction.type === 'bos_bosa') {
            // Nobody to peek at: fall through to draw/pass below.
          } else {
            if (cands.length) opts.targetIdx = cands[0].idx;
            botPlay(safeAction, opts); return;
          }
        } else { botPlay(safeAction, opts); return; }
      }

      if (room.deck.length > 0) {
        bot.hand.push(room.deck.shift());
        this.applySetCheck(room, bot);
      } else {
        room.emptyDeckPassCount += 1;
      }
      this.advanceTurn(room);
    }, delayMs);
  }

  hasPendingPrompt(room) {
    return Boolean(room && room.players.some(p => p.pendingHatEntaPrompt || p.pendingLiarPrompt || p.pendingBosBosa));
  }

  // Post-CATCH / immunity / turn-transition window: no new ask/action/joker
  // may start until the scheduled transition fires.
  isTransitionLocked(room) {
    return Boolean(room && room.actionTimeout);
  }

  // Rebind a registered player's seat to a fresh socket after a disconnect /
  // new login, preserving hand, sets, turn position and any pending prompt.
  // Move a seat to a new socket id and rewrite EVERY stored reference to the
  // old id, so tiebreaker membership, joker ownership/challenges, winner
  // ids and bot memory survive a reconnect intact.
  rebindSeat(room, seat, newSocketId) {
    const oldId = seat.id;
    if (seat.disconnectTimer) { clearTimeout(seat.disconnectTimer); seat.disconnectTimer = null; }
    seat.id = newSocketId;
    seat.connected = true;
    if (seat.isBot) { seat.isBot = false; seat.name = seat.name.replace(/ \(بوت\)$/, ''); }
    if (seat.isHost) room.hostId = newSocketId;
    if (oldId !== newSocketId) {
      if (Array.isArray(room.tiebreakerIds)) room.tiebreakerIds = room.tiebreakerIds.map(id => id === oldId ? newSocketId : id);
      if (Array.isArray(room.winnerIds)) room.winnerIds = room.winnerIds.map(id => id === oldId ? newSocketId : id);
      if (Array.isArray(room.rematchReadyIds)) room.rematchReadyIds = room.rematchReadyIds.map(id => id === oldId ? newSocketId : id);
      for (const j of room.jokerUsers || []) if (j.playerId === oldId) j.playerId = newSocketId;
      for (const p of room.players) {
        const mem = p.botMemory?.knownPlayerCards;
        if (mem && mem[oldId]) { mem[newSocketId] = mem[oldId]; delete mem[oldId]; }
      }
    }
    return seat;
  }

  rebindUserSeat(userId, newSocketId) {
    const rebound = [];
    for (const room of this.rooms.values()) {
      const seat = room.players.find(p => p.userId === userId && p.id !== newSocketId);
      if (!seat) continue;
      this.rebindSeat(room, seat, newSocketId);
      rebound.push({ room, seat });
    }
    return rebound;
  }

  handleAsk(room, askerIdx, targetIdx, requestedNumber) {
    if (room.status !== 'playing') return { ok: false, error: 'الجولة غير نشطة' };
    if (this.hasPendingPrompt(room)) return { ok: false, error: 'استنى، فيه قرار معلّق على الطاولة لازم يخلص الأول!' };
    if (this.isTransitionLocked(room)) return { ok: false, error: 'استنى لحظة، الدور بيتنقل دلوقتي!' };
    if (!isValidPlayerIdx(room, askerIdx) || !isValidPlayerIdx(room, targetIdx) || askerIdx === targetIdx) {
      return { ok: false, error: 'هدف غير صالح' };
    }
    if (!isValidCardNumber(requestedNumber)) return { ok: false, error: 'رقم كارت غير صالح' };

    const asker = room.players[askerIdx];
    const target = room.players[targetIdx];
    if (!this.isTiebreakerParticipant(room, asker) || !this.isTiebreakerParticipant(room, target)) {
      return { ok: false, error: 'جولة الحسم بين المتعادلين بس' };
    }
    room.lastPlayedCard = { type: 'number', value: requestedNumber };

    if (target.immune) {
      this.pushLog(room, `${target.name} محمي بالمناعة! الطلب فشل.`);
      this.broadcastActionAnnouncement(room, {
        cardType: 'mana3a', title: 'صد بالمناعة!', actorName: asker.name, actorAvatar: asker.avatar,
        targetName: target.name, targetAvatar: target.avatar,
        desc: `${target.name} محمي بالدرع! طلب ${asker.name} فشل.`, sound: 'impact', duration: 2400
      });
      this.broadcastRoomState(room);
      this.scheduleActionTimeout(room, () => this.advanceTurn(room), 2200);
      return { ok: true };
    }

    const hatCard = target.hand.find(c => c.type === 'hat_enta');
    if (hatCard || target.hatShield) {
      if (target.isBot) {
        if (Math.random() < 0.5) {
          this.executeHatEntaCounter(room, targetIdx, askerIdx, requestedNumber);
          return { ok: true };
        }
      } else {
        const hatPrompt = { askerIdx, requestedNumber };
        target.pendingHatEntaPrompt = hatPrompt;
        this.emitToPlayer(target.id, 'hat_enta_counter_prompt', { askerName: asker.name, requestedNumber });
        this.pushLog(room, `${asker.name} طلب [${numLabel(requestedNumber)}] من ${target.name}.`);
        this.broadcastRoomState(room);
        if (room.hatEntaTimer) clearTimeout(room.hatEntaTimer);
        room.hatEntaTimer = setTimeout(() => {
          room.hatEntaTimer = null;
          if (target.pendingHatEntaPrompt === hatPrompt && room.status === 'playing') {
            target.pendingHatEntaPrompt = null;
            this.continueNormalAskAfterHatEnta(room, askerIdx, targetIdx, requestedNumber);
          }
        }, 5000);
        return { ok: true };
      }
    }

    this.continueNormalAskAfterHatEnta(room, askerIdx, targetIdx, requestedNumber);
    return { ok: true };
  }

  continueNormalAskAfterHatEnta(room, askerIdx, targetIdx, requestedNumber) {
    const asker = room.players[askerIdx];
    const target = room.players[targetIdx];
    if (!asker || !target || room.status !== 'playing') return;

    const matching = target.hand.filter(c => c.type === 'number' && c.value === requestedNumber);
    if (matching.length > 0) {
      const kdabCard = target.hand.find(c => c.type === 'kdab' && !c.spent);
      if (kdabCard || target.kdabShield) {
        if (target.isBot) {
          if (Math.random() < 0.6) { this.executeLiarLie(room, askerIdx, targetIdx, requestedNumber); return; }
        } else {
          if (target.pendingLiarPrompt) return;
          const liarPrompt = { askerIdx, requestedNumber, count: matching.length };
          target.pendingLiarPrompt = liarPrompt;
          this.emitToPlayer(target.id, 'liar_decision_prompt', { askerName: asker.name, requestedNumber, count: matching.length });
          this.broadcastRoomState(room);
          if (room.liarTimer) clearTimeout(room.liarTimer);
          room.liarTimer = setTimeout(() => {
            room.liarTimer = null;
            if (target.pendingLiarPrompt === liarPrompt && room.status === 'playing') {
              target.pendingLiarPrompt = null;
              this.executeTruthfulTransfer(room, askerIdx, targetIdx, requestedNumber);
            }
          }, 10000);
          return;
        }
      }
      this.executeTruthfulTransfer(room, askerIdx, targetIdx, requestedNumber);
    } else {
      this.executeCatchDraw(room, askerIdx, targetIdx, requestedNumber);
    }
  }

  _emitCardTransfer(room, fromIdx, toIdx, cardValue, count = 1) {
    const fromP = room.players[fromIdx];
    const toP = room.players[toIdx];
    this.emitToRoom(room.code, 'card_transfer_anim', {
      fromIdx,
      toIdx,
      fromPlayerId: fromP?.id || null,
      toPlayerId: toP?.id || null,
      fromName: fromP?.name || '',
      toName: toP?.name || '',
      cardValue: cardValue ?? null,
      count
    });
  }

  executeTruthfulTransfer(room, askerIdx, targetIdx, requestedNumber) {
    const asker = room.players[askerIdx];
    const target = room.players[targetIdx];
    const matching = target.hand.filter(c => c.type === 'number' && c.value === requestedNumber);
    if (!matching.length) return this.executeCatchDraw(room, askerIdx, targetIdx, requestedNumber);

    // Official rule: a successful ask takes ALL copies the target holds
    // of that number, and the asker continues asking.
    const matchIds = new Set(matching.map(c => c.id));
    target.hand = target.hand.filter(c => !matchIds.has(c.id));
    asker.hand.push(...matching);
    asker.successCount = (asker.successCount || 0) + 1;
    room.emptyDeckPassCount = 0;

    const lbl = numLabel(requestedNumber);
    this.pushLog(room, `${asker.name} طلب [${lbl}] من ${target.name} ونجح وخد ${matching.length} كارت!`);
    this._emitCardTransfer(room, targetIdx, askerIdx, requestedNumber, matching.length);
    this.emitToRoom(room.code, 'ask_showdown_anim', {
      askerIdx, targetIdx, askerName: asker.name, targetName: target.name,
      askerAvatar: asker.avatar, targetAvatar: target.avatar,
      askerId: asker.id, targetId: target.id, cardValue: requestedNumber, success: true, count: matching.length
    });
    this.updateBotMemoryOnSuccess(room, askerIdx, targetIdx, requestedNumber);
    this.applySetCheck(room, asker);

    if (room.kefayaTargets.has(askerIdx) && asker.successCount >= 1) {
      this.pushLog(room, `كفاية عليك! انتهى دور ${asker.name}.`);
      room.kefayaTargets.delete(askerIdx);
      this.advanceTurn(room);
      return;
    }
    if (this.checkGameOver(room)) { this.broadcastRoomState(room); return; }

    this.startTurnTimer(room);
    this.broadcastRoomState(room);
    if (asker.isBot) this.scheduleBotTurn(room);
  }

  executeHatEntaCounter(room, targetIdx, askerIdx, requestedNumber) {
    const target = room.players[targetIdx];
    const asker = room.players[askerIdx];
    if (!target || !asker) return;
    const hIdx = target.hand.findIndex(c => c.type === 'hat_enta');
    if (hIdx === -1 && !target.hatShield) return;

    if (room.hatEntaTimer) { clearTimeout(room.hatEntaTimer); room.hatEntaTimer = null; }
    target.pendingHatEntaPrompt = null;
    if (target.hatShield) {
      // Herbaya-copied hat-enta: one reversal, then the shield is gone.
      target.hatShield = false;
    } else {
      const [card] = target.hand.splice(hIdx, 1);
      room.discardPile.push(card);
      room.lastPlayedCard = card;
    }
    // Immunity protects from every action/ask except the magnet, including
    // a reversed hat-enta ask.
    const matching = asker.immune ? [] : asker.hand.filter(c => c.type === 'number' && c.value === requestedNumber);
    const gotCard = matching.length > 0;
    if (asker.immune) this.pushLog(room, `${asker.name} محمي بالمناعة! هات انت ما خدتش منه حاجة.`);
    if (gotCard) {
      room.emptyDeckPassCount = 0;
      const matchIds = new Set(matching.map(c => c.id));
      asker.hand = asker.hand.filter(c => !matchIds.has(c.id));
      target.hand.push(...matching);
      this._emitCardTransfer(room, askerIdx, targetIdx, requestedNumber, matching.length);
      this.updateBotMemoryOnSuccess(room, targetIdx, askerIdx, requestedNumber);
    } else if (!asker.immune) {
      this.updateBotMemoryOnCatch(room, askerIdx, requestedNumber);
    }

    this.pushLog(room, `هات انت! ${target.name} عكس الطلب على ${asker.name} والدور مكمل عادي!`);
    this.emitToRoom(room.code, 'ask_showdown_anim', {
      askerIdx: targetIdx, targetIdx: askerIdx, askerName: target.name, targetName: asker.name,
      askerAvatar: target.avatar, targetAvatar: asker.avatar,
      askerId: target.id, targetId: asker.id, cardValue: requestedNumber, success: gotCard, count: matching.length
    });

    // Turn continues normally with the asker (Mohamed's rule) — Hat Enta reverses the ask, it does not steal the turn.
    room.currentIdx = askerIdx;
    this.applySetCheck(room, target);
    if (this.checkGameOver(room)) { this.broadcastRoomState(room); return; }
    this.startTurnTimer(room);
    this.broadcastRoomState(room);
    if (asker.isBot) this.scheduleBotTurn(room);
  }

  executeLiarLie(room, askerIdx, targetIdx, requestedNumber) {
    const target = room.players[targetIdx];
    if (room.liarTimer) { clearTimeout(room.liarTimer); room.liarTimer = null; }
    target.pendingLiarPrompt = null;
    if (target.kdabShield) {
      // Herbaya-copied kdab: exactly one lie, then the shield is gone.
      target.kdabShield = false;
    } else {
      // Official rule: one lie per kdab card. The spent card can never
      // lie again and is thrown on the ground when its owner's turn comes.
      const kdabCard = target.hand.find(c => c.type === 'kdab' && !c.spent);
      if (kdabCard) kdabCard.spent = true;
      target.mustDiscardKdab = true;
    }
    target.kdabBluffs = (target.kdabBluffs || 0) + 1;
    this.pushLog(room, `${target.name} كذب مستخدماً كارت الكداب!`);
    this.executeCatchDraw(room, askerIdx, targetIdx, requestedNumber);
  }


  // Manual draw for a player with no numbers (incl. completely empty hand).
  // Must never soft-lock: a stale turn-transition timer must not block it,
  // because that timer was scheduled to advance this same turn.
  handleDrawCard(room, pIdx) {
    if (!room || room.status !== 'playing') return { ok: false, error: 'الجولة غير نشطة' };
    if (pIdx !== room.currentIdx) return { ok: false, error: 'مش دورك دلوقتي' };
    const player = room.players[pIdx];
    if (!player) return { ok: false, error: 'لاعب غير موجود' };
    if (player.hand.some(c => c.type === 'number')) {
      return { ok: false, error: 'ممنوع تسحب كارت ومعاك أرقام في إيدك!' };
    }
    if (this.hasPendingPrompt(room)) {
      return { ok: false, error: 'استنى، فيه قرار معلّق على الطاولة لازم يخلص الأول!' };
    }
    // Cancel any pending transition: drawing ends this turn itself, and
    // advanceTurn below schedules the next one. Without this, an empty-hand
    // player tapping the deck during the transition window was rejected
    // silently and the turn appeared stuck.
    if (room.actionTimeout) { clearTimeout(room.actionTimeout); room.actionTimeout = null; }
    if (room.deck.length > 0) {
      player.hand.push(room.deck.shift());
      this.pushLog(room, `${player.name} سحب كارت وانتهى دوره.`);
      this.applySetCheck(room, player);
    } else {
      room.emptyDeckPassCount += 1;
      this.pushLog(room, `الديك خلص — تمرير دور ${player.name}.`);
    }
    if (!this.checkGameOver(room)) this.advanceTurn(room);
    else this.broadcastRoomState(room);
    return { ok: true };
  }

  executeCatchDraw(room, askerIdx, targetIdx, requestedNumber) {
    const asker = room.players[askerIdx];
    const target = room.players[targetIdx];
    const lbl = numLabel(requestedNumber);

    this.pushLog(room, `CATCH! ${asker.name} طلب [${lbl}] من ${target.name} ومعندوش!`);
    this.emitToRoom(room.code, 'ask_showdown_anim', {
      askerIdx, targetIdx, askerName: asker.name, targetName: target.name,
      askerAvatar: asker.avatar, targetAvatar: target.avatar,
      askerId: asker.id, targetId: target.id, cardValue: requestedNumber, success: false, count: 0
    });
    this.updateBotMemoryOnCatch(room, targetIdx, requestedNumber);

    if (room.deck.length > 0) {
      const drawn = room.deck.shift();
      asker.hand.push(drawn);
      if (drawn.type === 'number' && drawn.value === requestedNumber) {
        room.emptyDeckPassCount = 0;
        this.pushLog(room, `${asker.name} سحب نفس الرقم المطلوب [${lbl}] من الديك — يكمل دوره!`);
        this.applySetCheck(room, asker);
        if (this.checkGameOver(room)) { this.broadcastRoomState(room); return; }
        this.broadcastRoomState(room);
        this.scheduleActionTimeout(room, () => { this.startTurnTimer(room); if (asker.isBot) this.scheduleBotTurn(room, 1600); }, 2200);
        return;
      }
      if (this.applySetCheck(room, asker)) {
        if (this.checkGameOver(room)) { this.broadcastRoomState(room); return; }
        this.broadcastRoomState(room);
        this.scheduleActionTimeout(room, () => { this.startTurnTimer(room); if (asker.isBot) this.scheduleBotTurn(room, 1600); }, 2200);
        return;
      }
      if (drawn.type === 'el3ab_tani') {
        asker.hand = asker.hand.filter(c => c.id !== drawn.id);
        room.discardPile.push(drawn);
        room.lastPlayedCard = drawn;
        this.pushLog(room, `${asker.name} سحب كارت العب تاني — دور إضافي!`);
        this.broadcastRoomState(room);
        this.scheduleActionTimeout(room, () => { this.startTurnTimer(room); if (asker.isBot) this.scheduleBotTurn(room, 1600); }, 2200);
        return;
      }
    } else {
      room.emptyDeckPassCount += 1;
    }

    if (this.checkGameOver(room)) { this.broadcastRoomState(room); return; }
    this.broadcastRoomState(room);
    this.scheduleActionTimeout(room, () => this.advanceTurn(room), 2400);
  }

  executeJokerSet(room, player, jokerCard, rawVal, { virtual = false } = {}) {
    if (this.isTransitionLocked(room)) return { ok: false, error: 'استنى لحظة، الدور بيتنقل دلوقتي!' };
    const val = Number(rawVal);
    if (!isValidCardNumber(val)) return { ok: false, error: 'رقم غير صالح' };
    const matching = player.hand.filter(c => c.type === 'number' && c.value === val);
    if (matching.length < 3) {
      return { ok: false, error: `لازم يكون معاك 3 كروت على الأقل من رقم [${numLabel(val)}] عشان تقفله بالجوكر!` };
    }
    const removeIds = new Set([...matching.slice(0, 3).map(c => c.id), jokerCard.id]);
    player.hand = player.hand.filter(c => !removeIds.has(c.id));
    player.sets.push(val);
    room.emptyDeckPassCount = 0;
    if (!virtual) room.discardPile.push(jokerCard);
    // Joker secrecy: do not surface the joker as lastPlayedCard, and keep the
    // public log/animation identical to a natural set.
    room.jokerUsers.push({
      playerId: player.id, playerName: player.name, playerAvatar: player.avatar, value: val, busted: false
    });
    this.pushLog(room, `${player.name} قفل لِمّة سرية كاملة!`);
    this.clearNumberFromBotMemory(room, val);
    this.emitToRoom(room.code, 'set_completed_anim', {
      pIdx: room.players.indexOf(player), pName: player.name, pAvatar: player.avatar, isJoker: false
    });
    const ended = this.checkGameOver(room);
    if (!ended && room.players[room.currentIdx]?.id === player.id) this.startTurnTimer(room);
    this.broadcastRoomState(room);
    return { ok: true };
  }

  validateActionRequirements(room, player, type, extraData = {}, requireExplicitTarget = false) {
    const pIdx = room.players.findIndex(p => p.id === player.id);
    if (type === 'magnatees') {
      const num = Number(extraData.value);
      if (!isValidCardNumber(num)) return { ok: false, error: 'اختر رقماً صالحاً من 0 إلى 12' };
      if (!player.hand.some(c => c.type === 'number' && c.value === num)) {
        return { ok: false, error: 'المغناطيس يتطلب أن يكون معك كارت من نفس الرقم في إيدك!' };
      }
    }
    if (type === 'special') {
      const tIdx = Number(extraData.targetIdx);
      if (!isValidPlayerIdx(room, tIdx) || tIdx === pIdx) return { ok: false, error: 'اختر لاعباً مستهدفاً صالحاً' };
      if (!isValidCardNumber(Number(extraData.value))) return { ok: false, error: 'اختر رقماً صالحاً من 0 إلى 12' };
    }
    if (type === 'bos_bosa') {
      const tIdx = Number(extraData.targetIdx);
      if (!isValidPlayerIdx(room, tIdx) || tIdx === pIdx) return { ok: false, error: 'اختر لاعباً مستهدفاً صالحاً' };
      if (!room.players[tIdx].hand.length) return { ok: false, error: 'هذا اللاعب لا يملك كروتاً' };
    }
    if (type === 'badl_edain') {
      if (extraData.swapTwoOthers) {
        const t1 = Number(extraData.target1Idx); const t2 = Number(extraData.target2Idx);
        if (!isValidPlayerIdx(room, t1) || !isValidPlayerIdx(room, t2) || t1 === t2 || t1 === pIdx || t2 === pIdx) {
          return { ok: false, error: 'اختر لاعبين مختلفين للتبديل بينهما' };
        }
      } else {
        const tIdx = extraData.targetIdx !== undefined ? Number(extraData.targetIdx) : -1;
        if (!isValidPlayerIdx(room, tIdx) || tIdx === pIdx) return { ok: false, error: 'اختر لاعباً مستهدفاً صالحاً' };
      }
    }
    if (type === 'joker') {
      const num = Number(extraData.value);
      if (!isValidCardNumber(num)) return { ok: false, error: 'اختر رقم اللِمّة اللي الجوكر هيكملها' };
      if (player.hand.filter(c => c.type === 'number' && c.value === num).length < 3) {
        return { ok: false, error: `لازم يكون معاك 3 كروت على الأقل من رقم [${numLabel(num)}] عشان تقفله بالجوكر!` };
      }
    }
    if (type === 'hat_enta' && player.hatShield) return { ok: false, error: 'معاك هات انت جاهزة أصلاً من الحرباية!' };
    if (type === 'kdab' && player.kdabShield) return { ok: false, error: 'معاك كداب جاهز أصلاً من الحرباية!' };
    if (requireExplicitTarget && ['sayad', 'msh_shaifak', 'kefaya_3leik'].includes(type)) {
      const tIdx = Number(extraData.targetIdx);
      if (!isValidPlayerIdx(room, tIdx) || tIdx === pIdx) return { ok: false, error: 'اختر لاعباً مستهدفاً صالحاً' };
    }
    return { ok: true };
  }

  handlePlayAction(room, player, card, extraData = {}, isChameleonSub = false) {
    if (room.status !== 'playing') return { ok: false, error: 'الجولة غير نشطة' };
    if (!isChameleonSub && this.hasPendingPrompt(room)) return { ok: false, error: 'استنى، فيه قرار معلّق على الطاولة لازم يخلص الأول!' };
    if (!isChameleonSub && this.isTransitionLocked(room)) return { ok: false, error: 'استنى لحظة، الدور بيتنقل دلوقتي!' };
    const pIdx = room.players.findIndex(p => p.id === player.id);
    if (pIdx === -1) return { ok: false, error: 'لاعب غير موجود' };
    if (!this.isTiebreakerParticipant(room, player)) return { ok: false, error: 'جولة الحسم بين المتعادلين بس' };
    for (const key of ['targetIdx', 'target1Idx', 'target2Idx']) {
      if (extraData[key] !== undefined && isValidPlayerIdx(room, Number(extraData[key]))
          && !this.isTiebreakerParticipant(room, room.players[Number(extraData[key])])) {
        return { ok: false, error: 'جولة الحسم بين المتعادلين بس' };
      }
    }

    // Validate before mutating hand/discard!
    if ((card.type === 'kdab' || card.type === 'hat_enta') && !isChameleonSub) {
      return { ok: false, error: `كارت «${catalog.ACTION_CARDS_META[card.type].name}» هو كارت رد فعل دفاعي تلقائي عند تعرضك للطلب!` };
    }
    if (card.type === 'joker' && !isChameleonSub) {
      return this.executeJokerSet(room, player, card, extraData.value);
    }
    if (card.type === 'herbaiya') {
      if (isChameleonSub) return { ok: false, error: 'لا يمكن للحرباية تقليد نفسها' };
      const validDiscard = room.discardPile.filter(c => c.type !== 'number' && c.type !== 'herbaiya' && catalog.ACTION_CARDS_META[c.type]);
      let copiedType = extraData.copiedAction || (validDiscard.length ? validDiscard[validDiscard.length - 1].type : null);
      if (!isValidHerbaiyaTarget(room, copiedType)) {
        return { ok: false, error: 'اختر كارت أكشن موجود فعلاً على الأرض (ما عدا الحرباية).' };
      }
      // Official rule: herbaiya copies ANY action card actually on the
      // ground, including hat-enta / kdab (armed as one-use reaction
      // shields) and joker (completes a set of 3 + copied joker).
      // Validate the copied action's target/number BEFORE eating the herbaiya,
      // so a missing choice never consumes the card and then fails.
      const copyCheck = this.validateActionRequirements(room, player, copiedType, extraData, true);
      if (!copyCheck.ok) return copyCheck;
      player.hand = player.hand.filter(c => c.id !== card.id);
      room.discardPile.push(card);
      room.lastPlayedCard = card;
      this.pushLog(room, `${player.name} استخدم الحرباية لتقليد [${catalog.ACTION_CARDS_META[copiedType].name}]!`);
      return this.handlePlayAction(room, player, { type: copiedType, id: card.id }, extraData, true);
    }
    if (card.type === 'magnatees') {
      const num = Number(extraData.value);
      if (!isValidCardNumber(num)) return { ok: false, error: 'اختر رقماً صالحاً من 0 إلى 12' };
      if (!player.hand.some(c => c.type === 'number' && c.value === num)) {
        return { ok: false, error: 'المغناطيس يتطلب أن يكون معك كارت من نفس الرقم في إيدك!' };
      }
    }
    if (card.type === 'special') {
      const tIdx = Number(extraData.targetIdx);
      const val = Number(extraData.value);
      if (!isValidPlayerIdx(room, tIdx) || tIdx === pIdx) return { ok: false, error: 'اختر لاعباً مستهدفاً صالحاً' };
      if (!isValidCardNumber(val)) return { ok: false, error: 'اختر رقماً صالحاً من 0 إلى 12' };
    }
    if (card.type === 'bos_bosa') {
      let tIdx = Number(extraData.targetIdx);
      if ((!isValidPlayerIdx(room, tIdx) || tIdx === pIdx) && player.isBot) {
        // Bots peek at the biggest non-immune hand instead of stalling.
        const cands = room.players.map((p, idx) => ({ p, idx }))
          .filter(t => t.idx !== pIdx && !t.p.immune && t.p.hand.length > 0)
          .sort((a, b) => b.p.hand.length - a.p.hand.length);
        if (cands.length) { tIdx = cands[0].idx; extraData = { ...extraData, targetIdx: tIdx }; }
      }
      if (!isValidPlayerIdx(room, tIdx) || tIdx === pIdx) {
        return { ok: false, error: 'اختر لاعباً مستهدفاً صالحاً' };
      }
      const target = room.players[tIdx];
      if (!target.hand.length) return { ok: false, error: 'هذا اللاعب لا يملك كروتاً' };
      if (target.immune) {
        player.hand = player.hand.filter(c => c.id !== card.id);
        room.discardPile.push(card);
        this.pushLog(room, `${target.name} محمي بالمناعة! فشل كارت بص بصة.`);
        this.broadcastRoomState(room);
        return { ok: true };
      }
    }
    if (card.type === 'badl_edain') {
      if (extraData.swapTwoOthers) {
        const t1 = Number(extraData.target1Idx);
        const t2 = Number(extraData.target2Idx);
        if (!isValidPlayerIdx(room, t1) || !isValidPlayerIdx(room, t2) || t1 === t2) {
          return { ok: false, error: 'اختر لاعبين مختلفين للتبديل بينهما' };
        }
      } else {
        const tIdx = extraData.targetIdx !== undefined ? Number(extraData.targetIdx) : room.players.findIndex((p, i) => i !== pIdx && !p.immune);
        if (!isValidPlayerIdx(room, tIdx) || tIdx === pIdx) return { ok: false, error: 'اختر لاعباً مستهدفاً صالحاً' };
      }
    }

    // Consume card once validated
    if (!isChameleonSub) {
      player.hand = player.hand.filter(c => c.id !== card.id);
      room.discardPile.push(card);
      room.lastPlayedCard = card;
      this.pushLog(room, `${player.name} لعب [${catalog.ACTION_CARDS_META[card.type]?.name || card.type}]`);
    }

    switch (card.type) {
      case 'hat_enta': {
        player.hatShield = true;
        this.broadcastActionAnnouncement(room, {
          cardType: 'hat_enta', title: 'هات انت جاهزة!', actorName: player.name, actorAvatar: player.avatar,
          desc: `${player.name} جهّز هات انت بالحرباية — أول طلب عليه هيتعكس!`, sound: 'impact', duration: 2200
        });
        this.startTurnTimer(room);
        this.broadcastRoomState(room);
        if (player.isBot) this.scheduleBotTurn(room);
        return { ok: true };
      }
      case 'kdab': {
        player.kdabShield = true;
        this.broadcastActionAnnouncement(room, {
          cardType: 'kdab', title: 'كداب جاهز!', actorName: player.name, actorAvatar: player.avatar,
          desc: `${player.name} جهّز كداب بالحرباية — يقدر يكذب مرة واحدة!`, sound: 'impact', duration: 2200
        });
        this.startTurnTimer(room);
        this.broadcastRoomState(room);
        if (player.isBot) this.scheduleBotTurn(room);
        return { ok: true };
      }
      case 'joker': {
        return this.executeJokerSet(room, player, { type: 'joker', id: card.id }, extraData.value, { virtual: true });
      }
      case 'el3ab_tani': {
        player.extraTurns = (player.extraTurns || 0) + 1;
        this.broadcastActionAnnouncement(room, {
          cardType: 'el3ab_tani', title: 'العب تاني!', actorName: player.name, actorAvatar: player.avatar,
          desc: `${player.name} كسب دوراً إضافياً!`, sound: 'impact', duration: 2200
        });
        this.startTurnTimer(room);
        this.broadcastRoomState(room);
        if (player.isBot) this.scheduleBotTurn(room);
        return { ok: true };
      }
      case 'mana3a': {
        player.immune = true;
        player.immuneOpponentTurnsLeft = Math.max(1, this.tiebreakerParticipants(room).length - 1);
        this.broadcastActionAnnouncement(room, {
          cardType: 'mana3a', title: 'مناعة!', actorName: player.name, actorAvatar: player.avatar,
          desc: `${player.name} محمي راوند كامل (إلا المغناطيس)!`, sound: 'impact', duration: 2200
        });
        if (pIdx === room.currentIdx) this.startTurnTimer(room);
        this.broadcastRoomState(room);
        if (player.isBot && pIdx === room.currentIdx) this.scheduleBotTurn(room);
        return { ok: true };
      }
      case 'lef_w_erga3': {
        room.direction *= -1;
        this.broadcastActionAnnouncement(room, {
          cardType: 'lef_w_erga3', title: 'لف وارجع!', actorName: player.name, actorAvatar: player.avatar,
          desc: `تم عكس اتجاه اللعب!`, sound: 'impact', duration: 2000
        });
        if (pIdx === room.currentIdx) this.startTurnTimer(room);
        this.broadcastRoomState(room);
        if (player.isBot && pIdx === room.currentIdx) this.scheduleBotTurn(room);
        return { ok: true };
      }
      case 'msh_shaifak': {
        let tIdx = Number(extraData.targetIdx);
        if (!isValidPlayerIdx(room, tIdx) || tIdx === pIdx) tIdx = nextTurnIndex(pIdx, room.direction, room.players.length);
        const target = room.players[tIdx];
        if (target.immune) this.pushLog(room, `${target.name} محمي بالمناعة!`);
        else {
          target.skipNext = true;
          this.broadcastActionAnnouncement(room, {
            cardType: 'msh_shaifak', title: 'مش شايفك!', actorName: player.name, actorAvatar: player.avatar,
            targetName: target.name, targetAvatar: target.avatar,
            desc: `تم تخطي دور ${target.name} القادم!`, sound: 'impact', duration: 2200
          });
        }
        if (pIdx === room.currentIdx) this.startTurnTimer(room);
        this.broadcastRoomState(room);
        if (player.isBot && pIdx === room.currentIdx) this.scheduleBotTurn(room);
        return { ok: true };
      }
      case 'kefaya_3leik': {
        let tIdx = Number(extraData.targetIdx);
        if (!isValidPlayerIdx(room, tIdx) || tIdx === pIdx) tIdx = nextTurnIndex(pIdx, room.direction, room.players.length);
        const target = room.players[tIdx];
        if (target.immune) this.pushLog(room, `${target.name} محمي بالمناعة!`);
        else {
          room.kefayaTargets.add(tIdx);
          if (tIdx === room.currentIdx && target.successCount > 0) {
            this.pushLog(room, `كفاية عليك! انتهى دور ${target.name} فوراً.`);
            this.advanceTurn(room);
            return { ok: true };
          }
        }
        if (pIdx === room.currentIdx) this.startTurnTimer(room);
        this.broadcastRoomState(room);
        if (player.isBot && pIdx === room.currentIdx) this.scheduleBotTurn(room);
        return { ok: true };
      }
      case 'sayad': {
        let tIdx = Number(extraData.targetIdx);
        if (!isValidPlayerIdx(room, tIdx) || tIdx === pIdx) {
          const others = room.players.filter((p, i) => i !== pIdx && p.hand.length > 0 && !p.immune);
          if (others.length) tIdx = room.players.indexOf(others[crypto.randomInt(0, others.length)]);
        }
        const target = room.players[tIdx];
        if (target && target.hand.length > 0 && !target.immune) {
          const [stolen] = target.hand.splice(crypto.randomInt(0, target.hand.length), 1);
          player.hand.push(stolen);
          room.emptyDeckPassCount = 0;
          this._emitCardTransfer(room, tIdx, pIdx, null, 1);
          this.pushLog(room, `${player.name} اصطاد كارت عشوائي من ${target.name}!`);
          this.applySetCheck(room, player);
        }
        if (this.checkGameOver(room)) { this.broadcastRoomState(room); return { ok: true }; }
        this.startTurnTimer(room);
        this.broadcastRoomState(room);
        if (player.isBot) this.scheduleBotTurn(room);
        return { ok: true };
      }
      case 'od_le7afak': {
        const handCount = player.hand.length;
        let stolen = false;
        for (let i = 0; i < room.players.length; i++) {
          if (i === pIdx) continue;
          const victim = room.players[i];
          if (!this.isTiebreakerParticipant(room, victim)) continue;
          if (victim.immune) continue; // immunity blocks every action except magnet
          const sIdx = victim.sets.indexOf(handCount);
          if (sIdx !== -1) {
            victim.sets.splice(sIdx, 1);
            player.sets.push(handCount);
            room.emptyDeckPassCount = 0;
            stolen = true;
            this.pushLog(room, `قد لحافك! ${player.name} سرق لِمّة [${numLabel(handCount)}] من ${victim.name}!`);
            break;
          }
        }
        if (!stolen) this.pushLog(room, `قد لحافك: مفيش حد مجمع لِمّة رقم [${numLabel(handCount)}].`);
        if (this.checkGameOver(room)) { this.broadcastRoomState(room); return { ok: true }; }
        this.startTurnTimer(room);
        this.broadcastRoomState(room);
        if (player.isBot) this.scheduleBotTurn(room);
        return { ok: true };
      }
      case 'bos_bosa': {
        const tIdx = Number(extraData.targetIdx);
        const target = room.players[tIdx];
        if (!player.isBot) {
          // Real pick-a-card: server waits for client's chosen cardIndex!
          const bosPrompt = { targetIdx: tIdx, targetId: target.id, targetName: target.name };
          player.pendingBosBosa = bosPrompt;
          this.emitToPlayer(player.id, 'bos_bosa_choose', {
            targetName: target.name,
            handCount: target.hand.length
          });
          if (room.bosBosaTimer) clearTimeout(room.bosBosaTimer);
          room.bosBosaTimer = setTimeout(() => {
            room.bosBosaTimer = null;
            if (player.pendingBosBosa === bosPrompt) this.resolveBosBosaPick(room, player, 0);
          }, 12000);
        } else {
          // Bot peeks instantly and keeps its turn instead of stalling until the turn timer.
          this.pushLog(room, `${player.name} لعب بص بصة على ${target.name}!`);
          this.startTurnTimer(room);
          this.broadcastRoomState(room);
          this.scheduleBotTurn(room);
          return { ok: true };
        }
        this.broadcastRoomState(room);
        return { ok: true };
      }
      case 'badl_edain': {
        if (extraData.swapTwoOthers) {
          const p1 = room.players[Number(extraData.target1Idx)];
          const p2 = room.players[Number(extraData.target2Idx)];
          if (p1 && p2 && !p1.immune && !p2.immune && p1.hand.length && p2.hand.length) {
            const tmp = [...p1.hand]; p1.hand = [...p2.hand]; p2.hand = tmp;
            this.emitToRoom(room.code, 'hand_swap_animation', { p1Idx: Number(extraData.target1Idx), p2Idx: Number(extraData.target2Idx), p1Name: p1.name, p2Name: p2.name });
            this.applySetCheck(room, p1); this.applySetCheck(room, p2);
          }
        } else {
          const tIdx = extraData.targetIdx !== undefined ? Number(extraData.targetIdx) : room.players.findIndex((p, i) => i !== pIdx && !p.immune);
          const target = room.players[tIdx];
          if (target && !target.immune && target.hand.length && player.hand.length) {
            const tmp = [...player.hand]; player.hand = [...target.hand]; target.hand = tmp;
            this.emitToRoom(room.code, 'hand_swap_animation', { p1Idx: pIdx, p2Idx: tIdx, p1Name: player.name, p2Name: target.name });
            this.applySetCheck(room, player); this.applySetCheck(room, target);
          }
        }
        if (this.checkGameOver(room)) { this.broadcastRoomState(room); return { ok: true }; }
        this.startTurnTimer(room);
        this.broadcastRoomState(room);
        if (player.isBot) this.scheduleBotTurn(room);
        return { ok: true };
      }
      case 'magnatees': {
        const num = Number(extraData.value);
        let total = 0;
        for (let i = 0; i < room.players.length; i++) {
          if (i === pIdx) continue;
          const other = room.players[i];
          const matched = other.hand.filter(c => c.type === 'number' && c.value === num);
          if (matched.length) {
            const mIds = new Set(matched.map(c => c.id));
            other.hand = other.hand.filter(c => !mIds.has(c.id));
            player.hand.push(...matched);
            total += matched.length;
            this._emitCardTransfer(room, i, pIdx, num, matched.length);
          }
        }
        if (total > 0) {
          room.emptyDeckPassCount = 0;
          player.successCount = (player.successCount || 0) + 1;
          this.pushLog(room, `مغناطيس! ${player.name} جمع ${total} كارت [${numLabel(num)}]!`);
          this.applySetCheck(room, player);
          if (this.checkGameOver(room)) { this.broadcastRoomState(room); return { ok: true }; }
          // Kefaya caps a magnet success exactly like a successful ask.
          if (room.kefayaTargets.has(pIdx) && pIdx === room.currentIdx) {
            this.pushLog(room, `كفاية عليك! انتهى دور ${player.name}.`);
            room.kefayaTargets.delete(pIdx);
            this.broadcastRoomState(room);
            this.advanceTurn(room);
            return { ok: true };
          }
          this.startTurnTimer(room);
          this.broadcastRoomState(room);
          if (player.isBot) this.scheduleBotTurn(room);
        } else {
          this.pushLog(room, `مغناطيس خائب! محدش عنده [${numLabel(num)}]. CATCH!`);
          if (room.deck.length > 0) { player.hand.push(room.deck.shift()); this.applySetCheck(room, player); }
          else room.emptyDeckPassCount += 1;
          if (this.checkGameOver(room)) { this.broadcastRoomState(room); return { ok: true }; }
          this.advanceTurn(room);
        }
        return { ok: true };
      }
      case 'special': {
        return this.handleAsk(room, pIdx, Number(extraData.targetIdx), Number(extraData.value));
      }
      default:
        return { ok: false, error: 'كارت غير مدعوم' };
    }
  }

  resolveBosBosaPick(room, player, cardIndex) {
    if (!player?.pendingBosBosa) return null;
    if (room.bosBosaTimer) { clearTimeout(room.bosBosaTimer); room.bosBosaTimer = null; }
    const { targetIdx, targetId, targetName } = player.pendingBosBosa;
    player.pendingBosBosa = null;
    const target = room.players.find(p => p.id === targetId) || room.players[targetIdx];
    if (!target || !target.hand.length) {
      this.startTurnTimer(room);
      this.broadcastRoomState(room);
      return null;
    }
    const safeIdx = Math.max(0, Math.min(target.hand.length - 1, Math.floor(Number(cardIndex) || 0)));
    const revealedCard = target.hand[safeIdx];
    this.emitToPlayer(player.id, 'private_peek', {
      targetName,
      cardIndex: safeIdx,
      card: revealedCard
    });
    this.pushLog(room, `${player.name} بص بصة سرية على كارت #${safeIdx + 1} عند ${targetName}.`);
    this.startTurnTimer(room);
    this.broadcastRoomState(room);
    return revealedCard;
  }

  // --- MATCHMAKING (Consolidated per tier — honors preferred maxPlayers!) ---
  enqueueMatchmaking(entry) {
    this.removeFromMatchmaking(entry.socket.id);
    // One queue seat per account, even across sockets/devices.
    if (entry.user?.id) {
      this.matchmakingQueue = this.matchmakingQueue.filter(q => q.user?.id !== entry.user.id);
    }
    const wantedPlayers = Math.min(8, Math.max(4, Math.floor(Number(entry.wantedPlayers) || 4)));
    this.matchmakingQueue.push({
      ...entry,
      wantedPlayers,
      fillWithBots: Boolean(entry.fillWithBots),
      queuedAt: Date.now()
    });
    this._broadcastQueueStatus();
    if (!this.matchmakingInterval) {
      this.matchmakingInterval = setInterval(() => this.processMatchmakingQueue(), 1000);
    }
    this.processMatchmakingQueue();
  }

  removeFromMatchmaking(socketId) {
    const idx = this.matchmakingQueue.findIndex(q => q.socket.id === socketId);
    if (idx !== -1) this.matchmakingQueue.splice(idx, 1);
    this._broadcastQueueStatus();
  }

  _broadcastQueueStatus() {
    for (const q of this.matchmakingQueue) {
      const sameTier = this.matchmakingQueue.filter(x => x.tier === q.tier && x.wantedPlayers === q.wantedPlayers);
      q.socket.emit('matchmaking_status', {
        status: 'searching',
        position: sameTier.length,
        min: 4,
        total: q.wantedPlayers,
        estimatedSeconds: Math.max(1, 10 - Math.floor((Date.now() - q.queuedAt) / 1000))
      });
    }
  }

  processMatchmakingQueue() {
    for (let i = this.matchmakingQueue.length - 1; i >= 0; i--) {
      if (!this.matchmakingQueue[i].socket.connected) this.matchmakingQueue.splice(i, 1);
    }
    if (!this.matchmakingQueue.length) {
      if (this.matchmakingInterval) { clearInterval(this.matchmakingInterval); this.matchmakingInterval = null; }
      return;
    }

    const now = Date.now();
    for (const tierCfg of catalog.TABLE_TIERS) {
      for (const targetSize of [4, 5, 6, 7, 8]) {
      const q = this.matchmakingQueue.filter(x => x.tier === tierCfg.id && x.wantedPlayers === targetSize);
      if (!q.length) continue;
      // Start with bots only if every matched player opted in; otherwise wait for exact humans.
      const botFillOptIn = q.every(x => x.fillWithBots);
      if (q.length >= targetSize || (botFillOptIn && now - q[0].queuedAt >= 10000)) {
        const matched = q.slice(0, targetSize);
        for (const m of matched) {
          const idx = this.matchmakingQueue.findIndex(x => x.socket.id === m.socket.id);
          if (idx !== -1) this.matchmakingQueue.splice(idx, 1);
        }
        this.launchMatchmakingRoom(matched, targetSize);
      }
      }
    }
  }

  async launchMatchmakingRoom(matched, targetSize) {
    // Dedupe by account and socket: never two seats for the same player.
    const seenUsers = new Set(); const seenSockets = new Set();
    matched = matched.filter(m => {
      const uid = m.user?.id;
      if (seenSockets.has(m.socket.id) || (uid && seenUsers.has(uid))) return false;
      seenSockets.add(m.socket.id); if (uid) seenUsers.add(uid);
      return true;
    });
    if (!matched.length) return;
    const host = matched[0];
    const room = this.createRoom({
      hostSocketId: host.socket.id,
      user: host.user,
      tier: host.tier,
      maxPlayers: targetSize
    });
    room.isPublic = true;
    host.socket.join(room.code);
    host.socket.currentRoomCode = room.code;

    for (let i = 1; i < matched.length; i++) {
      const m = matched[i];
      m.socket.join(room.code);
      m.socket.currentRoomCode = room.code;
      room.players.push(this.makePlayer({ id: m.socket.id, user: m.user }));
    }

    // Fill remaining seats up to targetSize (minimum 4) with bots!
    const fillTo = Math.min(8, Math.max(4, targetSize));
    while (room.players.length < fillTo) this.addBotToRoom(room);

    const started = await this.startGameInstance(room);
    if (!started.ok) {
      this.rooms.delete(room.code);
      for (const m of matched) {
        m.socket.leave(room.code);
        m.socket.currentRoomCode = null;
        m.socket.emit('matchmaking_error', { message: started.error || 'تعذر بدء الطاولة' });
      }
      return;
    }

    for (const m of matched) {
      m.socket.emit('match_found', { code: room.code, playersCount: room.players.length, minPlayers: 4, maxPlayers: room.maxPlayers });
    }
  }

  findRoomBySocket(socket) {
    if (socket?.currentRoomCode && this.rooms.has(socket.currentRoomCode)) {
      return this.rooms.get(socket.currentRoomCode);
    }
    for (const room of this.rooms.values()) {
      if (room.players.some(p => p.id === socket.id)) {
        socket.currentRoomCode = room.code;
        return room;
      }
    }
    return null;
  }

  removeRoomsByUserId(userId, exceptSocketId = null, reasonText = 'فتح الحساب من جهاز آخر') {
    for (const [code, room] of Array.from(this.rooms.entries())) {
      const match = room.players.find(p => p.userId === userId && p.id !== exceptSocketId);
      if (!match) continue;
      if (match.disconnectTimer) { clearTimeout(match.disconnectTimer); match.disconnectTimer = null; }
      if (room.status === 'lobby') {
        room.players = room.players.filter(p => p.id !== match.id);
        this.pushLog(room, `غادر ${match.name} (${reasonText}).`);
        if (!room.players.length) {
          this.clearRoomTimers(room);
          this.rooms.delete(code);
          continue;
        }
        if (match.isHost) { room.players[0].isHost = true; room.hostId = room.players[0].id; }
      } else {
        match.isBot = true;
        match.connected = false;
        match.name = `${match.name} (بوت)`;
        this.pushLog(room, `استلم البوت مكان ${match.name} (${reasonText}).`);
      }
      this.broadcastRoomState(room);
    }
  }
}

module.exports = {
  GameEngine,
  buildDeck,
  shuffle,
  detectSets,
  detectJokerSets,
  getPlayerSetsScore,
  isValidHerbaiyaTarget,
  isValidCardNumber
};
