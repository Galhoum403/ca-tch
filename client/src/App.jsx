import React, { useEffect, useRef, useState, useCallback } from 'react';
import { io } from 'socket.io-client';
import { apiFetch, getServerBaseUrl, getToken, setToken, STORAGE_KEYS, formatNumber, getGuestId } from './lib/config';
import { soundFx } from './lib/audio';
import { VoiceChatManager } from './lib/voice';
import AvatarWithFrame from './components/AvatarWithFrame';
import PlayerProfileModal from './components/PlayerProfileModal';
import ConfirmPurchaseModal from './components/ConfirmPurchaseModal';
import AuthModal from './components/AuthModal';
import SettingsModal from './components/SettingsModal';
import RulesModal from './components/RulesModal';
import ShopTab from './components/ShopTab';
import CustomTab from './components/CustomTab';
import LobbyScreen from './components/LobbyScreen';
import GameTable from './components/GameTable';
import { CoinIcon, GemIcon } from './components/CurrencyIcon';

export default function App() {
  const [catalog, setCatalog] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [isGuest, setIsGuest] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authNotice, setAuthNotice] = useState('');

  const [activeTab, setActiveTab] = useState('home');
  const [shopInitialTab, setShopInitialTab] = useState('stickers'); // home | shop | custom | friends | leagues
  const [selectedTier, setSelectedTier] = useState('casual');
  const [wantedPlayers, setWantedPlayers] = useState(4);
  const [fillWithBots, setFillWithBots] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [showPrivateModal, setShowPrivateModal] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const [profileTarget, setProfileTarget] = useState(null);
  const [confirmBuy, setConfirmBuy] = useState(null);
  const [confirmRemoveFriendId, setConfirmRemoveFriendId] = useState(null);
  const [buyBusy, setBuyBusy] = useState(false);

  const [showWheel, setShowWheel] = useState(false);
  const [wheelBusy, setWheelBusy] = useState(false);
  const [wheelAngle, setWheelAngle] = useState(0);
  const [wheelReward, setWheelReward] = useState(null);
  const [wheelDragging, setWheelDragging] = useState(false);
  const [wheelSpinMs, setWheelSpinMs] = useState(3000);
  const wheelAngleRef = useRef(0);
  const wheelDragRef = useRef(null);
  const [showStreak, setShowStreak] = useState(false);
  const [streakInfo, setStreakInfo] = useState(null);

  const [friends, setFriends] = useState([]);
  const [friendRequests, setFriendRequests] = useState([]);
  const [friendInput, setFriendInput] = useState('');
  const [leaderboard, setLeaderboard] = useState([]);
  const [lbSort, setLbSort] = useState('wins');

  const [toast, setToast] = useState('');
  const toastTimerRef = useRef(null);
  const [muted, setMuted] = useState(() => {
    try { return localStorage.getItem(STORAGE_KEYS.MUTED) === '1'; } catch { return false; }
  });
  const [lang, setLang] = useState(() => {
    try { return localStorage.getItem(STORAGE_KEYS.LANG) || 'ar'; } catch { return 'ar'; }
  });

  // Realtime state
  const socketRef = useRef(null);
  const voiceRef = useRef(null);
  const roomStateRef = useRef(null);
  const catalogRef = useRef(null);
  const [connectionStatus, setConnectionStatus] = useState('connecting');
  const [ping, setPing] = useState(null);
  const [roomState, setRoomState] = useState(null);
  useEffect(() => { roomStateRef.current = roomState; }, [roomState]);
  const [isMatchmaking, setIsMatchmaking] = useState(false);
  const [mmInfo, setMmInfo] = useState({ position: 1, total: 4 });
  const [turnTimer, setTurnTimer] = useState(45);
  const [turnTimerTotal, setTurnTimerTotal] = useState(45);
  const [voiceActive, setVoiceActive] = useState(false);
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState('idle');
  // Locally muted players (chat/stickers/reactions hidden), by userId or name.
  const [mutedPlayers, setMutedPlayers] = useState(() => {
    try { return new Set(JSON.parse(localStorage.getItem('catch_muted_players') || '[]')); } catch { return new Set(); }
  });
  const mutedPlayersRef = useRef(mutedPlayers);
  useEffect(() => {
    mutedPlayersRef.current = mutedPlayers;
    try { localStorage.setItem('catch_muted_players', JSON.stringify(Array.from(mutedPlayers))); } catch {}
  }, [mutedPlayers]);
  const isPlayerMuted = (name, userId) => {
    const set = mutedPlayersRef.current;
    return Boolean((userId && set.has(`u:${userId}`)) || (name && set.has(`n:${name}`)));
  };
  function toggleMutePlayer(player) {
    const key = player?.userId ? `u:${player.userId}` : `n:${player?.name || ''}`;
    setMutedPlayers(prev => {
      const next = new Set(prev);
      if (next.has(key)) { next.delete(key); notify(`شلت كتم ${player?.name || 'اللاعب'}`); }
      else { next.add(key); notify(`كتمت شات وملصقات ${player?.name || 'اللاعب'} عندك بس`); }
      return next;
    });
  }
  const [bootError, setBootError] = useState('');
  const [speakingPlayers, setSpeakingPlayers] = useState({});
  const [speechBubbles, setSpeechBubbles] = useState({});
  const [activeMeme, setActiveMeme] = useState(null);
  const [askShowdown, setAskShowdown] = useState(null);
  const [liarPrompt, setLiarPrompt] = useState(null);
  const [hatEntaPrompt, setHatEntaPrompt] = useState(null);
  const [bosBosaChoose, setBosBosaChoose] = useState(null);
  const [peekData, setPeekData] = useState(null);
  const [matchRewards, setMatchRewards] = useState(null);
  const [pendingInvite, setPendingInvite] = useState(null);

  const notify = useCallback((msg) => {
    if (!msg) return;
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(''), 3800);
  }, []);

  useEffect(() => { soundFx.muted = muted; try { localStorage.setItem(STORAGE_KEYS.MUTED, muted ? '1' : '0'); } catch {} }, [muted]);
  useEffect(() => { try { localStorage.setItem(STORAGE_KEYS.LANG, lang); } catch {} }, [lang]);
  useEffect(() => { catalogRef.current = catalog; }, [catalog]);

  // Boot: Load canonical catalog + verify existing auth token
  useEffect(() => {
    let alive = true;
    async function boot() {
      try {
        const catRes = await apiFetch('/api/catalog', { token: '' });
        if (alive && catRes.ok && catRes.data.catalog) setCatalog(catRes.data.catalog);
        else if (alive) setBootError(catRes.data?.error || 'تعذر الاتصال، حاول تاني.');
      } catch { if (alive) setBootError('تعذر الاتصال، حاول تاني.'); }
      const tok = getToken();
      if (tok) {
        const meRes = await apiFetch('/api/me', { token: tok });
        if (alive && meRes.ok && meRes.data.user) {
          setCurrentUser(meRes.data.user);
          setIsGuest(false);
        } else if (alive && meRes.status === 401) {
          // Only a real 401 invalidates the stored token. A network blip or
          // a 5xx must never log the player out / wipe their session.
          setToken('');
          setCurrentUser(null);
          setShowAuthModal(true);
        } else if (alive) {
          setCurrentUser(null);
          setAuthNotice('مش قادرين نتحقق من جلستك دلوقتي (مشكلة اتصال) — جلستك محفوظة، حاول تاني بعد شوية.');
        }
      } else if (alive) {
        setShowAuthModal(true);
      }
      if (alive) setAuthReady(true);
    }
    boot();

    try {
      const code = new URLSearchParams(window.location.search).get('room');
      if (code) { setJoinCode(code.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6)); setShowPrivateModal(true); }
    } catch {}
    return () => { alive = false; };
  }, []);

  const refreshFriends = useCallback(async () => {
    if (!getToken()) return;
    const { ok, data } = await apiFetch('/api/friends');
    if (ok && data.success) {
      setFriends(data.friends || []);
      setFriendRequests(data.requests || []);
    } else if (data?.error) notify(data.error);
  }, [notify]);

  const refreshLeaderboard = useCallback(async (sort = lbSort) => {
    const { ok, data } = await apiFetch(`/api/leaderboard?sort=${sort}`);
    if (ok && data.success) setLeaderboard(data.list || []);
    else if (data?.error) notify(data.error);
  }, [lbSort, notify]);

  const refreshStreak = useCallback(async () => {
    if (!getToken()) return;
    const { ok, data } = await apiFetch('/api/streak');
    if (ok && data.success) setStreakInfo(data.info);
  }, []);

  // Connect Socket.IO once cleanly (uses refs -> ZERO stale closures!)
  useEffect(() => {
    const base = getServerBaseUrl();
    const socket = io(base, {
      transports: ['polling', 'websocket'],
      auth: { token: getToken() || undefined },
      reconnection: true,
      reconnectionDelay: 1000
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnectionStatus('connected');
      socket.emit('ping_check', Date.now());
      const tok = getToken();
      if (tok) socket.emit('set_user_session', { sessionToken: tok });
      // Reconnect to the room we were in before a disconnect / app restart.
      try {
        const savedCode = localStorage.getItem(STORAGE_KEYS.ROOM_CODE);
        if (savedCode) socket.emit('reconnect_room', { code: savedCode, guestId: getGuestId() });
      } catch {}
    });
    socket.on('disconnect', () => { setConnectionStatus('disconnected'); setPing(null); });
    socket.on('pong_check', (ts) => setPing(Math.max(1, Date.now() - ts)));
    socket.on('user_updated', (u) => { if (u) setCurrentUser(u); });

    socket.on('session_terminated', ({ message }) => {
      setToken('');
      setCurrentUser(null);
      setIsGuest(true);
      setRoomState(null);
      setIsMatchmaking(false);
      setAuthNotice(message || 'تم تسجيل الدخول من جهاز آخر — تم تسجيل خروجك تلقائياً.');
      setShowAuthModal(true);
      soundFx.play('impact');
    });

    socket.on('banned_notice', ({ message }) => {
      setToken('');
      setCurrentUser(null);
      setRoomState(null);
      setAuthNotice(message || 'تم حظر هذا الحساب.');
      setShowAuthModal(true);
    });

    socket.on('reconnect_success', ({ code }) => {
      try { if (code) localStorage.setItem(STORAGE_KEYS.ROOM_CODE, code); } catch {}
    });
    socket.on('reconnect_failed', () => {
      try { localStorage.removeItem(STORAGE_KEYS.ROOM_CODE); } catch {}
    });
    socket.on('room_state', (state) => {
      try { if (state?.code) localStorage.setItem(STORAGE_KEYS.ROOM_CODE, state.code); } catch {}
      setRoomState(state);
      setIsMatchmaking(false);
      if (state.status !== 'playing') {
        setLiarPrompt(null); setHatEntaPrompt(null); setBosBosaChoose(null);
      }
      if (state.status === 'playing') setMatchRewards(null);
    });

    socket.on('left_room_success', () => { try { localStorage.removeItem(STORAGE_KEYS.ROOM_CODE); } catch {} setRoomState(null); setMatchRewards(null); voiceRef.current?.stop(); setVoiceActive(false); });
    socket.on('matchmaking_status', ({ status, position, total }) => {
      if (status === 'searching') setMmInfo({ position: position || 1, total: total || 4 });
      if (status === 'cancelled') setIsMatchmaking(false);
    });
    socket.on('match_found', () => { setIsMatchmaking(false); soundFx.play('celebration'); });
    socket.on('matchmaking_error', ({ message }) => { setIsMatchmaking(false); notify(message); });
    socket.on('room_error', ({ message }) => notify(message));
    socket.on('error_message', (msg) => notify(msg));
    socket.on('table_fee_deducted', ({ fee, tableName }) => notify(`تم خصم ${fee} كاتشاية (${tableName})`));
    socket.on('match_rewards', (data) => { setMatchRewards(data); soundFx.play('celebration'); });
    socket.on('timer_tick', ({ remaining, total }) => { setTurnTimer(remaining); if (total) setTurnTimerTotal(total); });

    socket.on('ask_showdown_anim', (data) => {
      setAskShowdown(data);
      soundFx.play(data.success ? 'celebration' : 'catch_slam');
      setTimeout(() => setAskShowdown(prev => prev === data ? null : prev), 2200);
    });
    socket.on('action_announcement', (data) => { if (data?.title) notify(data.desc ? `${data.title} ${data.desc}` : data.title); if (data?.sound) soundFx.play(data.sound); });
    socket.on('reaction_received', (data) => {
      if (!data?.emoji || isPlayerMuted(data.playerName)) return;
      if (data.playerId) {
        setSpeechBubbles(prev => ({ ...prev, [data.playerId]: { text: '', emoji: data.emoji } }));
        setTimeout(() => setSpeechBubbles(prev => { const n = { ...prev }; delete n[data.playerId]; return n; }), 2600);
      } else notify(`${data.playerName || ''} ${data.emoji}`);
    });
    socket.on('set_completed_anim', (data) => { if (data?.pName) notify(`لمّة! ${data.pName} جمع لمّة`); soundFx.play('celebration'); });
    socket.on('liar_decision_prompt', (data) => { setLiarPrompt(data); soundFx.play('impact'); });
    socket.on('hat_enta_counter_prompt', (data) => { setHatEntaPrompt(data); soundFx.play('impact'); });
    socket.on('bos_bosa_choose', (data) => { setBosBosaChoose(data); soundFx.play('snap'); });
    socket.on('private_peek', (data) => { setPeekData(data); soundFx.play('celebration'); });

    socket.on('chat_bubble', (data) => {
      const id = data.playerId;
      if (!id || isPlayerMuted(data.name)) return;
      setSpeechBubbles(prev => ({ ...prev, [id]: data }));
      setTimeout(() => setSpeechBubbles(prev => { const n = { ...prev }; if (n[id] === data) delete n[id]; return n; }), 3200);
    });

    socket.on('meme_sticker_broadcast', (data) => {
      if (isPlayerMuted(data.playerName)) return;
      setActiveMeme(data);
      soundFx.play('banter');
      setTimeout(() => setActiveMeme(prev => prev === data ? null : prev), 3000);
    });

    socket.on('char_voice_emote', ({ charId, playerName }) => {
      if (isPlayerMuted(playerName)) return;
      const cfg = catalogRef.current?.charVoiceEmotes?.[charId];
      soundFx.playCharEmote(cfg);
      if (cfg) notify(`${playerName}: ${cfg.label}`);
    });

    socket.on('webrtc_signal', ({ senderId, signalData }) => voiceRef.current?.handleSignal(senderId, signalData));
    socket.on('webrtc_voice_state', ({ playerId, isSpeaking, isMuted }) => {
      setSpeakingPlayers(prev => ({ ...prev, [playerId]: isSpeaking }));
      // A peer just turned voice on: (re)sync so whoever started first still connects.
      if (!isMuted && voiceRef.current?.active) {
        voiceRef.current.syncPeers(roomStateRef.current?.players || [], socketRef.current?.id);
      }
    });
    socket.on('report_received', ({ targetName }) => notify(`اتبعت بلاغك عن ${targetName} للإدارة، شكراً.`));
    socket.on('table_invite_received', (inv) => {
      setPendingInvite(inv);
      soundFx.play('celebration');
      setTimeout(() => setPendingInvite(prev => prev === inv ? null : prev), 15000);
    });
    socket.on('friend_request_received', ({ fromUsername }) => {
      notify(`طلب صداقة جديد من ${fromUsername}!`);
      refreshFriends();
    });

    const pingTimer = setInterval(() => { if (socket.connected) socket.emit('ping_check', Date.now()); }, 4000);
    return () => {
      clearInterval(pingTimer);
      voiceRef.current?.stop();
      socket.disconnect();
    };
  }, [notify, refreshFriends]);

  useEffect(() => {
    if (voiceActive && roomState?.players && voiceRef.current) {
      voiceRef.current.syncPeers(roomState.players, socketRef.current?.id);
    }
  }, [roomState?.players, voiceActive]);

  useEffect(() => {
    if (activeTab === 'friends' && currentUser) refreshFriends();
    if (activeTab === 'leagues') refreshLeaderboard(lbSort);
  }, [activeTab, lbSort, currentUser, refreshFriends, refreshLeaderboard]);

  useEffect(() => {
    if (currentUser) refreshStreak();
  }, [currentUser?.id, refreshStreak]);

  useEffect(() => {
    if (roomState?.status === 'lobby' && currentUser) refreshFriends();
  }, [roomState?.status, roomState?.code, currentUser?.id, refreshFriends]);

  function handleAuthenticated(authData) {
    setToken(authData.token);
    setCurrentUser(authData.user);
    setIsGuest(false);
    setShowAuthModal(false);
    setAuthNotice('');
    socketRef.current?.emit('set_user_session', { sessionToken: authData.token });
    soundFx.play('celebration');
    notify(`منوّر الطاولة يا ${authData.user.username}!`);
  }

  async function handleLogout() {
    const tok = getToken();
    if (tok) await apiFetch('/api/logout', { method: 'POST', token: tok }).catch(() => {});
    setToken('');
    setCurrentUser(null);
    setIsGuest(true);
    setRoomState(null);
    setFriends([]); setFriendRequests([]); setStreakInfo(null);
    setShowSettings(false);
    socketRef.current?.emit('clear_user_session');
    setShowAuthModal(true);
  }

  function requireAuth(msg) {
    setAuthNotice(msg || 'سجّل حساباً مجانياً عشان تحفظ رصيدك وتقدمك!');
    setShowAuthModal(true);
  }

  async function handleConfirmPurchase() {
    if (!confirmBuy) return;
    setBuyBusy(true);
    try {
      const { ok, data } = await apiFetch('/api/shop/buy', {
        method: 'POST',
        body: { type: confirmBuy.type, itemId: confirmBuy.itemId }
      });
      if (!ok || !data.success) { notify(data.error || 'تعذر إتمام الشراء'); return; }
      setCurrentUser(data.user);
      setConfirmBuy(null);
      soundFx.play('celebration');
      notify(data.message || 'تم الشراء بنجاح!');
    } finally { setBuyBusy(false); }
  }

  async function handleEquip(type, itemId) {
    const { ok, data } = await apiFetch('/api/account/equip', { method: 'POST', body: { type, itemId } });
    if (!ok || !data.success) { notify(data.error || 'تعذر التجهيز'); return; }
    setCurrentUser(data.user);
    soundFx.play('snap');
    notify('تم تحديث مظهرك وحفظه بحسابك ✓');
  }

  const levelUpText = (rewards) => (rewards || []).map(r => ` 🎉 ليفل ${r.level}: +${r.coins} كاتشاية + ${r.gems} جوهرة`).join('');
  async function handleClaimQuest(questId) {
    if (!currentUser) return requireAuth('سجّل حساباً مجانياً لاستلام مكافآت المهام!');
    const { ok, data } = await apiFetch('/api/quests/claim', { method: 'POST', body: { questId } });
    if (!ok || !data.success) return notify(data.error || 'تعذر استلام المهمة');
    setCurrentUser(data.user);
    soundFx.play('celebration');
    notify(`مبروك! +${data.reward.amount} ${data.reward.type === 'gems' ? 'جوهرة' : 'كاتشاية'} +${data.reward.exp} EXP${levelUpText(data.reward.levelUpRewards)}`);
  }

  async function handleSpinWheel(flick = null) {
    if (!currentUser) return requireAuth('سجّل حساباً مجانياً للف عجلة الحظ!');
    if (wheelBusy || currentUser.has_spun_today) return;
    setWheelBusy(true);
    setWheelReward(null);
    const { ok, data } = await apiFetch('/api/wheel/spin', { method: 'POST' });
    if (!ok || !data.success) { setWheelBusy(false); notify(data.error || 'لا يمكن اللف الآن'); return; }
    // Server is authoritative: if admin retuned the wheel, show its slices.
    const slices = Array.isArray(data.wheelSlices) && data.wheelSlices.length ? data.wheelSlices : (catalog.wheelSlices || []);
    if (slices !== catalog.wheelSlices) setCatalog(prev => prev ? { ...prev, wheelSlices: slices } : prev);
    const sliceDeg = 360 / Math.max(slices.length, 1);
    const targetMod = (360 - (data.sliceIndex * sliceDeg + sliceDeg / 2)) % 360;
    const dir = flick && flick.velocity < 0 ? -1 : 1;
    const speed = flick ? Math.min(Math.abs(flick.velocity), 2.5) : 1;
    const turns = flick ? Math.round(3 + speed * 1.6) : 5;
    const duration = flick ? Math.round(2600 + speed * 500) : 3000;
    const a = wheelAngleRef.current;
    const delta = dir > 0
      ? turns * 360 + (((targetMod - a) % 360) + 360) % 360
      : -(turns * 360 + (((a - targetMod) % 360) + 360) % 360);
    const finalAngle = a + delta;
    wheelAngleRef.current = finalAngle;
    setWheelSpinMs(duration);
    requestAnimationFrame(() => setWheelAngle(finalAngle));
    setTimeout(() => {
      setWheelBusy(false);
      setWheelReward(data.reward);
      setCurrentUser(data.user);
      soundFx.play('celebration');
    }, duration + 200);
  }

  function wheelPointerAngle(e) {
    const r = e.currentTarget.getBoundingClientRect();
    return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI;
  }

  function onWheelPointerDown(e) {
    if (wheelBusy || currentUser?.has_spun_today) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    wheelDragRef.current = { last: wheelPointerAngle(e), time: performance.now(), velocity: 0, moved: 0 };
    setWheelDragging(true);
  }

  function onWheelPointerMove(e) {
    const d = wheelDragRef.current;
    if (!d) return;
    const now = performance.now();
    const ang = wheelPointerAngle(e);
    let delta = ang - d.last;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    const dt = Math.max(now - d.time, 1);
    d.velocity = d.velocity * 0.7 + (delta / dt) * 0.3;
    d.moved += Math.abs(delta);
    d.last = ang;
    d.time = now;
    wheelAngleRef.current += delta;
    setWheelAngle(wheelAngleRef.current);
  }

  function onWheelPointerUp() {
    const d = wheelDragRef.current;
    wheelDragRef.current = null;
    setWheelDragging(false);
    if (!d) return;
    if (d.moved > 25 && Math.abs(d.velocity) > 0.12) handleSpinWheel({ velocity: d.velocity });
  }

  async function handleClaimStreak() {
    if (!currentUser) return requireAuth('سجّل حساباً مجانياً لاستلام مكافأة الدخول اليومي!');
    const { ok, data } = await apiFetch('/api/streak/claim', { method: 'POST' });
    if (!ok || !data.success) return notify(data.error || 'تعذر الاستلام');
    setCurrentUser(data.user);
    setStreakInfo(data.info);
    soundFx.play('celebration');
    notify(`مكافأة اليوم ${data.streak}: ${data.reward.text} +${data.reward.exp} EXP${levelUpText(data.reward.levelUpRewards)}`);
  }

  async function handleToggleVoice() {
    if (!voiceActive) {
      if (!voiceRef.current) {
        voiceRef.current = new VoiceChatManager(
          socketRef.current,
          (sp) => setSpeakingPlayers(prev => ({ ...prev, [socketRef.current?.id]: sp })),
          (err) => notify(err),
          (status) => setVoiceStatus(status)
        );
      }
      const ok = await voiceRef.current.start();
      if (ok) { setVoiceActive(true); setVoiceMuted(false); voiceRef.current.syncPeers(roomState?.players || [], socketRef.current?.id); }
    } else {
      voiceRef.current?.stop();
      setVoiceActive(false);
      setVoiceMuted(false);
    }
  }

  function handleToggleMute() {
    if (!voiceActive || !voiceRef.current) return;
    const next = !voiceMuted;
    voiceRef.current.setMute(next);
    setVoiceMuted(next);
  }

  // Invite + disconnect banner render on EVERY screen (boot, lobby, table, home).
  const globalOverlays = (
    <>
      {connectionStatus !== 'connected' && (
        <div className="fixed top-2 inset-x-3 max-w-sm mx-auto z-[570] bg-rose-600 text-white font-black text-[11px] text-center py-2 px-3 rounded-2xl shadow-2xl border border-rose-300">
          انقطع الاتصال — جاري إعادة الاتصال...
        </div>
      )}
      {pendingInvite && (
        <div className="fixed top-12 inset-x-3 max-w-sm mx-auto z-[560] glass-card border-2 border-amber-400 rounded-2xl p-3 flex items-center justify-between gap-2">
          <div className="text-right">
            <p className="text-xs font-black text-amber-300">دعوة من {pendingInvite.fromName}</p>
            <p className="text-[10px] text-white/80">طاولة #{pendingInvite.roomCode}</p>
          </div>
          <div className="flex gap-1.5">
            <button onClick={() => { socketRef.current?.emit('join_room', { code: pendingInvite.roomCode }); setPendingInvite(null); }} className="btn-emerald px-3 py-1.5 rounded-xl text-[11px]">دخول</button>
            <button onClick={() => setPendingInvite(null)} className="bg-white/15 px-2.5 py-1.5 rounded-xl text-[11px]">✕</button>
          </div>
        </div>
      )}
    </>
  );

  if (!catalog || !authReady) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-[#f7ebd2] font-cairo gap-4">
        {globalOverlays}
        <img src="/catch_logo.png" alt="CATCH" className="w-56 object-contain" />
        <p className="text-sm font-black text-[#7a4a12]">{bootError || 'جاري تحميل كاتش...'}</p>
        {bootError && (
          <button onClick={() => window.location.reload()} className="btn-gold px-5 py-2.5 rounded-xl text-sm font-black">حاول تاني</button>
        )}
      </div>
    );
  }

  // Active Game / Lobby Views
  if (roomState?.status === 'lobby') {
    return (
      <>
        <LobbyScreen
          roomState={roomState}
          myId={socketRef.current?.id}
          catalog={catalog}
          onLeave={() => socketRef.current?.emit('leave_room')}
          onStart={() => socketRef.current?.emit('start_game')}
          onAddBot={() => socketRef.current?.emit('add_bot')}
          onRemoveBot={() => socketRef.current?.emit('remove_bot')}
          onUpdateSettings={(s) => socketRef.current?.emit('update_room_settings', s)}
          onPlayerClick={(p) => setProfileTarget(p)}
          onToggleVoice={handleToggleVoice}
          voiceActive={voiceActive}
          voiceMuted={voiceMuted}
          voiceStatus={voiceStatus}
          onToggleMute={handleToggleMute}
          onPlayCharEmote={() => socketRef.current?.emit('char_voice_emote')}
          friends={friends}
          onInviteFriend={(friendId, friendName) => {
            socketRef.current?.emit('invite_friend_to_room', { friendId, roomCode: roomState.code });
            notify(`اتبعتت دعوة الطاولة لـ ${friendName}`);
          }}
        />
        <PlayerProfileModal player={profileTarget} currentUser={currentUser} catalog={catalog} onClose={() => setProfileTarget(null)} isMuted={profileTarget ? isPlayerMuted(profileTarget.name, profileTarget.userId) : false} onToggleMutePlayer={() => toggleMutePlayer(profileTarget)} onReportPlayer={() => socketRef.current?.emit('report_player', { targetPlayerId: profileTarget?.id, reason: 'chat' })} onEditSelf={() => { socketRef.current?.emit('leave_room'); setActiveTab('custom'); }} />
        {globalOverlays}
        {toast && <div className="fixed bottom-4 inset-x-4 max-w-sm mx-auto z-[600] bg-amber-400 text-[#1c1002] font-black text-xs text-center py-2.5 px-4 rounded-2xl shadow-2xl">{toast}</div>}
      </>
    );
  }

  if (roomState && ['playing', 'joker_showdown', 'gameover', 'tiebreaker'].includes(roomState.status)) {
    return (
      <>
        <GameTable
          roomState={roomState}
          myId={socketRef.current?.id}
          catalog={catalog}
          currentUser={currentUser}
          turnTimer={turnTimer}
          turnTimerTotal={turnTimerTotal}
          socket={socketRef.current}
          onLeave={() => socketRef.current?.emit('leave_room')}
          onPlayerClick={(p) => setProfileTarget(p)}
          onToggleVoice={handleToggleVoice}
          voiceActive={voiceActive}
          voiceMuted={voiceMuted}
          voiceStatus={voiceStatus}
          onToggleMute={handleToggleMute}
          onPlayCharEmote={() => socketRef.current?.emit('char_voice_emote')}
          speakingPlayers={speakingPlayers}
          speechBubbles={speechBubbles}
          activeMeme={activeMeme}
          askShowdown={askShowdown}
          liarPrompt={liarPrompt} setLiarPrompt={setLiarPrompt}
          hatEntaPrompt={hatEntaPrompt} setHatEntaPrompt={setHatEntaPrompt}
          bosBosaChoose={bosBosaChoose} setBosBosaChoose={setBosBosaChoose}
          peekData={peekData} setPeekData={setPeekData}
          matchRewards={matchRewards}
          onOpenShopStickers={() => { socketRef.current?.emit('leave_room'); setActiveTab('shop'); }}
          onNotify={notify}
        />
        <PlayerProfileModal player={profileTarget} currentUser={currentUser} catalog={catalog} onClose={() => setProfileTarget(null)} isMuted={profileTarget ? isPlayerMuted(profileTarget.name, profileTarget.userId) : false} onToggleMutePlayer={() => toggleMutePlayer(profileTarget)} onReportPlayer={() => socketRef.current?.emit('report_player', { targetPlayerId: profileTarget?.id, reason: 'chat' })} />
        {globalOverlays}
        {toast && <div className="fixed bottom-4 inset-x-4 max-w-sm mx-auto z-[600] bg-amber-400 text-[#1c1002] font-black text-xs text-center py-2.5 px-4 rounded-2xl shadow-2xl">{toast}</div>}
      </>
    );
  }

  const lv = currentUser?.level_info;

  return (
    <div className="w-full h-[100dvh] max-w-[480px] mx-auto portrait-game-bg flex flex-col overflow-hidden select-none shadow-2xl"
         style={{ paddingTop: 'max(8px, env(safe-area-inset-top))', paddingBottom: 'max(8px, env(safe-area-inset-bottom))' }}>

      {/* Top Bar */}
      <header className="px-3 pb-2 flex items-center justify-between gap-2 shrink-0">
        <button
          onClick={() => currentUser ? setProfileTarget({ ...currentUser, isSelf: true }) : requireAuth()}
          className="flex items-center gap-2 min-w-0 text-right"
        >
          <AvatarWithFrame
            src={currentUser?.avatar || '/avatars/saeedi.png'}
            name={currentUser?.username || 'ضيف'}
            frameId={currentUser?.active_frame || 'none'}
            frames={catalog.frames}
            size={42}
            showCrest={true}
            levelBadge={lv ? lv.level : null}
          />
          <div className="min-w-0">
            <p className="text-xs font-black text-amber-300 truncate">{currentUser ? currentUser.username : 'ضيف (تجربة)'}</p>
            {lv ? (
              <div className="flex items-center gap-1.5 mt-0.5">
                <div className="w-16 h-1.5 bg-white/15 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-l from-amber-400 to-emerald-400" style={{ width: `${lv.pct}%` }} />
                </div>
                <span className="text-[9px] font-bold text-emerald-300 whitespace-nowrap">EXP باقي {formatNumber(lv.expRemaining)}</span>
              </div>
            ) : (
              <span className="text-[10px] font-bold text-white/70">اضغط للتسجيل</span>
            )}
          </div>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="bg-black/55 border border-amber-400/40 rounded-full px-2.5 py-1 text-[11px] font-black text-amber-300 whitespace-nowrap">
            {formatNumber(currentUser?.coins ?? 0)} <CoinIcon />
          </div>
          <div className="bg-black/55 border border-cyan-400/40 rounded-full px-2.5 py-1 text-[11px] font-black text-cyan-300 whitespace-nowrap">
            {formatNumber(currentUser?.gems ?? 0)} <GemIcon />
          </div>
          <button onClick={() => setShowSettings(true)} className="w-8 h-8 rounded-full bg-black/55 border border-white/20 text-white text-sm font-black">⚙</button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col px-3 pb-2 min-h-0 overflow-hidden">
        {activeTab === 'home' && (
          <div className="flex-1 overflow-y-auto space-y-3 pb-2">
            {/* Hero */}
            <div className="glass-card rounded-3xl p-4 text-center space-y-2 border-2 border-amber-400/35">
              <img src="/catch_logo.png" alt="CATCH" className="w-40 mx-auto object-contain" />
              <div className="flex justify-center gap-2 text-[11px] font-black">
                <button onClick={() => { if (!currentUser) return requireAuth('سجّل حساباً للف العجلة اليومية!'); setWheelReward(null); setShowWheel(true); }} className="px-3 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-200">
                  عجلة الحظ {currentUser && !currentUser.has_spun_today ? '• متاحة!' : ''}
                </button>
                <button onClick={() => currentUser ? setShowStreak(true) : requireAuth('سجّل حساباً لاستلام الستريك اليومي!')} className="px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-200">
                  الستريك {streakInfo?.canClaimToday ? '• متاح!' : ''}
                </button>
              </div>
            </div>

            {/* Table Tiers */}
            <div className="glass-card rounded-3xl p-3 space-y-2.5">
              <div className="grid grid-cols-3 gap-1.5">
                {catalog.tableTiers.map(t => (
                  <button
                    key={t.id}
                    onClick={() => setSelectedTier(t.id)}
                    className={`py-2 px-1 rounded-2xl text-center border transition ${selectedTier === t.id ? 'bg-amber-400/25 border-amber-300' : 'bg-black/45 border-white/10'}`}
                  >
                    <p className="text-[11px] font-black text-amber-200">{t.name}</p>
                    <p className="text-[10px] font-bold text-white/80">{t.fee} <CoinIcon /></p>
                  </button>
                ))}
              </div>
              <p className="text-[11px] font-bold text-amber-100 bg-black/40 px-3 py-1.5 rounded-xl text-center">{catalog.tableTiers.find(t => t.id === selectedTier)?.desc}</p>
              {currentUser && currentUser.coins < (catalog.tableTiers.find(t => t.id === selectedTier)?.fee || 0) && (
                <p className="text-[11px] font-black text-rose-300 bg-rose-950/50 border border-rose-400/40 px-3 py-1.5 rounded-xl text-center">كاتشاياتك ({formatNumber(currentUser.coins)}) أقل من دخول الروم ده لو الطاولة كلها بشر — الطاولة اللي فيها بوتات دخولها مجاني، أو لف العجلة والستريك الأول.</p>
              )}
              <div className="flex items-center justify-between text-[11px] font-bold bg-black/40 px-3 py-1.5 rounded-xl">
                <span className="text-white/80">عدد اللاعبين المطلوب:</span>
                <div className="flex gap-1">
                  {[4, 5, 6, 7, 8].map(n => (
                    <button key={n} onClick={() => setWantedPlayers(n)} className={`w-6 h-6 rounded-lg text-[11px] font-black ${wantedPlayers === n ? 'bg-amber-400 text-[#1c1002]' : 'bg-white/10 text-white'}`}>
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center justify-between text-[11px] font-bold bg-black/40 px-3 py-1.5 rounded-xl cursor-pointer">
                <span className="text-white/80">كمّل بالبوتات لو مفيش لاعبين كفاية بعد 10 ثواني</span>
                <input type="checkbox" checked={fillWithBots} onChange={e => setFillWithBots(e.target.checked)} className="w-4 h-4 accent-amber-400" />
              </label>

              <button
                onClick={() => {
                  if (!currentUser) return requireAuth('سجّل حساباً مجانياً لدخول الأونلاين والربح وحفظ مستواك!');
                  soundFx.unlock();
                  setIsMatchmaking(true);
                  socketRef.current?.emit('join_matchmaking', { tier: selectedTier, wantedPlayers, fillWithBots });
                }}
                className="w-full btn-gold py-3 rounded-2xl text-sm font-black active:scale-95 transition"
              >
                العب أونلاين الآن
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    if (!currentUser) return requireAuth('سجّل حساباً مجانياً لإنشاء طاولة خاصة!');
                    setShowPrivateModal(true);
                  }}
                  className="btn-purple py-2.5 rounded-2xl text-xs font-black"
                >
                  طاولة خاصة
                </button>
                <button
                  onClick={() => {
                    soundFx.unlock();
                    socketRef.current?.emit('create_bot_room', { name: currentUser?.username || 'ضيف كاتش', avatar: currentUser?.avatar || '/avatars/saeedi.png', guestId: getGuestId(), wantedPlayers });
                  }}
                  className="btn-blue py-2.5 rounded-2xl text-xs font-black"
                >
                  تدريب مع بوتات
                </button>
              </div>

              {!window.Capacitor?.isNativePlatform?.() && (
                <a href="/catch.apk" download="CATCH.apk" className="block text-center py-2 rounded-xl text-xs font-black bg-white/10 border border-amber-400/25 text-amber-200">
                  تحميل تطبيق الأندرويد (APK مباشر)
                </a>
              )}
            </div>

            {/* Daily Quests (Server-tracked!) */}
            <div className="glass-card rounded-3xl p-3 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black text-amber-300">المهام اليومية</h3>
                {!currentUser && <span className="text-[10px] font-bold text-amber-200">سجّل للاستلام</span>}
              </div>
              {(currentUser?.quests || catalog.quests.map(q => ({ ...q, progress: 0, claimed: false, canClaim: false }))).map(q => (
                <div key={q.id} className="bg-black/45 p-2.5 rounded-2xl border border-white/10 flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-xs font-black text-white truncate">{q.text}</p>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1.5 bg-white/10 rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-400" style={{ width: `${Math.min(100, Math.round((q.progress / q.target) * 100))}%` }} />
                      </div>
                      <span className="text-[10px] font-bold text-amber-200 whitespace-nowrap">{q.progress}/{q.target}</span>
                    </div>
                  </div>
                  <button
                    disabled={q.claimed || (Boolean(currentUser) && !q.canClaim)}
                    onClick={() => handleClaimQuest(q.id)}
                    className={`px-2.5 py-1.5 rounded-xl text-[10px] font-black whitespace-nowrap ${
                      q.claimed ? 'bg-white/10 text-white/40' : q.canClaim || !currentUser ? 'btn-emerald' : 'bg-black/50 text-white/50 border border-white/10'
                    }`}
                  >
                    {q.claimed ? 'تم ✓' : <>+{q.rewardAmount} {q.rewardType === 'gems' ? <GemIcon /> : <CoinIcon />}</>}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'shop' && (
          <ShopTab
            key={shopInitialTab}
            initialTab={shopInitialTab}
            catalog={catalog}
            currentUser={currentUser}
            onRequireAuth={requireAuth}
            onRequestBuy={(item) => setConfirmBuy(item)}
            onEquip={handleEquip}
          />
        )}

        {activeTab === 'custom' && (
          <CustomTab
            catalog={catalog}
            currentUser={currentUser}
            onRequireAuth={requireAuth}
            onRequestBuy={(item) => setConfirmBuy(item)}
            onEquip={handleEquip}
            onOpenShopSpecial={() => { setShopInitialTab('special'); setActiveTab('shop'); }}
            onOpenShop={(tab) => { setShopInitialTab(tab); setActiveTab('shop'); }}
          />
        )}

        {activeTab === 'friends' && (
          <div className="flex-1 glass-card rounded-3xl p-3 flex flex-col gap-2.5 overflow-hidden">
            <h3 className="text-sm font-black text-amber-300 text-center">الأصدقاء</h3>
            {!currentUser ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-3 text-center">
                <p className="text-xs text-white/80">سجّل حساباً لإضافة أصدقائك ودعوتهم للطاولة.</p>
                <button onClick={() => requireAuth()} className="btn-gold px-5 py-2 rounded-xl text-xs font-black">تسجيل الدخول</button>
              </div>
            ) : (
              <>
                <div className="flex gap-1.5">
                  <input value={friendInput} onChange={e => setFriendInput(e.target.value)} placeholder="اسم المستخدم أو #ID..." className="flex-1 rounded-xl bg-black/60 border border-white/20 px-3 py-2 text-xs text-white" />
                  <button
                    disabled={!friendInput.trim()}
                    onClick={async () => {
                      if (!friendInput.trim()) return notify('اكتب اسم المستخدم أو #ID الأول');
                      const { data } = await apiFetch('/api/friends/request', { method: 'POST', body: { target: friendInput.trim() } });
                      notify(data.message || data.error);
                      if (data.success) { setFriendInput(''); refreshFriends(); }
                    }}
                    className={`px-3 rounded-xl text-xs font-black ${friendInput.trim() ? 'btn-gold' : 'bg-white/10 text-white/40 cursor-not-allowed'}`}
                  >
                    إضافة
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto space-y-2">
                  {friendRequests.map(r => (
                    <div key={r.id} className="bg-amber-500/15 border border-amber-400/40 rounded-2xl p-2 flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-amber-200">{r.username}</span>
                      <div className="flex gap-1">
                        <button onClick={async () => { await apiFetch('/api/friends/respond', { method: 'POST', body: { requesterId: r.id, action: 'accept' } }); refreshFriends(); }} className="btn-emerald px-2.5 py-1 rounded-lg text-[10px]">قبول</button>
                        <button onClick={async () => { await apiFetch('/api/friends/respond', { method: 'POST', body: { requesterId: r.id, action: 'reject' } }); refreshFriends(); }} className="btn-ruby px-2.5 py-1 rounded-lg text-[10px]">رفض</button>
                      </div>
                    </div>
                  ))}
                  {friends.map(f => (
                    <div key={f.id} className="w-full bg-black/45 border border-white/10 rounded-2xl p-2.5 flex items-center justify-between gap-2">
                      <button onClick={() => setProfileTarget(f)} className="flex items-center gap-2.5 min-w-0 text-right">
                      <div className="flex items-center gap-2.5">
                        <AvatarWithFrame src={f.avatar} name={f.username} frameId={f.active_frame} frames={catalog.frames} size={38} showCrest={false} levelBadge={f.level} />
                        <div className="text-right">
                          <p className="text-xs font-black text-white">{f.username}</p>
                          <p className="text-[10px] text-emerald-300">{f.isOnline ? 'متصل الآن' : 'غير متصل'}</p>
                        </div>
                      </div>
                      </button>
                      <span className="text-[10px] font-bold text-amber-200 whitespace-nowrap">{f.games_won} فوز</span>
                      {confirmRemoveFriendId === f.id ? (
                        <span className="flex gap-1">
                          <button onClick={async () => { setConfirmRemoveFriendId(null); const { data } = await apiFetch('/api/friends/remove', { method: 'POST', body: { friendId: f.id } }); notify(data.success ? `اتشال ${f.username} من أصدقائك` : (data.error || 'تعذر الحذف')); refreshFriends(); }} className="px-2 py-1 rounded-lg text-[10px] font-black bg-rose-600 border border-rose-300 text-white whitespace-nowrap">تأكيد الحذف؟</button>
                          <button onClick={() => setConfirmRemoveFriendId(null)} className="px-2 py-1 rounded-lg text-[10px] font-black bg-white/15 border border-white/25 text-white whitespace-nowrap">إلغاء</button>
                        </span>
                      ) : (
                        <button onClick={() => setConfirmRemoveFriendId(f.id)} className="px-2 py-1 rounded-lg text-[10px] font-black bg-rose-600/25 border border-rose-400/40 text-rose-200 whitespace-nowrap">حذف</button>
                      )}
                    </div>
                  ))}
                  {!friends.length && !friendRequests.length && <p className="text-xs text-white/60 text-center py-6">لا يوجد أصدقاء بعد</p>}
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === 'leagues' && (
          <div className="flex-1 glass-card rounded-3xl p-3 flex flex-col gap-2.5 overflow-hidden">
            <h3 className="text-sm font-black text-amber-300 text-center">لوحة المتصدرين</h3>
            <div className="flex gap-1.5">
              {[{ id: 'wins', label: 'الأكثر فوزاً' }, { id: 'level', label: 'الأعلى ليفلاً' }].map(t => (
                <button key={t.id} onClick={() => setLbSort(t.id)} className={`flex-1 py-1.5 rounded-xl text-xs font-black ${lbSort === t.id ? 'bg-amber-400 text-[#1c1002]' : 'bg-black/50 text-white/80'}`}>
                  {t.label}
                </button>
              ))}
            </div>
            <div className="flex-1 overflow-y-auto space-y-2">
              {leaderboard.map(p => (
                <button key={p.id} onClick={() => setProfileTarget(p)} className={`w-full rounded-2xl p-2 flex items-center justify-between gap-2 border ${currentUser && p.id === currentUser.id ? 'bg-amber-500/20 border-amber-300' : 'bg-black/45 border-white/10'}`}>
                  <div className="flex items-center gap-2.5">
                    <span className="w-6 text-center text-xs font-black text-amber-300">{['🥇', '🥈', '🥉'][p.rank - 1] || `#${p.rank}`}</span>
                    <AvatarWithFrame src={p.avatar} name={p.username} frameId={p.active_frame} frames={catalog.frames} size={36} showCrest={false} levelBadge={p.level} />
                    <div className="text-right">
                      <p className="text-xs font-black text-white">{p.username}{currentUser && p.id === currentUser.id ? ' (انت)' : ''}</p>
                      <p className="text-[10px] text-amber-200/75">{p.vip_rank}</p>
                    </div>
                  </div>
                  <span className="text-xs font-black text-emerald-300">{lbSort === 'level' ? `Lv ${p.level}` : `${p.games_won} فوز`}</span>
                </button>
              ))}
              {!leaderboard.length && <p className="text-xs text-white/60 text-center py-6">لا يوجد لاعبين بعد — كن أول بطل!</p>}
            </div>
          </div>
        )}
      </main>

      {/* Bottom Nav */}
      <nav className="px-2 pt-1.5 shrink-0 flex gap-1 border-t border-white/10 bg-black/40">
        {[
          { id: 'home', label: 'الرئيسية' },
          { id: 'shop', label: 'المتجر' },
          { id: 'custom', label: 'التخصيص' },
          { id: 'friends', label: 'الأصدقاء' },
          { id: 'leagues', label: 'المتصدرين' }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 py-2 rounded-xl text-[11px] font-black whitespace-nowrap transition ${
              activeTab === tab.id ? 'bg-amber-400 text-[#1c1002]' : 'text-white/75'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {/* Modals */}
      <AuthModal
        isOpen={showAuthModal}
        noticeText={authNotice}
        onClose={currentUser || isGuest ? () => setShowAuthModal(false) : null}
        onAuthenticated={handleAuthenticated}
        onGuestPlay={() => { setIsGuest(true); setShowAuthModal(false); notify('دخلت كضيف للتجربة — سجّل حساباً لحفظ تقدمك.'); }}
      />
      <SettingsModal
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        currentUser={currentUser}
        catalog={catalog}
        muted={muted}
        onToggleMute={() => setMuted(m => !m)}
        lang={lang}
        onToggleLang={() => setLang(l => l === 'ar' ? 'en' : 'ar')}
        ping={ping}
        connectionStatus={connectionStatus}
        onOpenRules={() => setShowRules(true)}
        onOpenAuth={() => setShowAuthModal(true)}
        onOpenShopSpecial={() => { setShopInitialTab('special'); setActiveTab('shop'); }}
        onLogout={handleLogout}
        onUserUpdated={(u) => setCurrentUser(u)}
        onNotify={notify}
      />
      <RulesModal isOpen={showRules} catalog={catalog} onClose={() => setShowRules(false)} />
      <PlayerProfileModal player={profileTarget} currentUser={currentUser} catalog={catalog} onClose={() => setProfileTarget(null)} isMuted={profileTarget ? isPlayerMuted(profileTarget.name, profileTarget.userId) : false} onToggleMutePlayer={() => toggleMutePlayer(profileTarget)} onReportPlayer={() => socketRef.current?.emit('report_player', { targetPlayerId: profileTarget?.id, reason: 'chat' })} onEditSelf={() => setActiveTab('custom')} />
      <ConfirmPurchaseModal item={confirmBuy} gems={currentUser?.gems || 0} loading={buyBusy} onConfirm={handleConfirmPurchase} onCancel={() => setConfirmBuy(null)} />

      {/* Private Room Modal */}
      {showPrivateModal && (
        <div className="fixed inset-0 z-[480] bg-black/85 flex items-center justify-center p-4" onClick={() => setShowPrivateModal(false)}>
          <div className="glass-card border-2 border-purple-400 rounded-3xl p-5 w-full max-w-sm space-y-3 text-right" onClick={e => e.stopPropagation()}>
            <h3 className="text-base font-black text-purple-200">طاولة خاصة مع صحابك</h3>
            <button onClick={() => { setShowPrivateModal(false); socketRef.current?.emit('create_room', { tier: selectedTier, maxPlayers: wantedPlayers }); }} className="w-full btn-gold py-2.5 rounded-xl text-xs font-black">
              إنشاء طاولة جديدة ({catalog.tableTiers.find(t => t.id === selectedTier)?.fee} <CoinIcon />)
            </button>
            <div className="flex gap-2">
              <input value={joinCode} onChange={e => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))} placeholder="كود الغرفة (مثال ABC234)" maxLength={9} dir="ltr" className="flex-1 rounded-xl bg-black/60 border border-white/20 px-3 py-2 text-center font-mono text-sm text-white" />
              <button disabled={!joinCode.trim()} onClick={() => { if (!joinCode.trim()) return notify('اكتب كود الغرفة الأول'); setShowPrivateModal(false); socketRef.current?.emit('join_room', { code: joinCode.trim() }); }} className={`px-4 rounded-xl text-xs font-black ${joinCode.trim() ? 'btn-emerald' : 'bg-white/10 text-white/40 cursor-not-allowed'}`}>دخول</button>
            </div>
            <button onClick={() => setShowPrivateModal(false)} className="w-full py-2 rounded-xl text-xs bg-white/10">إغلاق</button>
          </div>
        </div>
      )}

      {/* Matchmaking Radar */}
      {isMatchmaking && (
        <div className="fixed inset-0 z-[490] bg-black/90 flex items-center justify-center p-4">
          <div className="glass-card border-2 border-amber-400 rounded-3xl p-6 w-full max-w-xs text-center space-y-3">
            <div className="w-12 h-12 mx-auto rounded-full border-4 border-amber-400 border-t-transparent animate-spin" />
            <h3 className="text-base font-black text-amber-300">جاري البحث عن طاولة...</h3>
            <p className="text-xs text-white/80">{mmInfo.position} / {mmInfo.total} لاعب</p>
            <button onClick={() => { setIsMatchmaking(false); socketRef.current?.emit('cancel_matchmaking'); }} className="w-full btn-ruby py-2 rounded-xl text-xs font-black">إلغاء البحث</button>
          </div>
        </div>
      )}

      {/* Daily Wheel */}
      {showWheel && (
        <div className="fixed inset-0 z-[480] bg-black/85 flex items-center justify-center p-4" onClick={() => setShowWheel(false)}>
          <div className="glass-card border-2 border-amber-400 rounded-3xl p-4 w-full max-w-[min(96vw,430px)] text-center space-y-3" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between"><h3 className="text-base font-black text-amber-300">عجلة الحظ اليومية</h3><button onClick={() => setShowWheel(false)} className="px-3 py-1 rounded-xl text-xs font-black bg-rose-600 text-white">إغلاق ✕</button></div>
            <div className="relative w-[min(84vw,350px)] aspect-square mx-auto">
              {/* Gold engraved frame with bulbs */}
              <div className="absolute inset-0 rounded-full pointer-events-none" style={{ background: 'conic-gradient(from 0deg, #b8860b, #ffd700, #8b6508, #ffec8b, #b8860b, #ffd700, #8b6508, #ffec8b, #b8860b)', boxShadow: '0 18px 40px rgba(0,0,0,0.65), inset 0 0 0 3px rgba(120,72,0,0.55), inset 0 0 22px rgba(120,72,0,0.65)' }} />
              {Array.from({ length: 16 }).map((_, i) => (
                <span key={i} className="absolute left-1/2 top-1/2 w-2.5 h-2.5 rounded-full pointer-events-none" style={{ background: i % 2 ? '#fff7cc' : '#ffb703', boxShadow: '0 0 8px 2px rgba(255,200,60,0.85)', transform: `translate(-50%,-50%) rotate(${i * 22.5}deg) translateY(calc(min(84vw,350px) * -0.465))` }} />
              ))}
              {/* Chameleon tongue pointer */}
              <svg className="absolute left-1/2 -translate-x-1/2 -top-2 z-20 w-9 h-14 pointer-events-none drop-shadow-[0_3px_3px_rgba(0,0,0,0.7)]" viewBox="0 0 36 56">
                <path d="M18 0 C15 14 14 26 15 38 L8 52 L16 44 L18 54 L20 44 L28 52 L21 38 C22 26 21 14 18 0 Z" fill="#f472b6" stroke="#be185d" strokeWidth="2" />
                <ellipse cx="18" cy="6" rx="7" ry="5" fill="#f9a8d4" />
              </svg>
              <div
                onPointerDown={onWheelPointerDown}
                onPointerMove={onWheelPointerMove}
                onPointerUp={onWheelPointerUp}
                onPointerCancel={onWheelPointerUp}
                className={`absolute inset-[7%] rounded-full shadow-inner touch-none select-none overflow-hidden ${wheelDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
                style={{
                  transition: wheelDragging ? 'none' : `transform ${wheelSpinMs}ms cubic-bezier(0.05, 0.85, 0.08, 1)`, willChange: 'transform',
                  transform: `rotate(${wheelAngle}deg)`,
                  background: `conic-gradient(${(catalog.wheelSlices || []).map((sl, i, arr) => `${sl.color} ${i * (360 / arr.length)}deg ${(i + 1) * (360 / arr.length)}deg`).join(',')})`,
                  boxShadow: 'inset 0 0 0 3px rgba(255,215,0,0.75), inset 0 0 34px rgba(0,0,0,0.45)'
                }}
              >
                <div className="absolute inset-0 rounded-full pointer-events-none" style={{ background: `repeating-conic-gradient(from 0deg, rgba(255,215,0,0.9) 0deg 1.6deg, transparent 1.6deg ${360 / Math.max((catalog.wheelSlices || []).length, 1)}deg)` }} />
                {(catalog.wheelSlices || []).map((sl, i, arr) => (
                  <span
                    key={sl.id}
                    className="absolute left-1/2 top-1/2 flex flex-col items-center gap-0.5 text-[13px] font-black text-white whitespace-nowrap pointer-events-none"
                    style={{ transform: `translate(-50%,-50%) rotate(${i * (360 / arr.length) + 180 / arr.length}deg) translateY(calc(min(84vw,350px) * -0.335)) rotate(${-(i * (360 / arr.length) + 180 / arr.length)}deg)`, textShadow: '0 1px 3px rgba(0,0,0,0.95)' }}
                  >
                    {sl.type === 'gems' ? <GemIcon size="26px" /> : <CoinIcon size="26px" />}
                    <span className="bg-black/45 rounded-full px-2 py-0.5">{sl.label}</span>
                  </span>
                ))}
              </div>
              {/* Catchaya chameleon face center */}
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 rounded-full pointer-events-none" style={{ boxShadow: '0 6px 18px rgba(0,0,0,0.6), 0 0 0 4px #ffd700, 0 0 0 7px rgba(120,72,0,0.8)' }}>
                <CoinIcon size="84px" />
              </div>
            </div>
            {!wheelReward && !currentUser?.has_spun_today && <p className="text-[11px] font-bold text-amber-100/70">اسحب العجلة بصباعك وسيبها، أو دوس زر اللف</p>}
            {wheelReward && <p className="text-sm font-black text-emerald-300">ربحت: {wheelReward.label}!</p>}
            <button disabled={wheelBusy || currentUser?.has_spun_today} onClick={() => handleSpinWheel()} className={`w-full py-2.5 rounded-xl text-xs font-black ${wheelBusy || currentUser?.has_spun_today ? 'bg-white/10 text-white/40' : 'btn-gold'}`}>
              {currentUser?.has_spun_today ? 'استخدمت لفة اليوم ✓' : wheelBusy ? 'جاري اللف...' : 'لف العجلة الآن!'}
            </button>
          </div>
        </div>
      )}

      {/* Streak Modal */}
      {showStreak && (
        <div className="fixed inset-0 z-[480] bg-black/85 flex items-center justify-center p-4" onClick={() => setShowStreak(false)}>
          <div className="glass-card border-2 border-emerald-400 rounded-3xl p-5 w-full max-w-sm space-y-3 text-center" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between"><h3 className="text-base font-black text-emerald-300">مكافآت الدخول اليومي (7 أيام)</h3><button onClick={() => setShowStreak(false)} className="px-3 py-1 rounded-xl text-xs font-black bg-rose-600 text-white">إغلاق ✕</button></div>
            <div className="grid grid-cols-4 gap-1.5">
              {(streakInfo?.rewards || catalog.streakRewards).map(r => (
                <div key={r.day} className={`rounded-xl p-2 border text-[10px] font-bold ${streakInfo?.activeDay === r.day ? 'bg-emerald-500/25 border-emerald-300 text-white' : 'bg-black/45 border-white/10 text-white/75'}`}>
                  <p className="text-amber-300 font-black">يوم {r.day}{streakInfo && r.day < streakInfo.activeDay ? ' ✓' : ''}</p>
                  <p>{r.text}</p>
                </div>
              ))}
            </div>
            <button disabled={!streakInfo?.canClaimToday} onClick={handleClaimStreak} className={`w-full py-2.5 rounded-xl text-xs font-black ${streakInfo?.canClaimToday ? 'btn-emerald' : 'bg-white/10 text-white/40'}`}>
              {!streakInfo ? 'جاري تحميل مكافأة اليوم...' : streakInfo.canClaimToday ? 'استلام مكافأة اليوم (+10 EXP)' : 'استلمت مكافأة اليوم ✓'}
            </button>
          </div>
        </div>
      )}

      {globalOverlays}

      {toast && (
        <div className="fixed bottom-16 inset-x-4 max-w-sm mx-auto z-[600] bg-amber-400 text-[#1c1002] font-black text-xs text-center py-2.5 px-4 rounded-2xl shadow-2xl">
          {toast}
        </div>
      )}
    </div>
  );
}
