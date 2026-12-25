import React from 'react';

export default function CardBackPreview({ skinId = 'classic', cardBacks = [], className = 'w-12 h-16', style = {} }) {
  const skin = cardBacks.find(c => c.id === skinId) || cardBacks[0] || {
    id: 'classic', type: 'image', image: '/cards/card_back.png', bg: 'linear-gradient(145deg,#f59e0b,#92400e)', border: '#fde68a', emblem: 'CATCH'
  };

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
