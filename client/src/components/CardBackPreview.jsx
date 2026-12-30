import React from 'react';

export default function CardBackPreview({ skinId = 'classic', cardBacks = [], className = 'w-12 h-16', style = {} }) {
  const skin = cardBacks.find(c => c.id === skinId) || cardBacks[0] || {
    id: 'classic', type: 'image', image: '/cards/card_back.png', bg: 'linear-gradient(145deg,#f59e0b,#92400e)', border: '#fde68a', emblem: 'CATCH'
  };

  if (skin.id === 'classic' || skin.id === 'gold_pharaoh' || skin.emblem === 'eye_of_horus') {
    return (
      <div className={`rounded-xl overflow-hidden border-2 border-amber-300 shadow-[0_0_18px_rgba(245,158,11,.45)] shrink-0 relative ${className}`} style={{ background:'radial-gradient(circle at 50% 38%,#0f766e 0%,#134e4a 42%,#7f1d1d 78%,#451a03 100%)', ...style }} aria-label="خلفية كروت فرعونية">
        <div className="absolute inset-1 rounded-lg border border-amber-200/80" />
        <div className="absolute inset-2 rounded-md border border-amber-400/40" style={{backgroundImage:'repeating-linear-gradient(45deg,rgba(253,224,71,.16) 0 2px,transparent 2px 9px),repeating-linear-gradient(-45deg,rgba(45,212,191,.14) 0 2px,transparent 2px 9px)'}} />
        <div className="absolute inset-x-0 top-1 text-center text-[10px] tracking-[.35em] text-amber-200">☥ 𓂀 ☥</div>
        <svg viewBox="0 0 48 36" className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[72%] drop-shadow-[0_2px_6px_rgba(0,0,0,.9)]" fill="none" aria-hidden="true">
          <path d="M5 18C10 10 17 7 24 7C31 7 38 10 43 18C38 24 31 27 24 27C17 27 10 24 5 18Z" stroke="#fde68a" strokeWidth="2.6" fill="rgba(8,47,73,.55)" />
          <circle cx="24" cy="17" r="5" fill="#f59e0b" /><circle cx="24" cy="17" r="2.2" fill="#082f49" />
          <path d="M18 26L15 33M24 27L24 34M30 26L33 32" stroke="#fde68a" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <div className="absolute inset-x-0 bottom-1 text-center text-[9px] font-black tracking-widest text-amber-100">𓆣 كاتش 𓆣</div>
      </div>
    );
  }
  if (skin.type === 'image' && skin.image) {
    return (
      <div className={`rounded-lg overflow-hidden border border-amber-300/70 shadow-md shrink-0 ${className}`} style={style}>
        <img src={skin.image} alt={skin.name || 'Card Back'} className="w-full h-full object-cover" />
      </div>
    );
  }

  return (
    <div
      className={`rounded-lg border-2 shadow-md relative flex items-center justify-center overflow-hidden shrink-0 ${className}`}
      style={{ background: skin.bg, borderColor: skin.border, ...style }}
    >
      <div className="absolute inset-1 rounded border border-white/30" />
      {skin.emblem === 'eye_of_horus' ? (
        <svg viewBox="0 0 48 36" className="w-8 h-6 z-[1] drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]" fill="none" aria-label="Pharaoh Eye">
          <path d="M5 18C10 10 17 7 24 7C31 7 38 10 43 18C38 24 31 27 24 27C17 27 10 24 5 18Z" stroke="#fef08a" strokeWidth="2.6" fill="rgba(30,58,138,0.45)" />
          <circle cx="24" cy="17" r="4.8" fill="#fef08a" />
          <circle cx="24" cy="17" r="2.2" fill="#1e3a8a" />
          <path d="M18 26L15 33M24 27L24 34M30 26L33 32" stroke="#fef08a" strokeWidth="2" strokeLinecap="round" />
          <path d="M6 12C12 5 20 3 28 3C34 3 39 5 43 9" stroke="#fde047" strokeWidth="2" strokeLinecap="round" />
        </svg>
      ) : (
        <span className="text-[10px] sm:text-xs font-black text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)] z-[1]">
          {skin.emblem}
        </span>
      )}
    </div>
  );
}
