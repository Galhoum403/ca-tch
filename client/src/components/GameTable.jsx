import React, { useMemo, useState } from 'react';
import AvatarWithFrame from './AvatarWithFrame';
import CardBackPreview from './CardBackPreview';
import { getCardImage, cardNumberLabel, sortHandCards } from '../lib/cards';
import { formatNumber } from '../lib/config';
import { CoinIcon, GemIcon } from './CurrencyIcon';

export default function GameTable({
  roomState, myId, catalog, currentUser, turnTimer, turnTimerTotal,
  socket, onLeave, onPlayerClick, onToggleVoice, voiceActive, voiceMuted, voiceStatus, onToggleMute, onOpenSettings,
  speakingPlayers, speechBubbles, activeMeme, askShowdown,
  liarPrompt, setLiarPrompt, hatEntaPrompt, setHatEntaPrompt,
  bosBosaChoose, setBosBosaChoose, peekData, setPeekData,
  matchRewards, onOpenShopStickers, onNotify
}) {
  const [selectedCardId, setSelectedCardId] = useState(null);
  const [handSorted, setHandSorted] = useState(true);
  const [showLog, setShowLog] = useState(false);
  const [showTray, setShowTray] = useState(false);
  const [activeModal, setActiveModal] = useState(null); // { type, card }
  const [modalValue, setModalValue] = useState(null);
  const [modalTarget, setModalTarget] = useState(null);
  const [modalTarget2, setModalTarget2] = useState(null);
  const [copiedAction, setCopiedAction] = useState(null);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [confirmRematch, setConfirmRematch] = useState(false);

  const me = roomState.players.find(p => p.id === myId);
  const myHand = useMemo(() => handSorted ? sortHandCards(me?.hand || []) : (me?.hand || []), [me?.hand, handSorted]);
  const selectedCard = myHand.find(c => c.id === selectedCardId) || null;
  const myIdx = roomState.players.findIndex(p => p.id === myId);
  const opponents = roomState.players
    .map((p, i) => ({ p, step: (i - myIdx + roomState.players.length) % roomState.players.length }))
    .filter(x => x.step !== 0)
    .sort((a, b) => a.step - b.step)
    .map(x => x.p);
  const isMyTurn = roomState.isMyTurn;
  const myCardBack = currentUser?.active_card_back || me?.activeCardBack || 'classic';
  const ownedPacks = currentUser?.unlocked_packs || ['free'];
  const rematchFee = (roomState.isBotTraining || roomState.players.some(p => p.isBot && !p.userId))
    ? 0
    : (catalog.tableTiers?.find(t => t.id === roomState.tier)?.fee || 0);
  const inActivePlay = ['playing', 'joker_showdown', 'tiebreaker'].includes(roomState.status);

  const isTargetable = Boolean(selectedCard && (
    (isMyTurn && selectedCard.type === 'number') ||
    ['msh_shaifak', 'kefaya_3leik'].includes(selectedCard.type) ||
    (isMyTurn && ['sayad', 'bos_bosa'].includes(selectedCard.type))
  ));

  const validHerbaiyaActions = useMemo(() => {
    const seen = new Set();
    return (roomState.discardPile || [])
      .filter(c => c.type !== 'number' && c.type !== 'herbaiya' && catalog.actionCards[c.type])
      .filter(c => (seen.has(c.type) ? false : (seen.add(c.type), true)));
  }, [roomState.discardPile, catalog.actionCards]);

  const myUniqueNumbers = useMemo(() => {
    const set = new Set();
    (me?.hand || []).filter(c => c.type === 'number').forEach(c => set.add(c.value));
    return Array.from(set).sort((a, b) => a - b);
  }, [me?.hand]);

  const mySetCounts = useMemo(() => {
    const map = {};
    (me?.hand || []).filter(c => c.type === 'number').forEach(c => { map[c.value] = (map[c.value] || 0) + 1; });
    return map;
  }, [me?.hand]);

  const INSTANT_CARDS = ['el3ab_tani', 'mana3a', 'lef_w_erga3', 'od_le7afak'];
  function handleSelectCard(card) {
    const outOfTurn = catalog.outOfTurnCards.includes(card.type);
    if (selectedCardId === card.id) {
      // Instant cards need a confirming second tap so a stray touch never plays them.
      if (INSTANT_CARDS.includes(card.type) && (isMyTurn || outOfTurn)) {
        socket.emit('play_action_card', { cardId: card.id });
      }
      setSelectedCardId(null);
      return;
    }
    setSelectedCardId(card.id);
    if (card.type === 'number') return;
    if (!isMyTurn && !outOfTurn) return;

    if (INSTANT_CARDS.includes(card.type)) {
      // First tap only selects + shows the description; second tap plays it.
      return;
    } else if (['magnatees', 'special', 'joker', 'badl_edain', 'herbaiya'].includes(card.type)) {
      setModalValue(null);
      setModalTarget(null);
      setModalTarget2(null);
      setCopiedAction(null);
      setActiveModal({ type: card.type, card });
    }
  }

  function handleOpponentClick(opp) {
    const oppIdx = roomState.players.findIndex(p => p.id === opp.id);
    if (!isTargetable || oppIdx === -1) {
      onPlayerClick(opp);
      return;
    }
    if (selectedCard.type === 'number') {
      socket.emit('ask_number', { targetIdx: oppIdx, value: selectedCard.value });
      setSelectedCardId(null);
    } else {
      socket.emit('play_action_card', { cardId: selectedCard.id, targetIdx: oppIdx });
      setSelectedCardId(null);
    }
  }

  const modalReady = (() => {
    if (!activeModal) return false;
    const { type } = activeModal;
    if (type === 'magnatees' || type === 'joker') return modalValue !== null;
    if (type === 'special') return modalValue !== null && modalTarget !== null;
    if (type === 'badl_edain') return modalTarget !== null;
    if (type === 'herbaiya') {
      if (!copiedAction) return false;
      if (['magnatees', 'special', 'joker'].includes(copiedAction) && modalValue === null) return false;
      if (['special', 'bos_bosa', 'sayad', 'msh_shaifak', 'kefaya_3leik', 'badl_edain'].includes(copiedAction) && modalTarget === null) return false;
      return true;
    }
    return false;
  })();

  function submitActionModal() {
    if (!activeModal) return;
    const { type, card } = activeModal;
    if (type === 'magnatees' && modalValue !== null) {
      socket.emit('play_action_card', { cardId: card.id, value: modalValue });
    } else if (type === 'special' && modalValue !== null && modalTarget !== null) {
      socket.emit('play_action_card', { cardId: card.id, targetIdx: modalTarget, value: modalValue });
    } else if (type === 'joker' && modalValue !== null) {
      socket.emit('use_joker', { cardId: card.id, value: modalValue });
    } else if (type === 'badl_edain') {
      if (modalTarget2 !== null && modalTarget !== null) {
        socket.emit('play_action_card', { cardId: card.id, swapTwoOthers: true, target1Idx: modalTarget, target2Idx: modalTarget2 });
      } else if (modalTarget !== null) {
        socket.emit('play_action_card', { cardId: card.id, targetIdx: modalTarget });
      } else return;
    } else if (type === 'herbaiya' && copiedAction) {
      const needsValue = ['magnatees', 'special', 'joker'].includes(copiedAction);
      const needsTarget = ['special', 'bos_bosa', 'sayad', 'msh_shaifak', 'kefaya_3leik', 'badl_edain'].includes(copiedAction);
      if (needsValue && modalValue === null) return;
      if (needsTarget && modalTarget === null) return;
      if (copiedAction === 'badl_edain' && modalTarget2 !== null) {
        socket.emit('play_action_card', { cardId: card.id, copiedAction, swapTwoOthers: true, target1Idx: modalTarget, target2Idx: modalTarget2 });
      } else {
        socket.emit('play_action_card', { cardId: card.id, copiedAction, targetIdx: modalTarget ?? undefined, value: modalValue ?? undefined });
      }
    } else return;
    setActiveModal(null);
    setSelectedCardId(null);
  }

  return (
    <div className="w-full h-[100dvh] max-w-[480px] mx-auto table-felt-bg table-safe flex flex-col justify-between select-none relative overflow-hidden">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2 z-10">
        <div className="flex gap-1.5">
          <button onClick={() => (inActivePlay ? setConfirmLeave(true) : onLeave())} className="btn-ruby px-2.5 py-1 rounded-xl text-[11px]">خروج</button>
          <button onClick={() => setShowLog(true)} aria-label="سجل اللعب" title="سجل اللعب" className="relative w-9 h-9 rounded-full text-base bg-black/60 border-2 border-amber-300/70 text-amber-200 shadow">🔔{(roomState.logs||[]).length>0 && <span className="absolute -top-1 -left-1 min-w-4 h-4 px-0.5 rounded-full bg-rose-600 text-white text-[9px] font-black flex items-center justify-center">{Math.min(99,(roomState.logs||[]).length)}</span>}</button>
        </div>
        <div role="status" aria-live="polite" className={`px-3 py-1 rounded-full text-xs font-black border ${isMyTurn ? 'bg-amber-400 text-[#1c1002] border-white animate-pulse' : 'bg-black/55 text-amber-200 border-amber-400/30'}`}>
          {isMyTurn ? `دورك • ${turnTimer}ث` : `دور ${roomState.players[roomState.currentIdx]?.name || '...'} • ${turnTimer}ث`}
        </div>
        <div className="flex gap-1.5">
          <button onClick={onOpenSettings} className="w-7 h-7 rounded-xl text-sm font-black bg-black/55 border border-white/20 text-white" title="الإعدادات" aria-label="الإعدادات">⚙</button>
          {voiceActive && (
            <button onClick={onToggleMute} className={`px-2 py-1 rounded-xl text-xs font-bold border ${voiceMuted ? 'bg-rose-600 text-white border-rose-300' : 'bg-black/55 text-white border-white/20'}`} title={voiceMuted ? 'إلغاء الكتم' : 'كتم'}>
              {voiceMuted ? 'مكتوم 🔇' : 'كتم'}
            </button>
          )}
          <button onClick={onToggleVoice} aria-live="polite" title={voiceActive ? 'اضغط لقفل المايك' : 'اضغط لتشغيل المايك'} className={`h-9 px-2.5 rounded-full text-xs font-black border-2 shadow ${voiceStatus === 'failed' && voiceActive ? 'bg-rose-600 text-white border-rose-300' : voiceActive ? 'bg-emerald-500 text-black border-white' : 'bg-black/60 text-white border-amber-300/70'}`}>
            {!voiceActive ? '🎙️ مايك'
              : voiceStatus === 'connected' ? '🎙️ متصل'
              : voiceStatus === 'failed' ? '⚠️ فشل'
              : voiceStatus === 'waiting' ? '🎙️ شغال'
              : '🎙️ بيتصل…'}
          </button>
        </div>
      </div>

      {/* Timer Bar */}
      <div className="w-full h-1.5 bg-black/40 rounded-full overflow-hidden my-1" role="progressbar" aria-label="وقت الدور المتبقي" aria-valuemin={0} aria-valuemax={turnTimerTotal} aria-valuenow={turnTimer}>
        <div
          className={`h-full transition-all duration-700 ${turnTimer <= 10 ? 'bg-rose-500' : 'bg-amber-400'}`}
          style={{ width: `${Math.min(100, Math.round((turnTimer / Math.max(1, turnTimerTotal)) * 100))}%` }}
        />
      </div>

      {(roomState.logs || []).length > 0 && (
        <button onClick={() => setShowLog(true)} className="z-10 w-full text-right bg-[#1c1002]/85 border border-amber-400/50 rounded-2xl px-3 py-1.5 shadow" aria-label="فتح سجل اللعب">
          <span className="block text-[10px] font-black text-amber-300">📜 سجل اللعب</span>
          {(roomState.logs || []).slice(-2).map((l,i)=>(<span key={i} className="block text-[11px] font-bold text-white truncate">{l}</span>))}
        </button>
      )}
      {/* Opponents Ring — seated around the table relative to my seat (me at bottom) */}
      <div className="relative w-full flex-1 min-h-[200px] max-h-[340px] z-10">
        <div className="absolute inset-x-6 inset-y-8 rounded-[50%] border-2 border-amber-500/30 bg-white/10 pointer-events-none" />
        {opponents.map((opp, oi) => {
          const total = roomState.players.length;
          const step = oi + 1;
          const angle = (90 + (step * 360) / total) * (Math.PI / 180);
          const seatLeft = 50 + 42 * Math.cos(angle);
          const seatTop = 50 + 40 * Math.sin(angle);
          const isTurn = roomState.players[roomState.currentIdx]?.id === opp.id;
          const bubble = speechBubbles[opp.id];
          return (
            <button
              key={opp.id}
              onClick={() => handleOpponentClick(opp)}
              style={{ left: `clamp(36px, ${seatLeft}%, calc(100% - 36px))`, top: `clamp(48px, ${seatTop}%, calc(100% - 48px))`, transform: 'translate(-50%, -50%)' }}
              aria-label={`${opp.name}، ${opp.cardCount} ورقة، ${opp.setsCount} لمة${isTurn ? '، دوره الآن' : ''}${isTargetable ? '، اضغط للاستهداف' : ''}`}
              className={`absolute z-20 w-[68px] min-[380px]:w-[78px] min-[420px]:w-[88px] rounded-2xl p-1 min-[380px]:p-1.5 flex flex-col items-center gap-0.5 border transition ${
                isTargetable
                  ? 'bg-amber-500/25 border-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.5)] animate-pulse'
                  : isTurn
                    ? 'bg-emerald-500/20 border-emerald-300'
                    : 'bg-black/45 border-white/15'
              } ${speakingPlayers[opp.id] ? 'ring-4 ring-emerald-400 shadow-[0_0_18px_rgba(52,211,153,0.9)]' : ''}`}
            >
              {bubble && (
                <div className="absolute -bottom-6 inset-x-0 z-30 bg-white text-[#1c1002] text-[10px] font-black rounded-xl px-1.5 py-0.5 shadow-lg truncate">
                  {bubble.emoji ? `${bubble.emoji} ` : ''}{bubble.text}
                </div>
              )}
              <AvatarWithFrame
                src={opp.avatar}
                name={opp.name}
                frameId={opp.activeFrame || 'none'}
                frames={catalog.frames}
                size={38}
                showCrest={true}
                levelBadge={opp.level || 1}
              />
              <span className="text-[10px] leading-tight font-black text-white text-center line-clamp-2 max-w-full mt-0.5">{opp.name}</span>
              <div className="flex items-center gap-1.5 text-[10px] font-bold">
                <span className="text-amber-200">{opp.cardCount} ورقة</span>
                <span className="text-emerald-300">{opp.setsCount} لِمّة</span>
              </div>
              {speakingPlayers[opp.id] && <span className="absolute -top-2 left-1/2 -translate-x-1/2 z-30 text-[10px] font-black bg-emerald-400 text-black px-1.5 py-0.5 rounded-full animate-pulse">🎙️ بيتكلم</span>}
              {opp.immune && <span className="absolute top-1 right-1 text-[9px] font-black bg-emerald-500 text-black px-1 rounded">مناعة</span>}
              {opp.hatShield && <span className="absolute bottom-1 right-1 text-[9px] font-black bg-rose-500 text-white px-1 rounded">هات انت</span>}
              {opp.kdabShield && <span className="absolute bottom-1 left-1 text-[9px] font-black bg-amber-500 text-black px-1 rounded">كداب</span>}
              {opp.skipNext && <span className="absolute top-1 left-1 text-[9px] font-black bg-rose-500 text-white px-1 rounded">تخطي</span>}
            </button>
          );
        })}

      {/* Table Center: Real Card Back Deck + Last Played Card */}
      <div className="absolute inset-0 flex items-center justify-center gap-5 z-30 pointer-events-none">
        <button
          disabled={!isMyTurn || myUniqueNumbers.length > 0}
          aria-label={`الديك، باقي ${roomState.deckCount} كارت${isMyTurn && myUniqueNumbers.length === 0 ? '، اضغط للسحب' : ''}`}
          onClick={() => socket.emit('draw_card')}
          className="pointer-events-auto flex flex-col items-center gap-1 active:scale-95 transition"
        >
          <CardBackPreview skinId={myCardBack} cardBacks={catalog.cardBacks} className="w-16 h-24 shadow-2xl" />
          <span className="text-[10px] font-black bg-black/65 px-2 py-0.5 rounded-full text-amber-200 border border-amber-400/30">
            {isMyTurn && myUniqueNumbers.length === 0 ? 'اسحب من الديك' : 'الديك'}: {roomState.deckCount}
          </span>
        </button>

        <div className="flex flex-col items-center gap-1">
          {roomState.lastPlayedCard ? (
            <img src={getCardImage(roomState.lastPlayedCard)} alt="" className="w-16 h-24 rounded-xl object-cover border-2 border-amber-300/70 shadow-2xl" />
          ) : (
            <div className="w-16 h-24 rounded-xl border-2 border-dashed border-white/25 bg-black/25 flex items-center justify-center text-[10px] font-bold text-white/60">
              الأرض
            </div>
          )}
          <span className="text-[10px] font-black bg-black/65 px-2 py-0.5 rounded-full text-white/80">
            المكشوف: {roomState.discardCount}
          </span>
        </div>

        {/* Active Meme Overlay */}
        {activeMeme && (
          <div className="absolute inset-x-4 top-0 z-40 glass-card border-2 border-amber-400 rounded-2xl p-2 flex items-center gap-2 animate-pop-in">
            <img src={activeMeme.stickerUrl} alt={activeMeme.actor} className="w-12 h-12 object-contain shrink-0" />
            <div className="text-right min-w-0">
              <p className="text-[11px] font-black text-amber-300 truncate">{activeMeme.playerName}</p>
              <p className="text-xs font-black text-white truncate">{activeMeme.stickerText}</p>
            </div>
          </div>
        )}
      </div>
      </div>

      {/* Helper Prompt */}
      {selectedCard ? (
        <div className="text-center text-xs font-black text-[#1c1002] bg-amber-300 rounded-xl py-1 px-2 shadow">
          {selectedCard.type !== 'number' && catalog.actionCards[selectedCard.type] && (
            <span className="block">{catalog.actionCards[selectedCard.type].name}: {catalog.actionCards[selectedCard.type].desc}</span>
          )}
          {isTargetable
            ? 'اضغط على اللاعب المستهدف فوق لتنفيذ الكارت!'
            : ['el3ab_tani', 'mana3a', 'lef_w_erga3', 'od_le7afak'].includes(selectedCard.type) && (isMyTurn || catalog.outOfTurnCards.includes(selectedCard.type))
              ? 'اضغط على الكارت تاني للتنفيذ، أو اضغط أي كارت تاني للإلغاء'
              : !isMyTurn
              ? 'استنى دورك (أو استخدم كروت الرد الدفاعي وقت الطلب)'
              : 'اختر خيار الكارت'}
        </div>
      ) : isMyTurn && myUniqueNumbers.length === 0 ? (
        <div className="text-center text-xs font-black text-[#1c1002] bg-amber-300 rounded-xl py-1 px-2 shadow">
          معندكش أرقام تطلبها — اسحب كارت من الديك في النص
        </div>
      ) : null}

      {speechBubbles[myId] && (
        <div className="self-center z-30 bg-white text-[#1c1002] text-[11px] font-black rounded-xl px-2.5 py-1 shadow-lg max-w-[85%] truncate">
          {speechBubbles[myId].emoji ? `${speechBubbles[myId].emoji} ` : ''}{speechBubbles[myId].text}
        </div>
      )}

      {/* Hand Controls & Cards */}
      <div className="space-y-1.5 z-10">
        <div className="flex items-center justify-between gap-1.5">
          <button onClick={() => setHandSorted(s => !s)} className="px-2.5 py-1 rounded-xl text-[11px] font-black bg-black/55 border border-white/20 text-amber-200">
            {handSorted ? 'مرتّب ✓' : 'ترتيب اليد'}
          </button>
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
            {myUniqueNumbers.filter(v => (mySetCounts[v] || 0) >= 4).map(v => (
              <button
                key={v}
                onClick={() => socket.emit('claim_natural_set', { number: v })}
                className="btn-gold px-2.5 py-1 rounded-xl text-[11px] whitespace-nowrap"
              >
                نزّل لِمّة [{cardNumberLabel(v)}]
              </button>
            ))}
          </div>
          <button onClick={() => setShowTray(t => !t)} className="px-2.5 py-1 rounded-xl text-[11px] font-black bg-purple-700/70 border border-purple-300/40 text-white">
            ملصقات وشات
          </button>
        </div>

        {/* Sticker & Quick Chat Drawer */}
        {showTray && (
          <div className="glass-card rounded-2xl p-2.5 space-y-2 border border-amber-400/40">
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
              {catalog.stickers.map(s => {
                const locked = s.packId !== 'free' && !ownedPacks.includes(s.packId);
                return (
                  <button
                    key={s.id}
                    onClick={() => {
                      if (locked) { onNotify?.(`الملصق ده من باكدج «${catalog.stickerPacks.find(p => p.id === s.packId)?.name || ''}» المقفولة — هتلاقيها في المتجر بعد الجولة، مش هنخرجك من الجيم.`); return; }
                      socket.emit('send_meme_sticker', { stickerId: s.id });
                      setShowTray(false);
                    }}
                    className={`w-12 shrink-0 rounded-xl p-1 border relative ${locked ? 'bg-black/70 border-white/10 opacity-60' : 'bg-black/45 border-amber-400/30'}`}
                  >
                    <img src={s.image} alt={s.actor} className="w-10 h-10 object-contain mx-auto" />
                    <span className="block text-[9px] font-bold text-white/85 leading-tight truncate">{s.actor}</span>
                    {locked && <span className="absolute inset-0 flex items-center justify-center text-sm bg-black/50 rounded-xl">🔒</span>}
                  </button>
                );
              })}
            </div>
            <div className="flex gap-1 overflow-x-auto no-scrollbar">
              {['👍', '👏', '😂', '🔥', '😡', '😭', '😱', '👋', '🤡', '💀'].map(e => (
                <button
                  key={e}
                  onClick={() => { socket.emit('send_reaction', { emoji: e }); setShowTray(false); }}
                  className="px-2.5 py-1 rounded-xl bg-white/10 text-base whitespace-nowrap shrink-0"
                  aria-label={`ريأكشن ${e}`}
                >
                  {e}
                </button>
              ))}
            </div>
            <div className="flex gap-1 overflow-x-auto no-scrollbar">
              {catalog.quickChats.map(c => (
                <button
                  key={c.id}
                  onClick={() => { socket.emit('quick_chat', { text: c.text, emoji: c.emoji }); setShowTray(false); }}
                  className="px-2.5 py-1 rounded-xl bg-white/10 text-[10px] font-bold text-white whitespace-nowrap shrink-0"
                >
                  {c.emoji} {c.text}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* My Hand */}
        <div className="flex items-end justify-start gap-1 overflow-x-auto no-scrollbar pb-1 pt-2 px-0.5">
          {myHand.length === 0 && <p className="w-full text-center text-xs font-bold text-white/70 py-6">إيدك فاضية — {isMyTurn ? 'اسحب من الديك' : 'استنى دورك'}</p>}
          {myHand.map(card => {
            const isSel = selectedCardId === card.id;
            return (
              <button
                key={card.id}
                onClick={() => handleSelectCard(card)}
                aria-pressed={isSel}
                aria-label={card.type === 'number' ? `كارت رقم ${cardNumberLabel(card.value)}` : (catalog.actionCards[card.type]?.name || card.type)}
                className={`hand-card relative shrink-0 w-[56px] min-[420px]:w-[62px] sm:w-[68px] aspect-[2/3] rounded-xl overflow-hidden border-2 transition-transform ${
                  isSel ? '-translate-y-3 border-amber-300 shadow-[0_0_18px_rgba(251,191,36,0.9)]' : 'border-white/25'
                }`}
              >
                <img src={getCardImage(card)} alt="" className={`w-full h-full object-cover ${card.spent ? 'opacity-50 grayscale' : ''}`} />
                {card.spent && <span className="absolute inset-x-0 bottom-0 bg-black/75 text-[9px] font-black text-amber-200 py-0.5">مستعمل — هيترمي في دورك</span>}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between text-[11px] font-bold text-amber-100 px-2 py-1 rounded-xl bg-black/70">
          <span className="font-black text-amber-300 truncate max-w-[38%]">{speakingPlayers[myId] ? '🎙️ بيتكلم • ' : ''}أنا: {me?.name || ''}{me?.hatShield ? ' • هات انت جاهزة' : ''}{me?.kdabShield ? ' • كداب جاهز' : ''}</span>
          <span>لِمّاتي: {me?.setsCount || 0}</span>
          <span>أوراقي: {myHand.length}</span>
          <span className="text-emerald-300">الاتجاه {roomState.direction === 1 ? '↻ مع عقارب الساعة' : '↺ عكس عقارب الساعة'}</span>
        </div>
      </div>

      {/* Ask Showdown Overlay */}
      {askShowdown && (
        <div className="fixed inset-0 pointer-events-none z-40 flex items-center justify-center p-3" role="status" aria-live="assertive">
          <div className="w-full max-w-[440px] rounded-[28px] border-4 border-amber-300 bg-[#1c1002]/95 shadow-[0_0_45px_rgba(245,158,11,.65)] p-4 animate-pop-in">
            <p className="text-center text-[11px] font-black tracking-widest text-amber-300">🔔 حدث على الطاولة</p>
            <div className="mt-2 flex items-center justify-between gap-2">
              <div className="flex flex-col items-center gap-1 w-[96px]">
                <AvatarWithFrame src={askShowdown.askerAvatar} name={askShowdown.askerName} frames={catalog.frames} size={64} showCrest={false} />
                <span className="text-sm leading-tight font-black text-white text-center break-words">{askShowdown.askerName}</span>
              </div>
              <div className="flex-1 text-center">
                <p className="text-base font-black text-white leading-snug">{askShowdown.askerName} طلب من {askShowdown.targetName}</p>
                <div className="mx-auto my-2 w-16 h-16 rounded-full bg-amber-400 border-4 border-white flex items-center justify-center text-3xl font-black text-[#1c1002] shadow-xl">{cardNumberLabel(askShowdown.cardValue)}</div>
                <p className={`text-lg font-black ${askShowdown.success ? 'text-emerald-300' : 'text-rose-300'}`}>{askShowdown.success ? `طلب ناجح! خد ${askShowdown.count || 1} كارت` : 'CATCH! معندوش'}</p>
              </div>
              <div className="flex flex-col items-center gap-1 w-[96px]">
                <AvatarWithFrame src={askShowdown.targetAvatar} name={askShowdown.targetName} frames={catalog.frames} size={64} showCrest={false} />
                <span className="text-sm leading-tight font-black text-white text-center break-words">{askShowdown.targetName}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* REAL Bos Bosa Pick-a-Card Modal */}
      {bosBosaChoose && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="glass-card border-2 border-cyan-400 rounded-3xl p-5 w-full max-w-sm text-center space-y-3">
            <h3 className="text-base font-black text-cyan-300">اختر كارتاً محدداً من يد {bosBosaChoose.targetName}</h3>
            <p className="text-xs text-white/80">هيظهرلك الكارت اللي في المكان اللي تختاره!</p>
            <div className="flex flex-wrap justify-center gap-2 py-2">
              {Array.from({ length: bosBosaChoose.handCount || 1 }).map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => { socket.emit('bos_bosa_pick', { cardIndex: idx }); setBosBosaChoose(null); }}
                  className="hover:scale-105 active:scale-95 transition"
                >
                  <CardBackPreview skinId={myCardBack} cardBacks={catalog.cardBacks} className="w-14 h-20" />
                  <span className="block text-[10px] font-black text-amber-200 mt-1">#{idx + 1}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Bos Bosa Reveal */}
      {peekData && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4" onClick={() => setPeekData(null)}>
          <div className="glass-card border-2 border-cyan-400 rounded-3xl p-5 max-w-xs text-center space-y-3" onClick={e => e.stopPropagation()}>
            <h3 className="text-sm font-black text-cyan-300">كارت #{(peekData.cardIndex || 0) + 1} عند {peekData.targetName}</h3>
            <img src={getCardImage(peekData.card)} alt="" className="w-28 h-40 mx-auto rounded-2xl border-2 border-amber-300 shadow-2xl object-cover" />
            <p className="text-xs font-black text-white">{peekData.card?.type === 'number' ? `رقم ${cardNumberLabel(peekData.card.value)}` : (catalog.actionCards[peekData.card?.type]?.name || '')}</p>
            <button onClick={() => setPeekData(null)} className="btn-gold w-full py-2 rounded-xl text-xs font-black">تمام</button>
          </div>
        </div>
      )}

      {/* Liar Prompt */}
      {liarPrompt && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="glass-card border-2 border-amber-400 rounded-3xl p-5 w-full max-w-xs text-center space-y-3">
            <h3 className="text-base font-black text-amber-300">معاك كارت «كداب»!</h3>
            <p className="text-xs text-white">{liarPrompt.askerName} طلب رقم [{cardNumberLabel(liarPrompt.requestedNumber)}]{liarPrompt.count > 1 ? ` ومعاك منه ${liarPrompt.count} كروت هياخدهم كلهم` : ''} — تكذب ولا تديهوله؟</p>
            <div className="flex gap-2">
              <button onClick={() => { socket.emit('liar_decision', { lie: true }); setLiarPrompt(null); }} className="flex-1 btn-ruby py-2.5 rounded-xl text-xs">اكذب (+15 EXP)</button>
              <button onClick={() => { socket.emit('liar_decision', { lie: false }); setLiarPrompt(null); }} className="flex-1 btn-emerald py-2.5 rounded-xl text-xs">قول الحقيقة</button>
            </div>
          </div>
        </div>
      )}

      {/* Hat Enta Prompt */}
      {hatEntaPrompt && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="glass-card border-2 border-rose-400 rounded-3xl p-5 w-full max-w-xs text-center space-y-3">
            <h3 className="text-base font-black text-rose-300">رد فعل: هات انت!</h3>
            <p className="text-xs text-white">{hatEntaPrompt.askerName} طلب [{cardNumberLabel(hatEntaPrompt.requestedNumber)}] منك!</p>
            <div className="flex gap-2">
              <button onClick={() => { socket.emit('counter_with_hat_enta'); setHatEntaPrompt(null); }} className="flex-1 btn-ruby py-2.5 rounded-xl text-xs">اعكس الطلب!</button>
              <button onClick={() => { socket.emit('ignore_hat_enta'); setHatEntaPrompt(null); }} className="flex-1 bg-white/15 py-2.5 rounded-xl text-xs font-black">عدّيها</button>
            </div>
          </div>
        </div>
      )}

      {/* Action Modal (Magnatees / Special / Joker / Badl Edain / Herbaiya) */}
      {activeModal && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4" onClick={() => setActiveModal(null)}>
          <div className="glass-card border-2 border-amber-400 rounded-3xl p-4 w-full max-w-sm space-y-3 text-right" onClick={e => e.stopPropagation()}>
            <h3 className="text-base font-black text-amber-300">{catalog.actionCards[activeModal.type]?.name}</h3>
            <p className="text-xs text-white/80 leading-relaxed">{catalog.actionCards[activeModal.type]?.desc}</p>

            {['magnatees', 'joker'].includes(activeModal.type) && (
              <div className="flex flex-wrap gap-1.5">
                {myUniqueNumbers.filter(v => activeModal.type !== 'joker' || (mySetCounts[v] || 0) >= 3).length === 0 && (
                  <p className="text-xs font-bold text-amber-200">{activeModal.type === 'joker' ? 'الجوكر بيكمل لِمّة بس لو معاك 3 كروت من نفس الرقم — لسه معندكش.' : 'معندكش أرقام في إيدك تطلبها بالمغناطيس.'}</p>
                )}
                {myUniqueNumbers
                  .filter(v => activeModal.type !== 'joker' || (mySetCounts[v] || 0) >= 3)
                  .map(v => (
                    <button key={v} onClick={() => setModalValue(v)} className={`px-3 py-1.5 rounded-xl text-xs font-black ${modalValue === v ? 'bg-amber-400 text-[#1c1002]' : 'bg-black/55 text-white border border-white/20'}`}>
                      {cardNumberLabel(v)}
                    </button>
                  ))}
              </div>
            )}

            {activeModal.type === 'special' && (
              <>
                <div className="flex flex-wrap gap-1.5">
                  {Array.from({ length: 13 }).map((_, v) => (
                    <button key={v} onClick={() => setModalValue(v)} className={`px-2.5 py-1 rounded-lg text-xs font-black ${modalValue === v ? 'bg-cyan-400 text-[#041e2e]' : 'bg-black/55 text-white border border-white/20'}`}>
                      {cardNumberLabel(v)}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {opponents.map(o => {
                    const idx = roomState.players.findIndex(p => p.id === o.id);
                    return (
                      <button key={o.id} onClick={() => setModalTarget(idx)} className={`py-2 px-2 rounded-xl text-xs font-black ${modalTarget === idx ? 'bg-amber-400 text-[#1c1002]' : 'bg-black/55 text-white border border-white/20'}`}>
                        {o.name}
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {activeModal.type === 'badl_edain' && (
              <div className="space-y-2">
                <p className="text-xs text-white/80">اختر لاعباً لتبدّل معه (أو لاعبين لتبدّل بينهما):</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {opponents.map(o => {
                    const idx = roomState.players.findIndex(p => p.id === o.id);
                    const picked = modalTarget === idx || modalTarget2 === idx;
                    return (
                      <button
                        key={o.id}
                        onClick={() => {
                          if (modalTarget === null) setModalTarget(idx);
                          else if (modalTarget === idx) setModalTarget(null);
                          else if (modalTarget2 === idx) setModalTarget2(null);
                          else setModalTarget2(idx);
                        }}
                        className={`py-2 px-2 rounded-xl text-xs font-black ${picked ? 'bg-purple-500 text-white border border-white' : 'bg-black/55 text-white border border-white/20'}`}
                      >
                        {modalTarget === idx ? '① ' : modalTarget2 === idx ? '② ' : ''}{o.name}
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-white/70">{modalTarget === null ? 'اختر لاعباً واحداً للتبديل معك، أو لاعبين للتبديل بينهما.' : modalTarget2 === null ? 'هيتبدل معاك. اختر لاعباً ثانياً لو عايز تبدّل بين اتنين غيرك.' : 'هيتبدلوا مع بعض، وإيدك زي ما هي.'}</p>
              </div>
            )}

            {activeModal.type === 'herbaiya' && (
              <div className="space-y-2">
                {validHerbaiyaActions.length ? (
                  <div className="flex flex-wrap gap-1.5">
                    {validHerbaiyaActions.map(c => (
                      <button key={c.type} onClick={() => { setCopiedAction(c.type); setModalValue(null); setModalTarget(null); setModalTarget2(null); }} className={`px-3 py-1.5 rounded-xl text-xs font-black ${copiedAction === c.type ? 'bg-purple-400 text-black' : 'bg-black/55 text-white border border-white/20'}`}>
                        {catalog.actionCards[c.type]?.name}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-amber-200">لم ينزل أي كارت أكشن قابل للتقليد على الأرض بعد!</p>
                )}
                {copiedAction && catalog.actionCards[copiedAction] && (
                  <p className="text-[11px] font-bold text-purple-200">{catalog.actionCards[copiedAction].name}: {catalog.actionCards[copiedAction].desc}</p>
                )}
                {copiedAction === 'magnatees' && myUniqueNumbers.length === 0 && (
                  <p className="text-xs font-bold text-amber-200">معندكش أرقام في إيدك تطلبها بالمغناطيس — اختر كارت تاني تقلده.</p>
                )}
                {copiedAction === 'magnatees' && (
                  <div className="flex flex-wrap gap-1.5">
                    {myUniqueNumbers.map(v => (
                      <button key={v} onClick={() => setModalValue(v)} className={`px-3 py-1.5 rounded-xl text-xs font-black ${modalValue === v ? 'bg-amber-400 text-[#1c1002]' : 'bg-black/55 text-white border border-white/20'}`}>{cardNumberLabel(v)}</button>
                    ))}
                  </div>
                )}
                {copiedAction === 'special' && (
                  <div className="flex flex-wrap gap-1.5">
                    {Array.from({ length: 13 }).map((_, v) => (
                      <button key={v} onClick={() => setModalValue(v)} className={`px-2.5 py-1 rounded-lg text-xs font-black ${modalValue === v ? 'bg-cyan-400 text-[#041e2e]' : 'bg-black/55 text-white border border-white/20'}`}>{cardNumberLabel(v)}</button>
                    ))}
                  </div>
                )}
                {copiedAction === 'joker' && (
                  <div className="flex flex-wrap gap-1.5">
                    {myUniqueNumbers.filter(v => (mySetCounts[v] || 0) >= 3).length === 0 && (
                      <p className="text-xs font-bold text-amber-200">الجوكر بيكمل لِمّة بس لو معاك 3 كروت من نفس الرقم — لسه معندكش.</p>
                    )}
                    {myUniqueNumbers.filter(v => (mySetCounts[v] || 0) >= 3).map(v => (
                      <button key={v} onClick={() => setModalValue(v)} className={`px-3 py-1.5 rounded-xl text-xs font-black ${modalValue === v ? 'bg-amber-400 text-[#1c1002]' : 'bg-black/55 text-white border border-white/20'}`}>{cardNumberLabel(v)}</button>
                    ))}
                  </div>
                )}
                {copiedAction === 'hat_enta' && <p className="text-[11px] font-bold text-purple-200">هتتجهز كدرع رد فعل: أول ما حد يطلب منك رقم تقدر تعكس الطلب عليه مرة واحدة.</p>}
                {copiedAction === 'kdab' && <p className="text-[11px] font-bold text-purple-200">هيتجهز كدرع رد فعل: تقدر تكذب مرة واحدة لما حد يطلب رقم معاك.</p>}
                {['special', 'bos_bosa', 'sayad', 'msh_shaifak', 'kefaya_3leik', 'badl_edain'].includes(copiedAction) && (
                  <div className="grid grid-cols-2 gap-1.5">
                    {opponents.map(o => {
                      const idx = roomState.players.findIndex(p => p.id === o.id);
                      const picked = modalTarget === idx || modalTarget2 === idx;
                      return (
                        <button key={o.id} onClick={() => {
                          if (copiedAction !== 'badl_edain') { setModalTarget(idx); return; }
                          if (modalTarget === null) setModalTarget(idx);
                          else if (modalTarget === idx) setModalTarget(null);
                          else if (modalTarget2 === idx) setModalTarget2(null);
                          else setModalTarget2(idx);
                        }} className={`py-2 px-2 rounded-xl text-xs font-black ${picked ? 'bg-amber-400 text-[#1c1002]' : 'bg-black/55 text-white border border-white/20'}`}>{o.name}</button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <div className="flex gap-2">
              <button disabled={!modalReady} onClick={submitActionModal} className={`flex-1 py-2 rounded-xl text-xs font-black ${modalReady ? 'btn-gold' : 'bg-white/10 text-white/40 cursor-not-allowed'}`}>{modalReady ? 'تنفيذ' : 'اختر الأول'}</button>
              <button onClick={() => setActiveModal(null)} className="px-4 py-2 rounded-xl text-xs font-bold bg-white/10 text-white">إلغاء</button>
            </div>
          </div>
        </div>
      )}

      {/* Joker Showdown */}
      {roomState.status === 'joker_showdown' && roomState.jokerChallenge && (
        <div className="fixed inset-0 z-50 bg-black/88 flex items-center justify-center p-4">
          <div className="glass-card border-2 border-amber-400 rounded-3xl p-5 w-full max-w-sm text-center space-y-3">
            <h3 className="text-base font-black text-amber-300">مواجهة الجوكر!</h3>
            <p className="text-xs text-white">
              {roomState.jokerChallenge.isChallengerMe
                ? `معاك الكارت اليتيم [${cardNumberLabel(roomState.jokerChallenge.orphanValue)}] — خمّن مين استخدم الجوكر (معاك 30 ثانية):`
                : `${roomState.jokerChallenge.challengerName} يخمن الآن صاحب الجوكر...`}
            </p>
            {roomState.jokerChallenge.isChallengerMe && (
              <div className="space-y-2">
                {roomState.jokerChallenge.possibleTargets.map(t => (
                  <button key={t.id} onClick={() => socket.emit('submit_joker_guess', { targetPlayerId: t.id })} className="w-full py-2 rounded-xl bg-black/60 border border-amber-400/50 text-xs font-black text-white flex items-center justify-center gap-2">
                    <AvatarWithFrame src={t.avatar} name={t.name} frameId={t.activeFrame} frames={catalog.frames} size={28} showCrest={false} />
                    <span>{t.name} ({t.setsCount} لِمّة)</span>
                  </button>
                ))}
                <button onClick={() => socket.emit('skip_joker_guess')} className="w-full py-2 rounded-xl bg-white/10 text-xs font-bold">تخطي المخاطرة</button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tiebreaker Screen — official rule: tied leaders replay */}
      {roomState.status === 'tiebreaker' && (
        <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4">
          <div className="glass-card border-2 border-amber-400 rounded-3xl p-5 w-full max-w-sm text-center space-y-3 animate-pop-in">
            <h2 className="text-xl font-black text-amber-300">تعادل في الصدارة! 🤝</h2>
            <p className="text-sm font-black text-emerald-300">
              جولة حسم {roomState.tiebreakerRound || 1} بين {roomState.players.filter(p => (roomState.tiebreakerIds || []).includes(p.id)).map(p => p.name).join(' و ')}
            </p>
            <p className="text-[11px] font-bold text-white/70">بتبدأ بعد ثواني تلقائياً، من غير رسوم إضافية، والباقي بيتفرج. لو اتعادلوا تاني تتكرر لحد ما يبقى قائد واحد.</p>
            <div className="space-y-1 text-xs">
              {roomState.players.slice().sort((a, b) => b.score - a.score).map((p) => (
                <div key={p.id} className={`flex items-center justify-between px-3 py-1.5 rounded-xl border ${(roomState.tiebreakerIds || []).includes(p.id) ? 'bg-amber-500/20 border-amber-300' : 'bg-black/40 border-white/10'}`}>
                  <span className="font-black text-white">{p.name}{p.id === myId ? ' (انت)' : ''}{(roomState.tiebreakerIds || []).includes(p.id) ? ' ⚔️' : ''}</span>
                  <span className="font-black text-amber-300">{p.score} لِمّة{p.score > p.setsCount ? ' (منها +1 كا+تش)' : ''}</span>
                </div>
              ))}
            </div>
            <button onClick={onLeave} className="w-full bg-white/15 py-2.5 rounded-xl text-xs font-black text-white">الرئيسية</button>
          </div>
        </div>
      )}

      {/* Game Over Screen */}
      {roomState.status === 'gameover' && (
        <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4">
          <div className="glass-card border-2 border-amber-400 rounded-3xl p-5 w-full max-w-sm text-center space-y-3 animate-pop-in">
            <h2 className="text-xl font-black text-amber-300">انتهت الجولة!</h2>
            <p className="text-sm font-black text-emerald-300">الفائز: {roomState.winner}</p>
            {roomState.prizePoolCoins > 0 && (
              <p className="text-[11px] font-bold text-amber-200">جائزة الفائز: {formatNumber(roomState.prizePoolCoins)} كاتشاية (90% من رسوم دخول الطاولة {formatNumber(roomState.collectedFees || 0)} كاتشاية)</p>
            )}

            {matchRewards && (
              <div className="bg-black/50 rounded-2xl p-3 border border-amber-400/40 space-y-1">
                <p className="text-xs font-black text-amber-200">{matchRewards.isBotTraining ? 'مكافأة التدريب' : 'مكافأة الجولة (محفوظة بحسابك)'}</p>
                <div className="flex justify-center gap-3 text-xs font-black">
                  <span className="text-emerald-300">+{formatNumber(matchRewards.exp)} EXP</span>
                  {matchRewards.coins > 0 && <span className="text-amber-300">+{formatNumber(matchRewards.coins)} <CoinIcon /></span>}
                  {matchRewards.gems > 0 && <span className="text-cyan-300">+{formatNumber(matchRewards.gems)} <GemIcon /></span>}
                </div>
                {matchRewards.accessoryBonusExp > 0 && (
                  <p className="text-[11px] font-bold text-emerald-300">منها +{formatNumber(matchRewards.accessoryBonusExp)} EXP مكافأة كماليات (+{matchRewards.accessoryBonusPct}%)</p>
                )}
                {(matchRewards.levelUpRewards || []).map(r => (
                  <p key={r.level} className="text-[11px] font-black text-amber-200">🎉 ليفل {r.level}: +{formatNumber(r.coins)} كاتشاية + {r.gems} جوهرة</p>
                ))}
              </div>
            )}

            <div className="space-y-1 text-xs">
              {(() => {
                const sorted = roomState.players.slice().sort((a, b) => ((roomState.winnerIds || []).includes(b.id) ? 1 : 0) - ((roomState.winnerIds || []).includes(a.id) ? 1 : 0) || b.score - a.score);
                return sorted.map((p) => {
                  const rank = sorted.findIndex(x => x.score === p.score);
                  return (
                    <div key={p.id} className={`flex items-center justify-between px-3 py-1.5 rounded-xl border ${p.id === myId ? 'bg-amber-500/20 border-amber-300' : 'bg-black/40 border-white/10'}`}>
                      <span className="font-black text-white">{['🥇', '🥈', '🥉'][rank] || `#${rank + 1}`} {p.name}{p.id === myId ? ' (انت)' : ''}</span>
                      <span className="font-black text-amber-300">{p.score} لِمّة{p.score > p.setsCount ? ' (منها +1 كا+تش)' : ''}</span>
                    </div>
                  );
                });
              })()}
            </div>

            <div className="flex gap-2">
              {roomState.players[0]?.id === myId && !confirmRematch && (
                <button onClick={() => setConfirmRematch(true)} className="flex-1 btn-gold py-2.5 rounded-xl text-xs font-black">
                  ريماتش جديد{rematchFee > 0 ? ` (${formatNumber(rematchFee)} كاتشاية)` : ' (مجاني)'}
                </button>
              )}
              <button onClick={onLeave} className="flex-1 bg-white/15 py-2.5 rounded-xl text-xs font-black text-white">الرئيسية</button>
            </div>
            {confirmRematch && roomState.players[0]?.id === myId && (
              <div className="bg-black/50 rounded-2xl p-3 border border-amber-400/40 space-y-2">
                <p className="text-xs font-black text-amber-200">
                  {rematchFee > 0
                    ? `الريماتش هيخصم رسم دخول ${formatNumber(rematchFee)} كاتشاية من كل لاعب بشري على الطاولة. متأكد؟`
                    : 'الريماتش ده مجاني (طاولة بوتات/تدريب). تبدأ؟'}
                </p>
                <div className="flex gap-2">
                  <button onClick={() => { setConfirmRematch(false); socket.emit('rematch'); }} className="flex-1 btn-gold py-2 rounded-xl text-xs font-black">أيوه، ابدأ الريماتش</button>
                  <button onClick={() => setConfirmRematch(false)} className="flex-1 bg-white/15 py-2 rounded-xl text-xs font-black text-white">إلغاء</button>
                </div>
              </div>
            )}
            {roomState.players[0]?.id !== myId && <p className="text-[11px] font-bold text-white/70">المضيف هو اللي يقدر يبدأ ريماتش.</p>}
          </div>
        </div>
      )}

      {/* Leave confirmation during active play */}
      {confirmLeave && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4" role="alertdialog" aria-label="تأكيد الخروج من الجولة">
          <div className="glass-card border-2 border-rose-400 rounded-3xl p-5 w-full max-w-xs text-center space-y-3">
            <h3 className="text-base font-black text-rose-300">تخرج من الجولة؟</h3>
            <p className="text-xs text-white/85">الجولة شغالة دلوقتي، وخروجك هيسيب مكانك فيها ومش هتقدر ترجع لنفس الجولة.</p>
            <div className="flex gap-2">
              <button onClick={() => { setConfirmLeave(false); onLeave(); }} className="flex-1 btn-ruby py-2.5 rounded-xl text-xs">أيوه، اخرج</button>
              <button onClick={() => setConfirmLeave(false)} className="flex-1 btn-emerald py-2.5 rounded-xl text-xs">كمّل لعب</button>
            </div>
          </div>
        </div>
      )}

      {/* Log Drawer */}
      {showLog && (
        <div className="fixed inset-y-0 left-0 w-72 max-w-[85vw] z-50 bg-[#120424]/95 border-r border-amber-400/40 p-3 flex flex-col gap-2">
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <h3 className="text-base font-black text-amber-300">📜 سجل اللعب</h3>
            <button onClick={() => setShowLog(false)} aria-label="قفل السجل" className="w-10 h-10 rounded-full bg-rose-600 text-white font-black">✕</button>
          </div>
          <div className="flex-1 overflow-y-auto space-y-1.5 text-xs">
            {!(roomState.logs || []).length && <p className="text-white/60 text-center py-6">لسه مفيش أحداث.</p>}
            {(roomState.logs || []).slice().reverse().map((l, i) => (
              <p key={i} className="bg-white/5 rounded-xl px-2.5 py-1.5 text-amber-100">{l}</p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
