import React from 'react';

function FrameCrest({ tier, accent, primary }) {
  if (tier === 'legendary') {
    return (
      <svg viewBox="0 0 36 22" className="w-6 h-4 drop-shadow-[0_0_6px_rgba(251,191,36,0.9)]">
        <path d="M3 18 L7 6 L14 13 L18 3 L22 13 L29 6 L33 18 Z" fill={primary} stroke={accent} strokeWidth="1.5" strokeLinejoin="round" />
        <circle cx="18" cy="3" r="2.2" fill={accent} />
      </svg>
    );
  }
  if (tier === 'epic') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 drop-shadow-[0_0_6px_rgba(192,132,252,0.95)]">
        <polygon points="12,1 18,12 12,23 6,12" fill={primary} stroke={accent} strokeWidth="1.6" />
        <polygon points="12,5 15,12 12,19 9,12" fill={accent} />
      </svg>
    );
  }
  if (tier === 'rare') {
    return (
      <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 drop-shadow-[0_0_5px_rgba(251,191,36,0.8)]">
        <path d="M12 2 L14.8 9.2 L22 12 L14.8 14.8 L12 22 L9.2 14.8 L2 12 L9.2 9.2 Z" fill={accent} stroke={primary} strokeWidth="1" />
      </svg>
    );
  }
  return null;
}

export default function AvatarWithFrame({
  src,
  name = '',
  frameId = 'none',
  frames = [],
  size = 56,
  className = '',
  showCrest = true,
  levelBadge = null
}) {
  const frame = frames.find(f => f.id === frameId) || frames[0] || {
    id: 'none', tier: 'common', primary: '#64748b', secondary: '#334155', accent: '#cbd5e1', glow: 'rgba(148,163,184,0.2)', animated: false
  };
  const pad = frame.id === 'none' ? 2 : Math.max(3, Math.round(size * 0.08));
  const outer = size + pad * 2;
  const ringBg = `conic-gradient(from 0deg, ${frame.primary}, ${frame.secondary}, ${frame.accent}, ${frame.secondary}, ${frame.primary})`;
  const safeSrc = src && (src.startsWith('/') || src.startsWith('http') || src.startsWith('./avatars/'))
    ? src.replace(/^\.\//, '/')
    : '/avatars/saeedi.png';

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${className}`}
      style={{ width: outer, height: outer }}
    >
      {/* Glowing Outer Ring */}
      <div
        className={`absolute inset-0 rounded-full ${frame.animated ? 'frame-aura-spin' : ''}`}
        style={{
          background: ringBg,
          boxShadow: `0 0 ${Math.max(8, Math.round(size * 0.25))}px ${frame.glow}`
        }}
      />
      {/* Metallic inner rim */}
      <div
        className="absolute rounded-full bg-[#120720]"
        style={{ inset: Math.max(2, pad - 1) }}
      />
      {/* Portrait */}
      <img
        src={safeSrc}
        alt={name}
        width={size}
        height={size}
        className="relative rounded-full object-cover bg-[#1c0c30] z-[1]"
        style={{ width: size, height: size }}
      />
      {/* Top SVG Crest */}
      {showCrest && frame.id !== 'none' && frame.tier !== 'common' && size >= 40 && (
        <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-[2] pointer-events-none">
          <FrameCrest tier={frame.tier} accent={frame.accent} primary={frame.primary} />
        </div>
      )}
      {/* Optional Level Pill */}
      {levelBadge !== null && (
        <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 z-[3] px-1.5 py-0.2 rounded-full text-[9px] font-black bg-amber-400 text-[#1c1002] border border-[#1a092a] shadow whitespace-nowrap">
          Lv {levelBadge}
        </span>
      )}
    </div>
  );
}
