import React, { useEffect, useState } from 'react';
import AvatarWithFrame from './AvatarWithFrame';
import { apiFetch, formatNumber } from '../lib/config';

export default function PlayerProfileModal({ player, currentUser, catalog, onClose, onEditSelf, isMuted, onToggleMutePlayer, onReportPlayer }) {
  const [fetchedProfile, setFetchedProfile] = useState(null);
  const isSelf = Boolean(currentUser && player && (
    player.isSelf ||
    (player.userId && player.userId === currentUser.id) ||
    (player.id && player.id === currentUser.id && !player.isBot && typeof player.id === 'number')
  ));

  useEffect(() => {
    setFetchedProfile(null);
    const targetUserId = player && !player.isBot && !isSelf ? (player.userId || (typeof player.id === 'number' ? player.id : null)) : null;
    if (!targetUserId) return;
    let alive = true;
    apiFetch(`/api/profile/${targetUserId}`).then(({ ok, data }) => {
      if (alive && ok && data.profile) setFetchedProfile(data.profile);
    }).catch(() => {});
    return () => { alive = false; };
  }, [player, isSelf]);

  if (!player || !catalog) return null;

  // Strictly use authoritative server data — NEVER fall back to viewer's own wallet/EXP!
  const source = isSelf ? currentUser : (fetchedProfile || player);
  const exp = Math.max(0, Number(source?.exp ?? 0));
  const levelInfo = source?.level_info || (() => {
    const level = Math.floor(Math.sqrt(exp / 250)) + 1;
    const curBase = (level - 1) * (level - 1) * 250;
    const nextBase = level * level * 250;
    return {
      level,
      title: catalog.levelTitles?.[Math.min(5, Math.floor((level - 1) / 5))] || 'لاعب',
      pct: Math.min(100, Math.round(((exp - curBase) / Math.max(1, nextBase - curBase)) * 100)),
      expRemaining: Math.max(0, nextBase - exp)
    };
  })();

  const avatarSrc = source?.avatar || player.avatar || '/avatars/saeedi.png';
  const activeFrame = source?.active_frame || source?.activeFrame || 'none';
  const displayName = source?.username || source?.name || player.name || 'لاعب';
  const match = avatarSrc.match(/avatars\/([a-z0-9_]+)\.png/i);
  const charId = (match && catalog.accessories?.[match[1]]) ? match[1] : 'saeedi';
  const accessories = catalog.accessories?.[charId] || [];
  const accessoryBonusPct = accessories
    .filter(acc => levelInfo.level >= acc.level)
    .reduce((sum, acc) => sum + (catalog.accessoryTiers?.[acc.level]?.expBonusPct || 0), 0);
  const nextRewardCfg = catalog.levelUpReward;
  const nextLevelReward = nextRewardCfg ? {
    level: levelInfo.level + 1,
    coins: Math.min(nextRewardCfg.maxCoins, nextRewardCfg.baseCoins + nextRewardCfg.coinsPerLevel * (levelInfo.level - 1)),
    gems: Math.min(nextRewardCfg.maxGems, nextRewardCfg.baseGems + Math.floor((levelInfo.level - 1) / nextRewardCfg.gemsEveryLevels))
  } : null;

  const setsCount = typeof player.setsCount === 'number'
    ? player.setsCount
    : Array.isArray(player.sets)
      ? player.sets.length
      : Number(source?.sets_completed || 0);

  const renderAccessoryCard = (acc) => {
    const unlocked = levelInfo.level >= acc.level;
    const tier = catalog.accessoryTiers?.[acc.level] || catalog.accessoryTiers?.[1];
    return (
      <div
        key={acc.id || acc.name}
        className="w-20 rounded-2xl p-1.5 flex flex-col items-center justify-center text-center transition"
        style={{
          background: unlocked ? tier.bg : 'rgba(15, 10, 24, 0.72)',
          border: `2px solid ${unlocked ? tier.border : 'rgba(255,255,255,0.16)'}`,
          boxShadow: unlocked ? tier.glow : 'none'
        }}
      >
        {unlocked && typeof acc.icon==='string' && acc.icon.startsWith('/') ? <img src={`${acc.icon}?v=20261230b`} alt="" className="w-9 h-9 object-contain mb-1" /> : <span className="text-2xl leading-none mb-1">{unlocked ? acc.icon : '🔒'}</span>}
        <span className={`text-[11px] font-black leading-tight ${unlocked ? 'text-white' : 'text-slate-300'}`}>
          {acc.name}
        </span>
        <span
          className="text-[10px] font-extrabold mt-0.5 px-1.5 rounded-full"
          style={{ color: unlocked ? tier.color : '#94a3b8', background: 'rgba(0,0,0,0.4)' }}
        >
          {{1:'مصقولة',5:'فريدة',10:'نخبة',20:'خارقة'}[acc.level] || tier.label} • ليفل {acc.level}
        </span>
        <span className="text-[10px] font-black text-emerald-300 mt-0.5">+{tier.expBonusPct || 0}% EXP</span>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-[500] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-3xl p-4 border-2 border-amber-400/70 text-center space-y-3 animate-pop-in"
        style={{ background: 'radial-gradient(circle at 50% 25%, #3b1260, #160628 68%, #0b0214)' }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-black bg-amber-400 text-[#1c1002] rounded-full px-2.5 py-0.5 whitespace-nowrap">
            Lv {levelInfo.level}
          </span>
          <h3 className="text-lg font-black text-amber-300 truncate">{displayName}</h3>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-rose-600 text-white font-black shrink-0">✕</button>
        </div>

        {/* Title & EXP Progress */}
        <div className="bg-black/45 rounded-2xl p-2.5 border border-white/10 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-black">
            <span className="text-cyan-300">{levelInfo.title}</span>
            <span className="text-amber-200">{formatNumber(exp)} EXP</span>
          </div>
          <div className="h-2.5 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-l from-amber-400 via-yellow-300 to-emerald-400 rounded-full transition-all duration-500"
              style={{ width: `${levelInfo.pct}%` }}
            />
          </div>
          <p className="text-[11px] font-bold text-emerald-300">
            باقي {formatNumber(levelInfo.expRemaining)} EXP للوصول إلى ليفل {levelInfo.level + 1}
          </p>
          <p className="text-[11px] font-bold text-amber-200">
            {isSelf ? 'كمالياتك' : 'كمالياته'}: +{accessoryBonusPct}% EXP من الجولات
            {nextLevelReward ? ` • مكافأة ليفل ${nextLevelReward.level}: ${formatNumber(nextLevelReward.coins)} كاتشاية + ${nextLevelReward.gems} جوهرة` : ''}
          </p>
        </div>

        {/* Avatar with Frame + 4 Bright Accessories */}
        <div className="flex items-center justify-center gap-2.5 py-2">
          <div className="flex flex-col gap-2">
            {accessories.slice(0, 2).map(renderAccessoryCard)}
          </div>
          <div className="flex flex-col items-center">
            <AvatarWithFrame
              src={avatarSrc}
              name={displayName}
              frameId={activeFrame}
              frames={catalog.frames}
              size={108}
            />
            <span className="mt-2 text-[11px] font-bold text-amber-200/90">
              {source?.vip_rank || (player.isBot ? 'بوت ذكي' : 'ضيف')}
            </span>
          </div>
          <div className="flex flex-col gap-2">
            {accessories.slice(2, 4).map(renderAccessoryCard)}
          </div>
        </div>

        {/* Stats — Own Wallet ONLY on Self Profile! */}
        {isSelf ? (
          <div className="grid grid-cols-4 gap-2">
            {[
              { label: 'الكاتشايات', val: formatNumber(currentUser.coins), cls: 'text-amber-300' },
              { label: 'الجواهر', val: formatNumber(currentUser.gems), cls: 'text-cyan-300' },
              { label: 'الانتصارات', val: formatNumber(currentUser.games_won), cls: 'text-emerald-300' },
              { label: 'اللمّات', val: formatNumber(setsCount), cls: 'text-purple-300' }
            ].map(s => (
              <div key={s.label} className="rounded-xl bg-black/50 border border-white/15 py-2">
                <div className="text-[10px] font-bold text-white/70">{s.label}</div>
                <div className={`text-sm font-black mt-0.5 ${s.cls}`}>{s.val}</div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: 'الانتصارات', val: formatNumber(source?.games_won ?? 0), cls: 'text-emerald-300' },
              { label: 'الجولات', val: formatNumber(source?.games_played ?? 0), cls: 'text-sky-300' },
              { label: 'اللمّات', val: formatNumber(setsCount), cls: 'text-amber-300' }
            ].map(s => (
              <div key={s.label} className="rounded-xl bg-black/50 border border-white/15 py-2">
                <div className="text-[10px] font-bold text-white/70">{s.label}</div>
                <div className={`text-sm font-black mt-0.5 ${s.cls}`}>{s.val}</div>
              </div>
            ))}
          </div>
        )}

        {!isSelf && !player.isBot && (onToggleMutePlayer || onReportPlayer) && (
          <div className="flex gap-2 pt-1">
            {onToggleMutePlayer && (
              <button onClick={onToggleMutePlayer} className={`flex-1 py-2.5 rounded-xl text-xs font-black border ${isMuted ? 'bg-emerald-600 text-white border-emerald-300' : 'bg-white/10 text-white border-white/20'}`}>
                {isMuted ? '🔊 شيل الكتم' : '🔇 اكتم شاته وملصقاته'}
              </button>
            )}
            {onReportPlayer && (
              <button onClick={onReportPlayer} className="flex-1 py-2.5 rounded-xl text-xs font-black bg-rose-700/70 text-white border border-rose-400/50">
                🚩 بلّغ الإدارة عنه
              </button>
            )}
          </div>
        )}

        <div className="flex gap-2 pt-1">
          {isSelf && onEditSelf && (
            <button onClick={() => { onClose(); onEditSelf(); }} className="flex-1 btn-gold py-2.5 rounded-xl text-xs font-black">
              تخصيص الشخصية والإطار
            </button>
          )}
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl text-xs font-black bg-white/10 text-white border border-white/20">
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
}
