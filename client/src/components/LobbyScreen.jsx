import React, { useState } from 'react';
import AvatarWithFrame from './AvatarWithFrame';

export default function LobbyScreen({
  roomState, myId, catalog, onLeave, onStart, onAddBot, onRemoveBot,
  onUpdateSettings, onPlayerClick, onToggleVoice, voiceActive, voiceMuted, voiceStatus, onToggleMute, onOpenSettings,
  friends = [], onInviteFriend
}) {
  const isHost = roomState.players[0]?.id === myId;
  const shareUrl = `${window.location.origin}/?room=${roomState.code}`;

  const [copied, setCopied] = useState(false);
  const [shareNotice, setShareNotice] = useState('');

  async function handleCopyCode() {
    try {
      await navigator.clipboard.writeText(roomState.code);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = roomState.code;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleShare() {
    const text = `تعال العب معايا كاتش أونلاين على طاولة [${roomState.code}]!\n${shareUrl}`;
    if (navigator.share) {
      navigator.share({ title: 'CATCH VIP', text, url: shareUrl }).catch((err) => {
        if (err && err.name !== 'AbortError') setShareNotice('المشاركة مش متاحة على الجهاز ده، استخدم زر نسخ وابعت الكود بنفسك.');
      });
      return;
    }
    setShareNotice('المشاركة مش متاحة على الجهاز ده، استخدم زر نسخ وابعت الكود بنفسك.');
  }

  return (
    <div className="w-full h-[100dvh] max-w-[480px] mx-auto portrait-game-bg flex flex-col p-3 gap-3 select-none">
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
        <button onClick={onLeave} className="btn-ruby px-3 py-1.5 rounded-xl text-xs">خروج</button>
        <span className="text-xs font-black text-amber-300">طاولة #{roomState.code}</span>
        <div className="flex gap-1.5">
          <button onClick={onOpenSettings} className="px-2.5 py-1.5 rounded-xl text-xs font-bold bg-white/10 border border-white/20 text-white" title="الإعدادات">⚙</button>
          {voiceActive && (
            <button onClick={onToggleMute} className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border ${voiceMuted ? 'bg-rose-600 border-rose-300 text-white' : 'bg-white/10 border-white/20 text-white'}`}>
              {voiceMuted ? 'مكتوم 🔇' : 'كتم'}
            </button>
          )}
          <button onClick={onToggleVoice} className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border ${voiceActive ? 'bg-emerald-600 border-emerald-400 text-white' : 'bg-white/10 border-white/20 text-white'}`}>
            {!voiceActive ? 'المايك' : voiceStatus === 'connected' ? '🎙️ مايك متصل' : voiceStatus === 'failed' ? '⚠️ المايك فشل الاتصال' : voiceStatus === 'waiting' ? '🎙️ مايك شغال — مستني لاعبين' : '🎙️ المايك بيتصل…'}
          </button>
        </div>
      </div>

      <div className="glass-card rounded-2xl p-3 text-center space-y-2">
        <p className="text-xs text-amber-100/80 font-bold">كود الدعوة لصحابك</p>
        <div className="flex items-center justify-center gap-2">
          <button onClick={handleCopyCode} title="اضغط لنسخ الكود" className="text-3xl font-black tracking-[0.25em] text-amber-300 bg-black/60 px-5 py-1.5 rounded-2xl border border-amber-400/50" dir="ltr">
            {roomState.code}
          </button>
          <button onClick={handleCopyCode} className="btn-emerald px-3.5 py-2.5 rounded-xl text-xs">{copied ? 'اتنسخ ✓' : 'نسخ'}</button>
          <button onClick={handleShare} className="px-3.5 py-2.5 rounded-xl text-xs font-black bg-white/10 border border-white/20 text-white">مشاركة</button>
        </div>
        {shareNotice && <p className="text-[11px] font-bold text-rose-300">{shareNotice}</p>}
      </div>

      <div className="glass-card rounded-2xl p-2.5 space-y-1.5">
        <p className="text-[11px] font-black text-amber-200">دعوة الأصدقاء للطاولة</p>
        {friends.length ? (
          <div className="flex gap-1.5 overflow-x-auto pb-0.5">
            {friends.map(f => {
              const alreadyIn = roomState.players.some(pl => pl.userId === f.id);
              return (
                <button
                  key={f.id}
                  disabled={alreadyIn || roomState.players.length >= (roomState.maxPlayers || 8)}
                  onClick={() => onInviteFriend && onInviteFriend(f.id, f.username)}
                  className={`shrink-0 px-2.5 py-1.5 rounded-xl text-[11px] font-black border ${alreadyIn ? 'bg-white/5 border-white/10 text-white/40' : 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'}`}
                >
                  {alreadyIn ? `${f.username} ✓ في الطاولة` : `ادعُ ${f.username}${f.isOnline ? ' 🟢' : ''}`}
                </button>
              );
            })}
          </div>
        ) : (
          <p className="text-[11px] font-bold text-white/60">مفيش أصدقاء لسه — ضيف صحابك من تبويب الأصدقاء أو ابعتلهم كود الدعوة.</p>
        )}
      </div>

      <div className="flex-1 overflow-y-auto grid grid-cols-2 gap-2.5 content-start">
        {roomState.players.map(p => (
          <button
            key={p.id}
            onClick={() => onPlayerClick(p)}
            className={`glass-card rounded-2xl p-3 flex flex-col items-center gap-1.5 border ${
              p.id === myId ? 'border-amber-400 bg-amber-500/10' : 'border-white/15'
            }`}
          >
            <AvatarWithFrame
              src={p.avatar}
              name={p.name}
              frameId={p.activeFrame || 'none'}
              frames={catalog.frames}
              size={58}
              levelBadge={p.level || 1}
            />
            <p className="text-xs font-black text-white truncate max-w-full mt-1">{p.name}</p>
            <span className="text-[10px] font-bold text-amber-200/80">
              {p.isHost ? 'المضيف' : p.isBot ? 'بوت ذكي' : 'لاعب'}
            </span>
          </button>
        ))}
      </div>

      {isHost ? (
        <div className="glass-card rounded-2xl p-3 space-y-2.5">
          <p className="text-[11px] font-black text-amber-200">البوتات ({roomState.players.filter(p => p.isBot).length}) — الطاولة {roomState.players.length}/{roomState.maxPlayers || 8}</p>
          <div className="grid grid-cols-2 gap-2">
            <button disabled={roomState.players.length >= (roomState.maxPlayers || 8)} onClick={onAddBot} className={`py-2 rounded-xl text-xs font-black ${roomState.players.length >= (roomState.maxPlayers || 8) ? 'bg-white/10 text-white/40 cursor-not-allowed' : 'btn-blue'}`}>+ إضافة بوت</button>
            <button disabled={!roomState.players.some(p => p.isBot)} onClick={onRemoveBot} className={`py-2 rounded-xl text-xs font-black ${roomState.players.some(p => p.isBot) ? 'bg-white/10 border border-white/20 text-white' : 'bg-white/5 text-white/40 cursor-not-allowed'}`}>- إزالة بوت</button>
          </div>
          <p className="text-[11px] font-black text-amber-200">سرعة الدور</p>
          <div className="grid grid-cols-3 gap-1.5 text-[11px]">
            {[{ id: 'fast', label: 'سريع (20ث)' }, { id: 'normal', label: 'متوازن (45ث)' }, { id: 'relaxed', label: 'رايق (60ث)' }].map(s => (
              <button
                key={s.id}
                onClick={() => onUpdateSettings({ turnSpeed: s.id })}
                className={`py-1.5 rounded-xl font-black ${roomState.turnSpeed === s.id ? 'bg-amber-400 text-[#1c1002]' : 'bg-black/50 text-white/80 border border-white/10'}`}
              >
                {s.label}
              </button>
            ))}
          </div>
          <p className="text-[11px] font-black text-amber-200">شرط الفوز</p>
          <div className="grid grid-cols-2 gap-1.5 text-[11px]">
            {[{ id: 'full_deck', label: 'إنهاء الديك' }, { id: 'first_to_3', label: 'أول 3 لِمّات' }].map(w => (
              <button
                key={w.id}
                onClick={() => onUpdateSettings({ winTarget: w.id })}
                className={`py-1.5 rounded-xl font-black ${roomState.winTarget === w.id ? 'bg-emerald-400 text-[#032219]' : 'bg-black/50 text-white/80 border border-white/10'}`}
              >
                {w.label}
              </button>
            ))}
          </div>
          {!roomState.isBotTraining && roomState.players.some(pl => pl.isBot) && (
            <p className="text-[11px] font-bold text-amber-200 bg-amber-950/60 border border-amber-400/40 rounded-xl p-2 text-center">الطاولة فيها بوتات: الدخول مجاني تماماً ومكافآت الجولة مكافآت تدريب بس — مفيش رسوم ولا جوائز عملات.</p>
          )}
          <button
            disabled={roomState.players.length < roomState.minPlayers}
            onClick={onStart}
            className={`w-full py-3 rounded-2xl text-sm font-black ${roomState.players.length >= roomState.minPlayers ? 'btn-gold' : 'bg-white/10 text-white/40 cursor-not-allowed'}`}
          >
            {roomState.players.length >= roomState.minPlayers ? 'ابدأ الجولة الآن' : `محتاج ${roomState.minPlayers - roomState.players.length} لاعبين/بوتات`}
          </button>
        </div>
      ) : (
        <div className="glass-card rounded-2xl p-3 text-center text-xs font-bold text-amber-200 space-y-1">
          <p>في انتظار المضيف لبدء الجولة...</p>
          <p className="text-[11px] text-white/75">سرعة الدور: {{ fast: 'سريع (20ث)', normal: 'متوازن (45ث)', relaxed: 'رايق (60ث)' }[roomState.turnSpeed] || roomState.turnSpeed} • الفوز: {roomState.winTarget === 'first_to_3' ? 'أول 3 لِمّات' : 'إنهاء الديك'} • الطاولة {roomState.players.length}/{roomState.maxPlayers || 8}</p>
        </div>
      )}
    </div>
  );
}
