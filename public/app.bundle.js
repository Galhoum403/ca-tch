const {
  useState,
  useEffect,
  useRef,
  useMemo
} = React;
const AVATARS = ['😎', '👑', '🦁', '🐺', '🦅', '🐉', '🎩', '🦊', '🐯', '💀', '🔥', '⚡', '🎭', '💎', '🥷', '🧞', '🪙', '🥊'];
const renderAvatar = (av, cls = 'w-10 h-10 object-cover rounded-full shrink-0') => typeof av === 'string' && (av.endsWith('.png') || av.includes('/avatars/')) ? /*#__PURE__*/React.createElement("img", {
  src: av,
  alt: "",
  className: cls
}) : av;
const MEME_STICKERS = [{
  emoji: '😂',
  text: 'ههههه'
}, {
  emoji: '🔥',
  text: 'نااار'
}, {
  emoji: '😤',
  text: 'ياااا'
}, {
  emoji: '💀',
  text: 'خلاص'
}, {
  emoji: '🤡',
  text: 'مهرج'
}, {
  emoji: '👏',
  text: 'عاش'
}, {
  emoji: '😈',
  text: 'هيهيهي'
}, {
  emoji: '🥺',
  text: 'رحمة'
}];

// Famous Egyptian Comic Meme Reaction Stickers

const CHARACTER_ACCESSORIES = {
  fan: [{
    icon: '⚽',
    name: 'كورة',
    level: 1
  }, {
    icon: '👟',
    name: 'جزمة كورة',
    level: 5
  }, {
    icon: '🧢',
    name: 'كاب',
    level: 10
  }, {
    icon: '🏆',
    name: 'كاس',
    level: 10
  }],
  qahwagy: [{
    icon: '🍵',
    name: 'كوباية شاي',
    level: 1
  }, {
    icon: '🦯',
    name: 'عكاز',
    level: 5
  }, {
    icon: '👳',
    name: 'عمة',
    level: 10
  }, {
    icon: '🫖',
    name: 'براد دهب',
    level: 10
  }],
  saeedi: [{
    icon: '👕',
    name: 'جلباب صعيدي',
    level: 1
  }, {
    icon: '🐎',
    name: 'حصان أصيل',
    level: 5
  }, {
    icon: '👳',
    name: 'عمة صعيدي',
    level: 10
  }, {
    icon: '🔫',
    name: 'بندقية صعيدي',
    level: 10
  }],
  grandma: [{
    icon: '🧶',
    name: 'تريكو',
    level: 1
  }, {
    icon: '👓',
    name: 'نضارة',
    level: 5
  }, {
    icon: '👜',
    name: 'شنطة',
    level: 10
  }, {
    icon: '👑',
    name: 'تاج الحاجة',
    level: 10
  }],
  pharaoh: [{
    icon: '🔱',
    name: 'صولجان',
    level: 1
  }, {
    icon: '🐍',
    name: 'كوبرا',
    level: 5
  }, {
    icon: '☀️',
    name: 'قرص الشمس',
    level: 10
  }, {
    icon: '👑',
    name: 'تاج الفرعون',
    level: 10
  }],
  kid: [{
    icon: '🐔',
    name: 'فرخة',
    level: 1
  }, {
    icon: '🪀',
    name: 'يويو',
    level: 5
  }, {
    icon: '🎒',
    name: 'شنطة مدرسة',
    level: 10
  }, {
    icon: '🚀',
    name: 'صاروخ',
    level: 10
  }],
  nubian: [{
    icon: '🥁',
    name: 'طبلة',
    level: 1
  }, {
    icon: '🎨',
    name: 'ألوان نوبية',
    level: 5
  }, {
    icon: '⛵',
    name: 'مركب نيل',
    level: 10
  }, {
    icon: '🌟',
    name: 'نجمة النوبة',
    level: 10
  }],
  fisherman: [{
    icon: '🎣',
    name: 'صنارة',
    level: 1
  }, {
    icon: '🐟',
    name: 'سمكة',
    level: 5
  }, {
    icon: '⚓',
    name: 'مرساة',
    level: 10
  }, {
    icon: '🚢',
    name: 'سفينة',
    level: 10
  }],
  girl: [{
    icon: '🎀',
    name: 'فيونكة',
    level: 1
  }, {
    icon: '🧸',
    name: 'دبدوب',
    level: 5
  }, {
    icon: '🌸',
    name: 'وردة',
    level: 10
  }, {
    icon: '💎',
    name: 'ألماسة',
    level: 10
  }],
  chameleon: [{
    icon: '🌿',
    name: 'ورقة شجر',
    level: 1
  }, {
    icon: '🦎',
    name: 'حرباية صغيرة',
    level: 5
  }, {
    icon: '🌈',
    name: 'قوس قزح',
    level: 10
  }, {
    icon: '👑',
    name: 'تاج الحرباية',
    level: 10
  }]
};
const getCharIdFromAvatar = av => {
  const m = typeof av === 'string' && av.match(/avatars\/(\w+)\.png/);
  return m ? m[1] : null;
};
const getLevelInfo = exp => {
  const level = Math.floor(Math.sqrt((exp || 0) / 250)) + 1;
  const curBase = Math.pow(level - 1, 2) * 250;
  const nextBase = Math.pow(level, 2) * 250;
  const pct = Math.min(100, Math.round(((exp || 0) - curBase) / Math.max(1, nextBase - curBase) * 100));
  const titles = ['مبتدئ', 'لاعب', 'محترف', 'خبير', 'أسطورة', 'ملك كاتش'];
  const title = titles[Math.min(titles.length - 1, Math.floor((level - 1) / 5))];
  return {
    level,
    pct,
    title,
    nextBase
  };
};
const AVATAR_FRAMES = [{
  id: 'gold',
  name: 'الإطار الذهبي',
  cost: 50,
  ring: 'linear-gradient(135deg,#f6d365,#b8860b,#ffe9a8,#8a6508)',
  glow: '0 0 14px rgba(255,200,60,.8)'
}, {
  id: 'silver',
  name: 'الإطار الفضي',
  cost: 40,
  ring: 'linear-gradient(135deg,#f5f7fa,#9aa5b1,#ffffff,#6b7280)',
  glow: '0 0 12px rgba(200,210,225,.8)'
}, {
  id: 'diamond',
  name: 'الإطار الألماسي',
  cost: 150,
  ring: 'linear-gradient(135deg,#b8f1ff,#4fc3f7,#ffffff,#7c4dff)',
  glow: '0 0 18px rgba(120,220,255,.95)'
}, {
  id: 'ramadan',
  name: 'إطار رمضان',
  cost: 80,
  ring: 'linear-gradient(135deg,#0f5132,#d4af37,#14532d,#f6d365)',
  glow: '0 0 14px rgba(212,175,55,.8)'
}, {
  id: 'y2027',
  name: 'إطار 2027',
  cost: 100,
  ring: 'linear-gradient(135deg,#ff5f6d,#ffc371,#7c4dff,#00c9ff)',
  glow: '0 0 16px rgba(255,120,180,.85)'
}, {
  id: 'pharaoh',
  name: 'الإطار الفرعوني',
  cost: 120,
  ring: 'linear-gradient(135deg,#c9a227,#003366,#d4af37,#7a4a12)',
  glow: '0 0 14px rgba(201,162,39,.85)'
}, {
  id: 'crown',
  name: 'إطار التاج الملكي',
  cost: 200,
  ring: 'linear-gradient(135deg,#ffe259,#ff7518,#fff3b0,#b8860b)',
  glow: '0 0 20px rgba(255,190,40,.95)'
}, {
  id: 'dragon',
  name: 'إطار التنين الناري',
  cost: 180,
  ring: 'linear-gradient(135deg,#ff3d00,#ff9100,#7f0000,#ffd600)',
  glow: '0 0 18px rgba(255,90,0,.9)'
}, {
  id: 'ice',
  name: 'إطار التلج',
  cost: 90,
  ring: 'linear-gradient(135deg,#e0f7fa,#4fc3f7,#ffffff,#0288d1)',
  glow: '0 0 16px rgba(140,225,255,.9)'
}, {
  id: 'neon',
  name: 'إطار النيون',
  cost: 90,
  ring: 'linear-gradient(135deg,#00ffcc,#ff00e5,#00c9ff,#7c4dff)',
  glow: '0 0 18px rgba(255,0,229,.85)'
}, {
  id: 'royal',
  name: 'الإطار الملكي البنفسجي',
  cost: 160,
  ring: 'linear-gradient(135deg,#7b1fa2,#d4af37,#4a148c,#f6d365)',
  glow: '0 0 16px rgba(170,80,255,.9)'
}, {
  id: 'falcon',
  name: 'إطار الصقر الذهبي',
  cost: 220,
  ring: 'linear-gradient(135deg,#f6d365,#8a6508,#ffffff,#b8860b)',
  glow: '0 0 20px rgba(246,211,101,.95)'
}];
const FrameWrap = ({
  frameId,
  children,
  size = 56
}) => {
  const f = AVATAR_FRAMES.find(x => x.id === frameId);
  if (!f) return /*#__PURE__*/React.createElement(React.Fragment, null, children);
  const orn = {
    gold: '👑',
    silver: '✨',
    diamond: '💎',
    ramadan: '🌙',
    y2027: '🎆',
    pharaoh: '𓂀',
    crown: '👑',
    dragon: '🐉',
    ice: '❄️',
    neon: '⚡',
    royal: '🟣',
    falcon: '🦅'
  }[frameId] || '';
  return /*#__PURE__*/React.createElement("span", {
    style: {
      display: 'inline-flex',
      padding: 7,
      borderRadius: '50%',
      position: 'relative',
      background: f.ring,
      boxShadow: f.glow,
      lineHeight: 0
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      borderRadius: '50%',
      overflow: 'hidden',
      display: 'inline-flex',
      width: size,
      height: size,
      alignItems: 'center',
      justifyContent: 'center',
      background: '#1a0b2e'
    }
  }, children), /*#__PURE__*/React.createElement("span", {
    style: {
      position: 'absolute',
      top: -12,
      left: '50%',
      transform: 'translateX(-50%)',
      fontSize: 20,
      filter: 'drop-shadow(0 0 6px gold)'
    }
  }, orn));
};
const COMIC_MEME_STICKERS = [{
  id: 'adel_catch',
  actor: 'عادل إمام',
  movie: 'مجاني',
  quote: 'كاتش! مش معايا',
  image: './stickers/adel_catch.png',
  pack: 'مجاني',
  cost: 0,
  sound: 'banter'
}, {
  id: 'henedi_shock',
  actor: 'محمد هنيدي',
  movie: 'مجاني',
  quote: 'يا لهوي! خد الكارت',
  image: './stickers/henedi_shock.png',
  pack: 'مجاني',
  cost: 0,
  sound: 'banter'
}, {
  id: 'lomby_kdab',
  actor: 'اللمبي',
  movie: 'مجاني',
  quote: 'كداب؟ أنا؟ أبداً',
  image: './stickers/lomby_kdab.png',
  pack: 'مجاني',
  cost: 0,
  sound: 'banter'
}, {
  id: 'alaa_dead',
  actor: 'علاء ولي الدين',
  movie: 'مجاني',
  quote: 'اعمل نفسك ميت',
  image: './stickers/alaa_dead.png',
  pack: 'مجاني',
  cost: 0,
  sound: 'banter'
}, {
  id: 'samir_lamma',
  actor: 'سمير غانم',
  movie: 'مجاني',
  quote: 'يا حلاوة! لمّة',
  image: './stickers/samir_lamma.png',
  pack: 'مجاني',
  cost: 0,
  sound: 'banter'
}, {
  id: 'hasan_shock',
  actor: 'حسن حسني',
  movie: 'باكدج النجوم',
  quote: 'إيه ده يا بني!',
  image: './stickers/hasan_shock.png',
  pack: 'باكدج النجوم',
  cost: 50,
  sound: 'banter'
}, {
  id: 'helmy_blind',
  actor: 'أحمد حلمي',
  movie: 'باكدج النجوم',
  quote: 'أنا مش شايفك',
  image: './stickers/helmy_blind.png',
  pack: 'باكدج النجوم',
  cost: 50,
  sound: 'banter'
}, {
  id: 'karim_hat',
  actor: 'كريم عبد العزيز',
  movie: 'باكدج النجوم',
  quote: 'هات انت!',
  image: './stickers/karim_hat.png',
  pack: 'باكدج النجوم',
  cost: 50,
  sound: 'banter'
}, {
  id: 'chico_spin',
  actor: 'شيكو',
  movie: 'باكدج النجوم',
  quote: 'لف وارجع',
  image: './stickers/chico_spin.png',
  pack: 'باكدج النجوم',
  cost: 50,
  sound: 'banter'
}, {
  id: 'hesham_peek',
  actor: 'هشام ماجد',
  movie: 'باكدج النجوم',
  quote: 'بص بصة',
  image: './stickers/hesham_peek.png',
  pack: 'باكدج النجوم',
  cost: 50,
  sound: 'banter'
}, {
  id: 'akram_measure',
  actor: 'صلاح عبد الله',
  movie: 'باكدج الملوك',
  quote: 'على قد لحافك',
  image: './stickers/akram_measure.png',
  pack: 'باكدج الملوك',
  cost: 100,
  sound: 'banter'
}, {
  id: 'bayoumi_stop',
  actor: 'بيومي فؤاد',
  movie: 'باكدج الملوك',
  quote: 'كفاية عليك!',
  image: './stickers/bayoumi_stop.png',
  pack: 'باكدج الملوك',
  cost: 100,
  sound: 'banter'
}, {
  id: 'ramadan_king',
  actor: 'محمد رمضان',
  movie: 'باكدج الملوك',
  quote: 'أنا الملك هنا',
  image: './stickers/ramadan_king.png',
  pack: 'باكدج الملوك',
  cost: 100,
  sound: 'banter'
}, {
  id: 'mekky_kabir',
  actor: 'يحيى الفخراني',
  movie: 'باكدج الملوك',
  quote: 'كبير أوي عليك',
  image: './stickers/mekky_kabir.png',
  pack: 'باكدج الملوك',
  cost: 100,
  sound: 'banter'
}, {
  id: 'ashraf_special',
  actor: 'أحمد السقا',
  movie: 'باكدج الملوك',
  quote: 'اسبيشيال يا وحش',
  image: './stickers/ashraf_special.png',
  pack: 'باكدج الملوك',
  cost: 100,
  sound: 'banter'
}];
const RADIAL_REACTIONS = [{
  emoji: '👍',
  text: 'لايك!'
}, {
  emoji: '👏',
  text: 'عاش!'
}, {
  emoji: '😂',
  text: 'ههههه'
}, {
  emoji: '🔥',
  text: 'ناااار'
}, {
  emoji: '😡',
  text: 'متغاظ!'
}, {
  emoji: '😭',
  text: 'حرااام'
}, {
  emoji: '😱',
  text: 'يا ساتر!'
}, {
  emoji: '👋',
  text: 'سلام!'
}, {
  emoji: '🤡',
  text: 'مهرج'
}, {
  emoji: '💀',
  text: 'شطبت!'
}];
const ACTION_INFO = {
  magnatees: {
    name: 'مغناطيس',
    color: 'teal',
    desc: 'يسحب الرقم من كل اللاعبين'
  },
  special: {
    name: 'سبيشيال',
    color: 'teal',
    desc: 'اطلب رقم مش في إيدك'
  },
  el3ab_tani: {
    name: 'العب تاني',
    color: 'teal',
    desc: 'دور إضافي فوراً'
  },
  od_le7afak: {
    name: 'قد لحافك',
    color: 'teal',
    desc: 'اسرق لِمّة برقم كروت إيدك'
  },
  badl_edain: {
    name: 'بدل إيدي',
    color: 'teal',
    desc: 'بدل ورقك مع خصم'
  },
  bos_bosa: {
    name: 'بص بصة',
    color: 'teal',
    desc: 'بص على كارت سري عند حد'
  },
  sayad: {
    name: 'صياد',
    color: 'teal',
    desc: 'اسحب كارت عشوائي من لاعب'
  },
  hat_enta: {
    name: 'هات انت',
    color: 'ruby',
    desc: 'اعكس الطلب وخد انت'
  },
  kefaya_3leik: {
    name: 'كفاية عليك',
    color: 'ruby',
    desc: 'وقف اللاعب بعد أول طلب'
  },
  msh_shaifak: {
    name: 'مش شايفك',
    color: 'ruby',
    desc: 'تخطي دور اللاعب القادم'
  },
  mana3a: {
    name: 'مناعة',
    color: 'ruby',
    desc: 'حماية كاملة لمدة راوند'
  },
  lef_w_erga3: {
    name: 'لف وارجع',
    color: 'ruby',
    desc: 'اعكس اتجاه اللعب'
  },
  kdab: {
    name: 'كداب',
    color: 'ruby',
    desc: 'اكذب وقول معيش الكارت'
  },
  joker: {
    name: 'جوكر 🃏',
    color: 'gold',
    desc: '3 كروت + جوكر = لِمّة سرية'
  },
  herbaiya: {
    name: 'الحرباية',
    color: 'purple',
    desc: 'قلد أي كارت من الأرض'
  }
};

// Red Action Cards that can be played at ANY time (even outside player's turn)
const ANY_TIME_CARDS = ['msh_shaifak', 'mana3a', 'lef_w_erga3', 'kefaya_3leik', 'hat_enta', 'kdab'];

// Comprehensive Card Superpowers & Strategy Guide
const CARD_DETAILS_GUIDE = {
  magnatees: {
    name: 'مغناطيس 🧲',
    category: 'أكشن هجومي جماعي ⚡',
    badgeClass: 'bg-teal-500/20 text-teal-300 border-teal-400',
    when: 'في دورك فقط',
    power: 'بتختار أي رقم موجود في إيدك، والمغناطيس بيسحب كل الكروت من نفس الرقم ده من جميع اللاعبين على الطاولة في ضربة واحدة!',
    proTip: 'العبها لما تكون عارف إن أكتر من خصم معاهم نفس الرقم عشان تلم الـ 4 كروت وتقفل لِمّة في ثانية.'
  },
  special: {
    name: 'سبيشيال 💎',
    category: 'أكشن هجومي حر 🎯',
    badgeClass: 'bg-cyan-500/20 text-cyan-300 border-cyan-400',
    when: 'في دورك فقط',
    power: 'بيسمحلك تطلب أي رقم في اللعبة من أي لاعب تختاره، حتى لو الرقم ده مش معاك في إيدك أصلاً!',
    proTip: 'ممتاز لمباغتة الخصم اللي عمال يجمع كروت معينة أو عشان تاخد منه كارت قفل اللعبة.'
  },
  el3ab_tani: {
    name: 'العب تاني 🔄',
    category: 'أكشن تكتيكي ⏳',
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-400',
    when: 'في دورك فقط',
    power: 'بيديك دور إضافي فوراً! الدور مش هيلف للي بعدك وتقدر تطلب أو تلعب كارت تاني وراه.',
    proTip: 'استخدمه قبل ما تسحب أو لما تكون عايز تكسر خطة اللعب وتعمل حركتين ورا بعض.'
  },
  od_le7afak: {
    name: 'قد لحافك 📜',
    category: 'سرقة لِمّة كاملة 👑',
    badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-400',
    when: 'في دورك فقط',
    power: 'لو عدد الكروت اللي في إيدك يطابق رقم لِمّة جمعها أي لاعب، بتسرق اللِمّة دي كاملة لنفسك وتتحسب في نقاطك!',
    proTip: 'عد كروت إيدك بدقة؛ أول ما عدد كروتك يساوي رقم لِمّة عند خصمك اسرقها فوراً.'
  },
  badl_edain: {
    name: 'بدل إيدي 🤝',
    category: 'قلب موازين الجولة 🔄',
    badgeClass: 'bg-purple-500/20 text-purple-300 border-purple-400',
    when: 'في دورك فقط',
    power: 'بتبدل كل الكروت اللي في إيدك مع كل كروت أي لاعب تاني على الطاولة في لحظة واحدة.',
    proTip: 'لو إيدك فيها كارت أو اتنين بس وخصمك معاه 6 أو 7 كروت، بدّل معاه وورطه!'
  },
  bos_bosa: {
    name: 'بص بصة 👁️',
    category: 'كشف الأوراق 🕵️',
    badgeClass: 'bg-blue-500/20 text-blue-300 border-blue-400',
    when: 'في دورك فقط',
    power: 'بتكشف كارت عشوائي سري من إيد أي لاعب تختاره عشان تعرف إيه اللي مخبيه.',
    proTip: 'استخدمه قبل ما تطلب رقم عشان تتأكد مين معاه الرقم المطلوب.'
  },
  sayad: {
    name: 'صياد 🎯',
    category: 'صيد عشوائي 🏹',
    badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-400',
    when: 'في دورك فقط',
    power: 'بتسحب كارت عشوائي من إيد أي لاعب وتضمه لإيدك مباشرة.',
    proTip: 'كارت سريع بيزود كروتك ويقلل كروت الخصم بدون شروط.'
  },
  hat_enta: {
    name: 'هات انت ✋',
    category: 'دفاع وهجوم مضاد ⚡',
    badgeClass: 'bg-red-500/20 text-red-300 border-red-400',
    when: 'في أي وقت (رد دفاعي سريع)',
    power: 'لو لاعب طلب منك رقم أو نجح في أخذ كارت، بتلعب الكارت ده فوراً عشان توقفه وتسحب الدور منه ويبقى دورك انت!',
    proTip: 'احتفظ بيه دايماً كدرع سري مفاجئ لسرقة الدور في اللحظات الحاسمة.'
  },
  kefaya_3leik: {
    name: 'كفاية عليك 🖐️',
    category: 'دفاع وقفل الدور 🛑',
    badgeClass: 'bg-red-600/20 text-red-300 border-red-500',
    when: 'في أي وقت (رد دفاعي)',
    power: 'لما لاعب يطلب وينجح ويكون عايز يكمل دوره، العبها عليه عشان تنهي دوره فوراً وتجبره يمرر الدور للي بعده.',
    proTip: 'اقطع بيه سلسلة نجاح الخصم قبل ما يقفل لِمّة كاملة.'
  },
  msh_shaifak: {
    name: 'مش شايفك 🙈',
    category: 'تعطيل الخصم ⏭️',
    badgeClass: 'bg-orange-500/20 text-orange-300 border-orange-400',
    when: 'في دورك أو في أي وقت',
    power: 'بتلغى دور اللاعب اللي جاي بعدك وبتخليه ميعرفش يلعب ويتخطى دوره تماماً.',
    proTip: 'العبها على اللاعب اللي بعدك لو عارف إنه جاهز يكسب أو معاه كروت خطيرة.'
  },
  mana3a: {
    name: 'مناعة 🛡️',
    category: 'درع حصين 🛡️',
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-400',
    when: 'في أي وقت (دفاع)',
    power: 'بتديك درع حماية كاملة، مفيش أي لاعب يقدر يطلب منك أي رقم ولا يطبق عليك أي كارت أكشن لمدة دور كامل!',
    proTip: 'فعلها أول ما تلاقي الخصوم بدأوا يركزوا عليك وعايزين يسرقوا منك.'
  },
  lef_w_erga3: {
    name: 'لف وارجع 🔙',
    category: 'تغيير الاتجاه 🔄',
    badgeClass: 'bg-indigo-500/20 text-indigo-300 border-indigo-400',
    when: 'في أي وقت',
    power: 'بيعكس اتجاه دوران اللعب على الطاولة فوراً (من مع عقارب الساعة إلى عكسها والعكس).',
    proTip: 'ابعد الدور عن اللاعب القوي وخليه يرجع للاعب أضعف أو للبوت.'
  },
  kdab: {
    name: 'كداب 🤥',
    category: 'خداع استراتيجي 🎭',
    badgeClass: 'bg-yellow-500/20 text-yellow-300 border-yellow-400',
    when: 'لما حد يطلب منك رقم',
    power: 'لما حد يطلب منك رقم وهو معاك فعلاً، تقدر تكذب وتقول معيش! وتفضل محتفظ بالرقم بدون ما تديهوله.',
    proTip: 'اكذب لما يكون معاك 3 كروت من الرقم عشان تحميهم وتلم الرابع بنفسك.'
  },
  joker: {
    name: 'جوكر 🃏',
    category: 'كارت سحري خارق 🌟',
    badgeClass: 'bg-amber-400/20 text-yellow-300 border-yellow-400',
    when: 'في دورك',
    power: 'الجوكر يقدر يكمل أي 3 كروت من نفس الرقم عشان يقفل لِمّة سرية فورية (3 كروت + جوكر = لِمّة)!',
    proTip: 'أقوى كارت في اللعبة، وفره لحد ما تجمع 3 كروت من أي رقم واقفله لِمّة بنقاط كاملة.'
  },
  herbaiya: {
    name: 'الحرباية 🦎',
    category: 'كارت سحري متعدد ✨',
    badgeClass: 'bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-400',
    when: 'في دورك',
    power: 'الحرباية بتقلد تأثير آخر كارت أكشن موجود في كومة المكشوف على الأرض في نص الطاولة!',
    proTip: 'راقب كارت الأرض، لو نزل مغناطيس أو سبيشيال، الحرباية هتكرر نفس القوة الجبارة.'
  }
};
function getCardDetailedInfo(card) {
  if (!card) return null;
  if (card.type === 'number') {
    if (card.value === 11) {
      return {
        name: 'كارت كا [11] 👑',
        category: 'كارت ملكي ذهبي 🌟',
        badgeClass: 'bg-yellow-500/20 text-yellow-300 border-yellow-400',
        when: 'في دورك فقط',
        power: 'كارت رقم 11 الملكي في كاتش. تجميعه مع لِمّة تش [12] في نفس الجولة بيديك بونص لِمّة إضافية (+1) هدية مجاناً!',
        proTip: 'حاول دايماً تجمع ثنائية كا وتش للحصول على 3 لِمّات بدل اتنين.'
      };
    }
    if (card.value === 12) {
      return {
        name: 'كارت تش [12] 👑',
        category: 'كارت ملكي ذهبي 🌟',
        badgeClass: 'bg-yellow-500/20 text-yellow-300 border-yellow-400',
        when: 'في دورك فقط',
        power: 'كارت رقم 12 الأسطوري في كاتش. يكمل ثنائية CATCH مع كارت كا [11] للحصول على بونص لِمّة كاملة!',
        proTip: 'اطلب كروت تش بذكاء لأنها أغلى كروت على الطاولة.'
      };
    }
    return {
      name: `كارت رقم ${card.value} 🔢`,
      category: 'كروت الأرقام الأساسية 🔢',
      badgeClass: 'bg-amber-500/20 text-amber-200 border-amber-400',
      when: 'في دورك فقط',
      power: `تطلب رقم ${card.value} من أي لاعب تختاره بشرط يكون معاك منه كارت في إيدك. لو معاه الرقم هيدهولك وتكمل دورك! كل 4 كروت من نفس الرقم بتقفل لِمّة سرية.`,
      proTip: 'راقب طلبات الخصوم عشان تعرف مين معاه الرقم وتطلبه منه في التوقيت المناسب.'
    };
  }
  return CARD_DETAILS_GUIDE[card.type] || {
    name: ACTION_INFO[card.type]?.name || card.type,
    category: 'كارت أكشن ⚡',
    badgeClass: 'bg-purple-500/20 text-purple-300 border-purple-400',
    when: ANY_TIME_CARDS.includes(card.type) ? 'في أي وقت ⚡' : 'في دورك فقط ⏱️',
    power: ACTION_INFO[card.type]?.desc || 'كارت أكشن في لعبة كاتش.',
    proTip: 'العب الكارت بتكتيك لتحقيق الفوز.'
  };
}

// Cartoon Avatars inspired by Plan Image 4
const CARTOON_AVATARS = [{
  id: 'saeedi',
  name: 'الحاج فزّاع',
  emoji: '🎭',
  image: './avatars/saeedi.png',
  desc: 'صعيدي ما بيخسرش',
  cost: 0
}, {
  id: 'qahwagy',
  name: 'عم عبده القهوجي',
  emoji: '🎭',
  image: './avatars/qahwagy.png',
  desc: 'شايه مظبوط ولعبه أظبط',
  cost: 20
}, {
  id: 'fan',
  name: 'كابتن حمادة',
  emoji: '🎭',
  image: './avatars/fan.png',
  desc: 'مشجع ما بيهداش',
  cost: 20
}, {
  id: 'grandma',
  name: 'الحاجة أم حسن',
  emoji: '🎭',
  image: './avatars/grandma.png',
  desc: 'هدوء يقفل لمّات',
  cost: 20
}, {
  id: 'pharaoh',
  name: 'الملك رمسيس',
  emoji: '🎭',
  image: './avatars/pharaoh.png',
  desc: 'فرعون الطاولة',
  cost: 50
}, {
  id: 'kid',
  name: 'سيد فرخة',
  emoji: '🎭',
  image: './avatars/kid.png',
  desc: 'سرعة وجرأة',
  cost: 0
}, {
  id: 'nubian',
  name: 'عم حسن النوبي',
  emoji: '🎭',
  image: './avatars/nubian.png',
  desc: 'ضحكته بتخوف الخصم',
  cost: 20
}, {
  id: 'fisherman',
  name: 'ريّس بحري',
  emoji: '🎭',
  image: './avatars/fisherman.png',
  desc: 'صياد كروت من إسكندرية',
  cost: 20
}, {
  id: 'girl',
  name: 'البنوتة لولو',
  emoji: '🎭',
  image: './avatars/girl.png',
  desc: 'كيوت بس بتكسب',
  cost: 20
}, {
  id: 'chameleon',
  name: 'الحرباية',
  emoji: '🎭',
  image: './avatars/chameleon.png',
  desc: 'بيتلون على حسب اللعب',
  cost: 50
}];

// Card Back Skins inspired by Plan Image 5
const CARD_BACK_SKINS = [{
  id: 'classic',
  name: 'كاتش كلاسيك',
  bg: 'from-amber-400 to-amber-600',
  border: 'border-yellow-300',
  cost: 0
}, {
  id: 'purple_radial',
  name: 'الموف الملكي',
  bg: 'from-purple-600 to-indigo-800',
  border: 'border-purple-300',
  cost: 20
}, {
  id: 'gold_pharaoh',
  name: 'الذهب الفرعوني',
  bg: 'from-yellow-400 via-amber-300 to-yellow-600',
  border: 'border-yellow-100',
  cost: 20
}, {
  id: 'crystal_blue',
  name: 'الأزرق الكريستالي',
  bg: 'from-sky-500 to-blue-700',
  border: 'border-sky-300',
  cost: 20
}, {
  id: 'ruby_velvet',
  name: 'المخمل الأحمر',
  bg: 'from-red-600 to-rose-900',
  border: 'border-rose-300',
  cost: 20
}];

// Table Reaction Stickers
const MEME_REACTION_STICKERS = [{
  id: 'm1',
  text: 'حركة غير متوقعة! 😈',
  emoji: '😈',
  label: 'دهاء'
}, {
  id: 'm2',
  text: 'مفاجأة غير متوقعة! 😱',
  emoji: '😱',
  label: 'مفاجأة'
}, {
  id: 'm3',
  text: 'تفكير استراتيجي عميق ☕',
  emoji: '☕',
  label: 'تركيز'
}, {
  id: 'm4',
  text: 'أحسنت اللعب! 👏',
  emoji: '👏',
  label: 'إشادة'
}, {
  id: 'm5',
  text: 'المنافسة مشتعلة! 🔥',
  emoji: '🔥',
  label: 'حماس'
}, {
  id: 'm6',
  text: 'موقف طريف جداً 😂',
  emoji: '😂',
  label: 'ضحك'
}, {
  id: 'm7',
  text: 'أنا جاهز لأي تحدي! 😤',
  emoji: '😤',
  label: 'تحدي'
}, {
  id: 'm8',
  text: 'حظ غير متوقع! 😭',
  emoji: '😭',
  label: 'صدمة'
}, {
  id: 'm9',
  text: 'إصابة دقيقة في الهدف! 🎯',
  emoji: '🎯',
  label: 'دقة'
}, {
  id: 'm10',
  text: 'لحظات الحسم الأخيرة 💀',
  emoji: '💀',
  label: 'حسم'
}];

// Daily Quests with 0 initial progress
const INITIAL_QUESTS = [{
  id: 'q1',
  text: 'العب 3 جولات في أي مود',
  textEn: 'Play 3 rounds in any mode',
  target: 3,
  progress: 0,
  rewardType: 'gems',
  rewardAmount: 5,
  claimed: false
}, {
  id: 'q2',
  text: 'اقفل لِمّة واحدة بالجوكر أو الأرقام',
  textEn: 'Complete 1 set using numbers or Joker',
  target: 1,
  progress: 0,
  rewardType: 'coins',
  rewardAmount: 40,
  claimed: false
}, {
  id: 'q3',
  text: 'مكافأة الدخول اليومية المجانية',
  textEn: 'Daily free login bonus',
  target: 1,
  progress: 1,
  rewardType: 'coins',
  rewardAmount: 30,
  claimed: false
}];

// Bilingual Translations (Arabic / English)
const TRANSLATIONS = {
  ar: {
    playNow: 'العب الآن',
    privateTable: 'طاولة خاصة',
    training: 'تدريب ضد AI',
    botTraining: 'تدريب فوري مع البوتات (أوفلاين)',
    quickTable: 'طاولة سريعة (عامة)',
    privateTableModalTitle: 'طاولة خاصة برمز سري',
    settings: 'إعدادات اللعبة',
    soundFx: 'مؤثرات الصوت',
    editProfile: 'تعديل الملف الشخصي',
    rules: 'قواعد اللعبة الرسمية',
    serverIp: 'خادم اللعبة (Server IP):',
    serverSubtitle: 'للهواتف والأونلاين على الشبكة',
    saveAndReconnect: 'حفظ وإعادة الاتصال 🔄',
    closeSettings: 'إغلاق الإعدادات ✓',
    language: 'لغة اللعبة (Language):',
    connected: 'متصل بالسيرفر',
    disconnected: 'غير متصل بالسيرفر',
    connecting: 'جاري الاتصال...',
    notConnectedAlert: '⚠️ غير متصل بسيرفر اللعبة حالياً!\nتأكد من تشغيل السيرفر وأن هاتفك متصل بنفس شبكة الواي فاي.',
    shop: 'المتجر',
    custom: 'التخصيص',
    home: 'الرئيسية',
    friends: 'الأصدقاء',
    leagues: 'المستويات',
    dailyQuests: 'المهام اليومية',
    resetsDaily: 'تتجدد يومياً',
    claim: 'استلم',
    claimed: 'تم ✓',
    comingSoon: 'قريباً 🔒',
    comingSoonAlert: 'الشحن والشراء عبر Google Play سيكون متاحاً قريباً! 🔒',
    shareViaApps: 'دعوة أصحابك عبر واتساب / التطبيقات',
    copyLink: 'نسخ رابط اللعبة المباشر 📋',
    linkCopied: 'تم نسخ الرابط للحافظة! 📋',
    leaveTable: '🚪 مغادرة',
    tableNumber: 'طاولة رقم',
    inviteCode: 'كود الطاولة للمشاركة والدعوة',
    playersAroundTable: 'اللاعبين حول الطاولة',
    waitingPlayers: 'في انتظار باقي اللاعبين للبدء...',
    startGame: 'بدء اللعبة 🚀',
    addBot: 'إضافة بوت 🤖',
    createPrivateTable: '🏠 إنشاء طاولة خاصة جديدة',
    orEnterCode: 'أو ادخل برمز طاولة صاحبك',
    join: 'انضم ➜',
    readRules: 'قراءة القواعد 📖',
    rulesGotIt: 'فهمت القواعد.. يلا نلعب! 🚀',
    saveProfile: 'حفظ الملف الشخصي ✓',
    playerNameLabel: 'اسم اللاعب',
    chooseAvatar: 'اختر شخصية VIP',
    liveMic: '🎙️ مايك الطاولة',
    micOn: '🎙️ مايك شغال',
    quickMatchmaking: 'بحث سريع ومنافسة فورية ⚡',
    searchingMatch: 'جاري البحث عن طاولة ومنافسين... 🔍',
    findingPlayersDesc: 'الطاولة تتسع من 4 إلى 8 لاعبين — تبدأ الجولة فور اكتمال الحد الأدنى.',
    cancelSearch: 'إلغاء البحث ✕'
  },
  en: {
    playNow: 'Play Now',
    privateTable: 'Private Table',
    training: 'Training vs AI',
    botTraining: 'Instant Bot Training',
    quickTable: 'Quick Table (Public)',
    privateTableModalTitle: 'Private Table with Code',
    settings: 'Game Settings',
    soundFx: 'Sound Effects',
    editProfile: 'Edit Profile',
    rules: 'Official Game Rules',
    serverIp: 'Game Server (Server IP):',
    serverSubtitle: 'For phones & local network play',
    saveAndReconnect: 'Save & Reconnect 🔄',
    closeSettings: 'Close Settings ✓',
    language: 'Language:',
    connected: 'Server Connected',
    disconnected: 'Server Disconnected',
    connecting: 'Connecting...',
    notConnectedAlert: '⚠️ Not connected to the game server!\nPlease ensure the server is running and your phone is on the same Wi-Fi network.',
    shop: 'Shop',
    custom: 'Custom',
    home: 'Home',
    friends: 'Friends',
    leagues: 'Leagues',
    dailyQuests: 'Daily Quests',
    resetsDaily: 'Resets daily',
    claim: 'Claim',
    claimed: 'Done ✓',
    comingSoon: 'Coming Soon 🔒',
    comingSoonAlert: 'Store purchases will be available soon in the upcoming update! 🔒',
    shareViaApps: 'Invite Friends via WhatsApp / Apps',
    copyLink: 'Copy Direct Game Link 📋',
    linkCopied: 'Link copied to clipboard! 📋',
    leaveTable: '🚪 Leave Table',
    tableNumber: 'Table #',
    inviteCode: 'Table Code for Invitation',
    playersAroundTable: 'Players Around Table',
    waitingPlayers: 'Waiting for players to start...',
    startGame: 'Start Game 🚀',
    addBot: 'Add Bot 🤖',
    createPrivateTable: '🏠 Create New Private Table',
    orEnterCode: 'Or enter a friend\'s table code',
    join: 'Join ➜',
    readRules: 'Read Rules 📖',
    rulesGotIt: 'Understood.. Let\'s Play! 🚀',
    saveProfile: 'Save Profile ✓',
    playerNameLabel: 'Player Name',
    chooseAvatar: 'Choose VIP Avatar',
    liveMic: '🎙️ Table Mic',
    micOn: '🎙️ Mic Active',
    quickMatchmaking: 'Quick Play & Matchmaking ⚡',
    searchingMatch: 'Searching for table & players... 🔍',
    findingPlayersDesc: 'Tables seat 4 to 8 players — starts as soon as minimum players join.',
    cancelSearch: 'Cancel Search ✕'
  }
};
function getCardImage(card) {
  if (!card) return '/cards/card_TCH.png';
  if (card.type === 'catch') return '/cards/card_TCH.png';
  if (card.type === 'number') {
    if (card.value === 11) return '/cards/card_CA.png';
    if (card.value === 12) return '/cards/card_TCH.png';
    return `/cards/number_${card.value}.png`;
  }
  return `/cards/${card.type}.png`;
}
function getCardTitle(card) {
  if (!card) return '';
  if (card.type === 'number') {
    if (card.value === 11) return 'كارت كا [11]';
    if (card.value === 12) return 'كارت تش [12]';
    return `رقم ${card.value}`;
  }
  return ACTION_INFO[card.type]?.name || card.type;
}

// Native Mobile Haptic Touch Vibration Helper
function triggerHaptic(type = 'light') {
  try {
    if (window.Capacitor?.Plugins?.Haptics) {
      if (type === 'heavy') window.Capacitor.Plugins.Haptics.impact({
        style: 'HEAVY'
      });else if (type === 'medium') window.Capacitor.Plugins.Haptics.impact({
        style: 'MEDIUM'
      });else window.Capacitor.Plugins.Haptics.impact({
        style: 'LIGHT'
      });
    } else if (navigator.vibrate) {
      if (type === 'heavy') navigator.vibrate([40, 80, 40]);else if (type === 'medium') navigator.vibrate(35);else navigator.vibrate(15);
    }
  } catch (e) {}
}

// Enhanced Web Audio Sound & Ambient Engine
class SoundFxEngine {
  constructor() {
    this.ctx = null;
    this.noiseBuffer = null;
    this.muted = false;
    this.musicActive = false;
    this.musicInterval = null;
  }
  init() {
    if (!this.ctx) {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      } catch (e) {}
    }
    if (this.ctx && !this.noiseBuffer) {
      try {
        const bufferSize = Math.floor(this.ctx.sampleRate * 0.25);
        this.noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
      } catch (e) {}
    }
  }
  play(name) {
    if (name === 'snap') triggerHaptic('light');else if (name === 'catch' || name === 'catch_slam') triggerHaptic('heavy');else if (name === 'impact' || name === 'celebration') triggerHaptic('medium');
    if (this.muted) return;
    if (!this.ctx) this.init();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    try {
      const t = this.ctx.currentTime;
      if (name === 'snap') {
        // Crisp acoustic card flick / table tap
        if (this.noiseBuffer) {
          const noise = this.ctx.createBufferSource();
          noise.buffer = this.noiseBuffer;
          const filter = this.ctx.createBiquadFilter();
          filter.type = 'bandpass';
          filter.frequency.setValueAtTime(3200, t);
          filter.Q.setValueAtTime(2.2, t);
          const gainN = this.ctx.createGain();
          gainN.gain.setValueAtTime(0.15, t);
          gainN.gain.exponentialRampToValueAtTime(0.001, t + 0.025);
          noise.connect(filter);
          filter.connect(gainN);
          gainN.connect(this.ctx.destination);
          noise.start(t);
        }
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(480, t);
        osc.frequency.exponentialRampToValueAtTime(140, t + 0.035);
        gain.gain.setValueAtTime(0.2, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.04);
      } else if (name === 'whoosh' || name === 'card_slide') {
        // Silky smooth velvet card slide
        if (!this.noiseBuffer) this.init();
        if (!this.noiseBuffer) return;
        const noise = this.ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1100, t);
        filter.frequency.exponentialRampToValueAtTime(420, t + 0.11);
        filter.Q.setValueAtTime(1.1, t);
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.12, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        noise.start(t);
      } else if (name === 'catch' || name === 'catch_slam') {
        // Deep, dramatic wooden table slam with crisp acoustic impact (no electronic buzz)
        if (this.noiseBuffer) {
          const noise = this.ctx.createBufferSource();
          noise.buffer = this.noiseBuffer;
          const filter = this.ctx.createBiquadFilter();
          filter.type = 'bandpass';
          filter.frequency.setValueAtTime(1400, t);
          filter.Q.setValueAtTime(1.4, t);
          const gainN = this.ctx.createGain();
          gainN.gain.setValueAtTime(0.22, t);
          gainN.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
          noise.connect(filter);
          filter.connect(gainN);
          gainN.connect(this.ctx.destination);
          noise.start(t);
        }
        // Heavy oak table body resonance
        const osc1 = this.ctx.createOscillator();
        const gain1 = this.ctx.createGain();
        osc1.type = 'triangle';
        osc1.frequency.setValueAtTime(150, t);
        osc1.frequency.exponentialRampToValueAtTime(45, t + 0.16);
        gain1.gain.setValueAtTime(0.35, t);
        gain1.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
        osc1.connect(gain1);
        gain1.connect(this.ctx.destination);
        osc1.start(t);
        osc1.stop(t + 0.2);

        // Sub-bass punch
        const osc2 = this.ctx.createOscillator();
        const gain2 = this.ctx.createGain();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(75, t);
        osc2.frequency.exponentialRampToValueAtTime(30, t + 0.22);
        gain2.gain.setValueAtTime(0.3, t);
        gain2.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
        osc2.connect(gain2);
        gain2.connect(this.ctx.destination);
        osc2.start(t);
        osc2.stop(t + 0.26);
      } else if (name === 'celebration') {
        // Crystal casino bell & gold coins victory chime
        const notes = [1046.5, 1318.5, 1568.0, 2093.0];
        notes.forEach((freq, idx) => {
          const st = t + idx * 0.08;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, st);
          gain.gain.setValueAtTime(0.001, st);
          gain.gain.linearRampToValueAtTime(0.16, st + 0.012);
          gain.gain.exponentialRampToValueAtTime(0.001, st + 0.55);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(st);
          osc.stop(st + 0.55);

          // Harmonic chime sparkle
          const oscHigh = this.ctx.createOscillator();
          const gainHigh = this.ctx.createGain();
          oscHigh.type = 'sine';
          oscHigh.frequency.setValueAtTime(freq * 2, st);
          gainHigh.gain.setValueAtTime(0.035, st);
          gainHigh.gain.exponentialRampToValueAtTime(0.001, st + 0.22);
          oscHigh.connect(gainHigh);
          gainHigh.connect(this.ctx.destination);
          oscHigh.start(st);
          oscHigh.stop(st + 0.22);
        });
      } else if (name === 'banter') {
        // Playful bubble pop
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(420, t);
        osc.frequency.exponentialRampToValueAtTime(1200, t + 0.035);
        gain.gain.setValueAtTime(0.2, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.06);
      } else if (name === 'impact') {
        // Gentle wood knock / polite thud
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(240, t);
        osc.frequency.exponentialRampToValueAtTime(110, t + 0.075);
        gain.gain.setValueAtTime(0.22, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.085);
      } else if (name === 'tick') {
        // Subtle watch tick
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1300, t);
        osc.frequency.exponentialRampToValueAtTime(420, t + 0.018);
        gain.gain.setValueAtTime(0.09, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.022);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.022);
      } else if (name === 'deal') {
        // Crisp card sliding sound
        if (this.noiseBuffer) {
          const noise = this.ctx.createBufferSource();
          noise.buffer = this.noiseBuffer;
          const filter = this.ctx.createBiquadFilter();
          filter.type = 'bandpass';
          filter.frequency.setValueAtTime(2400, t);
          filter.Q.setValueAtTime(3.0, t);
          const gain = this.ctx.createGain();
          gain.gain.setValueAtTime(0.18, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
          noise.connect(filter);
          filter.connect(gain);
          gain.connect(this.ctx.destination);
          noise.start(t);
        }
      } else if (name === 'splat') {
        // Tomato splat
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(280, t);
        osc.frequency.exponentialRampToValueAtTime(80, t + 0.12);
        gain.gain.setValueAtTime(0.25, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.15);
      } else if (name === 'slap') {
        // Slipper slap
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(320, t);
        osc.frequency.exponentialRampToValueAtTime(90, t + 0.08);
        gain.gain.setValueAtTime(0.35, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.1);
      } else if (name === 'sip') {
        // Tea sipping / pouring chime
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(600, t);
        osc.frequency.linearRampToValueAtTime(1100, t + 0.1);
        gain.gain.setValueAtTime(0.15, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.18);
      } else if (name === 'rocket') {
        // Mini rocket whoosh + blast
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(180, t);
        osc.frequency.exponentialRampToValueAtTime(650, t + 0.15);
        gain.gain.setValueAtTime(0.2, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.22);
      }
    } catch (e) {}
  }
  toggleAmbientMusic(callback) {
    this.init();
    if (this.musicActive) {
      this.stopAmbientMusic();
      if (callback) callback(false);
      return false;
    } else {
      this.startAmbientMusic();
      if (callback) callback(true);
      return true;
    }
  }
  startAmbientMusic() {
    if (!this.ctx || this.musicActive) return;
    this.musicActive = true;
    const chordProgression = [[146.83, 220, 261.63, 329.63], [98, 196, 246.94, 329.63], [130.81, 196, 246.94, 293.66], [110, 220, 277.18, 349.23]];
    let step = 0;
    const playChord = () => {
      if (!this.musicActive || this.muted || !this.ctx) return;
      const t = this.ctx.currentTime;
      const freqs = chordProgression[step % chordProgression.length];
      step++;
      freqs.forEach(freq => {
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(420, t);
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.018, t + 1.0);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 3.8);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 3.8);
      });
    };
    playChord();
    this.musicInterval = setInterval(playChord, 4000);
  }
  stopAmbientMusic() {
    this.musicActive = false;
    if (this.musicInterval) {
      clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
  }
}
const soundFx = new SoundFxEngine();
const EGYPTIAN_BANTERS = [{
  text: 'ضربة معلم وحسم سريع! 🔥',
  emoji: '🔥',
  sound: 'banter'
}, {
  text: 'كاتش حاسم في التوقيت المناسب! 🚫',
  emoji: '🚫',
  sound: 'catch'
}, {
  text: 'تصدّي دفاعي أسطوري! 🛡️',
  emoji: '🛡️',
  sound: 'impact'
}, {
  text: 'ورقة محسوبة ومدروسة بالملّي! 🎯',
  emoji: '🎯',
  sound: 'whoosh'
}, {
  text: 'خداع تكتيكي مكشوف بالكامل! 🤥',
  emoji: '🤥',
  sound: 'snap'
}, {
  text: 'الهدوء والتركيز قبل العاصفة! ☕',
  emoji: '☕',
  sound: 'banter'
}, {
  text: 'انعكاس كامل لمجرى اللعبة! 🔙',
  emoji: '🔙',
  sound: 'whoosh'
}, {
  text: 'استعد، الجولة القادمة حاسمة! ⚡',
  emoji: '⚡',
  sound: 'impact'
}];

// --- Egyptian Arabic Number Mapping ---
const ARABIC_NUMBERS = {
  'صفر': 0,
  '0': 0,
  'واحد': 1,
  '1': 1,
  'اتنين': 2,
  'اثنين': 2,
  'إثنين': 2,
  '2': 2,
  'تلاتة': 3,
  'ثلاثة': 3,
  '3': 3,
  'اربعة': 4,
  'أربعة': 4,
  '4': 4,
  'خمسة': 5,
  '5': 5,
  'ستة': 6,
  '6': 6,
  'سبعة': 7,
  '7': 7,
  'تمانية': 8,
  'ثمانية': 8,
  '8': 8,
  'تسعة': 9,
  '9': 9,
  'عشرة': 10,
  '10': 10,
  'كا': 11,
  'كاف': 11,
  'حداشر': 11,
  'أحد عشر': 11,
  'إحدى عشر': 11,
  '11': 11,
  'تش': 12,
  'شين': 12,
  'اتناشر': 12,
  'اثنا عشر': 12,
  '12': 12
};
function normalizeArabic(text) {
  if (!text) return '';
  return text.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[^\w\s\u0600-\u06FF]/gi, '').trim().toLowerCase();
}
function parseVoiceCommand(rawText, roomState, myId) {
  const norm = normalizeArabic(rawText);
  const me = roomState?.players?.find(p => p.id === myId);
  const opponents = roomState?.players?.filter(p => p.id !== myId) || [];

  // 1. Detect target opponent from name
  let targetIdx = -1;
  let targetPlayerName = '';
  for (let i = 0; i < opponents.length; i++) {
    const oppName = normalizeArabic(opponents[i].name);
    const words = oppName.split(' ');
    if (words.some(w => w.length >= 2 && norm.includes(w))) {
      targetIdx = roomState.players.findIndex(p => p.id === opponents[i].id);
      targetPlayerName = opponents[i].name;
      break;
    }
  }

  // 2. Detect requested number (0-12)
  let foundNumber = null;
  for (const [kw, val] of Object.entries(ARABIC_NUMBERS)) {
    const kwNorm = normalizeArabic(kw);
    const regex = new RegExp(`(^|\\s)${kwNorm}(\\s|$)`);
    if (regex.test(norm)) {
      foundNumber = val;
      break;
    }
  }

  // 3. Match Intent
  if (norm.includes('سحب') || norm.includes('اسحب') || norm.includes('كارت من الارض') || norm.includes('كارت من الديك')) {
    return {
      action: 'draw_card',
      label: '📥 سحب كارت من الأرض'
    };
  }
  if (norm.includes('مغناطيس') || norm.includes('المغناطيس')) {
    return {
      action: 'magnatees',
      value: foundNumber,
      label: foundNumber !== null ? `🧲 مغناطيس على رقم [ ${foundNumber === 11 ? 'كا' : foundNumber === 12 ? 'تش' : foundNumber} ]` : '🧲 فتح كارت المغناطيس'
    };
  }
  if (norm.includes('العب تاني') || norm.includes('دور تاني') || norm.includes('العب كمان')) {
    return {
      action: 'el3ab_tani',
      label: '🔄 كارت العب تاني'
    };
  }
  if (norm.includes('مناعه') || norm.includes('درع')) {
    return {
      action: 'mana3a',
      label: '🛡️ كارت المناعة'
    };
  }
  if (norm.includes('لف وارجع') || norm.includes('اعكس اللعب') || norm.includes('عكس الاتجاه')) {
    return {
      action: 'lef_w_erga3',
      label: '🔙 كارت لف وارجع'
    };
  }
  if (norm.includes('صياد') || norm.includes('اصطاد')) {
    return {
      action: 'sayad',
      targetIdx,
      targetPlayerName,
      label: '🎯 كارت الصياد'
    };
  }
  if (norm.includes('بدل') || norm.includes('تبديل')) {
    return {
      action: 'badl_edain',
      targetIdx,
      targetPlayerName,
      label: '🤝 كارت بدل إيدي'
    };
  }
  if (norm.includes('جوكر')) {
    return {
      action: 'joker',
      value: foundNumber,
      label: `🃏 كارت الجوكر ${foundNumber !== null ? 'مع رقم ' + (foundNumber === 11 ? 'كا' : foundNumber === 12 ? 'تش' : foundNumber) : ''}`
    };
  }
  if (norm.includes('مش شايفك') || norm.includes('غمي عينك') || norm.includes('مش شايف')) {
    return {
      action: 'msh_shaifak',
      targetIdx,
      targetPlayerName,
      label: '🙈 كارت مش شايفك'
    };
  }
  if (norm.includes('كفاية عليك') || norm.includes('كفايه عليك') || norm.includes('وقف') || norm.includes('كفايه')) {
    return {
      action: 'kefaya_3leik',
      targetIdx,
      targetPlayerName,
      label: '🖐️ كارت كفاية عليك'
    };
  }
  if (norm.includes('هات انت') || norm.includes('هات إنت') || norm.includes('هات يا')) {
    return {
      action: 'hat_enta',
      targetIdx,
      targetPlayerName,
      value: foundNumber,
      label: '✋ كارت هات انت'
    };
  }
  if (foundNumber !== null) {
    return {
      action: 'ask_number',
      value: foundNumber,
      targetIdx,
      targetPlayerName,
      label: `🎯 طلب رقم [ ${foundNumber === 11 ? 'كا' : foundNumber === 12 ? 'تش' : foundNumber} ] ${targetPlayerName ? 'من ' + targetPlayerName : ''}`
    };
  }
  return {
    action: 'unknown',
    text: rawText,
    label: `🗣️ "${rawText}"`
  };
}

// --- WebRTC P2P Voice Chat Manager ---
class VoiceChatManager {
  constructor(socket, onSpeakingChange, onError) {
    this.socket = socket;
    this.onSpeakingChange = onSpeakingChange;
    this.onError = onError;
    this.localStream = null;
    this.peers = new Map();
    this.audioElements = new Map();
    this.analyserInterval = null;
    this.isMuted = false;
    this.active = false;
  }
  async start() {
    try {
      this.localStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });
      this.active = true;
      this.isMuted = false;
      this.setupSpeakingDetector();
      return true;
    } catch (err) {
      console.warn('Mic error:', err);
      if (this.onError) this.onError('تعذر تشغيل المايك. يرجى إعطاء صلاحية الميكروفون للمتصفح.');
      return false;
    }
  }
  stop() {
    this.active = false;
    if (this.localStream) {
      this.localStream.getTracks().forEach(t => t.stop());
      this.localStream = null;
    }
    for (const pc of this.peers.values()) {
      pc.close();
    }
    this.peers.clear();
    for (const audio of this.audioElements.values()) {
      audio.pause();
      audio.remove();
    }
    this.audioElements.clear();
    if (this.analyserInterval) clearInterval(this.analyserInterval);
    if (this.socket) {
      this.socket.emit('webrtc_voice_state', {
        isMuted: true,
        isSpeaking: false
      });
    }
  }
  setMute(mute) {
    this.isMuted = mute;
    if (this.localStream) {
      this.localStream.getAudioTracks().forEach(t => {
        t.enabled = !mute;
      });
    }
    if (this.socket) {
      this.socket.emit('webrtc_voice_state', {
        isMuted: mute,
        isSpeaking: false
      });
    }
  }
  setupSpeakingDetector() {
    if (!this.localStream) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const audioCtx = new AudioCtx();
      const src = audioCtx.createMediaStreamSource(this.localStream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      let wasSpeaking = false;
      this.analyserInterval = setInterval(() => {
        if (!this.active || this.isMuted) {
          if (wasSpeaking) {
            wasSpeaking = false;
            if (this.socket) this.socket.emit('webrtc_voice_state', {
              isMuted: true,
              isSpeaking: false
            });
            if (this.onSpeakingChange) this.onSpeakingChange(this.socket.id, false);
          }
          return;
        }
        analyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) sum += dataArray[i];
        const avg = sum / dataArray.length;
        const isSpeaking = avg > 22;
        if (isSpeaking !== wasSpeaking) {
          wasSpeaking = isSpeaking;
          if (this.socket) this.socket.emit('webrtc_voice_state', {
            isMuted: this.isMuted,
            isSpeaking
          });
          if (this.onSpeakingChange) this.onSpeakingChange(this.socket.id, isSpeaking);
        }
      }, 150);
    } catch (e) {
      console.warn('Analyser setup error:', e);
    }
  }
  createPeer(targetId, initiator) {
    if (this.peers.has(targetId)) return this.peers.get(targetId);
    const pc = new RTCPeerConnection({
      iceServers: [{
        urls: 'stun:stun.l.google.com:19302'
      }, {
        urls: 'stun:stun1.l.google.com:19302'
      }]
    });
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => {
        pc.addTrack(track, this.localStream);
      });
    }
    pc.onicecandidate = e => {
      if (e.candidate && this.socket) {
        this.socket.emit('webrtc_signal', {
          targetId,
          signalData: {
            type: 'candidate',
            candidate: e.candidate
          }
        });
      }
    };
    pc.ontrack = e => {
      let audio = this.audioElements.get(targetId);
      if (!audio) {
        audio = new Audio();
        audio.autoplay = true;
        audio.playsInline = true;
        document.body.appendChild(audio);
        this.audioElements.set(targetId, audio);
      }
      audio.srcObject = e.streams[0];
      audio.play().catch(err => console.warn('Audio play error:', err));
    };
    this.peers.set(targetId, pc);
    if (initiator) {
      pc.createOffer().then(offer => {
        return pc.setLocalDescription(offer);
      }).then(() => {
        if (this.socket) {
          this.socket.emit('webrtc_signal', {
            targetId,
            signalData: {
              type: 'offer',
              offer: pc.localDescription
            }
          });
        }
      }).catch(err => console.warn('Offer error:', err));
    }
    return pc;
  }
  async handleSignal(senderId, signalData) {
    if (!this.active) return;
    let pc = this.peers.get(senderId);
    if (!pc) {
      pc = this.createPeer(senderId, false);
    }
    try {
      if (signalData.type === 'offer') {
        await pc.setRemoteDescription(new RTCSessionDescription(signalData.offer));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        if (this.socket) {
          this.socket.emit('webrtc_signal', {
            targetId: senderId,
            signalData: {
              type: 'answer',
              answer
            }
          });
        }
      } else if (signalData.type === 'answer') {
        await pc.setRemoteDescription(new RTCSessionDescription(signalData.answer));
      } else if (signalData.type === 'candidate' && signalData.candidate) {
        await pc.addIceCandidate(new RTCIceCandidate(signalData.candidate));
      }
    } catch (err) {
      console.warn('Signal handling error:', err);
    }
  }
  syncPeers(players, myId) {
    if (!this.active) return;
    const currentPeerIds = new Set(players.filter(p => p.id !== myId && !p.isBot).map(p => p.id));
    for (const [id, pc] of this.peers.entries()) {
      if (!currentPeerIds.has(id)) {
        pc.close();
        this.peers.delete(id);
        const audio = this.audioElements.get(id);
        if (audio) {
          audio.pause();
          audio.remove();
          this.audioElements.delete(id);
        }
      }
    }
    for (const peerId of currentPeerIds) {
      if (!this.peers.has(peerId) && myId > peerId) {
        this.createPeer(peerId, true);
      }
    }
  }
}

// --- PROFESSIONAL EXIT CONFIRMATION MODAL ---
function ExitConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  isPlaying,
  lang
}) {
  if (!isOpen) return null;
  return /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-0 z-[600] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "w-full max-w-sm bg-slate-900 border border-slate-700/80 rounded-2xl p-5 shadow-2xl text-center text-white relative font-cairo"
  }, /*#__PURE__*/React.createElement("div", {
    className: "mb-3 inline-flex items-center justify-center"
  }, /*#__PURE__*/React.createElement("div", {
    className: "w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-400/30 flex items-center justify-center text-2xl shadow-inner"
  }, isPlaying ? '⚠️' : '🚪')), /*#__PURE__*/React.createElement("h3", {
    className: "text-lg font-black mb-2",
    style: {
      color: '#991b1b'
    }
  }, isPlaying ? lang === 'en' ? 'Confirm Leaving Match' : 'تأكيد مغادرة الجولة' : lang === 'en' ? 'Leave Table' : 'مغادرة الطاولة'), /*#__PURE__*/React.createElement("p", {
    className: "text-xs font-bold leading-relaxed mb-4 px-2",
    style: {
      color: '#302326'
    }
  }, isPlaying ? lang === 'en' ? 'Are you sure you want to exit? Leaving now will count as a surrender. A smart bot will automatically take over your hand to ensure the game continues seamlessly for remaining players.' : 'هل أنت متأكد من رغبتك في الخروج؟ مغادرتك الآن ستُعتبر انسحاباً، وسيتولى البوت الذكي إكمال اللعب بدلاً منك للحفاظ على سير المباراة لأصدقائك.' : lang === 'en' ? 'Are you sure you want to leave this table and return to the main menu?' : 'هل تريد مغادرة هذه الطاولة والعودة إلى القائمة الرئيسية؟'), isPlaying && /*#__PURE__*/React.createElement("div", {
    className: "border rounded-xl p-2.5 mb-4 text-[11px] font-bold flex items-center gap-2 text-right",
    style: {
      background: '#fff3d6',
      borderColor: '#d3912b',
      color: '#4b352a'
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-base shrink-0"
  }, "💡"), /*#__PURE__*/React.createElement("span", {
    className: "leading-tight"
  }, lang === 'en' ? 'Note: You can reconnect to this match anytime while it is still in progress.' : 'ملاحظة: يمكنك العودة لمتابعة اللعب طالما أن الجولة الحالية لا تزال جارية.')), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-col gap-2"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: onClose,
    className: "w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 active:scale-[0.99] text-white font-bold text-xs rounded-xl shadow transition flex items-center justify-center gap-1.5"
  }, /*#__PURE__*/React.createElement("span", null, "✓"), /*#__PURE__*/React.createElement("span", null, isPlaying ? lang === 'en' ? 'Continue Playing' : 'الاستمرار في اللعب' : lang === 'en' ? 'Stay at Table' : 'البقاء في الطاولة')), /*#__PURE__*/React.createElement("button", {
    onClick: onConfirm,
    className: "w-full py-2 bg-slate-800 hover:bg-slate-700/80 active:scale-[0.99] text-slate-300 hover:text-white font-medium text-xs rounded-xl border border-slate-700 transition flex items-center justify-center gap-1.5"
  }, /*#__PURE__*/React.createElement("span", null, "✕"), /*#__PURE__*/React.createElement("span", null, isPlaying ? lang === 'en' ? 'Confirm & Exit' : 'تأكيد الانسحاب والخروج' : lang === 'en' ? 'Leave Table' : 'مغادرة الطاولة')))));
}

// --- MATCHMAKING WAITING SCREEN ---
const MATCHMAKING_TIPS = ['اللي عنده أكتر من كارت بنفس الرقم أقوى! حاول تجمّع', 'كارت الـ CATCH بيفضح لما حد عنده 4 كروت بنفس الرقم', 'كروت الأكشن زي السيف بتستغلها في أي وقت!', 'تابع كروت خصمك كويس.. والملاحظة سلاحك الأكبر', 'لما تقفل لِمّة أرقام، بتاخد نقطة وبتقلل الكروت!', 'الـ Joker ممكن يكون رقم أي حاجة تحتاجها', 'اللعبة بتتلعب من 4 إلى 8 لاعبين.. كل ما زاد العدد زاد الحماس والغدر!', 'فكّر قبل ما تطلب.. ممكن تديه كارت يساعده!'];
function MatchmakingScreen({
  matchmakingTime,
  matchmakingPlayers,
  onCancel,
  lang
}) {
  const [tipIdx, setTipIdx] = React.useState(0);
  const [dotCount, setDotCount] = React.useState(1);
  React.useEffect(() => {
    const tipTimer = setInterval(() => {
      setTipIdx(i => (i + 1) % MATCHMAKING_TIPS.length);
    }, 3000);
    const dotTimer = setInterval(() => {
      setDotCount(d => d < 3 ? d + 1 : 1);
    }, 500);
    return () => {
      clearInterval(tipTimer);
      clearInterval(dotTimer);
    };
  }, []);
  const mins = Math.floor(matchmakingTime / 60);
  const secs = (matchmakingTime % 60).toString().padStart(2, '0');
  const dots = '.'.repeat(dotCount);
  const foundCount = Math.max(1, matchmakingPlayers || 1);

  // 8 seats representation: 1-4 are primary minimum, 5-8 are additional spots
  const seats = Array.from({
    length: 8
  }, (_, i) => ({
    num: i + 1,
    isMin: i < 4,
    filled: i < foundCount,
    isMe: i === 0
  }));
  return /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-0 z-[450] bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "w-full max-w-sm bg-gradient-to-b from-slate-900 to-slate-950 border-2 border-amber-400/70 rounded-3xl p-5 shadow-2xl text-center space-y-4 font-cairo"
  }, /*#__PURE__*/React.createElement("div", {
    className: "relative w-24 h-24 mx-auto flex items-center justify-center"
  }, /*#__PURE__*/React.createElement("div", {
    className: "absolute inset-0 rounded-full border-2 border-emerald-400 animate-ping opacity-40"
  }), /*#__PURE__*/React.createElement("div", {
    className: "absolute inset-2.5 rounded-full border-2 border-amber-400 animate-ping opacity-30",
    style: {
      animationDelay: '0.4s'
    }
  }), /*#__PURE__*/React.createElement("div", {
    className: "absolute inset-4 rounded-full border-2 border-emerald-300 animate-pulse"
  }), /*#__PURE__*/React.createElement("div", {
    className: "w-14 h-14 rounded-full bg-gradient-to-br from-slate-800 to-slate-700 border-2 border-amber-400/60 flex items-center justify-center text-2xl shadow-inner"
  }, "🃏")), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h3", {
    className: "text-base font-black text-white"
  }, "🔍 جارٍ البحث عن طاولة", dots), /*#__PURE__*/React.createElement("p", {
    className: "text-[11px] text-amber-300/90 font-bold mt-0.5"
  }, "من 4 إلى 8 لاعبين • تبدأ الجولة فور اكتمال الحد الأدنى")), /*#__PURE__*/React.createElement("div", {
    className: "bg-slate-800/40 border border-slate-700/60 rounded-2xl p-2.5 space-y-2"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between text-[10px] font-bold px-1"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-emerald-400 flex items-center gap-1"
  }, /*#__PURE__*/React.createElement("span", null, "●"), " الحد الأدنى للبدء (4 مقاعد):"), /*#__PURE__*/React.createElement("span", {
    className: "text-amber-400/80 flex items-center gap-1"
  }, /*#__PURE__*/React.createElement("span", null, "○"), " إضافي (حتى 8):")), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-4 gap-2"
  }, seats.slice(0, 4).map(seat => /*#__PURE__*/React.createElement("div", {
    key: seat.num,
    className: "flex flex-col items-center gap-0.5"
  }, /*#__PURE__*/React.createElement("div", {
    className: `w-9 h-9 rounded-full border-2 flex items-center justify-center text-lg transition-all duration-500 ${seat.filled ? seat.isMe ? 'border-amber-400 bg-amber-400/20 shadow-[0_0_8px_#f59e0b80]' : 'border-emerald-400 bg-emerald-400/20 shadow-[0_0_8px_#34d39960]' : 'border-slate-700 bg-slate-900/60 border-dashed'}`
  }, seat.filled ? seat.isMe ? '😎' : '👤' : /*#__PURE__*/React.createElement("span", {
    className: "text-[10px] text-slate-500 font-mono"
  }, "#", seat.num)), /*#__PURE__*/React.createElement("span", {
    className: `text-[8px] font-bold ${seat.filled ? seat.isMe ? 'text-amber-300' : 'text-emerald-400' : 'text-slate-500'}`
  }, seat.filled ? seat.isMe ? 'أنت' : 'جاهز ✓' : `مقعد ${seat.num}`)))), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-4 gap-2 pt-1.5 border-t border-slate-700/50"
  }, seats.slice(4, 8).map(seat => /*#__PURE__*/React.createElement("div", {
    key: seat.num,
    className: "flex flex-col items-center gap-0.5"
  }, /*#__PURE__*/React.createElement("div", {
    className: `w-9 h-9 rounded-full border-2 flex items-center justify-center text-lg transition-all duration-500 ${seat.filled ? 'border-purple-400 bg-purple-400/20 shadow-[0_0_8px_#c084fc60]' : 'border-slate-700/60 bg-slate-900/40 border-dotted'}`
  }, seat.filled ? '👤' : /*#__PURE__*/React.createElement("span", {
    className: "text-[10px] text-slate-600 font-mono"
  }, "#", seat.num)), /*#__PURE__*/React.createElement("span", {
    className: `text-[8px] font-bold ${seat.filled ? 'text-purple-300' : 'text-slate-600'}`
  }, seat.filled ? 'منضم' : `مفتوح`))))), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-2 justify-center"
  }, /*#__PURE__*/React.createElement("div", {
    className: "bg-slate-800/90 border border-emerald-500/40 rounded-xl py-1.5 px-3 flex items-center gap-1.5 shadow-inner"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-xs text-emerald-300 font-bold"
  }, "👥"), /*#__PURE__*/React.createElement("span", {
    className: "text-xs font-black text-white"
  }, foundCount, " منضمين"), /*#__PURE__*/React.createElement("span", {
    className: "text-[10px] text-slate-400 font-bold"
  }, "(الحد الأدنى 4)")), /*#__PURE__*/React.createElement("div", {
    className: "bg-slate-800/90 border border-amber-500/40 rounded-xl py-1.5 px-3 flex items-center gap-1.5 shadow-inner"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-xs text-amber-300 font-bold"
  }, "⏱️"), /*#__PURE__*/React.createElement("span", {
    className: "text-xs font-mono font-black text-white"
  }, mins, ":", secs))), /*#__PURE__*/React.createElement("div", {
    className: "bg-slate-800/60 border border-slate-700/70 rounded-2xl px-3.5 py-2.5 min-h-[48px] flex items-center justify-center"
  }, /*#__PURE__*/React.createElement("p", {
    className: "text-[11px] text-amber-200/90 font-medium leading-relaxed"
  }, "💡 ", /*#__PURE__*/React.createElement("span", {
    key: tipIdx,
    style: {
      animation: 'fadeIn 0.4s ease'
    }
  }, MATCHMAKING_TIPS[tipIdx]))), /*#__PURE__*/React.createElement("button", {
    onClick: onCancel,
    className: "w-full py-2.5 bg-slate-800 hover:bg-red-900/50 active:scale-95 text-slate-300 hover:text-red-300 font-bold text-xs rounded-xl border border-slate-700 hover:border-red-700/60 transition"
  }, "❌ إلغاء البحث")));
}
function App() {
  const socketRef = useRef(null);
  const [roomState, setRoomState] = useState(null);
  const roomStateRef = useRef(null);
  const [showExitConfirmModal, setShowExitConfirmModal] = useState(false);
  const [playerName, setPlayerName] = useState(() => localStorage.getItem('catch_name') || '');
  const [avatar, setAvatar] = useState(() => localStorage.getItem('catch_avatar') || '😎');
  const [joinCode, setJoinCode] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [muted, setMuted] = useState(false);

  // Persistent User Account & Database Auth
  const [userId, setUserId] = useState(() => {
    let id = localStorage.getItem('catch_user_id');
    if (!id) {
      id = 'u_' + Math.random().toString(36).slice(2, 9) + '_' + Date.now().toString(36);
      localStorage.setItem('catch_user_id', id);
    }
    return id;
  });
  const [sessionToken, setSessionToken] = useState(() => {
    let token = localStorage.getItem('catch_token') || localStorage.getItem('catch_session_token');
    if (!token) {
      token = 'tok_' + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
      localStorage.setItem('catch_session_token', token);
    }
    return token;
  });

  // Registered Account State & Auth Modal
  const [currentUser, setCurrentUser] = useState(null);
  const [isGuest, setIsGuest] = useState(() => localStorage.getItem('catch_is_guest') === 'true');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authTab, setAuthTab] = useState('login'); // 'login' | 'register'
  const [authUsername, setAuthUsername] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [showSessionTerminatedModal, setShowSessionTerminatedModal] = useState(() => {
    try {
      return localStorage.getItem('catch_session_terminated_alert') === 'true';
    } catch (e) {
      return false;
    }
  });
  const [sessionTerminatedReason, setSessionTerminatedReason] = useState(() => {
    try {
      return localStorage.getItem('catch_session_terminated_msg') || '';
    } catch (e) {
      return '';
    }
  });
  const [stats, setStats] = useState(() => {
    try {
      const saved = localStorage.getItem('catch_stats');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return {
      games: 0,
      wins: 0,
      sets: 0
    };
  });
  const [lastRoomCode, setLastRoomCode] = useState(() => {
    try {
      const code = localStorage.getItem('catch_last_room');
      const owner = localStorage.getItem('catch_last_room_user_id');
      const currentUid = localStorage.getItem('catch_user_id');
      if (code && owner && currentUid && String(owner) === String(currentUid)) {
        return code;
      }
    } catch (e) {}
    return '';
  });

  // Strict Account-Scoped Active Room Management (Prevents cross-account session pollution)
  const persistActiveRoom = (code, ownerId = null) => {
    const owner = ownerId || currentUser?.id || userId;
    if (!code || !owner) return;
    try {
      localStorage.setItem('catch_last_room', code);
      localStorage.setItem('catch_last_room_user_id', String(owner));
    } catch (e) {}
    setLastRoomCode(code);
  };
  const clearActiveRoom = () => {
    try {
      localStorage.removeItem('catch_last_room');
      localStorage.removeItem('catch_last_room_user_id');
    } catch (e) {}
    setLastRoomCode('');
  };
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [showRulesModal, setShowRulesModal] = useState(false);
  const recordedGameRef = useRef(null);

  // VIP Rank Progression based on lifetime wins
  const vipRank = useMemo(() => {
    const wins = stats.wins || 0;
    if (wins >= 25) return {
      title: 'أسطورة كاتش الملكية',
      badge: '👑 أسطورة VIP',
      pillClass: 'bg-yellow-500/20 text-yellow-300 border-yellow-400'
    };
    if (wins >= 12) return {
      title: 'دايموند VIP',
      badge: '💎 دايموند VIP',
      pillClass: 'bg-cyan-500/20 text-cyan-300 border-cyan-400'
    };
    if (wins >= 6) return {
      title: 'كابتن الطاولة ذهبي',
      badge: '🥇 كابتن ذهبي',
      pillClass: 'bg-amber-500/20 text-amber-300 border-amber-400'
    };
    if (wins >= 3) return {
      title: 'صائد كروت فضي',
      badge: '🥈 صائد فضي',
      pillClass: 'bg-slate-500/20 text-slate-200 border-slate-300'
    };
    return {
      title: 'لاعب صاعد برونزي',
      badge: '🥉 مبتدئ برونزي',
      pillClass: 'bg-orange-500/20 text-orange-200 border-orange-600'
    };
  }, [stats.wins]);

  // In-Game State
  const [selectedCard, setSelectedCard] = useState(null);
  const [turnTimer, setTurnTimer] = useState(45);
  const [turnTimerTotal, setTurnTimerTotal] = useState(45);
  const [actionNotice, setActionNotice] = useState(null);
  const [showLog, setShowLog] = useState(false);
  const [profilePlayer, setProfilePlayer] = useState(null);
  const [peekData, setPeekData] = useState(null);
  const [peekPicked, setPeekPicked] = useState(null);
  const [showMemes, setShowMemes] = useState(false);
  const [showEmojiWheel, setShowEmojiWheel] = useState(false);
  const [reactionTab, setReactionTab] = useState('memes');
  const [customValue, setCustomValue] = useState(null); // for Special / Kdab
  const [speechBubbles, setSpeechBubbles] = useState({});
  const [activeTableMeme, setActiveTableMeme] = useState(null);
  const [showSplash, setShowSplash] = useState(true);
  const [preloadPct, setPreloadPct] = useState(12);
  const [liarPrompt, setLiarPrompt] = useState(null); // { askerName, requestedNumber, count }
  const [swapAnim, setSwapAnim] = useState(null); // { p1Idx, p2Idx, p1Name, p2Name }
  const [magnetModal, setMagnetModal] = useState(false);
  const [specialModal, setSpecialModal] = useState(false);
  const [jokerModal, setJokerModal] = useState(false);
  const [chameleonModal, setChameleonModal] = useState(false);
  const [chameleonSelectedAction, setChameleonSelectedAction] = useState(null);
  const [chameleonValue, setChameleonValue] = useState(null);
  const [cardDetailModal, setCardDetailModal] = useState(false);
  const [inspectCard, setInspectCard] = useState(null);
  const [swapModal, setSwapModal] = useState(false);
  const [swapMode, setSwapMode] = useState('with_me'); // 'with_me' | 'two_others'
  const [swapTarget1, setSwapTarget1] = useState(null);
  const [swapTarget2, setSwapTarget2] = useState(null);
  const [hatEntaPrompt, setHatEntaPrompt] = useState(null);
  const [selectedJokerTarget, setSelectedJokerTarget] = useState(null);
  const [jokerShowdownAnim, setJokerShowdownAnim] = useState(null);

  // Visual Juice & Motion States (Phase 1)
  const [screenShake, setScreenShake] = useState(false);
  const [catchStamp, setCatchStamp] = useState(null);
  const [setExplosion, setSetExplosion] = useState(null);
  const [flyingCards, setFlyingCards] = useState([]);
  const [askShowdown, setAskShowdown] = useState(null);
  const [showTutorial, setShowTutorial] = useState(() => !localStorage.getItem('catch_tutorial_seen'));
  const [tutorialPage, setTutorialPage] = useState(0);

  // Audio & Banter States (Phase 3)
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [showBanterDrawer, setShowBanterDrawer] = useState(false);

  // Navigation Tab State (home, shop, custom, leagues, friends)
  const [activeTab, setActiveTab] = useState('home');
  const [shopSubtab, setShopSubtab] = useState('stickers');
  const [customSubtab, setCustomSubtab] = useState('avatars');

  // Language State (Default: Arabic, with English support)
  const [lang, setLang] = useState(() => localStorage.getItem('catch_lang') || 'ar');
  const t = key => TRANSLATIONS[lang]?.[key] || TRANSLATIONS['ar']?.[key] || key;

  // Realtime Connection State & Live Accurate Ping (ms)
  const [connectionStatus, setConnectionStatus] = useState('connecting'); // 'connected' | 'disconnected' | 'connecting'
  const [ping, setPing] = useState(null);

  // Economy States (Coins & Gems with clean starting defaults: 500 Coins, 10 Gems)
  const [coins, setCoins] = useState(() => {
    const saved = localStorage.getItem('catch_coins');
    if (saved !== null) {
      const val = parseInt(saved, 10);
      if (val === 1863) return 500; // Reset old mock value
      return isNaN(val) ? 500 : val;
    }
    return 500;
  });
  const [gems, setGems] = useState(() => {
    const saved = localStorage.getItem('catch_gems');
    if (saved !== null) {
      const val = parseInt(saved, 10);
      if (val === 4615) return 10; // Reset old mock value
      return isNaN(val) ? 10 : val;
    }
    return 10;
  });
  const [selectedCardBack, setSelectedCardBack] = useState(() => localStorage.getItem('catch_card_back') || 'classic');
  const [unlockedAvatars, setUnlockedAvatars] = useState(() => {
    try {
      const saved = localStorage.getItem('catch_unlocked_avatars');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return ['saeedi', 'batman', 'muallem'];
  });
  const [unlockedCardBacks, setUnlockedCardBacks] = useState(() => {
    try {
      const saved = localStorage.getItem('catch_unlocked_backs');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return ['classic'];
  });

  // Daily Quests State (tracks calendar day to prevent repeat claim exploit)
  const [quests, setQuests] = useState(() => {
    const today = new Date().toISOString().slice(0, 10);
    const lastClaimDate = localStorage.getItem('catch_last_daily_claim');
    try {
      const saved = localStorage.getItem('catch_quests');
      if (saved) {
        const parsed = JSON.parse(saved);
        return parsed.map(q => {
          if (q.id === 'q3') {
            return {
              ...q,
              claimed: lastClaimDate === today,
              progress: 1
            };
          }
          // Reset legacy mock progress
          if ((q.id === 'q1' || q.id === 'q2') && q.progress > 0 && !localStorage.getItem('catch_stats')) {
            return {
              ...q,
              progress: 0,
              claimed: false
            };
          }
          return q;
        });
      }
    } catch (e) {}
    return INITIAL_QUESTS;
  });

  // Mode Selection Dialog / Modal State
  const [showPlayModal, setShowPlayModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPrivateRoomModal, setShowPrivateRoomModal] = useState(false);
  const autoStartBotsRef = useRef(false);

  // Table Prize Tiers ('casual' | 'pro' | 'legend')
  const [selectedTier, setSelectedTier] = useState('casual');
  const TABLE_TIERS = [{
    id: 'casual',
    name: 'روم البرونز',
    fee: 50,
    prize: 200,
    gemsPrize: 0,
    icon: '🎯',
    desc: 'لعب خفيف وسريع برهان رمزي 50 عملة'
  }, {
    id: 'pro',
    name: 'روم المحترفين',
    fee: 500,
    prize: 2000,
    gemsPrize: 2,
    icon: '🏆',
    desc: 'تحدي قوي بين المحترفين وجائزة 2000 عملة + 2 جوهرة'
  }, {
    id: 'legend',
    name: 'روم VIP',
    fee: 2500,
    prize: 10000,
    gemsPrize: 10,
    icon: '👑',
    desc: 'لأساطير اللعبة وجائزة كبرى 10,000 عملة + 10 جواهر'
  }];

  // Daily Lucky Wheel
  const [showWheelModal, setShowWheelModal] = useState(false);
  const [isSpinning, setIsSpinning] = useState(false);
  const [wheelRotation, setWheelRotation] = useState(0);
  const [wheelReward, setWheelReward] = useState(null);
  const [hasSpunToday, setHasSpunToday] = useState(false);

  // 7-Day Login Streak
  const [showStreakModal, setShowStreakModal] = useState(false);
  const [streakInfo, setStreakInfo] = useState(null);
  const [streakLoading, setStreakLoading] = useState(false);

  // Table Interactive Throwables
  const [throwableMenuTarget, setThrowableMenuTarget] = useState(null);
  const [flyingThrowables, setFlyingThrowables] = useState([]);
  const [seatSplats, setSeatSplats] = useState({});

  // Friends 2.0 & Real-time Table Invites
  const [friendsList, setFriendsList] = useState([]);
  const [friendRequests, setFriendRequests] = useState([]);
  const [friendInput, setFriendInput] = useState('');
  const [friendsLoading, setFriendsLoading] = useState(false);
  const [friendActionMsg, setFriendActionMsg] = useState('');
  const [pendingTableInvite, setPendingTableInvite] = useState(null);

  // Live Leaderboards
  const [leaderboardTab, setLeaderboardTab] = useState('wins'); // 'wins' | 'coins' | 'vip'
  const [leaderboardList, setLeaderboardList] = useState([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const triggerScreenShake = () => {
    setScreenShake(true);
    if (navigator.vibrate) {
      try {
        navigator.vibrate([40, 60, 90]);
      } catch (e) {}
    }
    setTimeout(() => setScreenShake(false), 500);
  };

  // Preload all cards, stickers, and avatars right on startup so they appear instantly
  useEffect(() => {
    let cancelled = false;
    const urls = ['./catch_logo.png', '/cards/card_back.png', '/cards/card_CA.png', '/cards/card_TCH.png', ...Array.from({
      length: 11
    }, (_, i) => `/cards/number_${i}.png`), ...Object.keys(ACTION_INFO).map(k => `/cards/${k}.png`), ...COMIC_MEME_STICKERS.map(s => s.image), ...['chameleon', 'fan', 'fisherman', 'girl', 'grandma', 'kid', 'nubian', 'pharaoh', 'qahwagy', 'saeedi'].map(a => `/avatars/${a}.png`)];
    let done = 0;
    const startAt = Date.now();
    const finish = () => {
      if (cancelled) return;
      const elapsed = Date.now() - startAt;
      const wait = Math.max(0, 1800 - elapsed);
      setPreloadPct(100);
      setTimeout(() => {
        if (!cancelled) setShowSplash(false);
      }, wait);
    };
    urls.forEach(u => {
      const img = new Image();
      img.onload = img.onerror = () => {
        done++;
        if (!cancelled) {
          setPreloadPct(Math.min(99, Math.round(done / urls.length * 100)));
          if (done >= urls.length) finish();
        }
      };
      img.src = u;
    });
    const maxTimer = setTimeout(() => {
      if (!cancelled) {
        setPreloadPct(100);
        setShowSplash(false);
      }
    }, 3000);
    return () => {
      cancelled = true;
      clearTimeout(maxTimer);
    };
  }, []);
  const triggerLocalMemeDisplay = payload => {
    soundFx.init();
    soundFx.play(payload.sound || 'banter');
    const myId = socketRef.current?.id || 'me';
    const memeEvent = {
      id: Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      playerId: myId,
      playerName: me?.name || 'أنت',
      stickerUrl: payload.stickerUrl,
      stickerText: payload.stickerText,
      sound: payload.sound,
      actor: payload.actor
    };
    setActiveTableMeme(memeEvent);
    setSpeechBubbles(prev => ({
      ...prev,
      [myId]: {
        text: payload.stickerText,
        emoji: payload.stickerUrl,
        actor: payload.actor
      }
    }));
    setTimeout(() => {
      setActiveTableMeme(curr => curr?.id === memeEvent.id ? null : curr);
      setSpeechBubbles(prev => {
        const n = {
          ...prev
        };
        delete n[myId];
        return n;
      });
    }, 3500);
  };
  const handleSendMemeSticker = meme => {
    triggerHaptic('light');
    setShowEmojiWheel(false);
    const payload = {
      stickerUrl: meme.image,
      stickerText: meme.quote,
      sound: meme.sound || 'banter',
      actor: meme.actor
    };
    socketRef.current?.emit('send_meme_sticker', payload);
    triggerLocalMemeDisplay(payload);
  };
  const handleSendEmojiReaction = item => {
    triggerHaptic('light');
    setShowEmojiWheel(false);
    const payload = {
      stickerUrl: item.emoji,
      stickerText: item.text,
      sound: 'banter'
    };
    socketRef.current?.emit('send_meme_sticker', payload);
    triggerLocalMemeDisplay(payload);
  };

  // Smart 1-Click Matchmaking Queue State
  const [isMatchmaking, setIsMatchmaking] = useState(false);
  const [matchmakingTime, setMatchmakingTime] = useState(0);
  const [matchmakingPlayers, setMatchmakingPlayers] = useState(0);
  const [matchmakingTotal, setMatchmakingTotal] = useState(4);

  // Hand Auto-Sort State
  const [handSorted, setHandSorted] = useState(false);
  useEffect(() => {
    let timer = null;
    if (isMatchmaking) {
      setMatchmakingTime(0);
      timer = setInterval(() => {
        setMatchmakingTime(prev => prev + 1);
      }, 1000);
    } else {
      setMatchmakingTime(0);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isMatchmaking]);

  // Helper to sync economy changes directly to SQLite database
  const syncEconomyToServer = (nextCoins, nextGems) => {
    const token = localStorage.getItem('catch_token');
    if (!token) return;
    const base = getServerBaseUrl();
    fetch(`${base}/api/customization`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        coins: nextCoins,
        gems: nextGems
      })
    }).catch(() => {});
  };
  const addCoins = amount => {
    setCoins(prev => {
      const next = prev + amount;
      localStorage.setItem('catch_coins', next);
      syncEconomyToServer(next, gems);
      return next;
    });
  };
  const addGems = amount => {
    setGems(prev => {
      const next = prev + amount;
      localStorage.setItem('catch_gems', next);
      syncEconomyToServer(coins, next);
      return next;
    });
  };
  const handleClaimQuest = async questId => {
    const today = new Date().toISOString().slice(0, 10);
    const token = localStorage.getItem('catch_token');
    const target = quests.find(q => q.id === questId);
    if (!target || target.claimed || target.progress < target.target) return;
    if (token) {
      try {
        const base = getServerBaseUrl();
        const res = await fetch(`${base}/api/claim-quest`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            questId,
            rewardType: target.rewardType,
            rewardAmount: target.rewardAmount
          })
        });
        const data = await res.json();
        if (data && data.success) {
          setCoins(data.coins);
          setGems(data.gems);
          localStorage.setItem('catch_coins', data.coins);
          localStorage.setItem('catch_gems', data.gems);
          if (questId === 'q3') {
            localStorage.setItem('catch_last_daily_claim', today);
          }
          setQuests(prev => {
            const next = prev.map(q => q.id === questId ? {
              ...q,
              claimed: true
            } : q);
            localStorage.setItem('catch_quests', JSON.stringify(next));
            return next;
          });
          soundFx.init();
          soundFx.play('celebration');
          showVoiceNotice('تم استلام الجائزة وحفظها بحسابك! 🎁');
          return;
        } else if (data && data.error) {
          showVoiceNotice(data.error);
          setQuests(prev => {
            const next = prev.map(q => q.id === questId ? {
              ...q,
              claimed: true
            } : q);
            localStorage.setItem('catch_quests', JSON.stringify(next));
            return next;
          });
          return;
        }
      } catch (err) {
        console.warn('Quest claim API error:', err);
      }
    }

    // Guest fallback
    if (target.rewardType === 'gems') addGems(target.rewardAmount);else addCoins(target.rewardAmount);
    soundFx.init();
    soundFx.play('celebration');
    if (questId === 'q3') {
      localStorage.setItem('catch_last_daily_claim', today);
    }
    setQuests(prev => {
      const next = prev.map(q => q.id === questId ? {
        ...q,
        claimed: true
      } : q);
      localStorage.setItem('catch_quests', JSON.stringify(next));
      return next;
    });
  };

  // Helper to get active server URL for sharing and connections
  const getServerBaseUrl = () => {
    const isNativeCapacitor = window.Capacitor?.isNativePlatform?.() || window.location.protocol === 'capacitor:' || window.location.protocol === 'file:' || window.location.hostname === 'localhost' && !window.location.port;
    if (isNativeCapacitor) return 'https://ca-tch-production.up.railway.app';
    if (typeof window !== 'undefined' && window.location && window.location.origin && window.location.origin.startsWith('http')) {
      return window.location.origin;
    }
    return 'https://ca-tch-production.up.railway.app';
  };

  // Check connection before launching any room
  const ensureConnected = () => {
    if (socketRef.current?.connected) {
      if (connectionStatus !== 'connected') setConnectionStatus('connected');
      return true;
    }
    soundFx.init();
    soundFx.play('impact');
    const msg = lang === 'en' ? 'Connecting to game server... Please try again in a moment' : 'جاري الاتصال بسيرفر اللعبة... يرجى إعادة المحاولة بعد ثوانٍ';
    setErrorMsg(msg);
    setTimeout(() => {
      setErrorMsg(prev => prev === msg ? '' : prev);
    }, 3500);
    try {
      socketRef.current?.connect?.();
    } catch (e) {}
    return false;
  };

  // Load Streak Info & Check Spin Date on Mount / Login
  useEffect(() => {
    loadStreak();
    const today = new Date().toISOString().slice(0, 10);
    if (currentUser?.id) {
      setHasSpunToday(currentUser.last_spin_date === today);
    } else {
      const guestLastSpin = localStorage.getItem('catch_last_spin');
      setHasSpunToday(guestLastSpin === today);
    }
  }, [currentUser]);

  // Load Friends & Leaderboards when switching tabs
  useEffect(() => {
    if (activeTab === 'friends') {
      loadFriends();
    } else if (activeTab === 'leagues') {
      loadLeaderboard(leaderboardTab);
    }
  }, [activeTab, leaderboardTab]);
  const loadFriends = async () => {
    if (!currentUser?.id) return;
    setFriendsLoading(true);
    try {
      const res = await fetch(`${getServerBaseUrl()}/api/friends`, {
        headers: {
          Authorization: `Bearer ${sessionToken}`
        }
      });
      const data = await res.json();
      if (data.success) {
        setFriendsList(data.friends || []);
        setFriendRequests(data.requests || []);
      }
    } catch (e) {
      console.warn('Friends load error:', e);
    } finally {
      setFriendsLoading(false);
    }
  };
  const handleSendFriendRequest = async () => {
    if (!friendInput.trim()) return;
    try {
      const res = await fetch(`${getServerBaseUrl()}/api/friends/request`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`
        },
        body: JSON.stringify({
          target: friendInput.trim()
        })
      });
      const data = await res.json();
      if (data.success) {
        setFriendActionMsg(`✓ ${data.message}`);
        setFriendInput('');
        loadFriends();
      } else {
        setFriendActionMsg(`⚠️ ${data.error || 'تعذر إرسال الطلب'}`);
      }
      setTimeout(() => setFriendActionMsg(''), 4000);
    } catch (e) {
      setFriendActionMsg('⚠️ خطأ في الاتصال');
      setTimeout(() => setFriendActionMsg(''), 4000);
    }
  };
  const handleRespondFriendRequest = async (requesterId, action) => {
    try {
      const res = await fetch(`${getServerBaseUrl()}/api/friends/respond`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`
        },
        body: JSON.stringify({
          requesterId,
          action
        })
      });
      const data = await res.json();
      if (data.success) {
        loadFriends();
      }
    } catch (e) {}
  };
  const handleRemoveFriend = async friendId => {
    try {
      const res = await fetch(`${getServerBaseUrl()}/api/friends/remove`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`
        },
        body: JSON.stringify({
          friendId
        })
      });
      const data = await res.json();
      if (data.success) {
        loadFriends();
      }
    } catch (e) {}
  };
  const handleInviteFriendToRoom = friendId => {
    if (!roomState?.code) {
      setErrorMsg('يجب أن تكون داخل غرفة أولاً لدعوة أصدقائك!');
      setTimeout(() => setErrorMsg(''), 3000);
      return;
    }
    socketRef.current.emit('invite_friend_to_room', {
      friendId,
      roomCode: roomState.code,
      tier: roomState.tier || selectedTier
    });
    setFriendActionMsg('✓ تم إرسال الدعوة لصديقك!');
    setTimeout(() => setFriendActionMsg(''), 3000);
  };
  const handleSpinWheel = async () => {
    if (isSpinning) return;
    setIsSpinning(true);
    setWheelReward(null);
    soundFx.init();
    const tickInterval = setInterval(() => {
      soundFx.play('tick');
    }, 140);
    try {
      const activeToken = localStorage.getItem('catch_token') || sessionToken;
      const res = await fetch(`${getServerBaseUrl()}/api/spin-wheel`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeToken}`
        }
      });
      const data = await res.json();
      if (!data.success) {
        clearInterval(tickInterval);
        setIsSpinning(false);
        soundFx.play('buzz');
        setErrorMsg(data.error || 'تعذر لف العجلة اليوم');
        setTimeout(() => setErrorMsg(''), 3000);
        return;
      }
      const sliceIdx = data.sliceIndex;
      const sliceDeg = 45;
      const targetDeg = 360 * 6 + (360 - (sliceIdx * sliceDeg + sliceDeg / 2));
      setWheelRotation(prev => prev + targetDeg);
      setTimeout(() => {
        clearInterval(tickInterval);
        setIsSpinning(false);
        setWheelReward(data.reward);
        if (typeof data.coins === 'number') {
          setCoins(data.coins);
          localStorage.setItem('catch_coins', data.coins);
        } else if (data.reward?.type === 'coins') {
          setCoins(c => {
            const next = c + (data.reward.amount || 0);
            localStorage.setItem('catch_coins', next);
            return next;
          });
        }
        if (typeof data.gems === 'number') {
          setGems(data.gems);
          localStorage.setItem('catch_gems', data.gems);
        } else if (data.reward?.type === 'gems') {
          setGems(g => {
            const next = g + (data.reward.amount || 0);
            localStorage.setItem('catch_gems', next);
            return next;
          });
        }
        setHasSpunToday(true);
        localStorage.setItem('catch_last_spin', new Date().toISOString().slice(0, 10));
        soundFx.play('celebration');
        triggerScreenShake();
      }, 4200);
    } catch (e) {
      clearInterval(tickInterval);
      setIsSpinning(false);
      setErrorMsg('خطأ في الاتصال');
      setTimeout(() => setErrorMsg(''), 3000);
    }
  };
  const loadStreak = async () => {
    try {
      const activeToken = localStorage.getItem('catch_token') || sessionToken;
      const res = await fetch(`${getServerBaseUrl()}/api/streak-info`, {
        headers: {
          Authorization: `Bearer ${activeToken}`
        }
      });
      const data = await res.json();
      if (data.success && data.info) {
        if (data.isGuest) {
          const guestLastClaim = localStorage.getItem('catch_guest_streak_claim');
          const today = new Date().toISOString().slice(0, 10);
          const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
          let guestStreak = parseInt(localStorage.getItem('catch_guest_streak') || '1', 10);
          const canClaim = guestLastClaim !== today;
          if (guestLastClaim && guestLastClaim !== today && guestLastClaim !== yesterday) {
            guestStreak = 1;
            localStorage.setItem('catch_guest_streak', '1');
          }
          let activeDay = guestStreak;
          if (canClaim) {
            if (guestLastClaim === yesterday) {
              activeDay = guestStreak >= 7 ? 1 : guestStreak + 1;
            } else {
              activeDay = 1;
            }
          }
          setStreakInfo({
            streak: guestStreak,
            activeDay,
            canClaimToday: canClaim,
            lastClaimDate: guestLastClaim,
            rewards: data.info.rewards
          });
        } else {
          setStreakInfo(data.info);
        }
      }
    } catch (e) {}
  };
  const handleClaimStreak = async () => {
    if (streakLoading) return;
    setStreakLoading(true);
    try {
      const activeToken = localStorage.getItem('catch_token') || sessionToken;
      const targetStreak = streakInfo?.activeDay || 1;
      const res = await fetch(`${getServerBaseUrl()}/api/claim-streak`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeToken}`
        },
        body: JSON.stringify({
          guestStreak: targetStreak
        })
      });
      const data = await res.json();
      if (data.success) {
        const today = new Date().toISOString().slice(0, 10);
        if (data.isGuest) {
          localStorage.setItem('catch_guest_streak_claim', today);
          localStorage.setItem('catch_guest_streak', String(data.streak || targetStreak));
          if (data.reward?.type === 'coins') {
            setCoins(c => {
              const next = c + (data.reward.amount || 0);
              localStorage.setItem('catch_coins', next);
              return next;
            });
          } else if (data.reward?.type === 'gems') {
            setGems(g => {
              const next = g + (data.reward.amount || 0);
              localStorage.setItem('catch_gems', next);
              return next;
            });
          } else if (data.reward?.type === 'both') {
            setCoins(c => {
              const next = c + (data.reward.coins || 0);
              localStorage.setItem('catch_coins', next);
              return next;
            });
            setGems(g => {
              const next = g + (data.reward.gems || 0);
              localStorage.setItem('catch_gems', next);
              return next;
            });
          }
        } else {
          if (typeof data.coins === 'number') {
            setCoins(data.coins);
            localStorage.setItem('catch_coins', data.coins);
          }
          if (typeof data.gems === 'number') {
            setGems(data.gems);
            localStorage.setItem('catch_gems', data.gems);
          }
        }
        soundFx.init();
        soundFx.play('celebration');
        triggerScreenShake();
        showVoiceNotice(lang === 'en' ? '🎁 Daily Reward Claimed!' : '🎁 تم استلام مكافأة اليوم بنجاح!');
        loadStreak();
      } else {
        soundFx.init();
        soundFx.play('buzz');
        setErrorMsg(data.error || 'تعذر استلام المكافأة اليوم');
        setTimeout(() => setErrorMsg(''), 3000);
      }
    } catch (e) {
      setErrorMsg('خطأ في الاتصال');
      setTimeout(() => setErrorMsg(''), 3000);
    } finally {
      setStreakLoading(false);
    }
  };
  const loadLeaderboard = async (sort = leaderboardTab) => {
    setLeaderboardLoading(true);
    try {
      const res = await fetch(`${getServerBaseUrl()}/api/leaderboard?sort=${sort === 'coins' ? 'coins' : 'wins'}`);
      const data = await res.json();
      if (data.success) {
        setLeaderboardList(data.list || []);
      }
    } catch (e) {} finally {
      setLeaderboardLoading(false);
    }
  };

  // Instant 1-Click Smart Matchmaking
  const handleStartMatchmaking = () => {
    soundFx.init();
    soundFx.play('snap');
    const tierObj = TABLE_TIERS.find(t => t.id === selectedTier) || TABLE_TIERS[0];
    if (coins < tierObj.fee) {
      soundFx.play('buzz');
      showVoiceNotice(lang === 'en' ? `Insufficient coins! You need at least ${tierObj.fee} coins to enter ${tierObj.name}.` : `⚠️ رصيدك (${coins} عملة) غير كافٍ لدخول ${tierObj.name}! تحتاج ${tierObj.fee} عملة على الأقل.`);
      setErrorMsg(`رصيدك غير كافٍ لدخول ${tierObj.name} (تحتاج ${tierObj.fee} عملة ⭐)`);
      setTimeout(() => setErrorMsg(''), 4000);
      return;
    }
    const finalName = playerName.trim() || (lang === 'en' ? 'VIP Player' : 'لاعب VIP');
    setPlayerName(finalName);
    localStorage.setItem('catch_name', finalName);
    localStorage.setItem('catch_avatar', avatar);
    clearActiveRoom();
    setShowPlayModal(false);
    setIsMatchmaking(true);
    setMatchmakingPlayers(1);
    setMatchmakingTime(0);
    const emitJoin = () => {
      socketRef.current?.emit('join_matchmaking', {
        name: finalName,
        avatar,
        userId,
        sessionToken,
        tier: selectedTier,
        wantedPlayers: parseInt(localStorage.getItem('catch_wanted_players') || '4')
      });
    };
    if (socketRef.current?.connected) {
      emitJoin();
    } else {
      try {
        socketRef.current?.connect?.();
      } catch (e) {}
      socketRef.current?.once?.('connect', emitJoin);
    }
  };
  const handleCancelMatchmaking = () => {
    soundFx.init();
    soundFx.play('snap');
    setIsMatchmaking(false);
    setMatchmakingPlayers(0);
    setMatchmakingTotal(4);
    socketRef.current?.emit('cancel_matchmaking');
  };

  // Direct 1-Click Bot Match via Dedicated Server Event
  const handleStartBotTraining = () => {
    soundFx.init();
    if (!ensureConnected()) return;
    soundFx.play('celebration');
    const finalName = playerName.trim() || (lang === 'en' ? 'VIP Player' : 'لاعب VIP');
    setPlayerName(finalName);
    localStorage.setItem('catch_name', finalName);
    localStorage.setItem('catch_avatar', avatar);
    socketRef.current.emit('create_bot_room', {
      name: finalName,
      avatar,
      userId,
      sessionToken
    });
  };

  // Native Multi-App Share sheet (WhatsApp, WA Business, Telegram, SMS, etc.)
  const handleShareInvite = async roomCode => {
    soundFx.init();
    soundFx.play('snap');
    const base = getServerBaseUrl();
    const shareUrl = `${base}/?room=${roomCode || ''}`;
    const title = 'CATCH VIP';
    const text = lang === 'en' ? `🃏 Join my CATCH table [${roomCode}]! Click the link to play:\n${shareUrl}` : `🃏 تعال العب معايا كاتش أونلاين على طاولة VIP رقم [${roomCode}]!\nاضغط على الرابط للانضمام مباشرة:\n${shareUrl}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title,
          text,
          url: shareUrl
        });
        return;
      } catch (err) {
        if (err.name === 'AbortError') return;
      }
    }
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        setErrorMsg(t('linkCopied'));
        setTimeout(() => setErrorMsg(''), 2500);
      }
    } catch (e) {}
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
  };
  const handleSelectAvatar = av => {
    soundFx.init();
    if (!unlockedAvatars.includes(av.id)) {
      if (gems >= av.cost) {
        const nextGems = gems - av.cost;
        setGems(nextGems);
        localStorage.setItem('catch_gems', nextGems);
        const nextAvatars = [...unlockedAvatars, av.id];
        setUnlockedAvatars(nextAvatars);
        localStorage.setItem('catch_unlocked_avatars', JSON.stringify(nextAvatars));
        setAvatar(av.image);
        localStorage.setItem('catch_avatar', av.image);
        soundFx.play('celebration');
        syncCustomization(av.image, selectedCardBack, nextAvatars, unlockedCardBacks, nextGems);
      } else {
        setErrorMsg('جواهر غير كافية! اجمع جواهر من المهام اليومية 💎');
        setTimeout(() => setErrorMsg(''), 2500);
      }
    } else {
      setAvatar(av.image);
      localStorage.setItem('catch_avatar', av.image);
      soundFx.play('snap');
      syncCustomization(av.image, selectedCardBack);
    }
  };
  const syncCustomization = (newAvatar, newCardBack, newAvs, newBacks, newGems) => {
    const token = localStorage.getItem('catch_token');
    if (!token) return;
    const base = getServerBaseUrl();
    fetch(`${base}/api/customization`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        avatar: newAvatar,
        card_back: newCardBack,
        unlockedAvatars: newAvs || unlockedAvatars,
        unlockedBacks: newBacks || unlockedCardBacks,
        gems: typeof newGems === 'number' ? newGems : gems,
        coins
      })
    }).catch(() => {});
  };
  const handleSelectCardBack = cb => {
    soundFx.init();
    if (!unlockedCardBacks.includes(cb.id)) {
      if (gems >= cb.cost) {
        const nextGems = gems - cb.cost;
        setGems(nextGems);
        localStorage.setItem('catch_gems', nextGems);
        const nextBacks = [...unlockedCardBacks, cb.id];
        setUnlockedCardBacks(nextBacks);
        localStorage.setItem('catch_unlocked_backs', JSON.stringify(nextBacks));
        setSelectedCardBack(cb.id);
        localStorage.setItem('catch_card_back', cb.id);
        soundFx.play('celebration');
        syncCustomization(avatar, cb.id, unlockedAvatars, nextBacks, nextGems);
      } else {
        setErrorMsg('جواهر غير كافية! اجمع جواهر من المهام اليومية 💎');
        setTimeout(() => setErrorMsg(''), 2500);
      }
    } else {
      setSelectedCardBack(cb.id);
      localStorage.setItem('catch_card_back', cb.id);
      soundFx.play('snap');
      syncCustomization(avatar, cb.id);
    }
  };

  // Auth Operations: Register / Login / Logout / Guest Play
  const handleAuthSubmit = async e => {
    if (e) e.preventDefault();
    setAuthError('');
    const u = authUsername.trim();
    const p = authPassword.trim();
    if (!u || !p) {
      setAuthError(lang === 'en' ? 'Please enter username and password' : 'يرجى إدخال اسم المستخدم وكلمة المرور');
      return;
    }
    setAuthLoading(true);
    try {
      const base = getServerBaseUrl();
      const endpoint = authTab === 'register' ? '/api/register' : '/api/login';
      const res = await fetch(`${base}${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          username: u,
          password: p,
          avatar: avatar || '😎'
        })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setAuthError(data.error || (lang === 'en' ? 'Authentication failed' : 'فشل تسجيل الدخول أو إنشاء الحساب'));
        setAuthLoading(false);
        return;
      }

      // Complete Account Isolation: Clear previous account's rooms and leave any active room
      clearActiveRoom();
      setRoomState(null);
      roomStateRef.current = null;
      setIsMatchmaking(false);
      if (socketRef.current?.connected) {
        socketRef.current.emit('leave_room');
        socketRef.current.emit('cancel_matchmaking');
      }

      // Persist auth session
      localStorage.setItem('catch_token', data.token);
      localStorage.setItem('catch_user_id', data.user.id);
      localStorage.setItem('catch_name', data.user.username);
      localStorage.setItem('catch_coins', data.user.coins);
      localStorage.setItem('catch_gems', data.user.gems);
      localStorage.removeItem('catch_is_guest');
      setSessionToken(data.token);
      setCurrentUser(data.user);
      setUserId(data.user.id);
      setPlayerName(data.user.username);
      setCoins(data.user.coins);
      setGems(data.user.gems);
      if (data.user.avatar) setAvatar(data.user.avatar);
      if (data.user.card_back) setSelectedCardBack(data.user.card_back);
      if (data.user.unlocked_avatars && Array.isArray(data.user.unlocked_avatars)) {
        setUnlockedAvatars(data.user.unlocked_avatars);
        localStorage.setItem('catch_unlocked_avatars', JSON.stringify(data.user.unlocked_avatars));
      }
      if (data.user.unlocked_backs && Array.isArray(data.user.unlocked_backs)) {
        setUnlockedCardBacks(data.user.unlocked_backs);
        localStorage.setItem('catch_unlocked_backs', JSON.stringify(data.user.unlocked_backs));
      }
      const todayAuth = new Date().toISOString().slice(0, 10);
      if (data.user.last_daily_claim === todayAuth) {
        localStorage.setItem('catch_last_daily_claim', todayAuth);
        setQuests(prev => prev.map(q => q.id === 'q3' ? {
          ...q,
          claimed: true,
          progress: 1
        } : q));
      }
      if (data.user.quest_data && typeof data.user.quest_data === 'object') {
        setQuests(prev => prev.map(q => {
          if (data.user.quest_data[q.id] === todayAuth) {
            return {
              ...q,
              claimed: true,
              progress: q.target
            };
          }
          return q;
        }));
      }
      setIsGuest(false);
      setShowAuthModal(false);
      setIsEditingProfile(false);
      setAuthPassword('');
      if (socketRef.current?.connected) {
        socketRef.current.emit('set_user_session', {
          userId: data.user.id,
          sessionToken: data.token
        });
      } else {
        socketRef.current?.connect();
        socketRef.current?.once('connect', () => {
          socketRef.current.emit('set_user_session', {
            userId: data.user.id,
            sessionToken: data.token
          });
        });
      }
      soundFx.init();
      soundFx.play('celebration');
      showVoiceNotice(lang === 'en' ? `Welcome back, ${data.user.username}! 🌟` : `منور الطاولة يا ${data.user.username}! 🌟`);
    } catch (err) {
      setAuthError(lang === 'en' ? 'Cannot connect to server' : 'تعذر الاتصال بالسيرفر، تأكد من اتصال الشبكة');
    } finally {
      setAuthLoading(false);
    }
  };
  const handleSessionTerminated = message => {
    soundFx.init();
    soundFx.play('impact');
    const msg = message || (lang === 'en' ? 'Your account was logged in from another device. For security, this session was closed automatically.' : 'تم تسجيل الدخول بحسابك من جهاز آخر (كمبيوتر / متصفح آخر)، وتم تسجيل خروجك من هذا الجهاز تلقائياً للحفاظ على أمان حسابك.');

    // Persist termination alert so even if mobile browser reloads or user revisits, the alert remains visible!
    try {
      localStorage.setItem('catch_session_terminated_alert', 'true');
      localStorage.setItem('catch_session_terminated_msg', msg);
      localStorage.removeItem('catch_token');
      localStorage.removeItem('catch_user_id');
      localStorage.removeItem('catch_name');
      localStorage.removeItem('catch_coins');
      localStorage.removeItem('catch_gems');
      localStorage.removeItem('catch_avatar');
      clearActiveRoom();
      localStorage.setItem('catch_is_guest', 'true');
      setSessionToken(localStorage.getItem('catch_session_token') || '');
    } catch (e) {}
    const freshGuestId = 'u_' + Math.random().toString(36).slice(2, 9) + '_' + Date.now().toString(36);
    const freshGuestName = `صياد_${Math.floor(Math.random() * 899 + 100)}`;
    localStorage.setItem('catch_user_id', freshGuestId);
    localStorage.setItem('catch_name', freshGuestName);
    setCurrentUser(null);
    setUserId(freshGuestId);
    setPlayerName(freshGuestName);
    setIsGuest(true);
    setRoomState(null);
    roomStateRef.current = null;
    setIsInGame(false);
    setIsMatchmaking(false);
    setActiveTab('home');

    // Close any other open modals so termination modal is completely unobscured
    setShowSettingsModal(false);
    setShowPlayModal(false);
    setShowAuthModal(false);
    setIsEditingProfile(false);
    setShowRulesModal(false);

    // Disconnect old socket session
    if (socketRef.current) {
      try {
        socketRef.current.disconnect();
      } catch (e) {}
    }
    setSessionTerminatedReason(msg);
    setShowSessionTerminatedModal(true);
    setErrorMsg(msg);
    showVoiceNotice('⚠️ تم تسجيل الخروج: الحساب مفتوح من جهاز آخر!');

    // Bulletproof Mobile Fallback: Native browser alert so user NEVER misses the notice
    setTimeout(() => {
      try {
        window.alert('⚠️ تنبيه أمان CATCH:\nتم تسجيل الدخول بحسابك من جهاز آخر (كمبيوتر / متصفح آخر) الآن!\nتم تسجيل خروجك من هذا الجهاز وتحويلك كزائر لحماية حسابك ورصيدك.');
      } catch (e) {}
    }, 150);
  };
  const dismissSessionTerminatedModal = () => {
    try {
      localStorage.removeItem('catch_session_terminated_alert');
      localStorage.removeItem('catch_session_terminated_msg');
    } catch (e) {}
    setShowSessionTerminatedModal(false);
    setSessionTerminatedReason('');
  };
  const renderSessionTerminatedModal = () => {
    if (!showSessionTerminatedModal) return null;
    return /*#__PURE__*/React.createElement("div", {
      style: {
        zIndex: 9999999
      },
      className: "fixed inset-0 bg-black/95 backdrop-blur-lg flex items-center justify-center p-4 animate-in fade-in"
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-full max-w-sm bg-gradient-to-b from-slate-900 via-slate-950 to-black border-2 border-red-500 rounded-3xl p-6 shadow-[0_0_50px_rgba(239,68,68,0.5)] text-center space-y-4 font-cairo"
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-16 h-16 mx-auto rounded-full bg-red-500/20 border-2 border-red-500 flex items-center justify-center text-3xl animate-bounce shadow-lg shadow-red-500/30"
    }, "⚠️"), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h3", {
      className: "text-lg font-black",
      style: {
        color: '#991b1b'
      }
    }, lang === 'en' ? 'Logged in from another device!' : 'تم فتح الحساب من جهاز آخر!'), /*#__PURE__*/React.createElement("p", {
      className: "text-xs font-bold mt-2 leading-relaxed p-3 rounded-2xl border-2 text-right",
      style: {
        background: '#fee2e2',
        borderColor: '#dc2626',
        color: '#7f1d1d'
      }
    }, sessionTerminatedReason || (lang === 'en' ? 'Your account was accessed from another device. For your security, this session was closed automatically and you are now in Guest mode.' : 'تم تسجيل الدخول بحسابك على جهاز أو متصفح آخر الآن. للحفاظ على أمان حسابك تم إنهاء هذه الجلسة تلقائياً وتحويلك للوضع كزائر.'))), /*#__PURE__*/React.createElement("div", {
      className: "border rounded-xl px-3 py-2 text-[11px] font-black flex items-center justify-center gap-2",
      style: {
        background: '#fff3d6',
        borderColor: '#d3912b',
        color: '#7a4a12'
      }
    }, /*#__PURE__*/React.createElement("span", null, "👤"), /*#__PURE__*/React.createElement("span", null, lang === 'en' ? 'You are now playing as Guest' : 'أنت الآن تتصفح كزائر مؤقت')), /*#__PURE__*/React.createElement("div", {
      className: "space-y-2 pt-1"
    }, /*#__PURE__*/React.createElement("button", {
      onClick: () => {
        dismissSessionTerminatedModal();
        setShowAuthModal(true);
      },
      className: "btn-gold w-full py-3 rounded-2xl text-sm font-black shadow-lg flex items-center justify-center gap-2 active:scale-95 transition"
    }, /*#__PURE__*/React.createElement("span", null, "🔑"), /*#__PURE__*/React.createElement("span", null, lang === 'en' ? 'Log In Again (Switch to this device)' : 'تسجيل الدخول مجدداً (سحب الحساب لهنا)')), /*#__PURE__*/React.createElement("button", {
      onClick: () => {
        dismissSessionTerminatedModal();
        handleGuestPlay();
        socketRef.current?.connect();
      },
      className: "w-full py-2.5 font-black text-xs rounded-xl border-2 transition active:scale-95",
      style: {
        background: '#f3e5c8',
        borderColor: '#c9a227',
        color: '#302326'
      }
    }, lang === 'en' ? 'Continue as Guest 🎮' : 'فهمت، الاستمرار كزائر 🎮'))));
  };
  const handleTestPing = () => {
    if (!socketRef.current?.connected) {
      showVoiceNotice(lang === 'en' ? '⚠️ Not connected to server' : '⚠️ غير متصل بالسيرفر حالياً');
      return;
    }
    soundFx.init();
    soundFx.play('tick');
    socketRef.current.emit('ping_check', Date.now());
    showVoiceNotice(lang === 'en' ? '⚡ Measuring server ping...' : '⚡ جاري قياس سرعة الاتصال بالسيرفر...');
  };
  const renderWifiIcon = (p, status, className = '') => {
    const isConn = status === 'connected' && p !== null;
    let activeLevel = 0;
    let strokeColor = '#ef4444';
    if (!isConn) {
      activeLevel = 0;
      strokeColor = '#ef4444';
    } else if (p < 90) {
      activeLevel = 4;
      strokeColor = '#10b981'; // emerald
    } else if (p < 160) {
      activeLevel = 3;
      strokeColor = '#22c55e'; // green
    } else if (p < 280) {
      activeLevel = 2;
      strokeColor = '#facc15'; // yellow
    } else {
      activeLevel = 1;
      strokeColor = '#ef4444'; // red
    }
    const inactiveColor = 'rgba(255, 255, 255, 0.2)';
    return /*#__PURE__*/React.createElement("button", {
      type: "button",
      onClick: () => {
        soundFx.init();
        soundFx.play('snap');
        setShowSettingsModal(true);
      },
      className: `w-8 h-8 rounded-xl bg-slate-800/90 hover:bg-slate-700/90 border border-slate-700 flex items-center justify-center cursor-pointer transition active:scale-95 shrink-0 shadow-sm ${className}`,
      title: lang === 'en' ? `Network: ${isConn ? p + 'ms' : 'Offline'} (Tap for Diagnostics in Settings)` : `الشبكة: ${isConn ? p + 'ms' : 'منقطع'} (اضغط لقياس البينج في الإعدادات)`
    }, /*#__PURE__*/React.createElement("svg", {
      viewBox: "0 0 24 24",
      className: "w-4 h-4",
      fill: "none",
      strokeWidth: "2.5",
      strokeLinecap: "round",
      strokeLinejoin: "round"
    }, /*#__PURE__*/React.createElement("path", {
      d: "M1.42 9a16 16 0 0 1 21.16 0",
      stroke: activeLevel >= 4 ? strokeColor : inactiveColor
    }), /*#__PURE__*/React.createElement("path", {
      d: "M5 12.55a11 11 0 0 1 14.08 0",
      stroke: activeLevel >= 3 ? strokeColor : inactiveColor
    }), /*#__PURE__*/React.createElement("path", {
      d: "M8.53 16.11a6 6 0 0 1 6.95 0",
      stroke: activeLevel >= 2 ? strokeColor : inactiveColor
    }), /*#__PURE__*/React.createElement("circle", {
      cx: "12",
      cy: "20",
      r: "1.5",
      fill: activeLevel >= 1 ? strokeColor : '#ef4444',
      stroke: "none"
    })));
  };
  const renderSignalBars = (p, status, showText = false, className = '') => renderWifiIcon(p, status, className);
  const renderPingMeterCard = () => {
    const isConn = connectionStatus === 'connected' && ping !== null;
    let barsCount = 0;
    let barColor = 'bg-slate-600';
    let pingColor = 'text-slate-400';
    let qualityText = lang === 'en' ? 'Checking network...' : 'جاري فحص الاتصال...';
    let qualityTextColor = 'text-slate-400';
    let meterPercentage = 0;
    let meterBarColor = 'bg-slate-600';
    let statusBadge = lang === 'en' ? 'Connecting...' : 'جاري الاتصال...';
    let statusBadgeClass = 'bg-slate-800 text-slate-300 border-white/10';
    if (!isConn) {
      barsCount = 0;
      barColor = 'bg-red-500';
      pingColor = 'text-red-400';
      qualityText = lang === 'en' ? 'Disconnected from game server' : 'غير متصل بسيرفر اللعبة ❌';
      qualityTextColor = 'text-red-400';
      meterPercentage = 100;
      meterBarColor = 'bg-red-500';
      statusBadge = lang === 'en' ? 'Offline' : 'منقطع 🔴';
      statusBadgeClass = 'bg-red-950/60 text-red-300 border-red-500/40';
    } else if (ping < 90) {
      barsCount = 4;
      barColor = 'bg-emerald-400';
      pingColor = 'text-emerald-400';
      qualityText = lang === 'en' ? 'Ultra fast & stable connection 🚀' : 'اتصال فائق السرعة ومثالي 🚀';
      qualityTextColor = 'text-emerald-400';
      meterPercentage = Math.min(100, Math.max(12, ping / 350 * 100));
      meterBarColor = 'bg-gradient-to-r from-emerald-500 to-emerald-400';
      statusBadge = lang === 'en' ? 'Active ✓' : 'ممتاز ✓';
      statusBadgeClass = 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40';
    } else if (ping < 160) {
      barsCount = 3;
      barColor = 'bg-emerald-400';
      pingColor = 'text-emerald-300';
      qualityText = lang === 'en' ? 'Good & reliable connection ✅' : 'سرعة ممتازة ومستقرة ✅';
      qualityTextColor = 'text-emerald-300';
      meterPercentage = Math.min(100, ping / 350 * 100);
      meterBarColor = 'bg-gradient-to-r from-emerald-500 to-teal-400';
      statusBadge = lang === 'en' ? 'Good ✓' : 'مستقر ✓';
      statusBadgeClass = 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40';
    } else if (ping < 280) {
      barsCount = 2;
      barColor = 'bg-yellow-400';
      pingColor = 'text-yellow-400';
      qualityText = lang === 'en' ? 'Medium latency (slight delay) ⚠️' : 'سرعة متوسطة (قد تلاحظ تأخيراً طفيفاً) ⚠️';
      qualityTextColor = 'text-yellow-400';
      meterPercentage = Math.min(100, ping / 350 * 100);
      meterBarColor = 'bg-gradient-to-r from-yellow-500 to-amber-400';
      statusBadge = lang === 'en' ? 'Medium' : 'متوسط ⚠️';
      statusBadgeClass = 'bg-yellow-950/60 text-yellow-300 border-yellow-500/40';
    } else {
      barsCount = 1;
      barColor = 'bg-red-500';
      pingColor = 'text-red-400';
      qualityText = lang === 'en' ? 'Weak network / High latency 🔴' : 'شبكة ضعيفة أو بطيئة 🔴';
      qualityTextColor = 'text-red-400';
      meterPercentage = Math.min(100, ping / 350 * 100);
      meterBarColor = 'bg-gradient-to-r from-orange-500 to-red-500';
      statusBadge = lang === 'en' ? 'Weak' : 'ضعيف 🔴';
      statusBadgeClass = 'bg-red-950/60 text-red-300 border-red-500/40';
    }
    return /*#__PURE__*/React.createElement("div", {
      className: "bg-black/60 p-3 rounded-2xl border border-amber-500/30 space-y-2.5"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-between pb-1.5 border-b border-white/10"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-1.5"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-base"
    }, "📶"), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("span", {
      className: "font-bold text-xs text-amber-200"
    }, lang === 'en' ? 'Network Latency & Ping' : 'مقياس الاتصال والسرعة (Ping)'), /*#__PURE__*/React.createElement("p", {
      className: "text-[9px] text-white/50 font-mono"
    }, "WebSocket Round-Trip Time"))), /*#__PURE__*/React.createElement("button", {
      onClick: handleTestPing,
      className: "px-2.5 py-1 rounded-xl text-[10px] font-black bg-amber-500/20 hover:bg-amber-500/40 text-amber-300 border border-amber-400/40 transition active:scale-95 flex items-center gap-1 shadow-sm",
      title: "اختبار فوري للبينج"
    }, /*#__PURE__*/React.createElement("span", null, "⚡"), /*#__PURE__*/React.createElement("span", null, lang === 'en' ? 'Test Ping' : 'فحص فوري'))), /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-between bg-black/40 px-3 py-2 rounded-xl border border-white/5"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-2.5"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-end gap-[3px] h-6 w-6 pb-0.5 justify-center bg-black/60 p-1 rounded-lg border border-white/10"
    }, /*#__PURE__*/React.createElement("div", {
      className: `w-[3px] h-1.5 rounded-sm transition-all duration-300 ${barsCount >= 1 ? barColor : 'bg-white/20'}`
    }), /*#__PURE__*/React.createElement("div", {
      className: `w-[3px] h-2.5 rounded-sm transition-all duration-300 ${barsCount >= 2 ? barColor : 'bg-white/20'}`
    }), /*#__PURE__*/React.createElement("div", {
      className: `w-[3px] h-3.5 rounded-sm transition-all duration-300 ${barsCount >= 3 ? barColor : 'bg-white/20'}`
    }), /*#__PURE__*/React.createElement("div", {
      className: `w-[3px] h-4.5 rounded-sm transition-all duration-300 ${barsCount >= 4 ? barColor : 'bg-white/20'}`
    })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
      className: "flex items-baseline gap-1"
    }, /*#__PURE__*/React.createElement("span", {
      className: `text-base font-black font-mono leading-none ${pingColor}`
    }, isConn ? ping : '---'), /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] font-bold text-white/60"
    }, "ms")), /*#__PURE__*/React.createElement("p", {
      className: `text-[10px] font-bold mt-0.5 ${qualityTextColor}`
    }, qualityText))), /*#__PURE__*/React.createElement("div", {
      className: "text-left"
    }, /*#__PURE__*/React.createElement("span", {
      className: `inline-block px-2 py-0.5 rounded-full text-[9px] font-black border ${statusBadgeClass}`
    }, statusBadge))), /*#__PURE__*/React.createElement("div", {
      className: "space-y-1"
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-full bg-slate-800/80 rounded-full h-2 overflow-hidden border border-white/10 p-[1px]"
    }, /*#__PURE__*/React.createElement("div", {
      className: `h-full rounded-full transition-all duration-500 ${meterBarColor}`,
      style: {
        width: `${meterPercentage}%`
      }
    })), /*#__PURE__*/React.createElement("div", {
      className: "flex justify-between text-[8px] text-white/40 font-mono"
    }, /*#__PURE__*/React.createElement("span", null, "0ms (", lang === 'en' ? 'Fast' : 'فائق', ")"), /*#__PURE__*/React.createElement("span", null, "150ms (", lang === 'en' ? 'Good' : 'جيد', ")"), /*#__PURE__*/React.createElement("span", null, "280ms (", lang === 'en' ? 'Med' : 'متوسط', ")"), /*#__PURE__*/React.createElement("span", null, "400ms+ (", lang === 'en' ? 'Slow' : 'ضعيف', ")"))));
  };
  const renderErrorToast = (customClass = 'bottom-14 left-4 right-4') => {
    if (!errorMsg) return null;
    return /*#__PURE__*/React.createElement("div", {
      className: `fixed ${customClass} px-4 py-2.5 rounded-2xl font-black shadow-2xl z-[500] text-xs flex items-center justify-between gap-2 border-2`,
      style: {
        background: '#b91c1c',
        color: '#ffffff',
        borderColor: '#fca5a5'
      }
    }, /*#__PURE__*/React.createElement("span", {
      className: "flex-1 text-center font-cairo leading-relaxed",
      style: {
        color: '#ffffff'
      }
    }, errorMsg), /*#__PURE__*/React.createElement("button", {
      onClick: () => setErrorMsg(''),
      className: "w-6 h-6 rounded-full flex items-center justify-center text-sm font-black transition shrink-0 active:scale-90",
      style: {
        background: 'rgba(0,0,0,0.35)',
        color: '#ffffff'
      },
      title: lang === 'en' ? 'Close' : 'إغلاق'
    }, "✕"));
  };
  const handleGuestPlay = () => {
    clearActiveRoom();
    setRoomState(null);
    roomStateRef.current = null;
    setIsMatchmaking(false);
    localStorage.setItem('catch_is_guest', 'true');
    setIsGuest(true);
    setShowAuthModal(false);
    setIsEditingProfile(false);

    // Give guest player a catchy friendly default name if empty
    if (!playerName || !playerName.trim()) {
      const guestName = `صياد_${Math.floor(Math.random() * 899 + 100)}`;
      setPlayerName(guestName);
      localStorage.setItem('catch_name', guestName);
    }
    soundFx.init();
    soundFx.play('snap');
    showVoiceNotice(lang === 'en' ? 'Playing as Guest 🚀' : 'دخلت كزائر سريع.. يلا نلعب! 🚀');
  };
  const handleLogout = () => {
    clearActiveRoom();
    setRoomState(null);
    roomStateRef.current = null;
    setIsMatchmaking(false);
    if (socketRef.current?.connected) {
      socketRef.current.emit('leave_room');
      socketRef.current.emit('cancel_matchmaking');
    }
    localStorage.removeItem('catch_token');
    localStorage.removeItem('catch_user_id');
    localStorage.removeItem('catch_name');
    localStorage.removeItem('catch_coins');
    localStorage.removeItem('catch_gems');
    localStorage.removeItem('catch_avatar');
    localStorage.setItem('catch_is_guest', 'true');
    setSessionToken(localStorage.getItem('catch_session_token') || '');
    const freshGuestId = 'u_' + Math.random().toString(36).slice(2, 9) + '_' + Date.now().toString(36);
    const freshGuestName = `صياد_${Math.floor(Math.random() * 899 + 100)}`;
    localStorage.setItem('catch_user_id', freshGuestId);
    localStorage.setItem('catch_name', freshGuestName);
    setCurrentUser(null);
    setUserId(freshGuestId);
    setPlayerName(freshGuestName);
    setIsGuest(true);
    setRoomState(null);
    roomStateRef.current = null;
    setShowSettingsModal(false);
    setShowAuthModal(true);
    soundFx.init();
    soundFx.play('snap');
  };

  // Verify stored token on startup
  useEffect(() => {
    // 1. Check if previous session was terminated first (guarantee modal shows on reload)
    if (localStorage.getItem('catch_session_terminated_alert') === 'true') {
      const savedMsg = localStorage.getItem('catch_session_terminated_msg');
      if (savedMsg) setSessionTerminatedReason(savedMsg);
      setShowSessionTerminatedModal(true);
    }
    const token = localStorage.getItem('catch_token');
    const guest = localStorage.getItem('catch_is_guest') === 'true';
    const base = getServerBaseUrl();
    if (token) {
      fetch(`${base}/api/me`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      }).then(res => {
        if (res.status === 401) {
          handleSessionTerminated(lang === 'en' ? '⚠️ Logged in from another device!' : '⚠️ تم فتح هذا الحساب من جهاز آخر! تم تسجيل الخروج تلقائياً.');
          return null;
        }
        return res.json();
      }).then(data => {
        if (!data) return;
        if (data && data.user) {
          setCurrentUser(data.user);
          setUserId(data.user.id);
          setPlayerName(data.user.username);
          setCoins(data.user.coins);
          setGems(data.user.gems);
          if (data.user.avatar) setAvatar(data.user.avatar);
          if (data.user.card_back) setSelectedCardBack(data.user.card_back);
          if (data.user.unlocked_avatars && Array.isArray(data.user.unlocked_avatars)) {
            setUnlockedAvatars(data.user.unlocked_avatars);
            localStorage.setItem('catch_unlocked_avatars', JSON.stringify(data.user.unlocked_avatars));
          }
          if (data.user.unlocked_backs && Array.isArray(data.user.unlocked_backs)) {
            setUnlockedCardBacks(data.user.unlocked_backs);
            localStorage.setItem('catch_unlocked_backs', JSON.stringify(data.user.unlocked_backs));
          }
          const todayMe = new Date().toISOString().slice(0, 10);
          if (data.user.last_daily_claim === todayMe) {
            localStorage.setItem('catch_last_daily_claim', todayMe);
            setQuests(prev => prev.map(q => q.id === 'q3' ? {
              ...q,
              claimed: true,
              progress: 1
            } : q));
          }
          if (data.user.quest_data && typeof data.user.quest_data === 'object') {
            setQuests(prev => prev.map(q => {
              if (data.user.quest_data[q.id] === todayMe) {
                return {
                  ...q,
                  claimed: true,
                  progress: q.target
                };
              }
              return q;
            }));
          }
          localStorage.setItem('catch_name', data.user.username);
          localStorage.setItem('catch_coins', data.user.coins);
          localStorage.setItem('catch_gems', data.user.gems);
          localStorage.setItem('catch_user_id', data.user.id);
          const notifyAuthSocket = () => {
            socketRef.current?.emit('set_user_session', {
              userId: data.user.id,
              sessionToken: token
            });
          };
          if (socketRef.current?.connected) {
            notifyAuthSocket();
          } else {
            socketRef.current?.once?.('connect', notifyAuthSocket);
          }
        } else {
          localStorage.removeItem('catch_token');
          if (!guest) setShowAuthModal(true);
        }
      }).catch(err => {
        console.warn('Auth check error:', err);
      });
    } else if (!guest) {
      if (localStorage.getItem('catch_session_terminated_alert') !== 'true') {
        setShowAuthModal(true);
      }
    }
  }, []);

  // Drag & Drop States (Phase 2)
  const [draggingCard, setDraggingCard] = useState(null);
  const [dragPos, setDragPos] = useState({
    x: 0,
    y: 0
  });
  const [dragHoverIdx, setDragHoverIdx] = useState(null);

  // Voice Chat & Voice Command State
  const [voiceChatActive, setVoiceChatActive] = useState(false);
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [speakingPlayers, setSpeakingPlayers] = useState({});
  const [isListening, setIsListening] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [voiceNotice, setVoiceNotice] = useState('');
  const voiceChatRef = useRef(null);
  const recognitionRef = useRef(null);
  const showVoiceNotice = msg => {
    setVoiceNotice(msg);
    setTimeout(() => setVoiceNotice(prev => prev === msg ? '' : prev), 3500);
  };
  useEffect(() => {
    soundFx.muted = muted;
  }, [muted]);
  useEffect(() => {
    // Purge any stale legacy server URLs from localStorage
    try {
      localStorage.removeItem('catch_server_url');
    } catch (e) {}
    const isNativeCapacitor = window.Capacitor?.isNativePlatform?.() || window.location.protocol === 'capacitor:' || window.location.protocol === 'file:' || window.location.hostname === 'localhost' && !window.location.port;
    const targetUrl = isNativeCapacitor ? 'https://ca-tch-production.up.railway.app' : undefined;
    const socket = targetUrl ? io(targetUrl, {
      transports: ['polling', 'websocket'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000
    }) : io({
      transports: ['polling', 'websocket'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000
    });
    socketRef.current = socket;

    // Realtime connection tracking
    socket.on('connect', () => {
      setConnectionStatus('connected');
      socket.emit('ping_check', Date.now());
      const storedToken = localStorage.getItem('catch_token');
      const storedUid = localStorage.getItem('catch_user_id') || userId;
      if (storedToken && storedUid && !String(storedUid).startsWith('u_')) {
        socket.emit('set_user_session', {
          userId: storedUid,
          sessionToken: storedToken
        });
      }
      const savedRoom = localStorage.getItem('catch_last_room');
      const savedName = localStorage.getItem('catch_name') || playerName;
      // Only auto-reconnect if user was actively in an ongoing game/room
      if (savedRoom && roomStateRef.current) {
        socket.emit('reconnect_room', {
          code: savedRoom,
          userId: storedUid,
          sessionToken: storedToken || sessionToken,
          name: savedName
        });
      }
    });

    // Realtime accurate ping measurement response
    socket.on('pong_check', clientTs => {
      if (typeof clientTs === 'number') {
        const rtt = Math.max(1, Date.now() - clientTs);
        setPing(rtt);
      }
    });

    // Single-device session termination (kick when logged in elsewhere)
    socket.on('session_terminated', ({
      message,
      reason
    }) => {
      handleSessionTerminated(message || (lang === 'en' ? '⚠️ Logged in from another device!' : '⚠️ تم فتح هذا الحساب من جهاز آخر! تم تسجيل الخروج تلقائياً.'));
    });
    socket.on('disconnect', () => {
      setConnectionStatus('disconnected');
      setPing(null);
    });
    socket.on('connect_error', err => {
      setConnectionStatus('disconnected');
      setPing(null);
      console.warn('Socket connect_error:', err?.message || err);
    });

    // Check URL parameter auto-join (?room=CODE)
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const roomParam = urlParams.get('room');
      if (roomParam && !localStorage.getItem('catch_last_room')) {
        setJoinCode(roomParam.trim().toUpperCase());
      }
    } catch (e) {}
    socket.on('reconnect_success', ({
      code,
      name
    }) => {
      persistActiveRoom(code);
      showVoiceNotice(`⚡ مرحباً بعودتك يا ${name}! تم استعادة مقعدك.`);
    });
    socket.on('reconnect_failed', ({
      reason
    } = {}) => {
      clearActiveRoom();
      setRoomState(null);
      roomStateRef.current = null;
      if (reason === 'game_already_over') {
        showVoiceNotice(lang === 'en' ? '🏁 This round has already ended!' : '🏁 انتهت تلك الجولة بالفعل!');
      } else if (reason === 'player_not_found') {
        showVoiceNotice(lang === 'en' ? '⚠️ Your seat is no longer active in that round.' : '⚠️ مقعدك في تلك الجولة لم يعد متاحاً أو يتبع حساباً آخر.');
      } else {
        showVoiceNotice(lang === 'en' ? '⚠️ Could not recover round' : '⚠️ تعذر استعادة الجولة، تم تحويلك للرئيسية.');
      }
    });
    socket.on('left_room_success', () => {
      clearActiveRoom();
      setRoomState(null);
      roomStateRef.current = null;
      setIsMatchmaking(false);
    });
    socket.on('matchmaking_status', ({
      status,
      position,
      total
    }) => {
      if (status === 'searching' && position) {
        setMatchmakingPlayers(position);
        if (total) setMatchmakingTotal(total);
      } else if (status === 'cancelled') {
        setMatchmakingPlayers(0);
      }
    });
    socket.on('match_found', ({
      code
    }) => {
      setIsMatchmaking(false);
      setMatchmakingPlayers(0);
      setMatchmakingTotal(4);
      setShowPlayModal(false);
      persistActiveRoom(code);
      soundFx.init();
      soundFx.play('celebration');
      showVoiceNotice(lang === 'en' ? 'Match Found! Game Starting... 🚀' : 'تم العثور على طاولة ومنافسين! تبدأ الجولة الآن... 🚀');
    });
    socket.on('table_fee_deducted', ({
      fee,
      tableName,
      newCoins
    }) => {
      if (typeof newCoins === 'number') {
        setCoins(newCoins);
        localStorage.setItem('catch_coins', newCoins);
      } else {
        setCoins(prev => {
          const next = Math.max(0, prev - fee);
          localStorage.setItem('catch_coins', next);
          return next;
        });
      }
      soundFx.init();
      soundFx.play('impact');
      showVoiceNotice(`💸 تم خصم ${fee} عملة رسوم دخول ${tableName}`);
    });
    socket.on('matchmaking_error', ({
      message
    }) => {
      setIsMatchmaking(false);
      soundFx.init();
      soundFx.play('buzz');
      setErrorMsg(message || 'تعذر الانضمام للبحث السريع');
      showVoiceNotice(`⚠️ ${message}`);
      setTimeout(() => setErrorMsg(''), 4000);
    });
    socket.on('room_error', ({
      message
    }) => {
      soundFx.init();
      soundFx.play('buzz');
      setErrorMsg(message || 'تعذر الانضمام للطاولة');
      showVoiceNotice(`⚠️ ${message}`);
      setTimeout(() => setErrorMsg(''), 4000);
    });
    socket.on('room_state', state => {
      if (state && state.status === 'playing' && roomStateRef.current?.status !== 'playing') {
        soundFx.init();
        soundFx.play('deal');
      }
      if (state && state.status !== 'playing') {
        setLiarPrompt(null);
        setHatEntaPrompt(null);
        setSelectedCard(null);
        setCustomValue(null);
      } else if (state && state.players) {
        const myP = state.players.find(pl => pl.id === socket.id);
        if (myP && Array.isArray(myP.hand)) {
          setSelectedCard(prev => prev && myP.hand.some(c => c.id === prev.id) ? prev : null);
        }
      }
      if (state && state.status === 'gameover' && roomStateRef.current?.status !== 'gameover') {
        triggerScreenShake();
      }
      if (state && state.code !== roomStateRef.current?.code) {
        setHandSorted(false); // Only reset hand sort when entering a new room
      }
      setRoomState(state);
      roomStateRef.current = state;
      if (state) {
        setIsMatchmaking(false);
      }
      if (state && state.code && state.status !== 'gameover') {
        persistActiveRoom(state.code);
      } else if (state && state.status === 'gameover') {
        clearActiveRoom();
      }
      if (state && state.status === 'lobby' && autoStartBotsRef.current) {
        autoStartBotsRef.current = false;
        socket.emit('add_bot');
        setTimeout(() => socket.emit('add_bot'), 250);
        setTimeout(() => socket.emit('add_bot'), 500);
        setTimeout(() => socket.emit('start_game'), 800);
      }
    });
    socket.on('timer_tick', ({
      remaining,
      total
    }) => {
      setTurnTimer(remaining);
      if (total) setTurnTimerTotal(total);
      if (remaining <= 10 && remaining > 0) {
        soundFx.play('tick');
      }
    });
    socket.on('private_peek', data => {
      setPeekPicked(null);
      setPeekData(data);
    });
    socket.on('action_announcement', ann => {
      soundFx.init();
      soundFx.play(ann.sound === 'catch' ? 'catch' : 'impact');
      setActionNotice(ann);
      setTimeout(() => {
        setActionNotice(prev => prev === ann ? null : prev);
      }, Math.max(3800, ann.duration || 3800));
    });

    // Flying Card Transfer Animation (Phase 1)
    socket.on('card_transfer_anim', data => {
      soundFx.init();
      soundFx.play('card_slide');
      const id = 'fc_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
      const isFromMe = data.fromPlayerId === socket.id;
      const isToMe = data.toPlayerId === socket.id;
      const fx = isFromMe ? 0 : Math.random() * 160 - 80;
      const fy = isFromMe ? 220 : -160;
      const tx = isToMe ? 0 : Math.random() * 160 - 80;
      const ty = isToMe ? 220 : -160;
      setFlyingCards(prev => [...prev.slice(-3), {
        id,
        card: data.card,
        fx,
        fy,
        tx,
        ty
      }]);
      setTimeout(() => {
        setFlyingCards(prev => prev.filter(c => c.id !== id));
      }, 950);
    });

    // Set Completion Burst Animation (Phase 1)
    socket.on('set_completed_anim', data => {
      soundFx.init();
      soundFx.play('celebration');
      setSetExplosion(data);
      setTimeout(() => setSetExplosion(null), 3600);
    });

    // Dramatic Ask Duel & Card Showdown (Phase 4 — طلب الكارت المباشر)
    socket.on('ask_showdown_anim', data => {
      soundFx.init();
      soundFx.play('card_slide');
      setAskShowdown({
        ...data,
        stage: 'suspense'
      });

      // Stage 2: Verdict Stamp (✔️ or ❌)
      setTimeout(() => {
        setAskShowdown(prev => prev ? {
          ...prev,
          stage: 'verdict'
        } : null);
        if (data.success) {
          soundFx.play('celebration');
        } else {
          soundFx.play('catch_slam');
          setScreenShake(true);
          setTimeout(() => setScreenShake(false), 500);
        }
      }, 750);

      // Stage 3: Card Flight (if success) towards Asker
      if (data.success) {
        setTimeout(() => {
          setAskShowdown(prev => prev ? {
            ...prev,
            stage: 'flying'
          } : null);
          soundFx.play('card_slide');
        }, 1900);
        setTimeout(() => {
          setAskShowdown(null);
        }, 2750);
      } else {
        // If CATCH, stay prominently visible for 2.8s so all players can read and memorize
        setTimeout(() => {
          setAskShowdown(null);
        }, 2800);
      }
    });

    // Dramatic CATCH Stamp Animation (Phase 1)
    socket.on('catch_stamp_anim', data => {
      // Kept for backward compatibility when askShowdown is not used
    });
    socket.on('liar_decision_prompt', data => {
      soundFx.init();
      soundFx.play('impact');
      setLiarPrompt(data);
    });
    socket.on('hat_enta_counter_prompt', data => {
      soundFx.init();
      soundFx.play('impact');
      setHatEntaPrompt(data);
      setTimeout(() => setHatEntaPrompt(null), 4500);
    });
    socket.on('hand_swap_animation', data => {
      soundFx.init();
      soundFx.play('impact');
      setSwapAnim(data);
      setTimeout(() => setSwapAnim(null), 2600);
    });
    socket.on('joker_showdown_result', data => {
      soundFx.init();
      soundFx.play(data.success ? 'celebration' : 'impact');
      setJokerShowdownAnim(data);
      setTimeout(() => setJokerShowdownAnim(null), 4500);
    });
    socket.on('balance_updated', ({
      coins: newCoins,
      gems: newGems,
      diffCoins,
      diffGems,
      reason
    }) => {
      if (typeof newCoins === 'number') {
        setCoins(newCoins);
        localStorage.setItem('catch_coins', newCoins);
      }
      if (typeof newGems === 'number') {
        setGems(newGems);
        localStorage.setItem('catch_gems', newGems);
      }
      soundFx.init();
      soundFx.play('celebration');
      showVoiceNotice(reason || '⚡ تم تحديث رصيدك من الإدارة!');
    });
    socket.on('error_message', msg => {
      setErrorMsg(msg);
      setTimeout(() => setErrorMsg(''), 3200);
    });
    socket.on('meme_sticker_broadcast', data => {
      if (!data) return;
      if (data.playerId && data.playerId === socketRef.current?.id) return;
      soundFx.init();
      soundFx.play(data.sound || 'banter');
      const memeEvent = {
        id: Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        playerId: data.playerId,
        playerName: data.playerName || 'لاعب',
        stickerUrl: data.stickerUrl,
        stickerText: data.stickerText,
        sound: data.sound,
        actor: data.actor
      };
      setActiveTableMeme(memeEvent);
      if (data.playerId) {
        setSpeechBubbles(prev => ({
          ...prev,
          [data.playerId]: {
            text: data.stickerText,
            emoji: data.stickerUrl,
            actor: data.actor
          }
        }));
      }
      setTimeout(() => {
        setActiveTableMeme(curr => curr?.id === memeEvent.id ? null : curr);
        if (data.playerId) {
          setSpeechBubbles(prev => {
            const n = {
              ...prev
            };
            delete n[data.playerId];
            return n;
          });
        }
      }, 3500);
    });
    socket.on('webrtc_signal', ({
      senderId,
      signalData
    }) => {
      if (voiceChatRef.current) {
        voiceChatRef.current.handleSignal(senderId, signalData);
      }
    });
    socket.on('webrtc_voice_state', ({
      playerId,
      isSpeaking
    }) => {
      setSpeakingPlayers(prev => ({
        ...prev,
        [playerId]: isSpeaking
      }));
    });

    // Interactive Table Throwables
    socket.on('item_thrown', ({
      fromIdx,
      fromName,
      targetIdx,
      targetName,
      itemType
    }) => {
      soundFx.init();
      if (itemType === 'tea') soundFx.play('sip');else if (itemType === 'tomato') soundFx.play('splat');else if (itemType === 'slipper') soundFx.play('slap');else if (itemType === 'rocket') soundFx.play('rocket');else soundFx.play('celebration');
      triggerScreenShake();
      const flyId = Date.now() + '_' + Math.random().toString(36).slice(2, 6);
      setFlyingThrowables(prev => [...prev, {
        id: flyId,
        fromIdx,
        targetIdx,
        itemType
      }]);
      setTimeout(() => {
        setFlyingThrowables(prev => prev.filter(f => f.id !== flyId));
        setSeatSplats(prev => ({
          ...prev,
          [targetIdx]: itemType
        }));
        setTimeout(() => {
          setSeatSplats(prev => {
            const n = {
              ...prev
            };
            delete n[targetIdx];
            return n;
          });
        }, 2200);
      }, 650);
    });

    // Real-time Table Invite from Friend
    socket.on('table_invite_received', ({
      fromName,
      fromAvatar,
      roomCode,
      tier
    }) => {
      soundFx.init();
      soundFx.play('celebration');
      setPendingTableInvite({
        fromName,
        fromAvatar,
        roomCode,
        tier
      });
      setTimeout(() => {
        setPendingTableInvite(prev => prev?.roomCode === roomCode ? null : prev);
      }, 15000);
    });

    // Real-time Incoming Friend Request
    socket.on('friend_request_received', ({
      fromId,
      fromUsername,
      fromAvatar
    }) => {
      soundFx.init();
      soundFx.play('banter');
      showVoiceNotice(`👋 طلب صداقة جديد من ${fromUsername}!`);
      loadFriends();
    });
    return () => {
      if (voiceChatRef.current) voiceChatRef.current.stop();
      if (recognitionRef.current) recognitionRef.current.stop();
      socket.disconnect();
    };
  }, []);

  // Recurring Live Ping Measurement (every 3.5s)
  useEffect(() => {
    const timer = setInterval(() => {
      if (socketRef.current?.connected) {
        socketRef.current.emit('ping_check', Date.now());
      } else {
        setPing(null);
      }
    }, 3500);
    if (socketRef.current?.connected) {
      socketRef.current.emit('ping_check', Date.now());
    }
    return () => clearInterval(timer);
  }, [connectionStatus]);

  // Auto-dismiss stuck error messages after 4.5 seconds
  useEffect(() => {
    if (errorMsg) {
      const timer = setTimeout(() => {
        setErrorMsg('');
      }, 4500);
      return () => clearTimeout(timer);
    }
  }, [errorMsg]);

  // Real-time Active Session Heartbeat: checks /api/me every 6s and on app focus/visibility
  // Instantly kicks previous device even when WebSocket is idle, backgrounded, or asleep
  useEffect(() => {
    const checkSessionAlive = async () => {
      const token = localStorage.getItem('catch_token');
      if (!token) return;
      try {
        const base = getServerBaseUrl();
        const res = await fetch(`${base}/api/me`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        if (res.status === 401) {
          handleSessionTerminated(lang === 'en' ? '⚠️ Logged in from another device!' : '⚠️ تم فتح هذا الحساب من جهاز آخر! تم تسجيل الخروج تلقائياً.');
        }
      } catch (e) {}
    };
    const interval = setInterval(checkSessionAlive, 6000);
    window.addEventListener('focus', checkSessionAlive);
    const handleVis = () => {
      if (document.visibilityState === 'visible') checkSessionAlive();
    };
    document.addEventListener('visibilitychange', handleVis);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', checkSessionAlive);
      document.removeEventListener('visibilitychange', handleVis);
    };
  }, [lang]);

  // Lifetime player stats tracker on round end
  useEffect(() => {
    if (roomState && roomState.status === 'gameover' && roomState.winner) {
      const gameKey = `${roomState.code}_${roomState.winner}`;
      if (recordedGameRef.current !== gameKey) {
        recordedGameRef.current = gameKey;
        const myPlayer = roomState.players.find(p => p.id === socketRef.current?.id);
        const isWinner = myPlayer && roomState.winner.includes(myPlayer.name);
        const setsCount = myPlayer?.sets?.length || 0;
        setStats(prev => {
          const updated = {
            games: (prev.games || 0) + 1,
            wins: (prev.wins || 0) + (isWinner ? 1 : 0),
            sets: (prev.sets || 0) + setsCount
          };
          localStorage.setItem('catch_stats', JSON.stringify(updated));
          return updated;
        });
      }
    }
  }, [roomState?.status, roomState?.winner]);
  const me = roomState?.players?.find(p => p.id === socketRef.current?.id) || roomState?.players?.find(p => Array.isArray(p.hand));
  const isMyTurn = roomState?.isMyTurn !== undefined ? roomState.isMyTurn : roomState?.status === 'playing' && roomState?.players[roomState.currentIdx]?.id === socketRef.current?.id;
  const isHost = me?.isHost;

  // Sorted Hand: Numbers (0-10, CA 11, TCH 12) -> Action cards
  // handSorted=false: Natural deal/draw order
  // handSorted=true: Clean numeric order (0-12) with duplicates adjacent + actions grouped by type
  const sortedHand = useMemo(() => {
    if (!me?.hand) return [];
    if (!handSorted) {
      return [...me.hand];
    }
    const numbers = me.hand.filter(c => c.type === 'number').sort((a, b) => Number(a.value) - Number(b.value));
    const actionOrder = {
      'hat_enta': 1,
      'kdab': 2,
      'magnatees': 3,
      'el_basha': 4,
      'sayad': 5,
      'basra': 6,
      'e2leb_el_tameez': 7,
      'sharmata': 8,
      'joker': 9
    };
    const actions = me.hand.filter(c => c.type !== 'number').sort((a, b) => (actionOrder[a.type] || 99) - (actionOrder[b.type] || 99));
    return [...numbers, ...actions];
  }, [me?.hand, handSorted]);

  // Unique numbers in hand for Magnet / easy selection
  const handNumberCards = useMemo(() => {
    if (!me?.hand) return [];
    const counts = {};
    const sampleCards = {};
    for (const c of me.hand) {
      if (c.type === 'number') {
        counts[c.value] = (counts[c.value] || 0) + 1;
        sampleCards[c.value] = c;
      }
    }
    return Object.keys(counts).map(v => Number(v)).sort((a, b) => a - b).map(value => ({
      value,
      count: counts[value],
      sampleCard: sampleCards[value]
    }));
  }, [me?.hand]);
  const executeMagnet = pickedValue => {
    soundFx.init();
    soundFx.play('impact');
    const magnetCard = selectedCard?.type === 'magnatees' ? selectedCard : me?.hand?.find(c => c.type === 'magnatees');
    if (!magnetCard) return;
    socketRef.current.emit('play_action_card', {
      cardId: magnetCard.id,
      value: pickedValue
    });
    setMagnetModal(false);
    setSelectedCard(null);
    setCustomValue(null);
  };
  const executeSpecial = pickedValue => {
    soundFx.init();
    soundFx.play('snap');
    setCustomValue(pickedValue);
    setSpecialModal(false);
  };

  // Available 3-card sets for Joker selection
  const handThreeSets = useMemo(() => {
    if (!me?.hand) return [];
    const counts = {};
    const sampleCards = {};
    for (const c of me.hand) {
      if (c.type === 'number') {
        counts[c.value] = (counts[c.value] || 0) + 1;
        sampleCards[c.value] = c;
      }
    }
    return Object.keys(counts).map(v => Number(v)).filter(v => counts[v] >= 3).sort((a, b) => a - b).map(value => ({
      value,
      count: counts[value],
      sampleCard: sampleCards[value]
    }));
  }, [me?.hand]);
  const executeJoker = pickedValue => {
    soundFx.init();
    soundFx.play('impact');
    const jokerCard = selectedCard?.type === 'joker' ? selectedCard : me?.hand?.find(c => c.type === 'joker');
    if (!jokerCard) return;
    socketRef.current.emit('use_joker', {
      cardId: jokerCard.id,
      value: pickedValue
    });
    setJokerModal(false);
    setSelectedCard(null);
    setCustomValue(null);
  };

  // Available action cards on the table floor / discard pile for Chameleon (الحرباية)
  const availableFloorActions = useMemo(() => {
    if (!roomState?.discardPile) return [];
    const map = {};
    for (const c of roomState.discardPile) {
      if (c && c.type && c.type !== 'number' && c.type !== 'herbaiya') {
        map[c.type] = (map[c.type] || 0) + 1;
      }
    }
    return Object.entries(map).map(([type, count]) => ({
      type,
      count,
      meta: ACTION_INFO[type] || {
        name: type,
        desc: ''
      }
    }));
  }, [roomState?.discardPile]);
  const executeChameleon = (copiedType, targetIdx = undefined, value = undefined) => {
    soundFx.init();
    soundFx.play('impact');
    const chamCard = selectedCard?.type === 'herbaiya' ? selectedCard : me?.hand?.find(c => c.type === 'herbaiya');
    if (!chamCard) return;
    socketRef.current.emit('play_action_card', {
      cardId: chamCard.id,
      copiedAction: copiedType,
      targetIdx,
      value
    });
    setChameleonModal(false);
    setChameleonSelectedAction(null);
    setChameleonValue(null);
    setSelectedCard(null);
    setCustomValue(null);
  };

  // Sync WebRTC peers when players join or change
  useEffect(() => {
    if (voiceChatRef.current && voiceChatActive && roomState?.players) {
      voiceChatRef.current.syncPeers(roomState.players, socketRef.current?.id);
    }
  }, [roomState?.players, voiceChatActive]);
  const playCharMicSound = () => {
    try {
      const id = getCharIdFromAvatar(avatar) || 'saeedi';
      const notes = {
        saeedi: [90, 70],
        fan: [523, 659, 784],
        qahwagy: [220, 196],
        grandma: [440, 392],
        pharaoh: [196, 262, 392],
        kid: [659, 784, 988],
        nubian: [262, 330, 392],
        fisherman: [174, 220],
        girl: [784, 988, 1175],
        chameleon: [330, 415, 494]
      }[id] || [330];
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      notes.forEach((f, i) => {
        const o = ctx.createOscillator(),
          g = ctx.createGain();
        o.type = id === 'saeedi' ? 'sawtooth' : 'sine';
        o.frequency.value = f;
        g.gain.setValueAtTime(.18, ctx.currentTime + i * .16);
        g.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + i * .16 + .22);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(ctx.currentTime + i * .16);
        o.stop(ctx.currentTime + i * .16 + .25);
      });
    } catch (e) {}
  };
  const handleToggleVoiceChat = async () => {
    soundFx.init();
    if (!voiceChatActive) {
      if (!voiceChatRef.current) {
        voiceChatRef.current = new VoiceChatManager(socketRef.current, (pId, isSpeaking) => setSpeakingPlayers(prev => ({
          ...prev,
          [pId]: isSpeaking
        })), err => setErrorMsg(err));
      }
      const ok = await voiceChatRef.current.start();
      if (ok) {
        setVoiceChatActive(true);
        setVoiceMuted(false);
        if (roomState?.players) {
          voiceChatRef.current.syncPeers(roomState.players, socketRef.current?.id);
        }
        playCharMicSound();
        showVoiceNotice('🎙️ تم تشغيل الشات الصوتي المباشر على الطاولة!');
      }
    } else {
      const nextMute = !voiceMuted;
      setVoiceMuted(nextMute);
      voiceChatRef.current.setMute(nextMute);
      if (!nextMute) playCharMicSound();
      showVoiceNotice(nextMute ? '🔇 تم كتم المايك' : '🎙️ المايك شغال الآن');
    }
  };
  const executeVoiceCommand = cmd => {
    soundFx.init();
    if (!cmd || cmd.action === 'unknown') {
      showVoiceNotice(`لم أفهم الأمر: "${cmd?.text || ''}"`);
      return;
    }
    if (cmd.action === 'draw_card') {
      socketRef.current.emit('draw_card');
      showVoiceNotice('📥 تم سحب كارت من الأرض!');
      return;
    }
    if (cmd.action === 'magnatees') {
      const magCard = me?.hand?.find(c => c.type === 'magnatees');
      if (!magCard) {
        setErrorMsg('⚠️ ليس معك كارت مغناطيس!');
        return;
      }
      if (cmd.value !== null && cmd.value !== undefined) {
        socketRef.current.emit('play_action_card', {
          cardId: magCard.id,
          value: cmd.value
        });
        showVoiceNotice(`🧲 سحب رقم [ ${cmd.value === 11 ? 'كا' : cmd.value === 12 ? 'تش' : cmd.value} ] بالمغناطيس!`);
      } else {
        setSelectedCard(magCard);
        setMagnetModal(true);
      }
      return;
    }
    if (cmd.action === 'el3ab_tani') {
      const card = me?.hand?.find(c => c.type === 'el3ab_tani');
      if (card) {
        socketRef.current.emit('play_action_card', {
          cardId: card.id
        });
        showVoiceNotice('🔄 تم لعب كارت العب تاني!');
      } else {
        setErrorMsg('⚠️ ليس معك كارت العب تاني!');
      }
      return;
    }
    if (cmd.action === 'mana3a') {
      const card = me?.hand?.find(c => c.type === 'mana3a');
      if (card) {
        socketRef.current.emit('play_action_card', {
          cardId: card.id
        });
        showVoiceNotice('🛡️ تم تفعيل درع المناعة!');
      } else {
        setErrorMsg('⚠️ ليس معك كارت مناعة!');
      }
      return;
    }
    if (cmd.action === 'lef_w_erga3') {
      const card = me?.hand?.find(c => c.type === 'lef_w_erga3');
      if (card) {
        socketRef.current.emit('play_action_card', {
          cardId: card.id
        });
        showVoiceNotice('🔙 تم عكس اتجاه اللعب!');
      } else {
        setErrorMsg('⚠️ ليس معك كارت لف وارجع!');
      }
      return;
    }
    if (cmd.action === 'ask_number') {
      if (cmd.targetIdx === -1) {
        const card = me?.hand?.find(c => c.type === 'number' && c.value === cmd.value);
        if (card) {
          setSelectedCard(card);
          showVoiceNotice(`🎯 اخترت رقم [ ${cmd.value === 11 ? 'كا' : cmd.value === 12 ? 'تش' : cmd.value} ].. اضغط على اللاعب لطلبه منه!`);
        } else {
          setErrorMsg(`⚠️ ليس معك كارت رقم [ ${cmd.value === 11 ? 'كا' : cmd.value === 12 ? 'تش' : cmd.value} ]!`);
        }
      } else {
        const card = me?.hand?.find(c => c.type === 'number' && c.value === cmd.value);
        if (card) {
          socketRef.current.emit('ask_number', {
            targetIdx: cmd.targetIdx,
            value: cmd.value
          });
          showVoiceNotice(`🎯 طلبت رقم [ ${cmd.value === 11 ? 'كا' : cmd.value === 12 ? 'تش' : cmd.value} ] من ${roomState.players[cmd.targetIdx].name}!`);
        } else {
          const specialCard = me?.hand?.find(c => c.type === 'special');
          if (specialCard) {
            socketRef.current.emit('play_action_card', {
              cardId: specialCard.id,
              targetIdx: cmd.targetIdx,
              value: cmd.value
            });
            showVoiceNotice(`💎 طلبت رقم [ ${cmd.value === 11 ? 'كا' : cmd.value === 12 ? 'تش' : cmd.value} ] بسبيشيال من ${roomState.players[cmd.targetIdx].name}!`);
          } else {
            setErrorMsg(`⚠️ ليس معك كارت رقم [ ${cmd.value === 11 ? 'كا' : cmd.value === 12 ? 'تش' : cmd.value} ]!`);
          }
        }
      }
      return;
    }
    if (cmd.action === 'sayad' && cmd.targetIdx !== -1) {
      const card = me?.hand?.find(c => c.type === 'sayad');
      if (card) {
        socketRef.current.emit('play_action_card', {
          cardId: card.id,
          targetIdx: cmd.targetIdx
        });
        showVoiceNotice(`🎯 لعبت صياد على ${roomState.players[cmd.targetIdx].name}!`);
      } else {
        setErrorMsg('⚠️ ليس معك كارت صياد!');
      }
      return;
    }
    if (cmd.action === 'badl_edain' && cmd.targetIdx !== -1) {
      const card = me?.hand?.find(c => c.type === 'badl_edain');
      if (card) {
        socketRef.current.emit('play_action_card', {
          cardId: card.id,
          targetIdx: cmd.targetIdx
        });
        showVoiceNotice(`🤝 لعبت بدل إيدي مع ${roomState.players[cmd.targetIdx].name}!`);
      } else {
        setErrorMsg('⚠️ ليس معك كارت بدل إيدي!');
      }
      return;
    }
    if (cmd.action === 'joker') {
      const card = me?.hand?.find(c => c.type === 'joker');
      if (!card) {
        setErrorMsg('⚠️ ليس معك كارت جوكر في إيدك!');
        return;
      }
      if (cmd.value !== null && cmd.value !== undefined) {
        executeJoker(cmd.value);
        showVoiceNotice(`🃏 استخدمت الجوكر لقفل لِمّة رقم [ ${cmd.value === 11 ? 'كا' : cmd.value === 12 ? 'تش' : cmd.value} ]!`);
      } else {
        setSelectedCard(card);
        setJokerModal(true);
      }
      return;
    }
    if (cmd.action === 'msh_shaifak') {
      const card = me?.hand?.find(c => c.type === 'msh_shaifak');
      if (card) {
        if (cmd.targetIdx !== -1) {
          socketRef.current.emit('play_action_card', {
            cardId: card.id,
            targetIdx: cmd.targetIdx
          });
          showVoiceNotice(`🙈 لعبت مش شايفك على ${roomState.players[cmd.targetIdx].name}!`);
        } else {
          setSelectedCard(card);
          showVoiceNotice('🙈 اخترت مش شايفك.. اضغط على اللاعب لتجميد دوره!');
        }
      } else {
        setErrorMsg('⚠️ ليس معك كارت مش شايفك!');
      }
      return;
    }
    if (cmd.action === 'kefaya_3leik') {
      const card = me?.hand?.find(c => c.type === 'kefaya_3leik');
      if (card) {
        if (cmd.targetIdx !== -1) {
          socketRef.current.emit('play_action_card', {
            cardId: card.id,
            targetIdx: cmd.targetIdx
          });
          showVoiceNotice(`🖐️ لعبت كفاية عليك على ${roomState.players[cmd.targetIdx].name}!`);
        } else {
          setSelectedCard(card);
          showVoiceNotice('🖐️ اخترت كفاية عليك.. اضغط على اللاعب لتقييد دوره!');
        }
      } else {
        setErrorMsg('⚠️ ليس معك كارت كفاية عليك!');
      }
      return;
    }
    if (cmd.action === 'hat_enta') {
      const card = me?.hand?.find(c => c.type === 'hat_enta');
      if (card) {
        if (cmd.targetIdx !== -1) {
          socketRef.current.emit('play_action_card', {
            cardId: card.id,
            targetIdx: cmd.targetIdx,
            value: cmd.value
          });
          showVoiceNotice(`✋ لعبت هات انت على ${roomState.players[cmd.targetIdx].name}!`);
        } else {
          setSelectedCard(card);
          showVoiceNotice('✋ اخترت هات انت.. اضغط على اللاعب لعكس الطلب أو أخذ كارت!');
        }
      } else {
        setErrorMsg('⚠️ ليس معك كارت هات انت!');
      }
      return;
    }
    showVoiceNotice(cmd.label || 'تم استلام الأمر الصوتي');
  };
  const handleStartVoiceCommand = () => {
    soundFx.init();
    soundFx.play('snap');
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setErrorMsg('متصفحك لا يدعم التعرف على الصوت. استخدم متصفح Chrome أو Safari.');
      return;
    }
    if (isListening) {
      if (recognitionRef.current) recognitionRef.current.stop();
      setIsListening(false);
      return;
    }
    try {
      const rec = new SpeechRecognition();
      recognitionRef.current = rec;
      rec.lang = 'ar-EG';
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      setIsListening(true);
      setVoiceTranscript('جاري الاستماع... اتكلم دلوقتي');
      rec.onresult = event => {
        let interim = '';
        let final = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            final += event.results[i][0].transcript;
          } else {
            interim += event.results[i][0].transcript;
          }
        }
        const text = final || interim;
        setVoiceTranscript(text);
        if (final) {
          const cmd = parseVoiceCommand(final, roomState, socketRef.current?.id);
          executeVoiceCommand(cmd);
          setTimeout(() => setIsListening(false), 800);
        }
      };
      rec.onerror = e => {
        console.warn('Speech error:', e);
        setIsListening(false);
        if (e.error === 'not-allowed') {
          setErrorMsg('يرجى السماح بصلاحية الميكروفون للأوامر الصوتية.');
        }
      };
      rec.onend = () => {
        setIsListening(false);
      };
      rec.start();
    } catch (e) {
      console.warn('Speech start err:', e);
      setIsListening(false);
      setErrorMsg('تعذر بدء الاستماع للأمر الصوتي.');
    }
  };
  const handleCreateRoom = () => {
    soundFx.init();
    if (!ensureConnected()) return;
    const tierObj = TABLE_TIERS.find(t => t.id === selectedTier) || TABLE_TIERS[0];
    if (coins < tierObj.fee) {
      soundFx.play('buzz');
      showVoiceNotice(lang === 'en' ? `Insufficient coins! You need at least ${tierObj.fee} coins to create ${tierObj.name}.` : `⚠️ رصيدك (${coins} عملة) غير كافٍ لإنشاء ${tierObj.name}! تحتاج ${tierObj.fee} عملة.`);
      setErrorMsg(`رصيدك غير كافٍ لإنشاء ${tierObj.name} (تحتاج ${tierObj.fee} عملة ⭐)`);
      setTimeout(() => setErrorMsg(''), 4000);
      return;
    }
    soundFx.play('celebration');
    const finalName = playerName.trim() || (lang === 'en' ? 'VIP Player' : 'لاعب VIP');
    setPlayerName(finalName);
    localStorage.setItem('catch_name', finalName);
    localStorage.setItem('catch_avatar', avatar);
    socketRef.current.emit('create_room', {
      name: finalName,
      avatar,
      userId,
      sessionToken,
      tier: selectedTier
    });
  };
  const handleJoinRoom = () => {
    soundFx.init();
    if (!ensureConnected()) return;
    if (joinCode.length !== 4) {
      setErrorMsg(lang === 'en' ? 'Room code must be 4 characters!' : 'كود الغرفة يتكون من 4 أحرف!');
      setTimeout(() => setErrorMsg(''), 2500);
      return;
    }
    soundFx.play('celebration');
    const finalName = playerName.trim() || (lang === 'en' ? 'VIP Player' : 'لاعب VIP');
    setPlayerName(finalName);
    localStorage.setItem('catch_name', finalName);
    localStorage.setItem('catch_avatar', avatar);
    socketRef.current.emit('join_room', {
      code: joinCode,
      name: finalName,
      avatar,
      userId,
      sessionToken
    });
  };
  const handleLeaveRoom = () => {
    clearActiveRoom();
    if (socketRef.current) socketRef.current.emit('leave_room');
    setRoomState(null);
    roomStateRef.current = null;
    setShowExitConfirmModal(false);
  };
  const requestLeaveRoom = () => {
    soundFx.init();
    soundFx.play('snap');
    if (roomState && (roomState.status === 'playing' || roomState.status === 'joker_showdown' || roomState.status === 'lobby')) {
      setShowExitConfirmModal(true);
    } else {
      handleLeaveRoom();
    }
  };
  const handleCardClick = card => {
    soundFx.init();
    soundFx.play('snap');
    if (card.type === 'magnatees') {
      setSelectedCard(card);
      setMagnetModal(true);
      return;
    }
    if (card.type === 'special') {
      setSelectedCard(card);
      setSpecialModal(true);
      return;
    }
    if (card.type === 'joker') {
      setSelectedCard(card);
      setJokerModal(true);
      return;
    }
    if (card.type === 'badl_edain') {
      setSelectedCard(card);
      setSwapModal(true);
      return;
    }
    if (card.type === 'herbaiya') {
      setSelectedCard(card);
      setChameleonSelectedAction(null);
      setChameleonValue(null);
      setChameleonModal(true);
      return;
    }
    if (selectedCard?.id === card.id) {
      setSelectedCard(null);
      setCustomValue(null);
    } else {
      setSelectedCard(card);
      setCustomValue(null);
    }
  };

  // Direct Tap-to-Target on Opponent
  const handleOpponentSeatClick = targetIdx => {
    if (!selectedCard) return;
    const isAnyTime = ANY_TIME_CARDS.includes(selectedCard.type);
    if (!isMyTurn && !isAnyTime) return;
    const target = roomState.players[targetIdx];
    if (!target || target.id === socketRef.current?.id || me && target.id === me.id) return;
    if (target.immune && selectedCard.type !== 'magnatees') {
      setErrorMsg(`${target.name} محمي بالدرع!`);
      setTimeout(() => setErrorMsg(''), 2000);
      return;
    }
    if (selectedCard.type === 'number') {
      const matchingCount = me?.hand?.filter(c => c.type === 'number' && c.value === selectedCard.value).length || 0;
      if (matchingCount >= 4) {
        setErrorMsg('⭐ معاك 4 كروت كاملة! اضغط على زرار تنزيل اللِمّة!');
        setTimeout(() => setErrorMsg(''), 2500);
        return;
      }
      if (!isMyTurn) return;
      // Normal Ask
      soundFx.init();
      soundFx.play('snap');
      socketRef.current?.emit('ask_number', {
        targetIdx,
        value: selectedCard.value
      });
      setSelectedCard(null);
      setCustomValue(null);
    } else if (selectedCard.type === 'special') {
      if (!isMyTurn) return;
      if (customValue === null) {
        setErrorMsg('اختار الرقم أولاً من القائمة فوق الكارت!');
        setTimeout(() => setErrorMsg(''), 2500);
        return;
      }
      socketRef.current.emit('play_action_card', {
        cardId: selectedCard.id,
        targetIdx,
        value: customValue
      });
      setSelectedCard(null);
      setCustomValue(null);
    } else if (['sayad', 'bos_bosa', 'badl_edain', 'msh_shaifak', 'kefaya_3leik', 'hat_enta'].includes(selectedCard.type)) {
      if (!isMyTurn && !ANY_TIME_CARDS.includes(selectedCard.type)) return;
      if (selectedCard.type === 'badl_edain') {
        setSwapTarget1(targetIdx);
        setSwapModal(true);
        return;
      }
      socketRef.current.emit('play_action_card', {
        cardId: selectedCard.id,
        targetIdx,
        value: customValue !== null ? customValue : undefined
      });
      setSelectedCard(null);
      setCustomValue(null);
    }
  };
  const handlePlaySelfAction = card => {
    if (!card) return;
    const isAnyTime = ANY_TIME_CARDS.includes(card.type);
    if (!isMyTurn && !isAnyTime) return;
    if (card.type === 'magnatees') {
      if (!isMyTurn) return;
      setMagnetModal(true);
      return;
    }
    socketRef.current.emit('play_action_card', {
      cardId: card.id
    });
    setSelectedCard(null);
    setCustomValue(null);
  };

  // --- INITIAL CATCH SPLASH LOADING SCREEN (Muse identity + asset preloader) ---
  if (showSplash) {
    return /*#__PURE__*/React.createElement("div", {
      className: "catch-splash-screen w-full h-[100dvh] flex flex-col items-center justify-center font-cairo px-6 select-none",
      style: {
        gap: '18px'
      }
    }, /*#__PURE__*/React.createElement("img", {
      src: "./catch_logo.png",
      alt: "كاتش",
      loading: "eager",
      decoding: "sync",
      style: {
        width: 'min(78%, 310px)',
        maxHeight: '250px',
        objectFit: 'contain',
        filter: 'drop-shadow(0 12px 18px rgba(90,45,20,0.22))'
      }
    }), /*#__PURE__*/React.createElement("div", {
      style: {
        width: 'min(74%, 250px)',
        height: '12px',
        borderRadius: '999px',
        background: '#e8d6b3',
        border: '2px solid #d3912b',
        overflow: 'hidden',
        boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.08)'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        height: '100%',
        width: `${preloadPct}%`,
        borderRadius: '999px',
        background: 'linear-gradient(90deg,#be272d,#d3912b,#be272d)',
        transition: 'width 0.25s ease-out'
      }
    })), /*#__PURE__*/React.createElement("p", {
      className: "text-sm font-black",
      style: {
        color: '#7a4a12'
      }
    }, "جاري تحميل الكروت والاستيكرات... ", preloadPct, "%"));
  }

  // --- HOME SCREEN & 5-TAB HUB (Plan Images 2, 4, 5, 6) ---
  if (!roomState) {
    return /*#__PURE__*/React.createElement("div", {
      className: "w-full h-[100dvh] max-w-[480px] mx-auto flex flex-col justify-between relative overflow-hidden home-screen-bg text-white font-cairo select-none shadow-2xl"
    }, /*#__PURE__*/React.createElement("header", {
      className: "w-full shrink-0 px-3 pt-3 pb-2 flex items-center justify-between z-30 border-b border-slate-700/60 bg-slate-900/95 backdrop-blur-md",
      style: {
        paddingTop: 'max(10px, env(safe-area-inset-top))'
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-1.5 shrink-0"
    }, /*#__PURE__*/React.createElement("div", {
      onClick: () => {
        setActiveTab('shop');
        setShopSubtab('currency');
      },
      className: "flex items-center gap-1.5 px-2 py-1 rounded-xl border border-sky-400/30 bg-slate-800/90 text-sky-300 text-xs font-black cursor-pointer transition hover:bg-slate-700/90 active:scale-95 shadow-sm",
      title: "المتجر وبنك الجواهر"
    }, /*#__PURE__*/React.createElement("span", null, "💎"), /*#__PURE__*/React.createElement("span", null, gems), /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] opacity-70 font-bold"
    }, "+")), /*#__PURE__*/React.createElement("div", {
      onClick: () => {
        setActiveTab('shop');
        setShopSubtab('currency');
      },
      className: "flex items-center gap-1.5 px-2 py-1 rounded-xl border border-amber-400/30 bg-slate-800/90 text-amber-300 text-xs font-black cursor-pointer transition hover:bg-slate-700/90 active:scale-95 shadow-sm",
      title: "المتجر وبنك العملات"
    }, /*#__PURE__*/React.createElement("span", null, "⭐"), /*#__PURE__*/React.createElement("span", null, coins), /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] opacity-70 font-bold"
    }, "+"))), /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-1.5 shrink-0"
    }, renderSignalBars(ping, connectionStatus), /*#__PURE__*/React.createElement("div", {
      onClick: () => setProfilePlayer({
        name: playerName,
        avatar: avatar
      }),
      className: "flex items-center gap-1.5 px-2 py-1 rounded-xl border border-purple-400/30 bg-slate-800/90 cursor-pointer transition hover:bg-slate-700/90 shadow-sm shrink-0"
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-6 h-6 rounded-full flex items-center justify-center text-sm border-2 border-purple-400 bg-purple-950/60 shrink-0"
    }, renderAvatar(avatar)), /*#__PURE__*/React.createElement("span", {
      className: "text-[11px] font-black max-w-[55px] sm:max-w-[70px] truncate text-purple-200"
    }, playerName || (lang === 'en' ? 'Player' : 'لاعب'))), /*#__PURE__*/React.createElement("button", {
      onClick: () => setShowSettingsModal(true),
      className: "w-8 h-8 rounded-xl flex items-center justify-center text-sm transition border border-slate-700 bg-slate-800/80 text-slate-300 hover:text-white hover:bg-slate-700/80 shrink-0 active:scale-95 shadow-sm",
      title: lang === 'en' ? 'Settings' : 'الإعدادات'
    }, "⚙️"))), sessionTerminatedReason && /*#__PURE__*/React.createElement("div", {
      className: "mx-3 mt-2 border-2 rounded-2xl p-2.5 flex items-center justify-between shadow-lg z-30",
      style: {
        background: '#fee2e2',
        borderColor: '#dc2626',
        color: '#7f1d1d'
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-2 text-right"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-xl"
    }, "⚠️"), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
      className: "text-[11px] font-black",
      style: {
        color: '#991b1b'
      }
    }, "تم تسجيل الخروج (جهاز آخر)"), /*#__PURE__*/React.createElement("p", {
      className: "text-[9px] font-bold leading-tight",
      style: {
        color: '#7f1d1d'
      }
    }, "أنت الآن في وضع الزائر لحماية حسابك"))), /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-1.5"
    }, /*#__PURE__*/React.createElement("button", {
      onClick: () => {
        dismissSessionTerminatedModal();
        setShowAuthModal(true);
      },
      className: "btn-gold px-2.5 py-1 rounded-xl text-[10px] font-black shadow"
    }, "دخول 🔑"), /*#__PURE__*/React.createElement("button", {
      onClick: dismissSessionTerminatedModal,
      className: "text-xs px-1 font-black",
      style: {
        color: '#991b1b'
      }
    }, "✕"))), /*#__PURE__*/React.createElement("main", {
      className: "flex-1 w-full overflow-y-auto px-3.5 py-2 flex flex-col justify-between"
    }, activeTab === 'home' && /*#__PURE__*/React.createElement("div", {
      className: "flex-1 flex flex-col justify-between py-1"
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-full bg-black/40 backdrop-blur-sm border border-amber-400/30 rounded-2xl p-2.5 shadow-lg space-y-1.5"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-between text-xs font-black text-amber-300 px-1"
    }, /*#__PURE__*/React.createElement("span", {
      className: "flex items-center gap-1"
    }, "📜 ", /*#__PURE__*/React.createElement("span", null, t('dailyQuests'))), /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] text-amber-200/70 font-normal"
    }, t('resetsDaily'))), /*#__PURE__*/React.createElement("div", {
      className: "space-y-1.5 max-h-24 overflow-y-auto"
    }, quests.map(q => /*#__PURE__*/React.createElement("div", {
      key: q.id,
      className: "flex items-center justify-between bg-black/50 border border-white/10 rounded-xl px-2.5 py-1 text-xs"
    }, /*#__PURE__*/React.createElement("div", {
      className: "text-right flex-1 min-w-0 pr-1"
    }, /*#__PURE__*/React.createElement("p", {
      className: "font-bold text-white text-[11px] truncate"
    }, lang === 'en' && q.textEn ? q.textEn : q.text), /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-1.5 mt-0.5"
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-16 h-1.5 bg-gray-700 rounded-full overflow-hidden"
    }, /*#__PURE__*/React.createElement("div", {
      className: "h-full bg-yellow-400 rounded-full",
      style: {
        width: `${Math.min(100, q.progress / q.target * 100)}%`
      }
    })), /*#__PURE__*/React.createElement("span", {
      className: "text-[9px] text-amber-200/80 font-bold"
    }, q.progress, "/", q.target))), /*#__PURE__*/React.createElement("button", {
      onClick: () => handleClaimQuest(q.id),
      disabled: q.claimed || q.progress < q.target,
      className: `px-2.5 py-1 rounded-lg text-[10px] font-black border transition shrink-0 ${q.claimed ? 'bg-gray-800 text-gray-500 border-gray-700 cursor-default' : q.progress >= q.target ? 'btn-emerald text-white animate-pulse' : 'bg-amber-600/30 text-amber-200 border-amber-500/30 opacity-60 cursor-not-allowed'}`
    }, q.claimed ? t('claimed') : `${t('claim')} +${q.rewardAmount} ${q.rewardType === 'gems' ? '💎' : '⭐'}`))))), lastRoomCode && localStorage.getItem('catch_last_room_user_id') === String(currentUser?.id || userId) && /*#__PURE__*/React.createElement("div", {
      className: "w-full bg-gradient-to-r from-red-950/90 via-[#451c04]/90 to-red-950/90 border-2 border-yellow-400 rounded-2xl p-2.5 shadow-xl text-center flex items-center justify-between my-1 animate-pulse"
    }, /*#__PURE__*/React.createElement("div", {
      className: "text-right"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-xs font-black text-yellow-300 block"
    }, "⚡ ", lang === 'en' ? `Saved Active Round! [${lastRoomCode}]` : `جولة جارية محفوظة! [${lastRoomCode}]`), /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] text-amber-200"
    }, lang === 'en' ? 'Your seat is waiting for you' : 'مقعدك ودورك في انتظارك')), /*#__PURE__*/React.createElement("div", {
      className: "flex gap-1.5"
    }, /*#__PURE__*/React.createElement("button", {
      onClick: () => {
        soundFx.init();
        if (!ensureConnected()) return;
        socketRef.current.emit('reconnect_room', {
          code: lastRoomCode,
          userId,
          sessionToken,
          name: playerName || 'لاعب VIP'
        });
      },
      className: "btn-gold px-3 py-1.5 rounded-xl text-xs font-black shadow"
    }, lang === 'en' ? 'Resume 🚀' : 'استكمال 🚀'), /*#__PURE__*/React.createElement("button", {
      onClick: clearActiveRoom,
      className: "bg-red-900/60 hover:bg-red-800 text-red-200 px-2 py-1.5 rounded-xl text-xs font-bold",
      title: "إلغاء"
    }, "✕"))), /*#__PURE__*/React.createElement("div", {
      className: "grid grid-cols-2 gap-2 my-1"
    }, /*#__PURE__*/React.createElement("button", {
      onClick: () => {
        soundFx.init();
        soundFx.play('snap');
        setShowWheelModal(true);
      },
      className: "bg-gradient-to-r from-amber-600/40 via-yellow-600/30 to-amber-700/40 border border-yellow-400/50 hover:border-yellow-300 rounded-2xl p-2 flex items-center justify-between text-right transition active:scale-95 shadow"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-2"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-2xl animate-spin",
      style: {
        animationDuration: '6s'
      }
    }, "🎡"), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
      className: "text-xs font-black text-yellow-300"
    }, "عجلة الحظ"), /*#__PURE__*/React.createElement("p", {
      className: "text-[10px] text-amber-200/80 font-bold"
    }, hasSpunToday ? 'عد غداً' : 'لفة مجانية ⭐'))), !hasSpunToday && /*#__PURE__*/React.createElement("span", {
      className: "w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399] animate-ping"
    })), /*#__PURE__*/React.createElement("button", {
      onClick: () => {
        soundFx.init();
        soundFx.play('snap');
        loadStreak();
        setShowStreakModal(true);
      },
      className: "bg-gradient-to-r from-purple-900/40 via-indigo-900/30 to-purple-900/40 border border-purple-400/50 hover:border-purple-300 rounded-2xl p-2 flex items-center justify-between text-right transition active:scale-95 shadow"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-2"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-2xl"
    }, "📅"), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
      className: "text-xs font-black text-purple-300"
    }, "مكافأة 7 أيام"), /*#__PURE__*/React.createElement("p", {
      className: "text-[10px] text-purple-200/80 font-bold"
    }, "اليوم ", streakInfo?.activeDay || streakInfo?.streak || 1, "/7"))), streakInfo?.canClaimToday && /*#__PURE__*/React.createElement("span", {
      className: "w-2.5 h-2.5 rounded-full bg-yellow-400 shadow-[0_0_8px_#facc15] animate-ping"
    }))), /*#__PURE__*/React.createElement("div", {
      className: "bg-black/50 border border-amber-500/30 rounded-2xl p-2 my-1 space-y-1.5"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-between px-1 text-[11px] font-black text-amber-300"
    }, /*#__PURE__*/React.createElement("span", null, "🏆 اختر فئة الطاولة وجائزة الفوز:"), /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] text-amber-200/70 font-bold"
    }, "4 لاعبين")), /*#__PURE__*/React.createElement("div", {
      className: "grid grid-cols-3 gap-1.5"
    }, TABLE_TIERS.map(tier => {
      const isSelected = selectedTier === tier.id;
      return /*#__PURE__*/React.createElement("div", {
        key: tier.id,
        onClick: () => {
          soundFx.init();
          soundFx.play('snap');
          setSelectedTier(tier.id);
        },
        className: `cursor-pointer rounded-xl p-2 text-center border transition flex flex-col items-center justify-between ${isSelected ? 'bg-gradient-to-b from-yellow-500/30 to-amber-600/30 border-yellow-400 shadow-md scale-[1.02]' : 'bg-black/40 border-white/10 hover:border-white/20'}`
      }, /*#__PURE__*/React.createElement("span", {
        className: "text-lg"
      }, tier.icon), /*#__PURE__*/React.createElement("p", {
        className: `text-[11px] font-black mt-0.5 leading-tight ${isSelected ? 'text-yellow-300' : 'text-white'}`
      }, tier.name), /*#__PURE__*/React.createElement("span", {
        className: "text-[10px] font-bold text-emerald-400 mt-0.5"
      }, "فوز ", tier.prize >= 1000 ? `${tier.prize / 1000}k` : tier.prize, " ⭐"), /*#__PURE__*/React.createElement("span", {
        className: "text-[9px] text-amber-200/60 font-semibold"
      }, "دخول ", tier.fee, " ⭐"));
    }))), /*#__PURE__*/React.createElement("div", {
      className: "text-center my-auto py-1 flex flex-col items-center"
    }, /*#__PURE__*/React.createElement("div", {
      className: "relative mb-2"
    }, /*#__PURE__*/React.createElement("img", {
      src: "/catch_logo.png",
      alt: "كاتش",
      className: "catch-main-logo"
    })), /*#__PURE__*/React.createElement("div", {
      className: "w-24 h-0.5 mb-3 bg-gradient-to-r from-transparent via-slate-600 to-transparent rounded-full"
    })), /*#__PURE__*/React.createElement("div", {
      className: "w-full space-y-2.5 pb-2"
    }, /*#__PURE__*/React.createElement("button", {
      onClick: handleStartMatchmaking,
      className: "btn-neon-green w-full py-3.5 rounded-2xl text-base sm:text-lg font-black flex items-center justify-center gap-2 transition active:scale-95 shadow-xl"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-xl"
    }, "⚡"), /*#__PURE__*/React.createElement("span", null, "العب الآن [", selectedTier === 'legend' ? 'روم VIP 👑' : selectedTier === 'pro' ? 'روم المحترفين 🏆' : 'روم البرونز 🎯', "]")), /*#__PURE__*/React.createElement("div", {
      className: "grid grid-cols-2 gap-2.5"
    }, /*#__PURE__*/React.createElement("button", {
      onClick: () => setShowPrivateRoomModal(true),
      className: "btn-neon-purple py-3 rounded-2xl text-xs sm:text-sm font-black flex items-center justify-center gap-1.5 transition active:scale-95"
    }, /*#__PURE__*/React.createElement("span", null, "🔒"), /*#__PURE__*/React.createElement("span", null, t('privateTable'))), /*#__PURE__*/React.createElement("button", {
      onClick: handleStartBotTraining,
      className: "btn-neon-blue py-3 rounded-2xl text-xs sm:text-sm font-black flex items-center justify-center gap-1.5 transition active:scale-95"
    }, /*#__PURE__*/React.createElement("span", null, "🤖"), /*#__PURE__*/React.createElement("span", null, t('training')))), !window.Capacitor?.isNativePlatform?.() && /*#__PURE__*/React.createElement("a", {
      href: "/catch.apk",
      download: "CATCH.apk",
      className: "w-full py-2 px-3 rounded-xl text-xs font-bold text-amber-300/90 hover:text-amber-200 bg-white/5 hover:bg-white/10 border border-amber-400/20 flex items-center justify-center gap-2 transition active:scale-95 shadow-sm"
    }, /*#__PURE__*/React.createElement("span", null, "📲"), /*#__PURE__*/React.createElement("span", null, lang === 'en' ? 'Download Android App (APK)' : 'تحميل تطبيق الأندرويد (APK مباشر)')))), activeTab === 'shop' && /*#__PURE__*/React.createElement("div", {
      className: "flex-1 flex flex-col bg-black/60 rounded-3xl p-3 border border-amber-400/30 overflow-hidden"
    }, /*#__PURE__*/React.createElement("h3", {
      className: "text-base font-black text-yellow-300 text-center pb-2 border-b border-amber-500/20"
    }, "🛒 متجر كاتش الرسمي"), /*#__PURE__*/React.createElement("div", {
      className: "flex gap-1 my-2 bg-black/40 p-1 rounded-2xl border border-white/10"
    }, [{
      id: 'stickers',
      label: 'ملصقات وميمز 💬'
    }, {
      id: 'skins',
      label: 'سكنات الكروت 🃏'
    }, {
      id: 'frames',
      label: 'إطارات 👑'
    }, {
      id: 'currency',
      label: 'شراء عملات وباكدجات 💎'
    }].map(tab => /*#__PURE__*/React.createElement("button", {
      key: tab.id,
      onClick: () => setShopSubtab(tab.id),
      className: `flex-1 py-1.5 rounded-xl text-xs font-black transition ${shopSubtab === tab.id ? 'bg-amber-500 text-black shadow' : 'text-white/70 hover:text-white'}`
    }, tab.label))), /*#__PURE__*/React.createElement("div", {
      className: "flex-1 overflow-y-auto space-y-2 py-1 pr-1"
    }, shopSubtab === 'stickers' && /*#__PURE__*/React.createElement("div", {
      className: "grid grid-cols-2 gap-2"
    }, COMIC_MEME_STICKERS.map(s => /*#__PURE__*/React.createElement("div", {
      key: s.id,
      className: "bg-black/50 border border-amber-500/20 rounded-2xl p-2.5 text-center flex flex-col items-center justify-between"
    }, /*#__PURE__*/React.createElement("img", {
      src: s.image,
      alt: s.actor,
      loading: "eager",
      decoding: "sync",
      className: "w-20 h-20 object-contain mb-1"
    }), /*#__PURE__*/React.createElement("p", {
      className: "text-xs font-black text-white"
    }, s.actor), /*#__PURE__*/React.createElement("p", {
      className: "text-[10px] text-amber-200/70"
    }, s.quote, " • ", s.pack), /*#__PURE__*/React.createElement("button", {
      onClick: () => {
        soundFx.init();
        soundFx.play('impact');
        setErrorMsg(s.cost ? `باكدج مدفوعة: ${s.cost} 💎 (قريباً)` : `تم تجهيز ملصق [${s.actor}] في طاولتك!`);
        setTimeout(() => setErrorMsg(''), 2000);
      },
      className: "btn-gold w-full py-1 rounded-xl text-[10px] font-black mt-2"
    }, s.cost ? `🔒 ${s.cost} 💎` : 'جاهز للاستخدام ✓')))), shopSubtab === 'frames' && /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
      className: "bg-gradient-to-l from-purple-900/80 to-black/60 border-2 border-purple-400/60 rounded-2xl p-3 text-center mb-2 shadow-[0_0_18px_rgba(170,80,255,.5)]"
    }, /*#__PURE__*/React.createElement("p", {
      className: "text-sm font-black text-yellow-300"
    }, "🎭 كارت الريبورن Reborn"), /*#__PURE__*/React.createElement("p", {
      className: "text-[10px] text-white/70 font-bold mt-1"
    }, "ريبورن: تغيّر شخصيتك وتبدأ بيها، وبينقص 20 ليفل"), /*#__PURE__*/React.createElement("button", {
      onClick: () => {
        if (gems >= 500) {
          const ng = gems - 500;
          setGems(ng);
          localStorage.setItem('catch_gems', ng);
          localStorage.removeItem('catch_char_locked');
          const exp = parseInt(localStorage.getItem('catch_exp') || '0');
          const cur = Math.floor(Math.sqrt(exp / 250)) + 1;
          if (cur > 20) {
            const lvl = cur - 20;
            localStorage.setItem('catch_exp', (lvl - 1) * (lvl - 1) * 250);
          }
          setErrorMsg('تم الريبورن 🔥 اختار شخصيتك الجديدة، نقصت 20 ليفل');
        } else setErrorMsg('محتاج 500 💎');
        setTimeout(() => setErrorMsg(''), 2500);
      },
      className: "btn-gold px-4 py-1.5 rounded-xl text-xs font-black mt-2"
    }, "500 💎")), /*#__PURE__*/React.createElement("div", {
      className: "bg-gradient-to-l from-cyan-900/80 to-black/60 border-2 border-cyan-400/60 rounded-2xl p-3 text-center mb-2"
    }, /*#__PURE__*/React.createElement("p", {
      className: "text-sm font-black text-yellow-300"
    }, "✏️ كارت تغيير الاسم"), /*#__PURE__*/React.createElement("p", {
      className: "text-[10px] text-white/70 font-bold mt-1"
    }, "اشتريه واستخدمه من الإعدادات، كل كارت بتغيير واحد"), /*#__PURE__*/React.createElement("button", {
      onClick: () => {
        if (gems >= 1200) {
          const ng = gems - 1200;
          setGems(ng);
          localStorage.setItem('catch_gems', ng);
          localStorage.setItem('catch_name_cards', parseInt(localStorage.getItem('catch_name_cards') || '0') + 1);
          setErrorMsg('تم شراء كارت تغيير الاسم ✏️ استخدمه من الإعدادات');
        } else setErrorMsg('محتاج 1200 💎');
        setTimeout(() => setErrorMsg(''), 2500);
      },
      className: "btn-gold px-4 py-1.5 rounded-xl text-xs font-black mt-2"
    }, "500 💎")), /*#__PURE__*/React.createElement("div", {
      className: "grid grid-cols-2 gap-2"
    }, AVATAR_FRAMES.map(f => /*#__PURE__*/React.createElement("div", {
      key: f.id,
      className: "bg-black/50 border border-amber-500/20 rounded-2xl p-3 text-center flex flex-col items-center justify-between gap-2"
    }, /*#__PURE__*/React.createElement(FrameWrap, {
      frameId: f.id,
      size: 56
    }, renderAvatar(avatar, 'w-14 h-14 object-cover rounded-full')), /*#__PURE__*/React.createElement("p", {
      className: "text-xs font-black text-white"
    }, f.name), /*#__PURE__*/React.createElement("button", {
      onClick: () => {
        if (gems < f.cost) {
          setErrorMsg(`محتاج ${f.cost} 💎`);
          setTimeout(() => setErrorMsg(''), 2000);
          return;
        }
        const ng = gems - f.cost;
        setGems(ng);
        localStorage.setItem('catch_gems', ng);
        localStorage.setItem('catch_frame', f.id);
        setErrorMsg(`تم شراء وتجهيز ${f.name} 👑`);
        setTimeout(() => setErrorMsg(''), 2000);
      },
      className: "btn-gold w-full py-1 rounded-xl text-[10px] font-black"
    }, f.cost, " 💎 تجهيز"))))), shopSubtab === 'skins' && /*#__PURE__*/React.createElement("div", {
      className: "space-y-2"
    }, CARD_BACK_SKINS.map(cb => {
      const isUnlocked = unlockedCardBacks.includes(cb.id);
      const isSelected = selectedCardBack === cb.id;
      return /*#__PURE__*/React.createElement("div", {
        key: cb.id,
        className: `flex items-center justify-between p-2.5 rounded-2xl border transition ${isSelected ? 'bg-yellow-500/20 border-yellow-400' : 'bg-black/50 border-white/10'}`
      }, /*#__PURE__*/React.createElement("div", {
        className: "flex items-center gap-3"
      }, /*#__PURE__*/React.createElement("div", {
        className: `w-10 h-14 rounded-lg bg-gradient-to-br ${cb.bg} border-2 ${cb.border} shadow-md flex items-center justify-center text-[10px] font-black text-white/80`
      }, "VIP"), /*#__PURE__*/React.createElement("div", {
        className: "text-right"
      }, /*#__PURE__*/React.createElement("p", {
        className: "text-xs font-black text-white"
      }, cb.name), /*#__PURE__*/React.createElement("span", {
        className: "text-[10px] text-amber-200/70"
      }, cb.cost === 0 ? 'مجاني كلاسيكي' : `${cb.cost} 💎 جوهرة`))), /*#__PURE__*/React.createElement("button", {
        onClick: () => handleSelectCardBack(cb),
        className: `px-3 py-1.5 rounded-xl text-xs font-black border transition ${isSelected ? 'bg-emerald-500 text-black border-emerald-300' : isUnlocked ? 'btn-gold' : 'btn-ruby text-white'}`
      }, isSelected ? 'مفعل ✓' : isUnlocked ? 'اختيار' : `شراء ${cb.cost} 💎`));
    })), shopSubtab === 'currency' && /*#__PURE__*/React.createElement("div", {
      className: "space-y-2"
    }, [{
      title: 'صرة عملات صغيرة',
      amount: '+2,000 🪙',
      price: '49.99 ج.م'
    }, {
      title: 'كيس عملات كبير',
      amount: '+6,000 🪙',
      price: '129.99 ج.م'
    }, {
      title: 'خزانة عملات ملكية',
      amount: '+15,000 🪙',
      price: '299.99 ج.م'
    }, {
      title: 'حفنة جواهر',
      amount: '+100 💎',
      price: '49.99 ج.م'
    }, {
      title: 'كيس جواهر',
      amount: '+220 💎',
      price: '99.99 ج.م'
    }, {
      title: 'صندوق جواهر',
      amount: '+600 💎',
      price: '199.99 ج.م'
    }, {
      title: 'كنز الجواهر',
      amount: '+1,300 💎',
      price: '299.99 ج.م'
    }, {
      title: 'باكدج استيكرات النجوم',
      amount: '5 استيكرات مشاهير',
      price: '99.99 ج.م'
    }, {
      title: 'باكدج استيكرات الملوك',
      amount: '5 استيكرات مشاهير',
      price: '199.99 ج.م'
    }, {
      title: 'باكة الحرباية الأسطورية',
      amount: 'جواهر + عملات + استيكرات',
      price: '299.99 ج.م'
    }].map((pack, i) => /*#__PURE__*/React.createElement("div", {
      key: i,
      className: "flex items-center justify-between p-3 rounded-2xl bg-black/50 border border-amber-500/20"
    }, /*#__PURE__*/React.createElement("div", {
      className: lang === 'en' ? 'text-left' : 'text-right'
    }, /*#__PURE__*/React.createElement("p", {
      className: "text-xs font-black text-yellow-300"
    }, pack.title), /*#__PURE__*/React.createElement("p", {
      className: "text-sm font-black text-white"
    }, pack.amount)), /*#__PURE__*/React.createElement("button", {
      onClick: () => {
        soundFx.init();
        soundFx.play('snap');
        setErrorMsg(t('comingSoonAlert'));
        setTimeout(() => setErrorMsg(''), 2500);
      },
      className: "bg-white/10 hover:bg-white/20 border border-white/20 text-amber-200 px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1 transition active:scale-95"
    }, /*#__PURE__*/React.createElement("span", null, "🔒"), /*#__PURE__*/React.createElement("span", null, pack.price, " (", t('comingSoon'), ")"))))))), activeTab === 'custom' && /*#__PURE__*/React.createElement("div", {
      className: "flex-1 flex flex-col bg-black/60 rounded-3xl p-3 border border-amber-400/30 overflow-hidden"
    }, /*#__PURE__*/React.createElement("h3", {
      className: "text-base font-black text-yellow-300 text-center pb-2 border-b border-amber-500/20"
    }, "🎨 خزانة التخصيص والمظهر"), /*#__PURE__*/React.createElement("div", {
      className: "flex gap-1 my-2 bg-black/40 p-1 rounded-2xl border border-white/10"
    }, /*#__PURE__*/React.createElement("button", {
      onClick: () => setCustomSubtab('avatars'),
      className: `flex-1 py-1.5 rounded-xl text-xs font-black transition ${customSubtab === 'avatars' ? 'bg-amber-500 text-black shadow' : 'text-white/70 hover:text-white'}`
    }, "شخصيات كرتونية 👳‍♂️"), /*#__PURE__*/React.createElement("button", {
      onClick: () => setCustomSubtab('card_backs'),
      className: `flex-1 py-1.5 rounded-xl text-xs font-black transition ${customSubtab === 'card_backs' ? 'bg-amber-500 text-black shadow' : 'text-white/70 hover:text-white'}`
    }, "ظهور الكروت 🃏")), /*#__PURE__*/React.createElement("div", {
      className: "flex-1 overflow-y-auto space-y-2 py-1 pr-1"
    }, customSubtab === 'avatars' && /*#__PURE__*/React.createElement("div", {
      className: "grid grid-cols-2 gap-2"
    }, CARTOON_AVATARS.map(av => {
      const isUnlocked = unlockedAvatars.includes(av.id);
      const isSelected = avatar === av.image;
      return /*#__PURE__*/React.createElement("div", {
        key: av.id,
        onClick: () => handleSelectAvatar(av),
        className: `cursor-pointer rounded-2xl p-2.5 border text-center flex flex-col items-center justify-between transition ${isSelected ? 'bg-yellow-500/25 border-yellow-400 scale-[1.02] shadow-lg' : 'bg-black/50 border-white/10 hover:border-white/30'}`
      }, /*#__PURE__*/React.createElement("div", {
        className: "w-14 h-14 rounded-2xl bg-gradient-to-b from-amber-500/30 to-black/60 border border-amber-400/40 flex items-center justify-center text-3xl mb-1 shadow"
      }, /*#__PURE__*/React.createElement("img", {
        src: av.image,
        alt: av.name,
        className: "w-full h-full object-cover rounded-2xl"
      })), /*#__PURE__*/React.createElement("p", {
        className: "text-xs font-black text-white leading-tight"
      }, av.name), /*#__PURE__*/React.createElement("p", {
        className: "text-[10px] text-amber-200/70 truncate w-full mt-0.5"
      }, av.desc), /*#__PURE__*/React.createElement("div", {
        className: "w-full mt-2"
      }, isSelected ? /*#__PURE__*/React.createElement("span", {
        className: "block text-[10px] font-black bg-emerald-500/30 border border-emerald-400 text-emerald-300 py-0.5 rounded-lg"
      }, "مفعل حالياً ✓") : isUnlocked ? /*#__PURE__*/React.createElement("span", {
        className: "block text-[10px] font-black bg-white/10 border border-white/20 text-white/90 py-0.5 rounded-lg hover:bg-white/20"
      }, "اختيار") : /*#__PURE__*/React.createElement("span", {
        className: "block text-[10px] font-black bg-cyan-900/60 border border-cyan-400 text-cyan-200 py-0.5 rounded-lg"
      }, "فتح بـ ", av.cost, " 💎")));
    })), customSubtab === 'card_backs' && /*#__PURE__*/React.createElement("div", {
      className: "space-y-2"
    }, CARD_BACK_SKINS.map(cb => {
      const isUnlocked = unlockedCardBacks.includes(cb.id);
      const isSelected = selectedCardBack === cb.id;
      return /*#__PURE__*/React.createElement("div", {
        key: cb.id,
        onClick: () => handleSelectCardBack(cb),
        className: `cursor-pointer flex items-center justify-between p-2.5 rounded-2xl border transition ${isSelected ? 'bg-yellow-500/20 border-yellow-400 shadow-md' : 'bg-black/50 border-white/10 hover:border-white/20'}`
      }, /*#__PURE__*/React.createElement("div", {
        className: "flex items-center gap-3"
      }, /*#__PURE__*/React.createElement("div", {
        className: `w-12 h-16 rounded-xl bg-gradient-to-br ${cb.bg} border-2 ${cb.border} shadow-md flex items-center justify-center text-xs font-black text-white/90`
      }, "CATCH"), /*#__PURE__*/React.createElement("div", {
        className: "text-right"
      }, /*#__PURE__*/React.createElement("p", {
        className: "text-xs font-black text-white"
      }, cb.name), /*#__PURE__*/React.createElement("span", {
        className: "text-[10px] text-amber-200/70"
      }, cb.cost === 0 ? 'المظهر الأساسي' : `${cb.cost} 💎`))), /*#__PURE__*/React.createElement("div", null, isSelected ? /*#__PURE__*/React.createElement("span", {
        className: "text-xs font-black text-emerald-400 bg-emerald-950/60 border border-emerald-400 px-3 py-1 rounded-xl"
      }, "مفعل ✓") : isUnlocked ? /*#__PURE__*/React.createElement("span", {
        className: "text-xs font-black text-amber-300 bg-black/60 border border-amber-400 px-3 py-1 rounded-xl"
      }, "اختيار") : /*#__PURE__*/React.createElement("span", {
        className: "text-xs font-black text-cyan-300 bg-cyan-950/60 border border-cyan-400 px-3 py-1 rounded-xl"
      }, "شراء ", cb.cost, " 💎")));
    })))), activeTab === 'leagues' && /*#__PURE__*/React.createElement("div", {
      className: "flex-1 flex flex-col bg-black/60 rounded-3xl p-3 border border-amber-400/30 overflow-hidden text-right"
    }, /*#__PURE__*/React.createElement("h3", {
      className: "text-base font-black text-yellow-300 text-center pb-1"
    }, "🏆 لوحة الشرف والدوريات الملكية"), /*#__PURE__*/React.createElement("div", {
      className: "flex gap-1 my-2 bg-black/40 p-1 rounded-2xl border border-white/10 shrink-0"
    }, [{
      id: 'wins',
      label: 'أبطال الانتصارات 🥇'
    }, {
      id: 'coins',
      label: 'أثرياء الكوينز ⭐'
    }, {
      id: 'vip',
      label: 'مستويات VIP 👑'
    }].map(st => /*#__PURE__*/React.createElement("button", {
      key: st.id,
      onClick: () => {
        soundFx.init();
        soundFx.play('snap');
        setLeaderboardTab(st.id);
        if (st.id !== 'vip') loadLeaderboard(st.id);
      },
      className: `flex-1 py-1.5 rounded-xl text-xs font-black transition ${leaderboardTab === st.id ? 'bg-amber-500 text-black shadow' : 'text-white/70 hover:text-white'}`
    }, st.label))), /*#__PURE__*/React.createElement("div", {
      className: "flex-1 overflow-y-auto space-y-2 py-1 pr-1"
    }, leaderboardTab === 'vip' ?
    // Royal VIP tiers overview
    [{
      tier: '🥉 لاعب هاوي',
      req: '0 فوز',
      prize: 'روم البرونز',
      perk: 'لعب خفيف وسريع برهان رمزي 50 عملة',
      active: vipRank.badge.includes('برونزي')
    }, {
      tier: '🥈 صائد فضي',
      req: '3 انتصارات',
      prize: 'روم المحترفين',
      perk: 'أولوية التحديات والريماتش',
      active: vipRank.badge.includes('فضي')
    }, {
      tier: '🥇 كابتن ذهبي',
      req: '6 انتصارات',
      prize: 'جائزة فوز 2000 عملة',
      perk: 'مضاعفة نقاط الكروت الخاصة',
      active: vipRank.badge.includes('ذهبي')
    }, {
      tier: '💎 دايموند VIP',
      req: '12 انتصاراً',
      prize: 'روم VIP',
      perk: 'خلفية ذهبية حصرية للطاولة',
      active: vipRank.badge.includes('دايموند')
    }, {
      tier: '👑 أسطورة كاتش الكبرى',
      req: '25 انتصاراً',
      prize: 'جائزة 10,000 عملة + 10 💎',
      perk: 'لقب أسطورة دائم وتاج مذهب',
      active: vipRank.badge.includes('أسطورة')
    }].map((l, i) => /*#__PURE__*/React.createElement("div", {
      key: i,
      className: `p-3 rounded-2xl border transition ${l.active ? 'bg-gradient-to-r from-yellow-500/30 to-amber-600/30 border-yellow-400 shadow-md' : 'bg-black/50 border-white/10'}`
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-between mb-1"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-xs font-black text-yellow-300"
    }, l.tier), /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] text-amber-200 font-bold bg-black/40 px-2 py-0.5 rounded-full border border-white/10"
    }, l.req)), /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-between text-[11px] text-white/90"
    }, /*#__PURE__*/React.createElement("span", null, "المستوى: ", /*#__PURE__*/React.createElement("b", {
      className: "text-emerald-400"
    }, l.prize)), l.active && /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] font-black bg-yellow-400 text-black px-2 py-0.5 rounded-full"
    }, "مستواك الحالي 👑")), /*#__PURE__*/React.createElement("p", {
      className: "text-[10px] text-amber-200/60 mt-1 font-semibold"
    }, "الميزة: ", l.perk))) :
    // Live Leaderboard List
    leaderboardLoading ? /*#__PURE__*/React.createElement("div", {
      className: "text-center py-8 text-amber-200/70 text-xs"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-2xl block animate-spin mb-2"
    }, "⏳"), "جاري تحديث لوحة الشرف...") : leaderboardList.length === 0 ? /*#__PURE__*/React.createElement("div", {
      className: "text-center py-8 text-amber-200/60 text-xs"
    }, "لا يوجد لاعبين في القائمة حالياً. العب الآن وتصدر القمة!") : leaderboardList.map(player => {
      const isMe = player.id === currentUser?.id;
      return /*#__PURE__*/React.createElement("div", {
        key: player.id,
        className: `p-2.5 rounded-2xl border flex items-center justify-between transition ${player.rank === 1 ? 'bg-gradient-to-r from-yellow-500/35 via-amber-600/30 to-yellow-500/35 border-yellow-400 shadow-lg' : player.rank === 2 ? 'bg-gradient-to-r from-slate-400/25 to-slate-600/25 border-slate-300' : player.rank === 3 ? 'bg-gradient-to-r from-amber-700/25 to-yellow-800/25 border-amber-600' : isMe ? 'bg-purple-950/40 border-purple-400' : 'bg-black/50 border-white/10'}`
      }, /*#__PURE__*/React.createElement("div", {
        className: "flex items-center gap-2 text-right"
      }, /*#__PURE__*/React.createElement("span", {
        className: "w-6 text-center text-sm font-black"
      }, player.rank === 1 ? '🥇' : player.rank === 2 ? '🥈' : player.rank === 3 ? '🥉' : `#${player.rank}`), /*#__PURE__*/React.createElement("div", {
        className: "w-9 h-9 rounded-full bg-slate-800 border border-white/20 flex items-center justify-center text-lg"
      }, renderAvatar(player.avatar)), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
        className: "text-xs font-black text-white flex items-center gap-1"
      }, /*#__PURE__*/React.createElement("span", null, player.username), isMe && /*#__PURE__*/React.createElement("span", {
        className: "text-[9px] bg-yellow-400 text-black px-1.5 py-0.2 rounded-full font-black"
      }, "أنت")), /*#__PURE__*/React.createElement("span", {
        className: "text-[10px] text-amber-200/70 font-semibold"
      }, player.vip_rank))), /*#__PURE__*/React.createElement("div", {
        className: "text-left"
      }, /*#__PURE__*/React.createElement("span", {
        className: "text-xs font-black text-yellow-300 block"
      }, leaderboardTab === 'coins' ? `${player.coins.toLocaleString()} ⭐` : `${player.games_won} فوز 🏆`), /*#__PURE__*/React.createElement("span", {
        className: "text-[9px] text-white/50"
      }, player.games_played, " جولة لعب")));
    }))), activeTab === 'friends' && /*#__PURE__*/React.createElement("div", {
      className: "flex-1 flex flex-col bg-black/60 rounded-3xl p-3 border border-amber-400/30 overflow-hidden text-right"
    }, /*#__PURE__*/React.createElement("div", {
      className: "text-center pb-2 border-b border-amber-500/20"
    }, /*#__PURE__*/React.createElement("h3", {
      className: "text-base font-black text-yellow-300"
    }, "👥 أصدقاء الطاولة والمنافسة"), /*#__PURE__*/React.createElement("p", {
      className: "text-[11px] text-amber-200/70"
    }, "أضف أصحابك برقم الحساب، وشوفهم متصلين، وادعهم لطاولتك في ثانية!")), /*#__PURE__*/React.createElement("div", {
      className: "bg-gradient-to-r from-indigo-950/70 via-purple-950/70 to-indigo-950/70 border border-purple-400/50 rounded-2xl p-2.5 my-2 flex items-center justify-between shadow"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-2"
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-10 h-10 rounded-full bg-purple-900 border border-purple-300 flex items-center justify-center text-xl"
    }, renderAvatar(avatar)), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] text-purple-200 block font-bold"
    }, "كود حسابك للمشاركة مع الأصدقاء:"), /*#__PURE__*/React.createElement("span", {
      className: "text-xs font-black text-yellow-300 tracking-wider"
    }, "#CATCH-", currentUser?.id || userId))), /*#__PURE__*/React.createElement("button", {
      onClick: async () => {
        const tag = `#CATCH-${currentUser?.id || userId}`;
        try {
          await navigator.clipboard.writeText(tag);
        } catch (e) {}
        setFriendActionMsg('✓ تم نسخ كود حسابك بنجاح!');
        setTimeout(() => setFriendActionMsg(''), 3000);
      },
      className: "btn-gold px-3 py-1.5 rounded-xl text-xs font-black shadow"
    }, "نسخ 📋")), /*#__PURE__*/React.createElement("div", {
      className: "bg-black/50 border border-white/10 rounded-2xl p-2.5 mb-2"
    }, /*#__PURE__*/React.createElement("label", {
      className: "text-[11px] font-black text-amber-300 block mb-1"
    }, "➕ إضافة صديق جديد (بالـ ID أو اسم المستخدم):"), /*#__PURE__*/React.createElement("div", {
      className: "flex gap-1.5"
    }, /*#__PURE__*/React.createElement("input", {
      type: "text",
      value: friendInput,
      onChange: e => setFriendInput(e.target.value),
      placeholder: "مثال: #CATCH-5 أو اسم المستخدم",
      className: "flex-1 bg-black/60 border border-white/20 rounded-xl px-2.5 py-1.5 text-xs text-white placeholder-white/30 focus:outline-none focus:border-amber-400"
    }), /*#__PURE__*/React.createElement("button", {
      onClick: handleSendFriendRequest,
      className: "btn-emerald px-3 py-1.5 rounded-xl text-xs font-black shrink-0 shadow"
    }, "إرسال طلب 🚀")), friendActionMsg && /*#__PURE__*/React.createElement("p", {
      className: "text-[11px] font-bold mt-1 text-yellow-300"
    }, friendActionMsg)), /*#__PURE__*/React.createElement("div", {
      className: "flex-1 overflow-y-auto space-y-2.5 py-1 pr-1"
    }, friendRequests.length > 0 && /*#__PURE__*/React.createElement("div", {
      className: "bg-amber-950/40 border border-yellow-500/40 rounded-2xl p-2.5 space-y-2"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-[11px] font-black text-yellow-300 block"
    }, "📬 طلبات صداقة واردة في انتظار ردك:"), friendRequests.map(req => /*#__PURE__*/React.createElement("div", {
      key: req.id,
      className: "flex items-center justify-between bg-black/60 p-2 rounded-xl border border-white/10"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-2"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-xl"
    }, renderAvatar(req.avatar)), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
      className: "text-xs font-black text-white"
    }, req.username), /*#__PURE__*/React.createElement("span", {
      className: "text-[9px] text-amber-200/70"
    }, req.vip_rank))), /*#__PURE__*/React.createElement("div", {
      className: "flex gap-1"
    }, /*#__PURE__*/React.createElement("button", {
      onClick: () => handleRespondFriendRequest(req.id, 'accept'),
      className: "bg-emerald-600 hover:bg-emerald-500 text-white px-2 py-1 rounded-lg text-xs font-black"
    }, "قبول ✓"), /*#__PURE__*/React.createElement("button", {
      onClick: () => handleRespondFriendRequest(req.id, 'reject'),
      className: "bg-red-900/60 hover:bg-red-800 text-red-200 px-2 py-1 rounded-lg text-xs font-black"
    }, "رفض ✕"))))), /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-between px-1"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-xs font-black text-amber-300"
    }, "قائمة الأصدقاء (", friendsList.length, "):"), friendsLoading && /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] text-white/50 animate-pulse"
    }, "جاري التحديث...")), friendsList.length === 0 ? /*#__PURE__*/React.createElement("div", {
      className: "bg-black/40 border border-white/10 rounded-2xl p-5 text-center text-xs text-amber-200/60 space-y-1"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-3xl block mb-1"
    }, "🤝"), /*#__PURE__*/React.createElement("p", {
      className: "font-bold text-white"
    }, "ليس لديك أصدقاء بعد"), /*#__PURE__*/React.createElement("p", {
      className: "text-[10px]"
    }, "شارك كود حسابك أو ابحث عن أصدقائك وادعهم للعب سوياً!")) : friendsList.map(friend => /*#__PURE__*/React.createElement("div", {
      key: friend.id,
      className: "bg-black/50 border border-white/10 rounded-2xl p-2.5 flex items-center justify-between shadow-sm"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-2"
    }, /*#__PURE__*/React.createElement("div", {
      className: "relative"
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-10 h-10 rounded-full bg-slate-800 border border-white/20 flex items-center justify-center text-xl"
    }, renderAvatar(friend.avatar)), /*#__PURE__*/React.createElement("span", {
      className: `absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-black ${friend.isOnline ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]' : 'bg-slate-500'}`,
      title: friend.isOnline ? 'متصل الآن' : 'غير متصل'
    })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
      className: "text-xs font-black text-white flex items-center gap-1.5"
    }, /*#__PURE__*/React.createElement("span", null, friend.username), /*#__PURE__*/React.createElement("span", {
      className: `text-[9px] px-1.5 py-0.2 rounded-full font-bold ${friend.isOnline ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/40' : 'bg-slate-800 text-slate-400'}`
    }, friend.isOnline ? 'أونلاين 🟢' : 'أوفلاين ⚪')), /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] text-amber-200/70 font-semibold"
    }, friend.vip_rank, " • ", friend.games_won, " فوز"))), /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-1"
    }, friend.isOnline && /*#__PURE__*/React.createElement("button", {
      onClick: () => handleInviteFriendToRoom(friend.id),
      className: "btn-gold px-2.5 py-1.5 rounded-xl text-xs font-black shadow flex items-center gap-1"
    }, /*#__PURE__*/React.createElement("span", null, "🚀"), /*#__PURE__*/React.createElement("span", null, "دعوة")), /*#__PURE__*/React.createElement("button", {
      onClick: () => handleRemoveFriend(friend.id),
      className: "bg-black/60 hover:bg-red-950/60 text-white/50 hover:text-red-400 p-1.5 rounded-xl border border-white/10 transition",
      title: "حذف من الأصدقاء"
    }, "🗑️")))), /*#__PURE__*/React.createElement("div", {
      className: "bg-emerald-950/30 border border-emerald-500/30 rounded-2xl p-2.5 mt-2 flex items-center justify-between"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-2"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-2xl"
    }, "💬"), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
      className: "text-xs font-black text-emerald-300"
    }, "مشاركة الرابط المباشر"), /*#__PURE__*/React.createElement("p", {
      className: "text-[10px] text-amber-100/70"
    }, "ادعُ شلتك عبر واتساب وتيليجرام"))), /*#__PURE__*/React.createElement("button", {
      onClick: () => handleShareInvite(''),
      className: "btn-emerald px-3 py-1.5 rounded-xl text-xs font-black shadow"
    }, "مشاركة 💬"))))), /*#__PURE__*/React.createElement("nav", {
      className: "w-full shrink-0 bg-[#160424] border-t-2 border-amber-500/40 shadow-2xl flex items-center justify-around px-1 py-1 z-30 relative",
      style: {
        paddingBottom: 'max(6px, env(safe-area-inset-bottom))'
      }
    }, /*#__PURE__*/React.createElement("button", {
      onClick: () => {
        soundFx.init();
        soundFx.play('snap');
        setActiveTab('shop');
      },
      className: `flex flex-col items-center py-1 px-2.5 rounded-xl transition ${activeTab === 'shop' ? 'ticket-tab-active font-black' : 'text-amber-200/70 hover:text-white'}`
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-lg leading-none"
    }, "🛒"), /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] mt-0.5"
    }, t('shop'))), /*#__PURE__*/React.createElement("button", {
      onClick: () => {
        soundFx.init();
        soundFx.play('snap');
        setActiveTab('custom');
      },
      className: `flex flex-col items-center py-1 px-2.5 rounded-xl transition ${activeTab === 'custom' ? 'ticket-tab-active font-black' : 'text-amber-200/70 hover:text-white'}`
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-lg leading-none"
    }, "🎨"), /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] mt-0.5"
    }, t('custom'))), /*#__PURE__*/React.createElement("button", {
      onClick: () => {
        soundFx.init();
        soundFx.play('snap');
        setActiveTab('home');
      },
      className: "flex flex-col items-center -top-3 relative group"
    }, /*#__PURE__*/React.createElement("div", {
      className: `w-14 h-14 rounded-full flex items-center justify-center text-2xl border-4 transition shadow-2xl ${activeTab === 'home' ? 'bg-gradient-to-tr from-yellow-400 via-amber-300 to-yellow-500 text-black border-white scale-110 shadow-[0_0_20px_#facc15]' : 'bg-[#2a0845] text-amber-300 border-amber-400/50 hover:scale-105'}`
    }, "🏠"), /*#__PURE__*/React.createElement("span", {
      className: `text-[10px] font-black mt-0.5 ${activeTab === 'home' ? 'text-yellow-300 drop-shadow' : 'text-amber-200/70'}`
    }, t('home'))), /*#__PURE__*/React.createElement("button", {
      onClick: () => {
        soundFx.init();
        soundFx.play('snap');
        setActiveTab('friends');
      },
      className: `flex flex-col items-center py-1 px-2.5 rounded-xl transition ${activeTab === 'friends' ? 'ticket-tab-active font-black' : 'text-amber-200/70 hover:text-white'}`
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-lg leading-none"
    }, "👥"), /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] mt-0.5"
    }, t('friends'))), /*#__PURE__*/React.createElement("button", {
      onClick: () => {
        soundFx.init();
        soundFx.play('snap');
        setActiveTab('leagues');
      },
      className: `flex flex-col items-center py-1 px-2.5 rounded-xl transition ${activeTab === 'leagues' ? 'ticket-tab-active font-black' : 'text-amber-200/70 hover:text-white'}`
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-lg leading-none"
    }, "🏆"), /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] mt-0.5"
    }, t('leagues')))), pendingTableInvite && /*#__PURE__*/React.createElement("div", {
      className: "fixed top-3 inset-x-3 sm:max-w-md sm:mx-auto z-[9999] bg-gradient-to-r from-yellow-500 via-amber-400 to-yellow-500 text-black border-2 border-white rounded-3xl p-3 shadow-2xl flex items-center justify-between animate-bounce"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-2 text-right"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-3xl"
    }, pendingTableInvite.fromAvatar || '👑'), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
      className: "text-xs font-black"
    }, pendingTableInvite.fromName, " يدعوك للانضمام!"), /*#__PURE__*/React.createElement("p", {
      className: "text-[10px] font-bold text-amber-950"
    }, "طاولة #", pendingTableInvite.roomCode, " [", pendingTableInvite.tier === 'legend' ? 'روم VIP' : pendingTableInvite.tier === 'pro' ? 'روم المحترفين' : 'روم البرونز', "]"))), /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-1.5"
    }, /*#__PURE__*/React.createElement("button", {
      onClick: () => {
        soundFx.init();
        soundFx.play('snap');
        const code = pendingTableInvite.roomCode;
        const invTier = pendingTableInvite.tier || 'casual';
        const invFee = invTier === 'legend' ? 2500 : invTier === 'pro' ? 500 : 50;
        const invName = invTier === 'legend' ? 'روم VIP' : invTier === 'pro' ? 'روم المحترفين' : 'روم البرونز';
        if (coins < invFee) {
          soundFx.play('buzz');
          showVoiceNotice(`⚠️ رصيدك (${coins} عملة) غير كافٍ لدخول ${invName}! تحتاج ${invFee} عملة.`);
          setPendingTableInvite(null);
          return;
        }
        setPendingTableInvite(null);
        if (!ensureConnected()) return;
        const finalName = playerName.trim() || 'لاعب VIP';
        socketRef.current.emit('join_room', {
          code,
          name: finalName,
          avatar,
          userId,
          sessionToken
        });
      },
      className: "bg-black hover:bg-slate-900 text-yellow-300 font-black px-3 py-1.5 rounded-xl text-xs shadow"
    }, "انضمام 🚀"), /*#__PURE__*/React.createElement("button", {
      onClick: () => setPendingTableInvite(null),
      className: "text-black/60 hover:text-black font-black text-sm px-1.5"
    }, "✕"))), showWheelModal && /*#__PURE__*/React.createElement("div", {
      className: "fixed inset-0 z-[360] bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
    }, /*#__PURE__*/React.createElement("div", {
      className: "bg-gradient-to-b from-[#1b0a2a] via-[#12041d] to-[#0a0210] border-2 border-amber-400 rounded-3xl p-5 w-full max-w-sm shadow-2xl text-center space-y-3"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-between pb-2 border-b border-amber-500/30"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-1.5 text-base font-black text-yellow-300"
    }, /*#__PURE__*/React.createElement("span", null, "🎡"), /*#__PURE__*/React.createElement("span", null, "عجلة الحظ اليومية")), /*#__PURE__*/React.createElement("button", {
      onClick: () => {
        if (!isSpinning) setShowWheelModal(false);
      },
      className: "text-white/70 hover:text-white text-xl"
    }, "✕")), /*#__PURE__*/React.createElement("p", {
      className: "text-[11px] text-amber-200/80"
    }, "لف العجلة كل 24 ساعة واكسب عملات وجواهر مجانية!"), /*#__PURE__*/React.createElement("div", {
      className: "relative w-64 h-64 mx-auto my-1 flex items-center justify-center"
    }, /*#__PURE__*/React.createElement("div", {
      className: "absolute -top-1 left-1/2 -translate-x-1/2 z-30 drop-shadow-[0_4px_8px_rgba(0,0,0,0.8)] pointer-events-none"
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-0 h-0 border-l-[12px] border-l-transparent border-r-[12px] border-r-transparent border-t-[22px] border-t-yellow-400"
    })), /*#__PURE__*/React.createElement("div", {
      className: "w-full h-full rounded-full border-4 border-yellow-400 shadow-[0_0_35px_rgba(250,204,21,0.5)] overflow-hidden",
      style: {
        transform: `rotate(${wheelRotation}deg)`,
        transition: isSpinning ? 'transform 4s cubic-bezier(0.12, 0.8, 0.2, 1)' : 'none'
      }
    }, /*#__PURE__*/React.createElement("svg", {
      viewBox: "0 0 300 300",
      className: "w-full h-full"
    }, [{
      label: '100 ⭐',
      bg: '#d97706'
    }, {
      label: '300 ⭐',
      bg: '#059669'
    }, {
      label: '5 💎',
      bg: '#0284c7'
    }, {
      label: '500 ⭐',
      bg: '#7c3aed'
    }, {
      label: '15 💎',
      bg: '#db2777'
    }, {
      label: '1000 ⭐',
      bg: '#ea580c'
    }, {
      label: '50 ⭐',
      bg: '#475569'
    }, {
      label: '2500 👑',
      bg: '#eab308'
    }].map((s, i) => {
      const a1 = (i * 45 - 90) * Math.PI / 180;
      const a2 = ((i + 1) * 45 - 90) * Math.PI / 180;
      const x1 = 150 + 150 * Math.cos(a1);
      const y1 = 150 + 150 * Math.sin(a1);
      const x2 = 150 + 150 * Math.cos(a2);
      const y2 = 150 + 150 * Math.sin(a2);
      const amid = (i * 45 + 22.5 - 90) * Math.PI / 180;
      const tx = 150 + 95 * Math.cos(amid);
      const ty = 150 + 95 * Math.sin(amid);
      const rot = i * 45 + 22.5;
      return /*#__PURE__*/React.createElement("g", {
        key: i
      }, /*#__PURE__*/React.createElement("path", {
        d: `M 150 150 L ${x1} ${y1} A 150 150 0 0 1 ${x2} ${y2} Z`,
        fill: s.bg,
        stroke: "#1b0a2a",
        strokeWidth: "2"
      }), /*#__PURE__*/React.createElement("text", {
        x: tx,
        y: ty,
        fill: "#ffffff",
        fontSize: "13",
        fontWeight: "900",
        textAnchor: "middle",
        dominantBaseline: "middle",
        transform: `rotate(${rot}, ${tx}, ${ty})`
      }, s.label));
    }), /*#__PURE__*/React.createElement("circle", {
      cx: "150",
      cy: "150",
      r: "30",
      fill: "#facc15",
      stroke: "#78350f",
      strokeWidth: "3"
    }), /*#__PURE__*/React.createElement("text", {
      x: "150",
      y: "152",
      fill: "#000000",
      fontSize: "10",
      fontWeight: "900",
      textAnchor: "middle",
      dominantBaseline: "middle"
    }, "CATCH")))), wheelReward && /*#__PURE__*/React.createElement("div", {
      className: "bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-500 text-black p-2.5 rounded-2xl font-black text-xs shadow-lg animate-bounce"
    }, "🎉 مبروك! كسبت ", wheelReward.label || wheelReward.amount, " بنجاح!"), /*#__PURE__*/React.createElement("button", {
      onClick: handleSpinWheel,
      disabled: isSpinning || hasSpunToday,
      className: `w-full py-3 rounded-2xl text-base font-black shadow-lg transition active:scale-95 ${hasSpunToday ? 'bg-slate-800 text-slate-400 border border-slate-700 cursor-not-allowed' : isSpinning ? 'bg-amber-600 text-yellow-200 border border-yellow-400 animate-pulse' : 'btn-gold shadow-[0_0_20px_rgba(250,204,21,0.6)] animate-pulse'}`
    }, isSpinning ? 'جاري اللف... 🎡' : hasSpunToday ? 'عد غداً للحصول على لفة جديدة ✓' : 'لف العجلة الآن مجاناً 🚀'))), showStreakModal && /*#__PURE__*/React.createElement("div", {
      className: "fixed inset-0 z-[360] bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
    }, /*#__PURE__*/React.createElement("div", {
      className: "bg-gradient-to-b from-[#1b0a2a] via-[#12041d] to-[#0a0210] border-2 border-amber-400 rounded-3xl p-5 w-full max-w-sm shadow-2xl text-center space-y-3"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-between pb-2 border-b border-amber-500/30"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-1.5 text-base font-black text-yellow-300"
    }, /*#__PURE__*/React.createElement("span", null, "📅"), /*#__PURE__*/React.createElement("span", null, "سلسلة تسجيل الدخول اليومي")), /*#__PURE__*/React.createElement("button", {
      onClick: () => setShowStreakModal(false),
      className: "text-white/70 hover:text-white text-xl"
    }, "✕")), /*#__PURE__*/React.createElement("p", {
      className: "text-[11px] text-amber-200/80"
    }, "سجل دخولك كل يوم لتحصل على مكافآت متزايدة وجواهر كبرى في اليوم السابع!"), /*#__PURE__*/React.createElement("div", {
      className: "grid grid-cols-4 gap-2 my-2"
    }, [{
      day: 1,
      text: '150 عملة',
      icon: '⭐'
    }, {
      day: 2,
      text: '300 عملة',
      icon: '⭐'
    }, {
      day: 3,
      text: '5 جواهر',
      icon: '💎'
    }, {
      day: 4,
      text: '750 عملة',
      icon: '⭐'
    }, {
      day: 5,
      text: '1,500 عملة',
      icon: '⭐'
    }, {
      day: 6,
      text: '15 جوهرة',
      icon: '💎'
    }, {
      day: 7,
      text: '3,000 + 25 💎',
      icon: '👑',
      colSpan: true
    }].map(item => {
      const currentStreak = streakInfo?.streak || 1;
      const isPast = item.day < currentStreak || item.day === currentStreak && !streakInfo?.canClaimToday;
      const isCurrent = item.day === currentStreak && streakInfo?.canClaimToday;
      return /*#__PURE__*/React.createElement("div", {
        key: item.day,
        className: `p-2 rounded-2xl border text-center flex flex-col items-center justify-between transition ${item.colSpan ? 'col-span-2 bg-gradient-to-r from-yellow-500/30 via-amber-600/30 to-yellow-500/30 border-yellow-400' : isCurrent ? 'bg-yellow-500/25 border-yellow-400 shadow-lg scale-105 animate-pulse' : isPast ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300' : 'bg-black/50 border-white/10 opacity-70'}`
      }, /*#__PURE__*/React.createElement("span", {
        className: "text-[10px] font-black text-amber-200"
      }, "يوم ", item.day), /*#__PURE__*/React.createElement("span", {
        className: "text-xl my-1"
      }, item.icon), /*#__PURE__*/React.createElement("span", {
        className: "text-[10px] font-black text-white"
      }, item.text), /*#__PURE__*/React.createElement("div", {
        className: "mt-1"
      }, isPast ? /*#__PURE__*/React.createElement("span", {
        className: "text-[9px] font-black text-emerald-400 bg-emerald-950 px-1.5 py-0.2 rounded-md"
      }, "تم ✓") : isCurrent ? /*#__PURE__*/React.createElement("span", {
        className: "text-[9px] font-black text-yellow-300 bg-black/60 px-1.5 py-0.2 rounded-md"
      }, "متاح 🎁") : /*#__PURE__*/React.createElement("span", {
        className: "text-[9px] text-white/40"
      }, "🔒")));
    })), /*#__PURE__*/React.createElement("button", {
      onClick: handleClaimStreak,
      disabled: streakLoading || !streakInfo?.canClaimToday,
      className: `w-full py-3 rounded-2xl text-sm font-black shadow-lg transition active:scale-95 ${streakInfo?.canClaimToday ? 'btn-gold animate-pulse' : 'bg-slate-800 text-slate-400 border border-slate-700 cursor-not-allowed'}`
    }, streakLoading ? 'جاري الاستلام...' : streakInfo?.canClaimToday ? 'استلام مكافأة اليوم 🎁' : 'تم استلام مكافأة اليوم بنجاح ✓ عد غداً'))), showPlayModal && /*#__PURE__*/React.createElement("div", {
      className: "fixed inset-0 z-[350] bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
    }, /*#__PURE__*/React.createElement("div", {
      className: "bg-gradient-to-b from-[#1b0a2a] to-[#0d0315] border-2 border-amber-400 rounded-3xl p-5 w-full max-w-sm shadow-2xl text-center space-y-3.5"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-between pb-2 border-b border-amber-500/30"
    }, /*#__PURE__*/React.createElement("h3", {
      className: "text-base font-black text-yellow-300"
    }, "🎮 ", lang === 'en' ? 'Choose Game Mode' : 'اختر طريقة اللعب'), /*#__PURE__*/React.createElement("button", {
      onClick: () => setShowPlayModal(false),
      className: "text-white/70 hover:text-white text-xl"
    }, "✕")), /*#__PURE__*/React.createElement("div", {
      className: "space-y-2.5 pt-1"
    }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
      className: "text-[11px] font-black text-amber-200 mb-1"
    }, "عدد اللاعبين في الروم"), /*#__PURE__*/React.createElement("div", {
      className: "flex justify-center gap-1.5"
    }, [4, 5, 6, 7, 8].map(n => /*#__PURE__*/React.createElement("button", {
      key: n,
      onClick: () => {
        localStorage.setItem('catch_wanted_players', n);
        setMatchmakingTotal(n);
      },
      className: `w-9 h-9 rounded-xl font-black text-sm border transition ${matchmakingTotal === n ? 'bg-amber-400 text-black border-yellow-200 shadow-[0_0_12px_rgba(255,210,80,.8)]' : 'bg-black/50 text-white/80 border-white/15'}`
    }, n)))), /*#__PURE__*/React.createElement("button", {
      onClick: handleStartMatchmaking,
      className: "btn-3d-green w-full py-3 rounded-2xl text-base font-black flex items-center justify-center gap-2"
    }, /*#__PURE__*/React.createElement("span", null, "⚡"), /*#__PURE__*/React.createElement("span", null, t('quickMatchmaking'))), /*#__PURE__*/React.createElement("button", {
      onClick: () => {
        setShowPlayModal(false);
        handleStartBotTraining();
      },
      className: "btn-3d-orange w-full py-3 rounded-2xl text-base font-black flex items-center justify-center gap-2"
    }, /*#__PURE__*/React.createElement("span", null, "🤖"), /*#__PURE__*/React.createElement("span", null, t('botTraining'))), /*#__PURE__*/React.createElement("button", {
      onClick: () => {
        setShowPlayModal(false);
        setShowPrivateRoomModal(true);
      },
      className: "btn-3d-purple w-full py-3 rounded-2xl text-base font-black flex items-center justify-center gap-2"
    }, /*#__PURE__*/React.createElement("span", null, "🔒"), /*#__PURE__*/React.createElement("span", null, t('privateTableModalTitle')))))), showPrivateRoomModal && /*#__PURE__*/React.createElement("div", {
      className: "fixed inset-0 z-[350] bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
    }, /*#__PURE__*/React.createElement("div", {
      className: "bg-gradient-to-b from-[#1b0a2a] to-[#0d0315] border-2 border-amber-400 rounded-3xl p-5 w-full max-w-sm shadow-2xl text-right space-y-3.5"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-between pb-2 border-b border-amber-500/30"
    }, /*#__PURE__*/React.createElement("h3", {
      className: "text-base font-black text-yellow-300"
    }, "🔒 ", lang === 'en' ? 'Private Table with Friends' : 'طاولة خاصة مع أصحابك'), /*#__PURE__*/React.createElement("button", {
      onClick: () => setShowPrivateRoomModal(false),
      className: "text-white/70 hover:text-white text-xl"
    }, "✕")), /*#__PURE__*/React.createElement("div", {
      className: "space-y-2.5"
    }, /*#__PURE__*/React.createElement("button", {
      onClick: () => {
        setShowPrivateRoomModal(false);
        handleCreateRoom();
      },
      className: "btn-gold w-full py-3 rounded-2xl text-base font-black shadow-lg"
    }, t('createPrivateTable')), /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-3 my-1"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex-1 h-px bg-amber-500/30"
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-amber-300/70 text-xs font-bold"
    }, t('orEnterCode')), /*#__PURE__*/React.createElement("div", {
      className: "flex-1 h-px bg-amber-500/30"
    })), /*#__PURE__*/React.createElement("div", {
      className: "flex gap-2 w-full"
    }, /*#__PURE__*/React.createElement("input", {
      className: "flex-1 min-w-0 bg-black/70 border-2 border-amber-500/40 rounded-2xl px-2 py-2 text-white text-center text-lg font-black tracking-[0.15em] uppercase placeholder-amber-200/40 focus:border-emerald-400 focus:outline-none",
      placeholder: "CODE",
      maxLength: 4,
      value: joinCode,
      onChange: e => setJoinCode(e.target.value.toUpperCase())
    }), /*#__PURE__*/React.createElement("button", {
      onClick: () => {
        setShowPrivateRoomModal(false);
        handleJoinRoom();
      },
      className: "btn-emerald px-4 rounded-2xl text-sm font-black shadow-lg shrink-0 whitespace-nowrap",
      style: {
        color: '#fff'
      }
    }, t('join')))))), showSettingsModal && /*#__PURE__*/React.createElement("div", {
      className: "fixed inset-0 z-[350] bg-black/85 backdrop-blur-md flex items-center justify-center p-3 overflow-y-auto"
    }, /*#__PURE__*/React.createElement("div", {
      className: "bg-gradient-to-b from-[#1b0a2a] to-[#0d0315] border-2 border-amber-400 rounded-3xl p-4 w-full max-w-sm max-h-[90vh] overflow-y-auto shadow-2xl text-right space-y-3 my-auto"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-between pb-2 border-b border-amber-500/30"
    }, /*#__PURE__*/React.createElement("h3", {
      className: "text-base font-black text-yellow-300"
    }, "⚙️ ", t('settings')), /*#__PURE__*/React.createElement("button", {
      onClick: () => setShowSettingsModal(false),
      className: "text-white/70 hover:text-white text-xl"
    }, "✕")), /*#__PURE__*/React.createElement("div", {
      className: "space-y-2.5 text-xs text-amber-100"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-between bg-black/40 p-2.5 rounded-xl border border-white/10"
    }, /*#__PURE__*/React.createElement("span", {
      className: "font-bold"
    }, t('language')), /*#__PURE__*/React.createElement("div", {
      className: "flex gap-1.5"
    }, /*#__PURE__*/React.createElement("button", {
      onClick: () => {
        setLang('ar');
        localStorage.setItem('catch_lang', 'ar');
      },
      className: `px-3 py-1 rounded-lg text-xs font-black border transition ${lang === 'ar' ? 'bg-amber-500 text-black border-amber-300 shadow' : 'bg-black/50 text-white/70 border-white/10'}`
    }, "العربية"), /*#__PURE__*/React.createElement("button", {
      onClick: () => {
        setLang('en');
        localStorage.setItem('catch_lang', 'en');
      },
      className: `px-3 py-1 rounded-lg text-xs font-black border transition ${lang === 'en' ? 'bg-amber-500 text-black border-amber-300 shadow' : 'bg-black/50 text-white/70 border-white/10'}`
    }, "EN"))), /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-between bg-black/40 p-2.5 rounded-xl border border-white/10"
    }, /*#__PURE__*/React.createElement("span", {
      className: "font-bold"
    }, t('soundFx')), /*#__PURE__*/React.createElement("button", {
      onClick: () => setMuted(!muted),
      className: `px-3 py-1 rounded-lg font-black border ${muted ? 'bg-red-900/60 text-red-200 border-red-500/40' : 'bg-emerald-900/60 text-emerald-200 border-emerald-500/40'}`
    }, muted ? '🔇' : '🔊')), /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-between bg-black/40 p-2.5 rounded-xl border border-white/10"
    }, /*#__PURE__*/React.createElement("span", {
      className: "font-bold"
    }, t('editProfile')), /*#__PURE__*/React.createElement("button", {
      onClick: () => {
        setShowSettingsModal(false);
        setIsEditingProfile(true);
      },
      className: "btn-gold px-3 py-1 rounded-lg text-xs font-black"
    }, lang === 'en' ? 'Edit ✏️' : 'تعديل ✏️')), /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-between bg-black/40 p-2.5 rounded-xl border border-white/10"
    }, /*#__PURE__*/React.createElement("span", {
      className: "font-bold"
    }, "فحص التحديثات"), /*#__PURE__*/React.createElement("button", {
      onClick: async () => {
        try {
          if ('caches' in window) {
            const keys = await caches.keys();
            await Promise.all(keys.map(k => caches.delete(k)));
          }
          if ('serviceWorker' in navigator) {
            const regs = await navigator.serviceWorker.getRegistrations();
            await Promise.all(regs.map(r => r.unregister()));
          }
        } catch (e) {}
        window.location.href = window.location.pathname + '?v=' + Date.now();
      },
      className: "btn-gold px-3 py-1 rounded-lg text-xs font-black"
    }, "تحديث اللعبة 🔄")), /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-between bg-black/40 p-2.5 rounded-xl border border-white/10"
    }, /*#__PURE__*/React.createElement("span", {
      className: "font-bold"
    }, t('rules')), /*#__PURE__*/React.createElement("button", {
      onClick: () => {
        setShowSettingsModal(false);
        setShowRulesModal(true);
      },
      className: "btn-emerald px-3 py-1 rounded-lg text-xs font-black"
    }, t('readRules'))), renderPingMeterCard(), currentUser ? /*#__PURE__*/React.createElement("div", {
      className: "bg-gradient-to-r from-purple-950/70 to-black/70 p-3 rounded-2xl border border-purple-500/40 space-y-2"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-between"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-2"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-2xl"
    }, renderAvatar(avatar)), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
      className: "text-xs font-black text-yellow-300"
    }, currentUser.username, " 👑"), /*#__PURE__*/React.createElement("p", {
      className: "text-[10px] text-amber-200/70 font-mono font-bold"
    }, "كود اللاعب: #", currentUser.id))), /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded-full"
    }, lang === 'en' ? 'Saved Account ✓' : 'حساب مسجل ✓')), (() => {
      const exp = parseInt(localStorage.getItem('catch_exp') || '0');
      const li = getLevelInfo(exp);
      return /*#__PURE__*/React.createElement("div", {
        className: "bg-black/40 px-2 py-1.5 rounded-xl border border-white/5"
      }, /*#__PURE__*/React.createElement("div", {
        className: "flex items-center justify-between text-[11px] font-black"
      }, /*#__PURE__*/React.createElement("span", {
        className: "text-yellow-300"
      }, "ليڤل ", li.level, " • ", li.title), /*#__PURE__*/React.createElement("span", {
        className: "text-cyan-300"
      }, exp, " EXP")), /*#__PURE__*/React.createElement("div", {
        className: "h-2 bg-white/10 rounded-full mt-1 overflow-hidden"
      }, /*#__PURE__*/React.createElement("div", {
        className: "h-full bg-gradient-to-l from-amber-400 to-yellow-200 rounded-full",
        style: {
          width: li.pct + '%'
        }
      })), /*#__PURE__*/React.createElement("p", {
        className: "text-[9px] text-white/60 font-bold mt-1"
      }, "EXP: فوز +100 • لمّة +20 • كداب ناجح +15 • مهمة يومية +30 • دخول يومي +10"));
    })(), /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-between text-[11px] bg-black/40 px-2 py-1 rounded-xl border border-white/5 font-bold"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-amber-300"
    }, "⭐ ", coins, " عملة"), /*#__PURE__*/React.createElement("span", {
      className: "text-cyan-300"
    }, "💎 ", gems, " جوهرة")), /*#__PURE__*/React.createElement("button", {
      onClick: async () => {
        const cards = parseInt(localStorage.getItem('catch_name_cards') || '0');
        if (cards < 1) {
          setShowSettingsModal(false);
          setActiveTab('shop');
          setShopSubtab('frames');
          setErrorMsg('اشتري كارت تغيير الاسم من هنا بـ1200 💎');
          setTimeout(() => setErrorMsg(''), 3000);
          return;
        }
        const nn = window.prompt('اكتب اسمك الجديد');
        if (nn && nn.trim()) {
          try {
            const r = await fetch('/api/check-name?name=' + encodeURIComponent(nn.trim()));
            const d = await r.json();
            if (d.taken) {
              setErrorMsg('الاسم ده مستخدم في حساب موجود، اختار اسم تاني');
              setTimeout(() => setErrorMsg(''), 3000);
              return;
            }
          } catch (e) {}
          localStorage.setItem('catch_name_cards', cards - 1);
          localStorage.setItem('catch_name', nn.trim());
          setPlayerName(nn.trim());
          setErrorMsg('تم تغيير الاسم واتخصم كارت واحد ✏️');
          setTimeout(() => setErrorMsg(''), 3000);
        }
      },
      className: "btn-gold w-full py-1.5 rounded-lg text-xs font-black"
    }, "✏️ تغيير الاسم (بكارت من المتجر)"), /*#__PURE__*/React.createElement("div", {
      className: "space-y-1.5 bg-black/40 p-2 rounded-xl border border-white/10"
    }, /*#__PURE__*/React.createElement("p", {
      className: "text-[11px] font-black text-yellow-300"
    }, "🔑 تغيير كلمة السر"), /*#__PURE__*/React.createElement("input", {
      type: "password",
      value: oldPassword,
      onChange: e => setOldPassword(e.target.value),
      placeholder: "كلمة السر الحالية",
      className: "w-full bg-black/60 border border-white/20 rounded-lg px-2 py-1.5 text-xs text-white"
    }), /*#__PURE__*/React.createElement("input", {
      type: "password",
      value: newPassword,
      onChange: e => setNewPassword(e.target.value),
      placeholder: "كلمة السر الجديدة",
      className: "w-full bg-black/60 border border-white/20 rounded-lg px-2 py-1.5 text-xs text-white"
    }), /*#__PURE__*/React.createElement("button", {
      onClick: async () => {
        const r = await fetch('/api/change-password', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${localStorage.getItem('catch_token') || sessionToken}`
          },
          body: JSON.stringify({
            oldPassword,
            newPassword
          })
        });
        const d = await r.json();
        setErrorMsg(d.success ? 'تم تغيير كلمة السر ✓' : d.error || 'حصلت مشكلة');
        if (d.success) {
          setOldPassword('');
          setNewPassword('');
        }
        setTimeout(() => setErrorMsg(''), 3000);
      },
      className: "btn-gold w-full py-1.5 rounded-lg text-xs font-black"
    }, "تغيير كلمة السر")), /*#__PURE__*/React.createElement("div", {
      className: "pt-1"
    }, /*#__PURE__*/React.createElement("button", {
      onClick: handleLogout,
      className: "w-full bg-red-900/40 hover:bg-red-900/60 text-red-200 border border-red-500/40 py-2 rounded-xl text-xs font-black transition"
    }, "🚪 ", lang === 'en' ? 'Log Out' : 'تسجيل الخروج'))) : /*#__PURE__*/React.createElement("div", {
      className: "bg-gradient-to-r from-amber-950/70 to-black/70 p-3 rounded-2xl border border-amber-500/40 space-y-2"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-between"
    }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
      className: "text-xs font-black text-amber-300"
    }, "🚀 ", lang === 'en' ? 'Playing as Guest' : 'أنت تلعب الآن كزائر مؤقت'), /*#__PURE__*/React.createElement("p", {
      className: "text-[10px] text-amber-200/60"
    }, lang === 'en' ? 'Register to save your balance & rank!' : 'سجل حسابك لضمان عدم ضياع العملات والجواهر'))), /*#__PURE__*/React.createElement("div", {
      className: "pt-1"
    }, /*#__PURE__*/React.createElement("button", {
      onClick: () => {
        setShowSettingsModal(false);
        setShowAuthModal(true);
      },
      className: "w-full btn-gold py-2 rounded-xl text-xs font-black shadow-md"
    }, "🔑 ", lang === 'en' ? 'Sign In / Register' : 'تسجيل الدخول / حساب جديد'))), /*#__PURE__*/React.createElement("div", {
      className: "text-center py-1 text-[11px] text-amber-200/50 font-mono select-none"
    }, "CATCH • Online Edition")), /*#__PURE__*/React.createElement("button", {
      onClick: () => setShowSettingsModal(false),
      className: "btn-gold w-full py-2 rounded-xl text-xs font-black"
    }, t('closeSettings')))), isEditingProfile && /*#__PURE__*/React.createElement("div", {
      className: "fixed inset-0 z-[360] bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
    }, /*#__PURE__*/React.createElement("div", {
      className: "bg-gradient-to-b from-[#1b0a2a] to-[#0d0315] border-2 border-amber-400 rounded-3xl p-5 w-full max-w-sm shadow-2xl text-right space-y-3"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-between pb-2 border-b border-amber-500/30"
    }, /*#__PURE__*/React.createElement("h3", {
      className: "text-base font-black text-yellow-300"
    }, "👤 تعديل الملف الشخصي"), /*#__PURE__*/React.createElement("button", {
      onClick: () => setIsEditingProfile(false),
      className: "text-white/70 hover:text-white text-xl"
    }, "✕")), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
      className: "text-amber-200 text-xs font-bold mb-1 block"
    }, "اسم اللاعب"), /*#__PURE__*/React.createElement("input", {
      readOnly: true,
      className: "w-full bg-black/70 border-2 border-amber-500/40 rounded-2xl px-4 py-2 text-white text-base font-bold opacity-80",
      value: playerName
    }), /*#__PURE__*/React.createElement("p", {
      className: "text-[10px] text-amber-200/70 font-bold mt-1"
    }, "تغيير الاسم بكارت تغيير الاسم من المتجر، من الإعدادات")), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
      className: "text-amber-200 text-xs font-bold mb-1 block"
    }, "شخصيتك (تتغير بكارت الريبورن Reborn 500 💎)"), /*#__PURE__*/React.createElement("div", {
      className: "grid grid-cols-5 gap-1.5 max-h-40 overflow-y-auto p-1"
    }, CARTOON_AVATARS.map(a => /*#__PURE__*/React.createElement("button", {
      key: a.id,
      onClick: () => {
        if (localStorage.getItem('catch_char_locked') && avatar !== a.image) {
          setErrorMsg('الشخصية مقفولة، التغيير بكارت الريبورن Reborn 1200 💎 من المتجر');
          setTimeout(() => setErrorMsg(''), 2500);
          return;
        }
        setAvatar(a.image);
        localStorage.setItem('catch_avatar', a.image);
        localStorage.setItem('catch_char_locked', '1');
      },
      className: `p-1 rounded-xl transition-all ${avatar === a.image ? 'bg-yellow-500/30 border-2 border-yellow-400 scale-105 shadow-[0_0_12px_rgba(255,210,80,.8)]' : 'bg-black/40 border border-transparent'}`
    }, /*#__PURE__*/React.createElement("img", {
      src: a.image,
      alt: a.name,
      className: "w-full aspect-square object-cover rounded-lg"
    }), /*#__PURE__*/React.createElement("span", {
      className: "block text-[8px] font-black text-white mt-0.5 truncate"
    }, a.name))))), /*#__PURE__*/React.createElement("button", {
      onClick: () => setIsEditingProfile(false),
      className: "btn-emerald w-full py-2.5 rounded-xl text-xs font-black"
    }, "حفظ الملف الشخصي ✓"))), showRulesModal && /*#__PURE__*/React.createElement("div", {
      className: "fixed inset-0 z-[370] bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
    }, /*#__PURE__*/React.createElement("div", {
      className: "bg-gradient-to-b from-[#1b0a2a] to-[#0d0315] border-2 border-amber-400 rounded-3xl p-5 w-full max-w-md shadow-2xl text-right max-h-[85vh] flex flex-col"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-between pb-3 border-b border-amber-500/30"
    }, /*#__PURE__*/React.createElement("h3", {
      className: "text-base sm:text-lg font-black text-yellow-300"
    }, "📖 القواعد الرسمية للعبة كاتش"), /*#__PURE__*/React.createElement("button", {
      onClick: () => setShowRulesModal(false),
      className: "text-white/70 hover:text-white text-2xl font-bold"
    }, "✕")), /*#__PURE__*/React.createElement("div", {
      className: "flex-1 overflow-y-auto py-3 space-y-2.5 text-xs text-amber-100 font-semibold leading-relaxed"
    }, /*#__PURE__*/React.createElement("div", {
      className: "bg-amber-500/10 p-2.5 rounded-xl border border-amber-500/20"
    }, /*#__PURE__*/React.createElement("p", {
      className: "font-black text-amber-300 text-sm mb-1"
    }, "🎯 الهدف والفوز:"), /*#__PURE__*/React.createElement("p", null, "جمع أكبر عدد من اللِمّات (Sets). اللِمة الطبيعية = 4 كروت بنفس الرقم (0 إلى 12). الفائز هو صاحب أكبر رصيد لِمّات عند انتهاء الورق.")), /*#__PURE__*/React.createElement("div", {
      className: "bg-yellow-500/10 p-2.5 rounded-xl border border-yellow-500/20"
    }, /*#__PURE__*/React.createElement("p", {
      className: "font-black text-yellow-300 text-sm mb-1"
    }, "🔥 ميزة كا (11) + تش (12):"), /*#__PURE__*/React.createElement("p", null, "إذا جمعت لِمة من كارت [كا 11] + لِمة من كارت [تش 12]، تُحسب لك 3 لِمات بدلاً من 2!")), /*#__PURE__*/React.createElement("div", {
      className: "bg-purple-100 p-2.5 rounded-xl border border-purple-400/50 text-[#302326]"
    }, /*#__PURE__*/React.createElement("p", {
      className: "font-black text-purple-900 text-sm mb-1",
      style: {
        color: '#4c1d95'
      }
    }, "🃏 كارت الجوكر الذهبي:"), /*#__PURE__*/React.createElement("p", null, "الجوكر اختياري في يدك! يمكنك في أي وقت استخدام الجوكر مع 3 كروت من نفس الرقم لإتمام لِمة كاملة فوراً.")), /*#__PURE__*/React.createElement("div", {
      className: "bg-emerald-50 p-2.5 rounded-xl border border-emerald-400/50",
      style: {
        color: '#302326'
      }
    }, /*#__PURE__*/React.createElement("p", {
      className: "font-black text-sm mb-1",
      style: {
        color: '#065f46'
      }
    }, "🧲 كروت الأكشن التكتيكية:"), /*#__PURE__*/React.createElement("p", {
      style: {
        color: '#302326'
      }
    }, "• ", /*#__PURE__*/React.createElement("b", {
      style: {
        color: '#065f46'
      }
    }, "المغناطيس:"), " اسحب الرقم المختار من كل اللاعبين فوراً.", /*#__PURE__*/React.createElement("br", null), "• ", /*#__PURE__*/React.createElement("b", {
      style: {
        color: '#065f46'
      }
    }, "الحرباية:"), " اختر أي كارت نزل على الأرض في الديسكارد ونفذ قوته.", /*#__PURE__*/React.createElement("br", null), "• ", /*#__PURE__*/React.createElement("b", {
      style: {
        color: '#065f46'
      }
    }, "العب تاني:"), " يمنحك دوراً إضافياً فوراً دون تمرير الدور.", /*#__PURE__*/React.createElement("br", null), "• ", /*#__PURE__*/React.createElement("b", {
      style: {
        color: '#065f46'
      }
    }, "الكداب:"), " يتيح لك الكذب بقول \"معيش\" عند سؤالك عن رقم."))), /*#__PURE__*/React.createElement("button", {
      onClick: () => setShowRulesModal(false),
      className: "btn-gold w-full py-2.5 rounded-xl text-xs font-black mt-2"
    }, "فهمت القواعد.. لنبدأ اللعب! 🚀"))), connectionStatus === 'disconnected' && /*#__PURE__*/React.createElement("div", {
      className: "fixed top-3 inset-x-3 z-[500] bg-[#7a1f1f] text-white rounded-2xl px-4 py-3 flex items-center justify-between shadow-2xl"
    }, /*#__PURE__*/React.createElement("span", {
      className: "font-black text-sm"
    }, "النت قطع.. بنحاول نرجعك لنفس الماتش"), /*#__PURE__*/React.createElement("button", {
      className: "bg-white text-[#7a1f1f] font-black px-3 py-1.5 rounded-xl",
      onClick: () => window.location.reload()
    }, "إعادة اتصال")), showTutorial && (() => {
      const tutorialPages = ["لعبة كاتش. لعبة كروت بتتلعب من أربع لثمان لاعبين، وكل لاعب بياخد خمس كروت في البداية. هدف اللعبة إنك تجمع أكبر عدد من اللمّات. واللمّة يعني أربع كروت من نفس الرقم.", "الأرقام من صفر لعشرة، وفي كارت كا، جمع منه أربعة تتحسب لمّة. وفي كارت تش، جمع منه أربعة وتتحسب برضه لمّة. ولو جمعت أربعة كا وأربعة تش تتحسب ثلاث لمّات.", "في دورك بتطلب رقم موجود في إيدك من لاعب انت بتختاره. لو معاه الرقم بيدهولك وتكمل طلب تاني. لو مش معاه هيقولك كاتش، وساعتها دورك بيخلص وتسحب كارت.", "لو سحبت نفس الرقم اللي طلبته تكمل لعب. ولو سحبت رقم وقفل معاك لمّة تقول جمعت لمّة وتكمل دورك.", "اللعبة فيها كمان نوعين من الأكشن كاردز. النوع الأول الأحمر وده بيتلعب في أي وقت. والنوع الثاني التركواز وده بيتلعب في دورك. والأكشن كاردز دي كروت بتساعدك أو بتخليك تعطّل بيها غيرك، زي إنك تكدب، تطلب رقم مش معاك، تبدل اليدين، أو توقف لاعب في نص دوره.", "وفي الآخر كل لاعب بيعد اللمّات اللي جمعها، وأكتر لاعب عنده لمّات هو الكسبان. بس خلي بالك: ما فيش كدب في اللعبة."];
      const isLast = tutorialPage >= tutorialPages.length - 1;
      return /*#__PURE__*/React.createElement("div", {
        className: "fixed inset-0 z-[490] bg-black/70 flex items-center justify-center p-4"
      }, /*#__PURE__*/React.createElement("div", {
        className: "bg-[#fff8e7] rounded-3xl border-4 border-[#c9a227] max-w-sm w-full p-5 text-center shadow-2xl"
      }, /*#__PURE__*/React.createElement("img", {
        src: "/catch_logo.png",
        alt: "كاتش",
        className: "w-40 mx-auto"
      }), /*#__PURE__*/React.createElement("p", {
        className: "text-right mt-3 text-[#3b1d12] font-bold text-lg leading-9 min-h-[180px]"
      }, tutorialPages[tutorialPage]), /*#__PURE__*/React.createElement("div", {
        className: "flex justify-center gap-2 mt-2"
      }, tutorialPages.map((_, i) => /*#__PURE__*/React.createElement("span", {
        key: i,
        className: `w-2.5 h-2.5 rounded-full ${i === tutorialPage ? 'bg-[#b91c1c]' : 'bg-[#d8c9a3]'}`
      }))), /*#__PURE__*/React.createElement("div", {
        className: "flex gap-3 mt-4"
      }, tutorialPage > 0 && /*#__PURE__*/React.createElement("button", {
        className: "flex-1 bg-white border-2 border-[#c9a227] text-[#3b1d12] font-black text-lg py-3 rounded-2xl",
        onClick: () => setTutorialPage(tutorialPage - 1)
      }, "السابق"), /*#__PURE__*/React.createElement("button", {
        className: "flex-1 bg-[#1d7a3a] text-white font-black text-lg py-3 rounded-2xl shadow-md",
        style: {
          color: '#ffffff',
          background: '#1d7a3a'
        },
        onClick: () => {
          if (isLast) {
            localStorage.setItem('catch_tutorial_seen', '1');
            setShowTutorial(false);
          } else setTutorialPage(tutorialPage + 1);
        }
      }, isLast ? 'فهمت، يلا نلعب' : 'التالي'))));
    })(), showAuthModal && /*#__PURE__*/React.createElement("div", {
      className: "fixed inset-0 z-[9999] bg-black/90 backdrop-blur-md flex items-center justify-center p-3 overflow-y-auto"
    }, /*#__PURE__*/React.createElement("div", {
      className: "catch-auth-panel rounded-[28px] p-4 w-full max-w-sm max-h-[94vh] overflow-y-auto text-right space-y-2.5 relative pt-2 my-auto"
    }, /*#__PURE__*/React.createElement("div", {
      className: "relative flex justify-center pointer-events-none z-10"
    }, /*#__PURE__*/React.createElement("img", {
      src: "/catch_logo.png",
      alt: "كاتش",
      className: "catch-main-logo"
    })), (isGuest || currentUser) && /*#__PURE__*/React.createElement("button", {
      onClick: () => setShowAuthModal(false),
      className: "absolute top-3 left-4 text-white/50 hover:text-white text-xl font-black transition z-20"
    }, "✕"), /*#__PURE__*/React.createElement("div", {
      className: "text-center pt-0.5"
    }, /*#__PURE__*/React.createElement("h3", {
      className: "text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-400 drop-shadow-[0_2px_8px_rgba(250,204,21,0.5)]"
    }, "لـعـبـة كـاتـش 🃏"), /*#__PURE__*/React.createElement("p", {
      className: "text-xs text-amber-200/90 font-bold mt-0.5"
    }, "ورقك في إيدك.. وعينك على اللِمّة! 😉")), /*#__PURE__*/React.createElement("div", {
      className: "flex bg-black/60 p-1 rounded-2xl border border-amber-500/30 text-xs font-black shadow-inner"
    }, /*#__PURE__*/React.createElement("button", {
      type: "button",
      onClick: () => {
        setAuthTab('login');
        setAuthError('');
      },
      className: `flex-1 py-2 rounded-xl transition ${authTab === 'login' ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-black shadow-md font-black' : 'text-amber-200/70 hover:text-white'}`
    }, "🔑 ", lang === 'en' ? 'My Account' : 'عندي حساب'), /*#__PURE__*/React.createElement("button", {
      type: "button",
      onClick: () => {
        setAuthTab('register');
        setAuthError('');
      },
      className: `flex-1 py-2 rounded-xl transition ${authTab === 'register' ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-black shadow-md font-black' : 'text-amber-200/70 hover:text-white'}`
    }, "🌟 ", lang === 'en' ? 'New Player' : 'لاعب جديد')), /*#__PURE__*/React.createElement("form", {
      onSubmit: handleAuthSubmit,
      className: "space-y-2.5"
    }, authError && /*#__PURE__*/React.createElement("div", {
      className: "text-xs px-3 py-2.5 rounded-xl font-black text-center border-2 shadow-sm",
      style: {
        background: '#fee2e2',
        borderColor: '#dc2626',
        color: '#991b1b'
      }
    }, "⚠️ ", authError), authTab === 'register' && /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
      className: "text-[11px] font-black text-amber-200 block mb-1"
    }, "🎭 اختر شخصيتك في اللعبة"), /*#__PURE__*/React.createElement("div", {
      className: "flex justify-between items-center bg-black/50 px-2 py-1.5 rounded-xl border border-white/10"
    }, ['😎', '🤠', '🥷', '🦁', '👑', '🃏', '🦊'].map(em => /*#__PURE__*/React.createElement("button", {
      key: em,
      type: "button",
      onClick: () => {
        setAvatar(em);
        localStorage.setItem('catch_avatar', em);
      },
      className: `text-2xl p-1 rounded-xl transition-all ${avatar === em ? 'bg-amber-400/30 scale-125 border border-amber-400 shadow-[0_0_10px_#facc15]' : 'opacity-60 hover:opacity-100'}`
    }, em)))), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
      className: "text-[11px] font-black text-amber-200 block mb-1"
    }, "👤 ", authTab === 'register' ? lang === 'en' ? 'Player Name' : 'اسم الشهرة (اللي هتلعب بيه)' : lang === 'en' ? 'Username' : 'اسم المستخدم'), /*#__PURE__*/React.createElement("input", {
      type: "text",
      required: true,
      maxLength: 16,
      value: authUsername,
      onChange: e => setAuthUsername(e.target.value),
      placeholder: lang === 'en' ? 'e.g. CatchKing' : 'اكتب اسمك هنا (مثلاً: حوت_الكروت)...',
      className: "w-full bg-black/70 border border-amber-500/40 rounded-xl px-3 py-2 text-white text-sm font-bold focus:border-yellow-400 focus:outline-none transition placeholder-white/30"
    })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
      className: "text-[11px] font-black text-amber-200 block mb-1"
    }, "🔒 ", lang === 'en' ? 'Password' : 'كلمة السر'), /*#__PURE__*/React.createElement("input", {
      type: "password",
      required: true,
      value: authPassword,
      onChange: e => setAuthPassword(e.target.value),
      placeholder: "••••••••",
      className: "w-full bg-black/70 border border-amber-500/40 rounded-xl px-3 py-2 text-white text-sm font-bold focus:border-yellow-400 focus:outline-none transition placeholder-white/30"
    })), /*#__PURE__*/React.createElement("button", {
      type: "submit",
      disabled: authLoading,
      className: "btn-gold w-full py-2.5 rounded-xl text-sm font-black shadow-lg disabled:opacity-50 flex items-center justify-center gap-2 mt-1"
    }, authLoading ? /*#__PURE__*/React.createElement("span", {
      className: "inline-block animate-spin"
    }, "⏳") : authTab === 'login' ? /*#__PURE__*/React.createElement("span", null, "ادخل والعب فوراً 🚀") : /*#__PURE__*/React.createElement("span", null, "سجل وابدأ اللعب 🃏"))), /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-3 my-1"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex-1 h-px bg-amber-500/25"
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-amber-300/70 text-[11px] font-bold"
    }, "أو جرّب الأول 👇"), /*#__PURE__*/React.createElement("div", {
      className: "flex-1 h-px bg-amber-500/25"
    })), /*#__PURE__*/React.createElement("button", {
      type: "button",
      onClick: handleGuestPlay,
      className: "w-full py-2.5 rounded-2xl text-xs font-black bg-emerald-700/40 hover:bg-emerald-600/60 text-emerald-200 border border-emerald-400/50 transition flex items-center justify-center gap-2 shadow-md hover:scale-[1.01] active:scale-95"
    }, /*#__PURE__*/React.createElement("span", null, "⚡"), /*#__PURE__*/React.createElement("span", null, lang === 'en' ? 'Quick Play as Guest' : 'دخول سريع كزائر (بدون كلمة سر)')), /*#__PURE__*/React.createElement("p", {
      className: "text-[10px] text-amber-200/60 text-center font-bold leading-tight"
    }, "💡 التسجيل بيحفظ لِمّاتك ورتبتك وكوينزاتك دايماً!"))), profilePlayer && (() => {
      const exp = profilePlayer.name === 'محمد1' ? 2401000 : profilePlayer.exp || parseInt(localStorage.getItem('catch_exp') || '0');
      const li = getLevelInfo(exp);
      const charId = getCharIdFromAvatar(profilePlayer.avatar);
      const accs = CHARACTER_ACCESSORIES[charId] || CHARACTER_ACCESSORIES['saeedi'];
      const sq = a => {
        const unlocked = a && li.level >= a.level;
        return /*#__PURE__*/React.createElement("div", {
          key: a ? a.name : Math.random(),
          className: `w-16 h-[4.5rem] rounded-xl py-1 border-2 flex flex-col items-center justify-center ${unlocked ? 'border-4 bg-black/80 animate-pulse' : 'border-white/15 bg-black/50 opacity-60'}`
        }, /*#__PURE__*/React.createElement("span", {
          className: "text-2xl leading-none drop-shadow-[0_0_8px_rgba(255,210,60,1)]"
        }, a ? unlocked ? a.icon : '🔒' : '➕'), /*#__PURE__*/React.createElement("span", {
          className: "text-[9px] font-black text-white mt-0.5 px-0.5 text-center leading-tight"
        }, a ? a.name : 'فاضي'), a && /*#__PURE__*/React.createElement("span", {
          className: "text-[7px] text-cyan-300 font-bold"
        }, a.level >= 20 ? 'Super' : a.level >= 10 ? 'Elite' : a.level >= 5 ? 'Unique' : 'Refined', " Lv", a.level));
      };
      return /*#__PURE__*/React.createElement("div", {
        className: "fixed inset-0 z-[9999] flex items-center justify-center p-3 bg-black/80",
        onClick: () => setProfilePlayer(null)
      }, /*#__PURE__*/React.createElement("div", {
        className: "w-full max-w-md rounded-[28px] p-4 text-center border-2 border-amber-400/70 shadow-[0_0_50px_rgba(255,190,40,.55)]",
        style: {
          background: 'radial-gradient(circle at 50% 30%,#4a1470,#16062e 65%,#0d0318)',
          color: '#fff'
        },
        onClick: e => e.stopPropagation()
      }, /*#__PURE__*/React.createElement("div", {
        className: "flex items-center justify-between"
      }, /*#__PURE__*/React.createElement("span", {
        className: "text-[10px] font-black bg-amber-400 text-black rounded-full px-2 py-0.5"
      }, "Lv ", li.level), /*#__PURE__*/React.createElement("p", {
        className: "text-lg font-black text-yellow-300"
      }, profilePlayer.name), /*#__PURE__*/React.createElement("button", {
        onClick: () => setProfilePlayer(null),
        className: "w-7 h-7 rounded-full bg-red-600 text-white font-black"
      }, "✕")), /*#__PURE__*/React.createElement("p", {
        className: "text-[11px] font-black text-cyan-300"
      }, li.title, " • ", exp, " EXP"), /*#__PURE__*/React.createElement("div", {
        className: "h-2 bg-white/10 rounded-full mt-1.5 overflow-hidden"
      }, /*#__PURE__*/React.createElement("div", {
        className: "h-full bg-gradient-to-l from-amber-400 to-yellow-200",
        style: {
          width: li.pct + '%'
        }
      })), /*#__PURE__*/React.createElement("div", {
        className: "flex items-stretch justify-center gap-2 mt-3"
      }, /*#__PURE__*/React.createElement("div", {
        className: "flex flex-col gap-2 justify-center"
      }, sq(accs[0]), sq(accs[1])), /*#__PURE__*/React.createElement("div", {
        className: "flex-1 max-w-[210px] rounded-3xl border-2 border-amber-300/60 overflow-hidden shadow-[0_0_30px_rgba(255,190,40,.45)] bg-black/40"
      }, renderAvatar(charId ? profilePlayer.avatar : './avatars/saeedi.png', 'w-full h-64 object-cover')), /*#__PURE__*/React.createElement("div", {
        className: "flex flex-col gap-2 justify-center"
      }, sq(accs[2]), sq(accs[3]))), /*#__PURE__*/React.createElement("div", {
        className: "grid grid-cols-4 gap-2 mt-3"
      }, [['🪙', 'العملات', coins], ['💎', 'الجواهر', gems], ['🏆', 'اللمّات', profilePlayer.sets || 0], ['⭐', 'EXP', exp]].map(x => /*#__PURE__*/React.createElement("div", {
        key: x[1],
        className: "rounded-xl border border-white/15 bg-black/45 py-1.5"
      }, /*#__PURE__*/React.createElement("div", {
        className: "text-base"
      }, x[0]), /*#__PURE__*/React.createElement("div", {
        className: "text-[9px] font-black text-amber-200"
      }, x[1]), /*#__PURE__*/React.createElement("div", {
        className: "text-[11px] font-black text-white"
      }, x[2])))), /*#__PURE__*/React.createElement("div", {
        className: "flex gap-2 mt-3"
      }, /*#__PURE__*/React.createElement("button", {
        onClick: () => {
          setProfilePlayer(null);
          setIsEditingProfile(true);
        },
        className: "flex-1 btn-gold py-2 rounded-xl text-xs font-black"
      }, "تعديل الشخصية"), /*#__PURE__*/React.createElement("button", {
        onClick: () => setProfilePlayer(null),
        className: "flex-1 py-2 rounded-xl text-xs font-black bg-white/10 text-white border border-white/20"
      }, "إغلاق"))));
    })(), renderErrorToast('bottom-14 left-4 right-4'), renderSessionTerminatedModal(), isMatchmaking && /*#__PURE__*/React.createElement(MatchmakingScreen, {
      matchmakingTime: matchmakingTime,
      matchmakingPlayers: matchmakingPlayers,
      onCancel: handleCancelMatchmaking,
      lang: lang
    }));
  }

  // --- LOBBY SCREEN ---
  if (roomState.status === 'lobby') {
    const shareUrl = `${getServerBaseUrl()}/?room=${roomState.code}`;
    return /*#__PURE__*/React.createElement("div", {
      className: "w-full h-[100dvh] max-w-[480px] mx-auto portrait-game-bg text-white font-cairo flex flex-col justify-between p-3 select-none overflow-y-auto shadow-2xl",
      style: {
        paddingTop: 'max(8px, env(safe-area-inset-top))',
        paddingBottom: 'max(8px, env(safe-area-inset-bottom))'
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-between pb-1 mb-1 border-b border-white/10"
    }, /*#__PURE__*/React.createElement("button", {
      onClick: requestLeaveRoom,
      className: "btn-ruby text-white px-2.5 py-1 rounded-xl text-xs font-black active:scale-95 transition"
    }, t('leaveTable')), /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-1.5"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-xs font-black text-amber-300"
    }, t('tableNumber'), " [", roomState.code, "]"), renderSignalBars(ping, connectionStatus)), /*#__PURE__*/React.createElement("button", {
      onClick: handleToggleVoiceChat,
      className: `px-2.5 py-1 rounded-xl text-xs font-bold border transition ${voiceChatActive ? 'bg-emerald-600 border-emerald-400 text-white animate-pulse' : 'bg-white/10 text-white border-white/20'}`
    }, voiceChatActive ? t('micOn') : t('liveMic'))), /*#__PURE__*/React.createElement("div", {
      className: "text-center my-1"
    }, /*#__PURE__*/React.createElement("p", {
      className: "text-amber-200 text-xs font-bold mb-1"
    }, t('inviteCode')), /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-center gap-2 mb-2"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-3xl font-black text-yellow-400 tracking-[0.25em] bg-black/70 px-6 py-2 rounded-2xl border-2 border-yellow-400/50 shadow-2xl"
    }, roomState.code), /*#__PURE__*/React.createElement("button", {
      onClick: async () => {
        try {
          await navigator.clipboard?.writeText(shareUrl);
          setErrorMsg(t('linkCopied'));
          setTimeout(() => setErrorMsg(''), 2000);
        } catch (e) {}
      },
      className: "p-2.5 bg-white/10 hover:bg-white/20 rounded-2xl text-xl transition border border-white/20",
      title: "Copy Link"
    }, "📋")), /*#__PURE__*/React.createElement("div", {
      className: "flex justify-center mb-1"
    }, /*#__PURE__*/React.createElement("button", {
      onClick: () => handleShareInvite(roomState.code),
      className: "btn-emerald flex items-center justify-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-black shadow hover:scale-105 active:scale-95 transition"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-sm"
    }, "💬"), /*#__PURE__*/React.createElement("span", null, t('shareViaApps'))))), /*#__PURE__*/React.createElement("div", {
      className: "w-full flex-1 my-2 overflow-y-auto px-1"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-between mb-1.5"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-amber-200 font-bold text-xs"
    }, "اللاعبين حول الطاولة (", roomState.players.length, "/", roomState.maxPlayers, ")"), roomState.players.length < roomState.minPlayers && /*#__PURE__*/React.createElement("span", {
      className: "text-yellow-400 text-[10px] font-bold"
    }, "باقي ", roomState.minPlayers - roomState.players.length, " لاعبين للبدء")), /*#__PURE__*/React.createElement("div", {
      className: "grid grid-cols-2 gap-2"
    }, roomState.players.map(p => /*#__PURE__*/React.createElement("div", {
      key: p.id,
      className: `flex flex-col items-center p-2.5 rounded-2xl border-2 transition ${p.id === socketRef.current?.id ? 'bg-yellow-500/15 border-yellow-400' : 'bg-black/50 border-purple-500/30'} ${speakingPlayers[p.id] ? 'speaking-pulse ring-4 ring-emerald-400' : ''}`
    }, /*#__PURE__*/React.createElement("div", {
      className: "relative"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-3xl mb-0.5 block"
    }, renderAvatar(p.avatar)), speakingPlayers[p.id] && /*#__PURE__*/React.createElement("span", {
      className: "absolute -top-1 -right-2 bg-emerald-500 text-white text-[8px] font-black px-1 rounded-full border border-white"
    }, "🎙️")), /*#__PURE__*/React.createElement("p", {
      className: "text-xs font-bold text-white truncate max-w-full text-center"
    }, p.name), /*#__PURE__*/React.createElement("div", {
      className: "flex gap-1 mt-0.5"
    }, p.isHost && /*#__PURE__*/React.createElement("span", {
      className: "text-[9px] bg-yellow-500/20 text-yellow-300 px-1.5 py-0.2 rounded-full font-bold"
    }, "مضيف 👑"), p.isBot && /*#__PURE__*/React.createElement("span", {
      className: "text-[9px] bg-blue-500/20 text-blue-300 px-1.5 py-0.2 rounded-full font-bold"
    }, "بوت 🤖"), p.id === socketRef.current?.id && /*#__PURE__*/React.createElement("span", {
      className: "text-[9px] bg-emerald-500/20 text-emerald-300 px-1.5 py-0.2 rounded-full font-bold"
    }, "أنت")))))), /*#__PURE__*/React.createElement("div", {
      className: "w-full space-y-2 mb-1"
    }, isHost ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
      className: "bg-black/60 border border-amber-500/30 rounded-2xl p-2.5 text-right space-y-1.5"
    }, /*#__PURE__*/React.createElement("p", {
      className: "text-xs font-black text-amber-300 flex items-center gap-1"
    }, /*#__PURE__*/React.createElement("span", null, "⚙️"), /*#__PURE__*/React.createElement("span", null, "قواعد الطاولة (للمضيف):")), /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-between gap-1 text-[11px]"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-amber-200/90 font-bold"
    }, "⏱️ سرعة الدور:"), /*#__PURE__*/React.createElement("div", {
      className: "flex gap-1"
    }, [{
      id: 'fast',
      label: '20ث ⚡'
    }, {
      id: 'normal',
      label: '45ث ⏱️'
    }, {
      id: 'relaxed',
      label: '60ث ☕'
    }].map(s => /*#__PURE__*/React.createElement("button", {
      key: s.id,
      onClick: () => socketRef.current.emit('update_room_settings', {
        turnSpeed: s.id
      }),
      className: `px-2 py-0.5 rounded-lg font-black border transition ${(roomState.turnSpeed || 'normal') === s.id ? 'bg-yellow-400 text-black border-yellow-200 shadow' : 'bg-black/50 text-white/80 border-white/10 hover:bg-white/10'}`
    }, s.label)))), /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-between gap-1 text-[11px] pt-1 border-t border-white/10"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-amber-200/90 font-bold"
    }, "🏆 شرط الفوز:"), /*#__PURE__*/React.createElement("div", {
      className: "flex gap-1"
    }, [{
      id: 'first_to_3',
      label: 'أول 3 لِمّات 🥇'
    }, {
      id: 'full_deck',
      label: 'كل الورق 🃏'
    }].map(w => /*#__PURE__*/React.createElement("button", {
      key: w.id,
      onClick: () => socketRef.current.emit('update_room_settings', {
        winTarget: w.id
      }),
      className: `px-2 py-0.5 rounded-lg font-black border transition ${(roomState.winTarget || 'first_to_3') === w.id ? 'bg-amber-500 text-black border-yellow-200 shadow' : 'bg-black/50 text-white/80 border-white/10 hover:bg-white/10'}`
    }, w.label))))), /*#__PURE__*/React.createElement("div", {
      className: "flex gap-2"
    }, /*#__PURE__*/React.createElement("button", {
      onClick: () => socketRef.current.emit('add_bot'),
      disabled: roomState.players.length >= roomState.maxPlayers,
      className: "flex-1 bg-blue-600 hover:bg-blue-500 text-white py-2 rounded-xl font-bold text-xs border-b-2 border-blue-800 transition shadow disabled:opacity-50"
    }, lang === 'en' ? '🤖 Add Bot' : '🤖 إضافة بوت'), /*#__PURE__*/React.createElement("button", {
      onClick: () => socketRef.current.emit('remove_bot'),
      className: "flex-1 bg-gray-700 hover:bg-gray-600 text-white py-2 rounded-xl font-bold text-xs border-b-2 border-gray-900 transition shadow"
    }, lang === 'en' ? '🗑️ Remove Bot' : '🗑️ إزالة بوت')), /*#__PURE__*/React.createElement("button", {
      onClick: () => socketRef.current.emit('start_game'),
      disabled: roomState.players.length < roomState.minPlayers,
      className: `btn-3d-green w-full py-3.5 rounded-2xl text-lg font-black transition ${roomState.players.length < roomState.minPlayers ? 'opacity-50 cursor-not-allowed' : 'hover:scale-[1.02]'}`
    }, lang === 'en' ? '🚀 Start Game Now!' : '🚀 ابدأ اللعبة الآن!')) : /*#__PURE__*/React.createElement("div", {
      className: "text-center text-amber-200 text-xs font-bold bg-black/50 py-3 rounded-2xl border border-amber-500/20 animate-pulse"
    }, lang === 'en' ? '⏳ Waiting for host to start the game...' : '⏳ في انتظار المضيف لبدء اللعبة...')), profilePlayer && (() => {
      const exp = profilePlayer.name === 'محمد1' ? 2401000 : profilePlayer.exp || parseInt(localStorage.getItem('catch_exp') || '0');
      const li = getLevelInfo(exp);
      const charId = getCharIdFromAvatar(profilePlayer.avatar);
      const accs = CHARACTER_ACCESSORIES[charId] || CHARACTER_ACCESSORIES['saeedi'];
      const sq = a => {
        const unlocked = a && li.level >= a.level;
        return /*#__PURE__*/React.createElement("div", {
          key: a ? a.name : Math.random(),
          className: `w-16 h-[4.5rem] rounded-xl py-1 border-2 flex flex-col items-center justify-center ${unlocked ? 'border-4 bg-black/80 animate-pulse' : 'border-white/15 bg-black/50 opacity-60'}`
        }, /*#__PURE__*/React.createElement("span", {
          className: "text-2xl leading-none drop-shadow-[0_0_8px_rgba(255,210,60,1)]"
        }, a ? unlocked ? a.icon : '🔒' : '➕'), /*#__PURE__*/React.createElement("span", {
          className: "text-[9px] font-black text-white mt-0.5 px-0.5 text-center leading-tight"
        }, a ? a.name : 'فاضي'), a && /*#__PURE__*/React.createElement("span", {
          className: "text-[7px] text-cyan-300 font-bold"
        }, a.level >= 20 ? 'Super' : a.level >= 10 ? 'Elite' : a.level >= 5 ? 'Unique' : 'Refined', " Lv", a.level));
      };
      return /*#__PURE__*/React.createElement("div", {
        className: "fixed inset-0 z-[9999] flex items-center justify-center p-3 bg-black/80",
        onClick: () => setProfilePlayer(null)
      }, /*#__PURE__*/React.createElement("div", {
        className: "w-full max-w-md rounded-[28px] p-4 text-center border-2 border-amber-400/70 shadow-[0_0_50px_rgba(255,190,40,.55)]",
        style: {
          background: 'radial-gradient(circle at 50% 30%,#4a1470,#16062e 65%,#0d0318)',
          color: '#fff'
        },
        onClick: e => e.stopPropagation()
      }, /*#__PURE__*/React.createElement("div", {
        className: "flex items-center justify-between"
      }, /*#__PURE__*/React.createElement("span", {
        className: "text-[10px] font-black bg-amber-400 text-black rounded-full px-2 py-0.5"
      }, "Lv ", li.level), /*#__PURE__*/React.createElement("p", {
        className: "text-lg font-black text-yellow-300"
      }, profilePlayer.name), /*#__PURE__*/React.createElement("button", {
        onClick: () => setProfilePlayer(null),
        className: "w-7 h-7 rounded-full bg-red-600 text-white font-black"
      }, "✕")), /*#__PURE__*/React.createElement("p", {
        className: "text-[11px] font-black text-cyan-300"
      }, li.title, " • ", exp, " EXP"), /*#__PURE__*/React.createElement("div", {
        className: "h-2 bg-white/10 rounded-full mt-1.5 overflow-hidden"
      }, /*#__PURE__*/React.createElement("div", {
        className: "h-full bg-gradient-to-l from-amber-400 to-yellow-200",
        style: {
          width: li.pct + '%'
        }
      })), /*#__PURE__*/React.createElement("div", {
        className: "flex items-stretch justify-center gap-2 mt-3"
      }, /*#__PURE__*/React.createElement("div", {
        className: "flex flex-col gap-2 justify-center"
      }, sq(accs[0]), sq(accs[1])), /*#__PURE__*/React.createElement("div", {
        className: "flex-1 max-w-[210px] rounded-3xl border-2 border-amber-300/60 overflow-hidden shadow-[0_0_30px_rgba(255,190,40,.45)] bg-black/40"
      }, renderAvatar(charId ? profilePlayer.avatar : './avatars/saeedi.png', 'w-full h-64 object-cover')), /*#__PURE__*/React.createElement("div", {
        className: "flex flex-col gap-2 justify-center"
      }, sq(accs[2]), sq(accs[3]))), /*#__PURE__*/React.createElement("div", {
        className: "grid grid-cols-4 gap-2 mt-3"
      }, [['🪙', 'العملات', coins], ['💎', 'الجواهر', gems], ['🏆', 'اللمّات', profilePlayer.sets || 0], ['⭐', 'EXP', exp]].map(x => /*#__PURE__*/React.createElement("div", {
        key: x[1],
        className: "rounded-xl border border-white/15 bg-black/45 py-1.5"
      }, /*#__PURE__*/React.createElement("div", {
        className: "text-base"
      }, x[0]), /*#__PURE__*/React.createElement("div", {
        className: "text-[9px] font-black text-amber-200"
      }, x[1]), /*#__PURE__*/React.createElement("div", {
        className: "text-[11px] font-black text-white"
      }, x[2])))), /*#__PURE__*/React.createElement("div", {
        className: "flex gap-2 mt-3"
      }, /*#__PURE__*/React.createElement("button", {
        onClick: () => {
          setProfilePlayer(null);
          setIsEditingProfile(true);
        },
        className: "flex-1 btn-gold py-2 rounded-xl text-xs font-black"
      }, "تعديل الشخصية"), /*#__PURE__*/React.createElement("button", {
        onClick: () => setProfilePlayer(null),
        className: "flex-1 py-2 rounded-xl text-xs font-black bg-white/10 text-white border border-white/20"
      }, "إغلاق"))));
    })(), renderErrorToast('bottom-6 left-4 right-4'), renderSessionTerminatedModal(), isMatchmaking && /*#__PURE__*/React.createElement(MatchmakingScreen, {
      matchmakingTime: matchmakingTime,
      matchmakingPlayers: matchmakingPlayers,
      matchmakingTotal: matchmakingTotal,
      onCancel: handleCancelMatchmaking,
      lang: lang
    }), /*#__PURE__*/React.createElement(ExitConfirmModal, {
      isOpen: showExitConfirmModal,
      onClose: () => setShowExitConfirmModal(false),
      onConfirm: handleLeaveRoom,
      isPlaying: false,
      lang: lang
    }));
  }

  // --- GAME SCREEN (World-Class Casino / Mobile Seating) ---
  const opponents = roomState.players.filter(p => p.id !== socketRef.current?.id);
  const isAnyTimeSelected = selectedCard && ANY_TIME_CARDS.includes(selectedCard.type);
  const selectedHasNaturalSet = selectedCard?.type === 'number' && (me?.hand?.filter(c => c.type === 'number' && c.value === selectedCard.value).length || 0) >= 4;
  const isTargetableMode = selectedCard && !selectedHasNaturalSet && (isMyTurn && selectedCard.type === 'number' || isMyTurn && ['special', 'sayad', 'bos_bosa', 'badl_edain'].includes(selectedCard.type) || ['msh_shaifak', 'kefaya_3leik', 'hat_enta'].includes(selectedCard.type));

  // Touch & Mouse Drag Handlers for Mobile (Phase 2)
  const handleCardDragStart = (e, card) => {
    const isNum = card.type === 'number';
    const cardHasNatSet = isNum && (me?.hand?.filter(c => c.type === 'number' && c.value === card.value).length || 0) >= 4;
    const canPlay = isMyTurn || ANY_TIME_CARDS.includes(card.type) || cardHasNatSet;
    if (!canPlay) return;
    const touch = e.touches ? e.touches[0] : e;
    setDraggingCard(card);
    setDragPos({
      x: touch.clientX,
      y: touch.clientY
    });
  };
  const handleDragMove = e => {
    if (!draggingCard) return;
    const touch = e.touches ? e.touches[0] : e;
    setDragPos({
      x: touch.clientX,
      y: touch.clientY
    });
  };
  const handleDragEnd = e => {
    if (!draggingCard) return;
    const touch = e.changedTouches ? e.changedTouches[0] : e;
    const el = document.elementFromPoint(touch.clientX, touch.clientY);
    const seatEl = el ? el.closest('[data-opponent-idx]') : null;
    if (seatEl) {
      const oppIdx = parseInt(seatEl.getAttribute('data-opponent-idx'), 10);
      if (!isNaN(oppIdx)) {
        setSelectedCard(draggingCard);
        handleOpponentSeatClick(oppIdx);
      }
    } else {
      const centerEl = el ? el.closest('[data-center-drop-zone]') : null;
      if (centerEl) {
        handleCardClick(draggingCard);
      }
    }
    setDraggingCard(null);
  };

  // Mobile Portrait Seating Distribution (Plan Images 1, 7, 9)
  const renderOpponentSeat = p => {
    if (!p) return /*#__PURE__*/React.createElement("div", {
      className: "w-14 h-16 opacity-0 pointer-events-none"
    });
    const pRealIdx = roomState.players.findIndex(x => x.id === p.id);
    const isTurn = roomState.currentIdx === pRealIdx;
    const isTargetable = isTargetableMode && !p.immune;
    const bubble = speechBubbles[p.id];
    const timerPct = isTurn ? Math.max(0, turnTimer / (turnTimerTotal || 30)) : 0;
    const circumference = 2 * Math.PI * 24;
    return /*#__PURE__*/React.createElement("div", {
      key: p.id,
      "data-opponent-idx": pRealIdx,
      onClick: () => isTargetable && handleOpponentSeatClick(pRealIdx),
      className: `seat-node flex flex-col items-center relative select-none cursor-pointer transition ${isTargetable ? 'target-active scale-105' : ''}`
    }, bubble && (() => {
      const isImg = bubble.emoji && (bubble.emoji.startsWith('./') || bubble.emoji.startsWith('/') || bubble.emoji.includes('.jpg') || bubble.emoji.includes('.png'));
      return /*#__PURE__*/React.createElement("div", {
        className: "absolute -top-20 left-1/2 -translate-x-1/2 z-[100] pointer-events-none"
      }, /*#__PURE__*/React.createElement("div", {
        className: "comic-meme-bubble p-1.5 rounded-2xl text-xs font-black whitespace-nowrap flex flex-col items-center"
      }, isImg ? /*#__PURE__*/React.createElement("img", {
        src: bubble.emoji,
        loading: "eager",
        decoding: "sync",
        className: "w-12 h-12 rounded-xl object-contain mb-1 border border-[#d3912b] bg-[#fff3d6]",
        alt: ""
      }) : bubble.emoji ? /*#__PURE__*/React.createElement("span", {
        className: "text-xl mb-0.5"
      }, bubble.emoji) : null, /*#__PURE__*/React.createElement("span", {
        className: "text-[10px] font-black px-1",
        style: {
          color: '#302326'
        }
      }, bubble.text)));
    })(), /*#__PURE__*/React.createElement("div", {
      className: "relative w-13 h-13 sm:w-15 sm:h-15 flex items-center justify-center"
    }, /*#__PURE__*/React.createElement("svg", {
      className: "absolute inset-0 w-full h-full transform -rotate-90 pointer-events-none",
      viewBox: "0 0 56 56"
    }, /*#__PURE__*/React.createElement("circle", {
      cx: "28",
      cy: "28",
      r: "24",
      fill: "none",
      stroke: "rgba(0,0,0,0.4)",
      strokeWidth: "3.5"
    }), isTurn && /*#__PURE__*/React.createElement("circle", {
      cx: "28",
      cy: "28",
      r: "24",
      fill: "none",
      stroke: turnTimer <= 10 ? '#ef4444' : '#facc15',
      strokeWidth: "3.5",
      strokeLinecap: "round",
      className: "timer-stroke",
      strokeDasharray: circumference,
      strokeDashoffset: circumference * (1 - timerPct)
    })), /*#__PURE__*/React.createElement("div", {
      onClick: e => {
        if (!isTargetable) {
          e.stopPropagation();
          soundFx.init();
          soundFx.play('snap');
          setProfilePlayer(p);
        }
      },
      className: `w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center text-xl sm:text-2xl neon-avatar-ring transition cursor-pointer ${isTurn ? 'is-turn' : ''} ${speakingPlayers[p.id] ? 'speaking-pulse ring-4 ring-emerald-400' : ''}`
    }, renderAvatar(p.avatar), speakingPlayers[p.id] && /*#__PURE__*/React.createElement("span", {
      className: "absolute -top-1.5 text-[8px] font-black px-1 rounded-full bg-emerald-500 text-white shadow-sm z-30"
    }, "🎙️"), !p.connected && /*#__PURE__*/React.createElement("span", {
      className: "absolute -bottom-1 text-[8px] font-black px-1 rounded-full bg-amber-600 text-white shadow-sm z-30"
    }, "انقطع"), p.immune && /*#__PURE__*/React.createElement("span", {
      className: "absolute -top-1 -right-1 text-xs drop-shadow"
    }, "🛡️"), p.skipNext && /*#__PURE__*/React.createElement("span", {
      className: "absolute -top-1 -left-1 text-xs drop-shadow"
    }, "🙈"), seatSplats[pRealIdx] && /*#__PURE__*/React.createElement("div", {
      className: "splat-impact absolute inset-0 flex items-center justify-center text-2xl drop-shadow-xl pointer-events-none z-40"
    }, seatSplats[pRealIdx] === 'tomato' ? '🍅' : seatSplats[pRealIdx] === 'tea' ? '☕' : seatSplats[pRealIdx] === 'slipper' ? '🩴' : seatSplats[pRealIdx] === 'rocket' ? '🚀' : '🌹')), false && throwableMenuTarget === pRealIdx &&
    /*#__PURE__*/
    /* throwables disabled temporarily */
    React.createElement("div", {
      className: "absolute top-full mt-1 right-0 bg-slate-900/95 max-w-[90vw] border-2 border-amber-400 rounded-full px-2 py-1 flex items-center gap-1.5 shadow-2xl z-50 animate-bounce",
      onClick: e => e.stopPropagation()
    }, [{
      type: 'tea',
      icon: '☕',
      name: 'شاي'
    }, {
      type: 'tomato',
      icon: '🍅',
      name: 'طماطم'
    }, {
      type: 'slipper',
      icon: '🩴',
      name: 'شبشب'
    }, {
      type: 'rocket',
      icon: '🚀',
      name: 'صاروخ'
    }, {
      type: 'rose',
      icon: '🌹',
      name: 'وردة'
    }].map(item => /*#__PURE__*/React.createElement("button", {
      key: item.type,
      onClick: e => {
        e.stopPropagation();
        socketRef.current?.emit('throw_item', {
          targetIdx: pRealIdx,
          itemType: item.type
        });
        setThrowableMenuTarget(null);
      },
      className: "hover:scale-125 transition-transform text-base sm:text-lg active:scale-95",
      title: item.name
    }, item.icon)), /*#__PURE__*/React.createElement("button", {
      onClick: () => setThrowableMenuTarget(null),
      className: "text-[10px] text-white/50 hover:text-white ml-0.5"
    }, "✕")), isTargetable && /*#__PURE__*/React.createElement("span", {
      className: "absolute -bottom-2 bg-emerald-500 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full border border-white shadow-lg animate-bounce z-30"
    }, "اطلب 🎯")), /*#__PURE__*/React.createElement("p", {
      onClick: e => {
        e.stopPropagation();
        setProfilePlayer(p);
      },
      className: `text-[10px] sm:text-xs font-black mt-0.5 max-w-[70px] truncate text-center cursor-pointer underline decoration-dotted ${isTurn ? 'text-yellow-300' : 'text-white/90'}`
    }, p.name), p.cardCount > 0 ? /*#__PURE__*/React.createElement("div", {
      className: "relative flex items-center justify-center my-0.5"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-center -space-x-2.5 sm:-space-x-3 px-1 py-0.5",
      style: {
        height: '26px'
      }
    }, Array.from({
      length: Math.min(p.cardCount, 5)
    }).map((_, cIdx, arr) => {
      const rot = (cIdx - (arr.length - 1) / 2) * 6;
      return /*#__PURE__*/React.createElement("div", {
        key: cIdx,
        style: {
          transform: `rotate(${rot}deg)`,
          zIndex: cIdx
        },
        className: "w-3.5 h-5 sm:w-4 sm:h-6 rounded-[2px] bg-[#1e0407] border border-amber-400/60 shadow-[0_2px_4px_rgba(0,0,0,0.8)] overflow-hidden shrink-0 transition-transform"
      }, /*#__PURE__*/React.createElement("img", {
        src: "/cards/card_back.png",
        className: "w-full h-full object-cover",
        alt: ""
      }));
    })), /*#__PURE__*/React.createElement("span", {
      className: "absolute -bottom-1 -right-1 bg-amber-400 text-black text-[9px] font-black px-1.5 py-0.2 rounded-full shadow-md border border-amber-900 z-10 leading-tight"
    }, p.cardCount)) : /*#__PURE__*/React.createElement("div", {
      className: "text-[9px] text-white/40 font-bold my-0.5"
    }, "معندوش ورق"), p.sets && p.sets.length > 0 && /*#__PURE__*/React.createElement("div", {
      className: "relative mt-0.5 flex items-center justify-center -space-x-1.5",
      title: `${p.sets.length} لِمّات مقفولة ومحمية`
    }, p.sets.map((_, sIdx) => /*#__PURE__*/React.createElement("div", {
      key: sIdx,
      style: {
        transform: `rotate(${(sIdx - (p.sets.length - 1) / 2) * 8}deg) translateY(${sIdx * -2}px)`
      },
      className: "w-4 h-6 rounded-sm bg-gradient-to-br from-amber-300 via-yellow-500 to-amber-700 border border-yellow-200 shadow-[0_2px_5px_rgba(0,0,0,0.6)] flex flex-col items-center justify-center shrink-0 transition-transform"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-[6px] leading-none drop-shadow"
    }, "🔒"), /*#__PURE__*/React.createElement("span", {
      className: "text-[5px] text-black font-black leading-none"
    }, "⭐"))), /*#__PURE__*/React.createElement("span", {
      className: "absolute -bottom-1 -right-2 bg-yellow-400 text-black text-[8px] font-black px-1 rounded-full shadow border border-amber-900 leading-tight"
    }, p.sets.length)));
  };
  let topOpp = null;
  let leftOpp = null;
  let rightOpp = null;
  let extraOpps = [];
  let lowerOpps = [];
  if (opponents.length === 1) {
    topOpp = opponents[0];
  } else if (opponents.length === 2) {
    leftOpp = opponents[0];
    rightOpp = opponents[1];
  } else if (opponents.length === 3) {
    leftOpp = opponents[0];
    topOpp = opponents[1];
    rightOpp = opponents[2];
  } else if (opponents.length > 3) {
    // Mockup seating: up to 3 across the top, one on each side, remaining two lower sides (8 players total)
    topOpp = opponents[0];
    extraOpps = opponents.slice(1, 3);
    leftOpp = opponents[3] || null;
    rightOpp = opponents[4] || null;
    lowerOpps = opponents.slice(5, 7);
  }
  const getAskerFlyTransform = askerId => {
    if (!askerId) return 'scale(0.3) opacity(0)';
    if (askerId === socketRef.current?.id) {
      return 'translate(0px, 260px) scale(0.35) rotate(12deg)';
    }
    if (leftOpp && askerId === leftOpp.id) {
      return 'translate(-155px, -140px) scale(0.35) rotate(-18deg)';
    }
    if (rightOpp && askerId === rightOpp.id) {
      return 'translate(155px, -140px) scale(0.35) rotate(18deg)';
    }
    if (topOpp && askerId === topOpp.id) {
      return 'translate(0px, -230px) scale(0.35) rotate(-4deg)';
    }
    return 'translate(-80px, -240px) scale(0.35) rotate(-10deg)';
  };
  return /*#__PURE__*/React.createElement("div", {
    className: `w-full h-[100dvh] max-w-[480px] mx-auto portrait-game-bg text-white font-cairo flex flex-col justify-between relative overflow-hidden select-none shadow-2xl ${screenShake ? 'screen-shake-anim' : ''}`,
    onMouseMove: handleDragMove,
    onMouseUp: handleDragEnd,
    onTouchMove: handleDragMove,
    onTouchEnd: handleDragEnd
  }, renderSessionTerminatedModal(), /*#__PURE__*/React.createElement("header", {
    className: "w-full shrink-0 flex items-center justify-between px-2.5 z-30",
    style: {
      height: '50px',
      paddingTop: 'max(6px,env(safe-area-inset-top))'
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "w-full bg-[#1e0407]/90 backdrop-blur-md border border-amber-500/40 rounded-2xl px-3 py-1 flex items-center justify-between shadow-lg"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-1.5"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: requestLeaveRoom,
    className: "text-amber-200/90 hover:text-white flex items-center gap-1.5 text-xs font-black transition px-2 py-1 rounded-xl bg-red-950/40 hover:bg-red-950/80 border border-red-500/30 active:scale-95 shadow-sm"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-red-400 font-bold"
  }, "✕"), /*#__PURE__*/React.createElement("span", null, "خروج")), renderSignalBars(ping, connectionStatus), /*#__PURE__*/React.createElement("span", {
    className: "hidden xs:inline-block text-[10px] font-black px-2 py-0.5 rounded-lg bg-amber-500/20 text-yellow-300 border border-amber-400/40 shadow-sm"
  }, roomState.tier === 'legend' ? '👑 روم VIP' : roomState.tier === 'pro' ? '🏆 روم المحترفين' : '🎯 روم البرونز')), /*#__PURE__*/React.createElement("div", {
    className: `flex flex-col items-center px-2.5 py-0.5 rounded-xl transition-all duration-300 ${turnTimer <= 10 ? 'bg-red-950/85 border border-red-500 shadow-[0_0_18px_rgba(239,68,68,0.9)] animate-pulse' : ''}`
  }, /*#__PURE__*/React.createElement("span", {
    className: `text-xs font-black leading-tight ${turnTimer <= 10 ? 'text-red-300' : 'text-amber-200'}`
  }, turnTimer <= 10 ? '⚠️ انتبه للوقت!' : isMyTurn ? '👉 دورك الآن!' : `دور: ${roomState.players[roomState.currentIdx]?.name || 'انتظار'}`), /*#__PURE__*/React.createElement("span", {
    className: `text-[10px] font-black leading-tight ${turnTimer <= 10 ? 'text-red-400' : 'text-yellow-400/90'}`
  }, "الوقت المتبقي: 00:", turnTimer < 10 ? '0' + turnTimer : turnTimer)), /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-1.5"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      if (selectedCard) {
        setInspectCard(selectedCard);
      } else if (!inspectCard) {
        setInspectCard(me?.hand?.[0] || {
          type: 'magnatees'
        });
      }
      setCardDetailModal(true);
    },
    title: selectedCard ? `معلومات وتفاصيل كارت: ${getCardTitle(selectedCard)}` : 'تفاصيل وقوة الكروت',
    className: `px-2 py-1 rounded-xl text-xs font-black transition border shadow flex items-center gap-1 ${selectedCard ? 'bg-amber-400 text-black border-yellow-200 animate-pulse shadow-[0_0_15px_rgba(250,204,21,0.85)]' : 'bg-amber-500/15 border-amber-400/40 text-yellow-300 hover:bg-amber-500/25'}`
  }, /*#__PURE__*/React.createElement("span", null, "ℹ️"), /*#__PURE__*/React.createElement("span", {
    className: "text-[10px] hidden sm:inline"
  }, "تفاصيل")), /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      const active = soundFx.toggleAmbientMusic(s => setIsMusicPlaying(s));
      setIsMusicPlaying(active);
    },
    className: `w-7 h-7 rounded-xl flex items-center justify-center text-xs transition border ${isMusicPlaying ? 'bg-amber-500/20 border-yellow-400 text-yellow-300' : 'bg-black/30 border-white/10 text-white/50'}`
  }, "🎵"), /*#__PURE__*/React.createElement("button", {
    onClick: handleToggleVoiceChat,
    className: `w-7 h-7 rounded-xl flex items-center justify-center text-xs transition border ${voiceChatActive ? voiceMuted ? 'bg-amber-600/30 border-amber-400 text-amber-300' : 'bg-emerald-600/30 border-emerald-400 text-emerald-300 animate-pulse' : 'bg-black/30 border-white/10 text-white/50'}`
  }, voiceChatActive ? voiceMuted ? '🔇' : '🎙️' : '🎙️'), /*#__PURE__*/React.createElement("button", {
    onClick: () => setShowBanterDrawer(!showBanterDrawer),
    className: "w-7 h-7 rounded-xl flex items-center justify-center text-xs border border-white/10 bg-black/30 text-white/70"
  }, "🗣️")))), /*#__PURE__*/React.createElement("main", {
    className: "flex-1 relative w-full flex flex-col items-center justify-center px-2 py-0.5 overflow-hidden"
  }, flyingThrowables.map(ft => /*#__PURE__*/React.createElement("div", {
    key: ft.id,
    className: "throwable-flying text-4xl",
    style: {
      '--startX': `${ft.fromIdx % 2 === 0 ? 25 : 75}vw`,
      '--startY': `${ft.fromIdx === 0 ? 78 : 32}vh`,
      '--endX': `${ft.targetIdx % 2 === 0 ? 28 : 72}vw`,
      '--endY': `${ft.targetIdx === 0 ? 78 : 32}vh`
    }
  }, ft.itemType === 'tea' ? '☕' : ft.itemType === 'tomato' ? '🍅' : ft.itemType === 'slipper' ? '🩴' : ft.itemType === 'rocket' ? '🚀' : '🌹')), /*#__PURE__*/React.createElement("div", {
    className: "relative w-full max-w-[420px] h-[98%] max-h-[560px] sm:max-h-[600px] rounded-[48px] sm:rounded-[56px] border-2 border-sky-400/30 shadow-[0_12px_40px_rgba(0,0,0,0.7),inset_0_0_60px_rgba(0,0,0,0.65)] flex flex-col justify-between items-center px-2.5 pb-2.5 pt-10 overflow-hidden",
    style: {
      background: 'radial-gradient(ellipse at 50% 45%, #1e293b 0%, #0f172a 60%, #070b14 100%)'
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "absolute inset-2.5 rounded-[40px] sm:rounded-[48px] border border-dashed border-sky-400/20 pointer-events-none"
  }), /*#__PURE__*/React.createElement("div", {
    className: "absolute inset-0 flex items-center justify-center pointer-events-none opacity-[0.05] select-none"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-8xl transform scale-110"
  }, "🦎")), activeTableMeme && /*#__PURE__*/React.createElement("div", {
    className: "absolute inset-x-2 top-1/2 -translate-y-1/2 z-[60] flex items-center justify-center pointer-events-none animate-comic-pop px-2"
  }, /*#__PURE__*/React.createElement("div", {
    className: "rounded-3xl p-3 shadow-2xl flex items-center gap-3 max-w-[340px] w-full border-2",
    style: {
      background: '#fffcf2',
      borderColor: '#be272d',
      boxShadow: '0 16px 40px rgba(90,45,20,0.4), 0 0 0 3px #d3912b'
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "relative shrink-0"
  }, activeTableMeme.stickerUrl && (activeTableMeme.stickerUrl.includes('.jpg') || activeTableMeme.stickerUrl.includes('.png')) ? /*#__PURE__*/React.createElement("img", {
    src: activeTableMeme.stickerUrl,
    loading: "eager",
    decoding: "sync",
    alt: "",
    className: "w-16 h-16 rounded-2xl object-contain bg-[#fff3d6] border-2 border-[#d3912b] shadow-md"
  }) : /*#__PURE__*/React.createElement("div", {
    className: "w-14 h-14 rounded-2xl flex items-center justify-center text-3xl border-2 border-[#d3912b]",
    style: {
      background: '#fff3d6'
    }
  }, activeTableMeme.stickerUrl || '😂'), /*#__PURE__*/React.createElement("span", {
    className: "absolute -bottom-1.5 -left-1.5 text-[9px] font-black px-1.5 py-0.5 rounded-full shadow",
    style: {
      background: '#be272d',
      color: '#fff'
    }
  }, "إفيه 🔥")), /*#__PURE__*/React.createElement("div", {
    className: "flex-1 min-w-0 text-right font-cairo"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between gap-1 pb-1 mb-1 border-b",
    style: {
      borderColor: '#e0c49b'
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-[10px] font-bold truncate",
    style: {
      color: '#6b4b3e'
    }
  }, activeTableMeme.playerName), /*#__PURE__*/React.createElement("span", {
    className: "text-[9px] font-black",
    style: {
      color: '#be272d'
    }
  }, "🎭 استيكر")), /*#__PURE__*/React.createElement("p", {
    className: "text-sm font-black leading-snug",
    style: {
      color: '#991b1b'
    }
  }, "« ", activeTableMeme.stickerText, " »"), activeTableMeme.actor && /*#__PURE__*/React.createElement("p", {
    className: "text-[10px] font-bold mt-0.5",
    style: {
      color: '#302326'
    }
  }, activeTableMeme.actor)))), /*#__PURE__*/React.createElement("div", {
    className: "w-full flex items-center justify-center gap-4 z-20 shrink-0 pt-0.5"
  }, renderOpponentSeat(topOpp), extraOpps.map(op => renderOpponentSeat(op))), /*#__PURE__*/React.createElement("div", {
    className: "w-full flex-1 flex items-center justify-between px-1.5 z-20 my-auto"
  }, /*#__PURE__*/React.createElement("div", {
    className: "w-16 flex justify-center"
  }, renderOpponentSeat(leftOpp)), /*#__PURE__*/React.createElement("div", {
    className: "flex-1 flex flex-col items-center justify-center gap-1.5 px-1"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-center gap-3 sm:gap-5"
  }, /*#__PURE__*/React.createElement("div", {
    className: `flex flex-col items-center cursor-pointer group transition ${roomState.isMyTurn ? 'hover:scale-105' : ''}`,
    onClick: () => {
      if (roomState.isMyTurn) {
        socketRef.current.emit('draw_card');
      }
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "relative"
  }, /*#__PURE__*/React.createElement("img", {
    src: "/cards/card_back.png",
    className: `w-13 h-19 sm:w-15 sm:h-22 rounded-xl deck-shadow border-2 transition ${roomState.isMyTurn ? 'border-yellow-400 shadow-[0_0_18px_rgba(250,204,21,0.8)] animate-bounce' : 'border-amber-400/50'}`,
    alt: ""
  }), /*#__PURE__*/React.createElement("span", {
    className: "absolute -bottom-1 -right-1 bg-gradient-to-r from-amber-600 to-yellow-600 text-white text-[9px] sm:text-[10px] font-black px-1.5 py-0.2 rounded-full border border-amber-200 shadow-md"
  }, roomState.deckCount)), /*#__PURE__*/React.createElement("span", {
    className: "text-[9px] font-bold text-amber-200/90 mt-0.5"
  }, roomState.isMyTurn ? '👇 اسحب' : 'السحب')), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-col items-center pointer-events-none"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-lg sm:text-xl text-yellow-400 animate-spin drop-shadow",
    style: {
      animationDuration: '6s'
    }
  }, roomState.direction === 1 ? '⟳' : '⟲'), /*#__PURE__*/React.createElement("span", {
    className: "text-[8px] text-amber-200/60 font-bold"
  }, roomState.direction === 1 ? 'مع الساعة' : 'عكس')), /*#__PURE__*/React.createElement("div", {
    className: `flex flex-col items-center relative transition-transform duration-200 cursor-pointer ${draggingCard ? 'scale-110 drop-target-active rounded-2xl p-0.5' : ''}`,
    "data-center-drop-zone": "true",
    onClick: () => {
      if (selectedCard && (isMyTurn || ANY_TIME_CARDS.includes(selectedCard.type) || selectedHasNaturalSet)) {
        handleCardClick(selectedCard);
      }
    }
  }, roomState.lastPlayedCard ? /*#__PURE__*/React.createElement("div", {
    className: "relative group"
  }, /*#__PURE__*/React.createElement("img", {
    src: getCardImage(roomState.lastPlayedCard),
    className: "w-13 h-19 sm:w-15 sm:h-22 rounded-xl border-2 border-yellow-400 shadow-[0_0_20px_rgba(250,204,21,0.7)] transform rotate-2 animate-card-slap",
    alt: ""
  }), /*#__PURE__*/React.createElement("div", {
    className: "card-sheen"
  })) : /*#__PURE__*/React.createElement("div", {
    className: "w-13 h-19 sm:w-15 sm:h-22 rounded-xl border-2 border-dashed border-amber-400/40 flex items-center justify-center bg-black/40 shadow-inner"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-amber-200/60 text-[9px] font-bold"
  }, "المكشوف")), /*#__PURE__*/React.createElement("span", {
    className: "text-[9px] font-bold text-amber-200/90 mt-0.5"
  }, draggingCard ? '🎯 ارمي هنا' : 'المكشوف')))), /*#__PURE__*/React.createElement("div", {
    className: "w-16 flex justify-center"
  }, renderOpponentSeat(rightOpp))), lowerOpps.length > 0 && /*#__PURE__*/React.createElement("div", {
    className: "w-full flex items-center justify-between px-8 z-20 shrink-0"
  }, lowerOpps.map(op => renderOpponentSeat(op))), /*#__PURE__*/React.createElement("div", {
    className: "w-full max-w-sm z-30 px-1 mb-0.5 transition-all"
  }, actionNotice ? /*#__PURE__*/React.createElement("div", {
    className: "catch-action-notice border-2 rounded-xl p-1.5 shadow-lg",
    style: {
      background: '#fff3d6',
      borderColor: '#be272d',
      color: '#302326'
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between pb-0.5 mb-0.5 border-b",
    style: {
      borderColor: '#e0c49b'
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-1"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-[10px] font-black",
    style: {
      color: '#991b1b'
    }
  }, "⚡ أكشن مباشر!")), /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-1 px-1.5 py-0.5 rounded-full border",
    style: {
      background: '#fffcf2',
      borderColor: '#d3912b'
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-xs"
  }, renderAvatar(actionNotice.actorAvatar || '👤', 'w-5 h-5 object-cover rounded-full')), /*#__PURE__*/React.createElement("span", {
    className: "text-[9px] font-black",
    style: {
      color: '#302326'
    }
  }, actionNotice.actorName))), /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2"
  }, /*#__PURE__*/React.createElement("img", {
    src: getCardImage(actionNotice.cardType ? {
      type: actionNotice.cardType,
      value: actionNotice.cardValue
    } : null),
    className: "w-8 h-12 rounded-lg border border-[#d3912b] shadow shrink-0 transform rotate-1",
    alt: ""
  }), /*#__PURE__*/React.createElement("div", {
    className: "flex-1 min-w-0 text-right"
  }, /*#__PURE__*/React.createElement("h4", {
    className: "text-xs font-black leading-tight",
    style: {
      color: '#991b1b'
    }
  }, actionNotice.title), /*#__PURE__*/React.createElement("p", {
    className: "text-[10px] font-bold mt-0.5 leading-tight truncate",
    style: {
      color: '#302326'
    }
  }, actionNotice.desc)))) :
  /*#__PURE__*/
  /* NORMAL LIVE EVENT / STATUS CONSOLE */
  React.createElement("div", {
    className: "bg-[#190306]/85 backdrop-blur-md border border-amber-500/30 rounded-xl p-1.5 shadow-md"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between pb-0.5 mb-0.5 border-b border-white/10"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-1"
  }, /*#__PURE__*/React.createElement("span", {
    className: "relative flex h-2 w-2"
  }, /*#__PURE__*/React.createElement("span", {
    className: "animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"
  }), /*#__PURE__*/React.createElement("span", {
    className: "relative inline-flex rounded-full h-2 w-2 bg-emerald-500"
  })), /*#__PURE__*/React.createElement("span", {
    className: "text-[10px] font-black text-amber-300"
  }, "⚡ الأحداث المباشرة")), /*#__PURE__*/React.createElement("button", {
    onClick: () => setShowLog(!showLog),
    className: "text-[9px] font-black text-amber-300 hover:text-white bg-amber-500/20 border border-amber-400/30 px-1.5 py-0.2 rounded-lg transition"
  }, "السجل (", roomState.logs?.length || 0, ") 📜")), /*#__PURE__*/React.createElement("div", {
    className: "space-y-0.5 overflow-hidden"
  }, (roomState.logs || []).slice(-1).map((log, i) => /*#__PURE__*/React.createElement("div", {
    key: i,
    className: "flex items-center gap-1 px-1.5 py-0.5 rounded-lg border leading-tight bg-gradient-to-r from-amber-950/80 to-[#220307]/80 border-amber-400/50 text-yellow-200 text-[10px] font-bold"
  }, /*#__PURE__*/React.createElement("span", {
    className: "shrink-0 text-xs"
  }, "🔥"), /*#__PURE__*/React.createElement("span", {
    className: "truncate flex-1 text-right"
  }, log)))))))), liarPrompt && /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-x-4 top-20 sm:top-24 sm:max-w-md sm:mx-auto z-[260] border-2 shadow-2xl rounded-3xl p-4 text-center font-cairo",
    style: {
      background: '#fff8e7',
      borderColor: '#be272d',
      color: '#302326'
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-4xl block mb-1"
  }, "🤥"), /*#__PURE__*/React.createElement("p", {
    className: "text-base font-black",
    style: {
      color: '#991b1b'
    }
  }, liarPrompt.askerName, " يطلب منك رقم [", liarPrompt.requestedNumber === 11 ? 'كا' : liarPrompt.requestedNumber === 12 ? 'تش' : liarPrompt.requestedNumber, "] وهو متوفر في يدك!"), /*#__PURE__*/React.createElement("p", {
    className: "text-xs font-bold mb-3 mt-1",
    style: {
      color: '#4b352a'
    }
  }, "لديك كارت « كداب »! يمكنك الإنكار لتوقعه في CATCH، أو تسليمه كارت واحد بأمان."), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-2 justify-center"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      socketRef.current.emit('liar_decision', {
        lie: true
      });
      setLiarPrompt(null);
    },
    className: "px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-black flex-1 shadow-lg",
    style: {
      background: '#be272d',
      color: '#ffffff'
    }
  }, "🤥 الإنكار واستخدام كداب"), /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      socketRef.current.emit('liar_decision', {
        lie: false
      });
      setLiarPrompt(null);
    },
    className: "px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-black flex-1 shadow-lg",
    style: {
      background: '#199152',
      color: '#ffffff'
    }
  }, "🤝 تسليم كارت واحد بأمان"))), hatEntaPrompt && /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-x-4 top-20 sm:top-24 sm:max-w-md sm:mx-auto z-[260] border-2 shadow-2xl rounded-3xl p-4 text-center font-cairo",
    style: {
      background: '#fff8e7',
      borderColor: '#be272d',
      color: '#302326'
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-4xl block mb-1"
  }, "🛑"), /*#__PURE__*/React.createElement("p", {
    className: "text-base font-black",
    style: {
      color: '#991b1b'
    }
  }, hatEntaPrompt.askerName, " يطلب منك رقم [", hatEntaPrompt.requestedNumber === 11 ? 'كا' : hatEntaPrompt.requestedNumber === 12 ? 'تش' : hatEntaPrompt.requestedNumber, "]!"), /*#__PURE__*/React.createElement("p", {
    className: "text-xs font-bold mb-3 mt-1",
    style: {
      color: '#4b352a'
    }
  }, "لديك كارت « هات انت »! يمكنك عكس الطلب والحصول على أوراقه ونقل الدور إليك!"), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-2 justify-center"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      soundFx.init();
      soundFx.play('impact');
      socketRef.current.emit('counter_with_hat_enta');
      setHatEntaPrompt(null);
    },
    className: "btn-ruby px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-black flex-1 shadow-lg border border-red-400"
  }, "⚡ اعكس الطلب (هات انت!)"), /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      socketRef.current.emit('ignore_hat_enta');
      setHatEntaPrompt(null);
    },
    className: "bg-white/10 hover:bg-white/20 text-white px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold flex-1 shadow-lg border border-white/10"
  }, "تجاهل الكارت"))), swapAnim && /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-0 pointer-events-none z-[180] flex items-center justify-center"
  }, /*#__PURE__*/React.createElement("div", {
    className: "bg-black/85 px-8 py-6 rounded-3xl border-3 border-yellow-400 text-center shadow-[0_0_50px_rgba(250,204,21,0.5)] animate-pulse"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-5xl block animate-spin mb-2",
    style: {
      animationDuration: '1.2s'
    }
  }, "🔄"), /*#__PURE__*/React.createElement("p", {
    className: "text-xl font-black text-yellow-400"
  }, "تبديل الأيدي! 🤝"), /*#__PURE__*/React.createElement("p", {
    className: "text-sm font-bold text-white mt-1"
  }, "تم تبديل أوراق ", swapAnim.p1Name, " مع ", swapAnim.p2Name, "!"))), jokerShowdownAnim && /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-0 pointer-events-none z-[260] flex items-center justify-center p-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: `px-7 py-6 rounded-3xl border-3 text-center shadow-2xl backdrop-blur-md animate-bounce max-w-sm ${jokerShowdownAnim.success ? 'bg-gradient-to-b from-emerald-950 via-black to-emerald-950 border-emerald-400 shadow-[0_0_60px_rgba(16,185,129,0.7)]' : jokerShowdownAnim.skipped ? 'bg-gradient-to-b from-gray-950 via-black to-gray-950 border-gray-400 shadow-[0_0_40px_rgba(255,255,255,0.3)]' : 'bg-gradient-to-b from-red-950 via-black to-red-950 border-red-500 shadow-[0_0_60px_rgba(239,68,68,0.7)]'}`
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-5xl block mb-2"
  }, jokerShowdownAnim.success ? '🎯' : jokerShowdownAnim.skipped ? '🏳️' : '❌'), /*#__PURE__*/React.createElement("p", {
    className: "text-xl font-black",
    style: {
      color: jokerShowdownAnim.success ? '#065f46' : jokerShowdownAnim.skipped ? '#7a4a12' : '#991b1b'
    }
  }, jokerShowdownAnim.success ? 'كشف الجوكر بنجاح!' : jokerShowdownAnim.skipped ? 'تم تخطي التخمين' : 'تخمين غير صحيح! عقوبة!'), /*#__PURE__*/React.createElement("p", {
    className: "text-xs font-bold mt-2 leading-relaxed",
    style: {
      color: '#302326'
    }
  }, jokerShowdownAnim.success ? `${jokerShowdownAnim.challengerName} كشف بطاقة ${jokerShowdownAnim.accusedName}! لِمّة الجوكر رقم [${jokerShowdownAnim.valLabel}] نُقلت للمخمن! 🔥` : jokerShowdownAnim.skipped ? `${jokerShowdownAnim.challengerName} فضّل عدم المخاطرة بلِمّة.` : `${jokerShowdownAnim.challengerName} اتهم ${jokerShowdownAnim.accusedName} بالخطأ! صاحب الجوكر الحقيقي هو ${jokerShowdownAnim.actualName || 'صاحب الجوكر'}! ${jokerShowdownAnim.penaltyGiven ? `خسر لِمّة كعقوبة ونُقلت لصاحب الجوكر ${jokerShowdownAnim.actualName || ''} مكافأة له على نجاح خدعته!` : ''}`))), roomState.jokerChallenge && (roomState.jokerChallenge.isChallengerMe ? /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-0 z-[250] bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "bg-gradient-to-b from-[#250836] via-[#140320] to-[#08010c] border-3 border-yellow-400 rounded-3xl p-5 w-full max-w-md shadow-[0_0_60px_rgba(250,204,21,0.7)] text-center font-cairo"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-4xl block mb-1"
  }, "🕵️ 🃏"), /*#__PURE__*/React.createElement("h3", {
    className: "text-lg font-black",
    style: {
      color: '#4c1d95'
    }
  }, "تحدي كشف الجوكر الأخير!"), /*#__PURE__*/React.createElement("p", {
    className: "text-xs font-bold mt-1",
    style: {
      color: '#302326'
    }
  }, "لديك البطاقة المتبقية رقم ", /*#__PURE__*/React.createElement("span", {
    className: "px-2 py-0.5 rounded-md font-black",
    style: {
      background: '#facc15',
      color: '#1e1b4b'
    }
  }, "[", roomState.jokerChallenge.orphanValue === 11 ? 'كا' : roomState.jokerChallenge.orphanValue === 12 ? 'تش' : roomState.jokerChallenge.orphanValue, "]"), "! تم إكمال اللِمّة سراً باستخدام الجوكر (3 كروت + جوكر)!"), /*#__PURE__*/React.createElement("div", {
    className: "border rounded-2xl p-2.5 my-3 text-right text-xs space-y-1",
    style: {
      background: '#fff3d6',
      borderColor: '#d3912b'
    }
  }, /*#__PURE__*/React.createElement("p", {
    className: "font-bold flex items-center gap-1",
    style: {
      color: '#065f46'
    }
  }, /*#__PURE__*/React.createElement("span", null, "🎯"), /*#__PURE__*/React.createElement("span", null, "إذا كان تخمينك صحيحاً: ستكشف الجوكر وتحصل على لِمّة الجوكر فوراً لحسابك!")), /*#__PURE__*/React.createElement("p", {
    className: "font-bold flex items-center gap-1",
    style: {
      color: '#991b1b'
    }
  }, /*#__PURE__*/React.createElement("span", null, "⚠️"), /*#__PURE__*/React.createElement("span", null, "إذا كان تخمينك خاطئاً: ستخسر لِمّة من رصيدك كعقوبة وتنتقل لصاحب الجوكر الحقيقي مكافأة له على نجاح خدعته!"))), /*#__PURE__*/React.createElement("p", {
    className: "text-xs font-black text-amber-200 mb-2 text-right"
  }, "👇 اختر اللاعب الذي تشك في استخدامه الجوكر:"), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto p-1 mb-3"
  }, roomState.jokerChallenge.possibleTargets.map(targetP => {
    const isSelected = selectedJokerTarget === targetP.id;
    return /*#__PURE__*/React.createElement("button", {
      key: targetP.id,
      onClick: () => setSelectedJokerTarget(targetP.id),
      className: `p-2 rounded-2xl flex flex-col items-center gap-1 transition shadow border relative ${isSelected ? 'bg-amber-500/30 border-amber-300 ring-2 ring-yellow-400 scale-105' : 'bg-black/50 border-white/10 hover:border-amber-400/50'}`
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-2xl"
    }, renderAvatar(targetP.avatar)), /*#__PURE__*/React.createElement("span", {
      className: "text-xs font-black text-white truncate max-w-full"
    }, targetP.name), /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] text-yellow-300"
    }, "⭐ ", targetP.setsCount, " لِمّات"));
  })), /*#__PURE__*/React.createElement("div", {
    className: "space-y-2"
  }, /*#__PURE__*/React.createElement("button", {
    disabled: !selectedJokerTarget,
    onClick: () => {
      if (!selectedJokerTarget) return;
      soundFx.init();
      soundFx.play('impact');
      socketRef.current.emit('submit_joker_guess', {
        targetPlayerId: selectedJokerTarget
      });
      setSelectedJokerTarget(null);
    },
    className: `w-full py-2.5 rounded-2xl text-xs sm:text-sm font-black transition flex items-center justify-center gap-1.5 shadow-lg ${selectedJokerTarget ? 'btn-gold cursor-pointer animate-pulse' : 'bg-white/10 text-white/40 cursor-not-allowed'}`
  }, /*#__PURE__*/React.createElement("span", null, "🕵️"), /*#__PURE__*/React.createElement("span", null, "تأكيد التخمين وكشف لِمّة الجوكر!")), /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      socketRef.current.emit('skip_joker_guess');
      setSelectedJokerTarget(null);
    },
    className: "w-full py-2 rounded-2xl text-xs font-black border-2 transition",
    style: {
      background: '#f3e5c8',
      borderColor: '#c9a227',
      color: '#302326'
    }
  }, "🏳️ تخطي التخمين (تجنب المخاطرة بلِمّة)")))) : /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-x-4 top-20 sm:top-24 sm:max-w-md sm:mx-auto z-[200] bg-gradient-to-r from-purple-950 via-indigo-950 to-purple-950 border-3 border-yellow-400 shadow-[0_10px_40px_rgba(0,0,0,0.9)] rounded-3xl p-4 text-center backdrop-blur-md animate-pulse font-cairo"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-3xl block mb-1"
  }, "🕵️ 🃏"), /*#__PURE__*/React.createElement("p", {
    className: "text-base font-black text-yellow-300"
  }, "مواجهة الجوكر الأخيرة قيد التخمين!"), /*#__PURE__*/React.createElement("p", {
    className: "text-xs text-amber-200/90 font-bold mt-1"
  }, roomState.jokerChallenge.challengerName, " لديه البطاقة المتبقية رقم [", roomState.jokerChallenge.orphanValue === 11 ? 'كا' : roomState.jokerChallenge.orphanValue === 12 ? 'تش' : roomState.jokerChallenge.orphanValue, "] ويقوم الآن بتخمين صاحب الجوكر!"))), /*#__PURE__*/React.createElement("footer", {
    className: "w-full shrink-0 z-40 flex flex-col relative rounded-t-2xl",
    style: {
      background: 'rgba(15, 23, 42, 0.95)',
      borderTop: '1px solid rgba(56, 189, 248, 0.25)',
      boxShadow: '0 -6px 25px rgba(0,0,0,0.7)',
      backdropFilter: 'blur(16px)',
      paddingBottom: 'max(8px,env(safe-area-inset-bottom))'
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between px-4 py-2 border-b",
    style: {
      borderColor: 'rgba(255,255,255,0.08)'
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-3"
  }, /*#__PURE__*/React.createElement("div", {
    className: "relative"
  }, (speechBubbles[socketRef.current?.id] || speechBubbles['me']) && (() => {
    const myBubble = speechBubbles[socketRef.current?.id] || speechBubbles['me'];
    const isImg = myBubble.emoji && (myBubble.emoji.startsWith('./') || myBubble.emoji.startsWith('/') || myBubble.emoji.includes('.jpg') || myBubble.emoji.includes('.png'));
    return /*#__PURE__*/React.createElement("div", {
      className: "absolute -top-24 right-0 z-[120] pointer-events-none"
    }, /*#__PURE__*/React.createElement("div", {
      className: "comic-meme-bubble p-1.5 rounded-2xl text-xs font-black whitespace-nowrap flex flex-col items-center"
    }, isImg ? /*#__PURE__*/React.createElement("img", {
      src: myBubble.emoji,
      loading: "eager",
      decoding: "sync",
      className: "w-12 h-12 rounded-xl object-contain mb-1 border border-[#d3912b] bg-[#fff3d6]",
      alt: ""
    }) : myBubble.emoji ? /*#__PURE__*/React.createElement("span", {
      className: "text-xl mb-0.5"
    }, myBubble.emoji) : null, /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] font-black px-1",
      style: {
        color: '#302326'
      }
    }, myBubble.text)));
  })(), /*#__PURE__*/React.createElement("span", {
    className: `text-3xl block leading-none p-1 rounded-xl border border-sky-400/30 bg-slate-800/80 shadow-sm ${speakingPlayers[socketRef.current?.id] ? 'speaking-pulse ring-2 ring-emerald-400' : ''}`
  }, renderAvatar(me.avatar)), speakingPlayers[socketRef.current?.id] && /*#__PURE__*/React.createElement("span", {
    className: "absolute -top-2 -right-1 text-[8px] font-black px-1 rounded-full bg-emerald-500 text-white shadow-sm"
  }, "🎙️")), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
    className: "text-sm font-black leading-tight text-white"
  }, me.name, " ", /*#__PURE__*/React.createElement("span", {
    className: "text-[10px] font-bold text-sky-400"
  }, "• أنت")), /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2 mt-0.5"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-xs font-bold px-2.5 py-0.5 rounded-full bg-purple-950/60 text-purple-200 border border-purple-500/30 shadow-sm"
  }, "🃏 ", me.hand.length), /*#__PURE__*/React.createElement("span", {
    className: "text-xs font-black px-2.5 py-0.5 rounded-full bg-amber-950/60 text-amber-300 border border-amber-500/30 shadow-sm"
  }, "⭐ ", me.score || me.sets.length), me.sets && me.sets.length > 0 && /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-1 overflow-x-auto max-w-[140px] sm:max-w-[200px]",
    title: "لِمّاتك المقفولة بأرقامها"
  }, me.sets.map((val, idx) => {
    const lbl = val === 11 ? 'كا' : val === 12 ? 'تش' : `${val}`;
    return /*#__PURE__*/React.createElement("div", {
      key: idx,
      className: "shrink-0 flex items-center gap-0.5 bg-gradient-to-br from-amber-400 via-yellow-500 to-amber-700 text-black font-black text-[9px] px-1.5 py-0.2 rounded-md border border-yellow-200 shadow"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-[7px]"
    }, "🔒"), /*#__PURE__*/React.createElement("span", null, lbl), /*#__PURE__*/React.createElement("span", {
      className: "text-[7px]"
    }, "⭐"));
  }))))), /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-1.5 shrink-0"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: handleStartVoiceCommand,
    className: `flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-black transition active:scale-95 shrink-0 ${isListening ? 'btn-neon-red' : 'btn-neon-gold'}`
  }, /*#__PURE__*/React.createElement("span", null, isListening ? '⏹️' : '🗣️'), /*#__PURE__*/React.createElement("span", {
    className: "text-xs"
  }, "🎤")), /*#__PURE__*/React.createElement("button", {
    onClick: () => setShowEmojiWheel(true),
    className: "px-2.5 py-1.5 rounded-xl text-xs font-black transition border flex items-center gap-1 active:scale-95 shadow-md shrink-0",
    style: {
      border: '1.5px solid rgba(52,211,153,0.5)',
      background: 'rgba(52,211,153,0.12)',
      color: '#34d399'
    },
    title: "عجلة الإيموجي والتفاعلات"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-sm"
  }, "😊"), /*#__PURE__*/React.createElement("span", {
    className: "text-[10px] font-bold"
  }, "تفاعل")))), showMemes && /*#__PURE__*/React.createElement("div", {
    className: "flex gap-2 px-4 py-2 overflow-x-auto bg-black/40 border-b border-white/10"
  }, MEME_STICKERS.map((s, i) => /*#__PURE__*/React.createElement("button", {
    key: i,
    onClick: () => {
      socketRef.current.emit('send_meme_sticker', {
        stickerUrl: s.emoji,
        stickerText: s.text
      });
      setShowMemes(false);
    },
    className: "shrink-0 bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-xl text-sm font-bold transition border border-white/10"
  }, s.emoji, " ", s.text))), isMyTurn && !me.hand.some(c => c.type === 'number') && /*#__PURE__*/React.createElement("div", {
    className: "w-full px-4 pt-2.5 flex justify-center relative z-[300]"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => socketRef.current.emit('draw_card'),
    className: "btn-gold px-6 py-2 rounded-2xl text-xs sm:text-sm font-black shadow-xl animate-bounce flex items-center gap-2 border-2 border-yellow-300"
  }, /*#__PURE__*/React.createElement("span", null, "📥"), /*#__PURE__*/React.createElement("span", null, "معندكش أي أرقام في إيدك! اضغط هنا للسحب وتمرير الدور"))), /*#__PURE__*/React.createElement("div", {
    className: "w-full max-w-[420px] mx-auto px-3 pt-1 flex items-center justify-between z-30"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-1.5 text-[11px] font-black text-amber-200/90"
  }, /*#__PURE__*/React.createElement("span", null)), /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: () => {
      soundFx.init();
      soundFx.play('card');
      setHandSorted(v => !v);
      showVoiceNotice(!handSorted ? '🗂️ تم ترتيب الكروت بالأرقام والأكشن!' : 'تم العودة للترتيب الأصلي');
    },
    className: `px-3 py-1 rounded-xl text-[11px] font-black transition flex items-center gap-1.5 active:scale-95 shadow-md border ${handSorted ? 'bg-gradient-to-r from-yellow-500 via-amber-400 to-yellow-500 text-black border-yellow-200 shadow-[0_0_12px_rgba(250,204,21,0.6)] animate-pulse' : 'bg-black/60 hover:bg-black/80 text-amber-300 border-amber-500/40 hover:border-amber-400'}`,
    title: "اضغط لترتيب الكروت تصاعدياً وتجميع المتشابهات"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-xs"
  }, "🔃"), /*#__PURE__*/React.createElement("span", null, handSorted ? '✓ مرتّب بالأرقام' : 'رتّب الورق'))), /*#__PURE__*/React.createElement("div", {
    className: "w-full px-1 pt-1 pb-1 flex justify-center overflow-visible"
  }, /*#__PURE__*/React.createElement("div", {
    className: "hand-fan-container",
    style: {
      height: '148px',
      maxWidth: '420px',
      margin: '0 auto'
    }
  }, sortedHand.map((card, i) => {
    const total = sortedHand.length;
    const isSelected = selectedCard?.id === card.id;
    const isNumber = card.type === 'number';
    const isAnyTime = ANY_TIME_CARDS.includes(card.type);
    const matchingNumberCount = isNumber ? me?.hand?.filter(c => c.type === 'number' && c.value === card.value).length : 0;
    const hasNaturalSet = matchingNumberCount >= 4;
    const canPlay = isMyTurn || isAnyTime || hasNaturalSet;

    // Smart Adaptive Fan Spacing:
    // Container max spread is 330px so cards NEVER clip outside screen margins
    const maxSpan = 265;
    const naturalSpacing = 56;
    const spacing = total > 1 ? Math.min(naturalSpacing, maxSpan / (total - 1)) : 0;
    const totalSpan = (total - 1) * spacing;
    const startX = -totalSpan / 2;
    const xOffset = startX + i * spacing;

    // Arched rotation:
    const maxAngle = Math.min(18, total * 2.8);
    const angle = total > 1 ? (i - (total - 1) / 2) / ((total - 1) / 2) * maxAngle : 0;
    const normalizedPos = total > 1 ? (i - (total - 1) / 2) / ((total - 1) / 2) : 0;
    const arcY = Math.abs(normalizedPos) * (total > 4 ? 6 : 2);
    const fanStyle = {
      transform: isSelected ? `translateX(${xOffset}px) translateY(-54px) scale(1.22) rotate(0deg)` : `translateX(${xOffset}px) translateY(${arcY}px) rotate(${angle}deg)`,
      zIndex: isSelected ? 99 : i + 1,
      filter: isSelected ? 'drop-shadow(0 -18px 30px #facc15)' : hasNaturalSet ? 'drop-shadow(0 -6px 14px rgba(250,204,21,0.9))' : isAnyTime ? 'drop-shadow(0 -5px 12px rgba(239,68,68,0.75))' : 'drop-shadow(0 -4px 8px rgba(0,0,0,0.85))'
    };
    return /*#__PURE__*/React.createElement("div", {
      key: card.id,
      className: `hand-fan-card card-deal-anim ${!canPlay ? 'disabled opacity-45' : ''} ${isSelected ? 'selected-fan' : ''} ${isAnyTime && !isMyTurn ? 'anytime-fan' : ''}`,
      style: {
        ...fanStyle,
        animationDelay: `${i * 60}ms`
      },
      onClick: () => handleCardClick(card),
      onTouchStart: e => handleCardDragStart(e, card),
      onMouseDown: e => handleCardDragStart(e, card)
    }, /*#__PURE__*/React.createElement("div", {
      className: "card-wrapper relative"
    }, /*#__PURE__*/React.createElement("img", {
      src: getCardImage(card),
      className: "w-[74px] h-[106px] sm:w-[84px] sm:h-[120px] rounded-xl border-2 transition object-cover select-none",
      style: {
        borderColor: isSelected ? '#ffd700' : hasNaturalSet ? '#facc15' : isAnyTime ? '#ef4444' : 'rgba(212,175,55,0.45)',
        boxShadow: isSelected ? '0 0 25px rgba(255,215,0,0.95)' : hasNaturalSet ? '0 0 16px rgba(250,204,21,0.85)' : isAnyTime ? '0 0 12px rgba(239,68,68,0.6)' : '0 4px 10px rgba(0,0,0,0.8)'
      },
      alt: ""
    }), /*#__PURE__*/React.createElement("div", {
      className: "card-sheen"
    }), hasNaturalSet && /*#__PURE__*/React.createElement("div", {
      className: "absolute top-1 left-1 pointer-events-none z-30"
    }, /*#__PURE__*/React.createElement("span", {
      className: "bg-gradient-to-r from-amber-500 to-yellow-400 text-black font-black text-[9px] sm:text-[10px] px-1.5 py-0.2 rounded-md border border-yellow-100 shadow-lg flex items-center gap-0.5 animate-pulse"
    }, /*#__PURE__*/React.createElement("span", null, "⭐"), /*#__PURE__*/React.createElement("span", {
      className: "hidden xs:inline"
    }, "لِمّة"))), /*#__PURE__*/React.createElement("div", {
      className: "absolute top-1 right-1 pointer-events-none z-20"
    }, isNumber ? /*#__PURE__*/React.createElement("span", {
      className: "bg-black/90 text-yellow-300 font-black text-xs sm:text-sm px-1.5 py-0.2 rounded-md border border-yellow-400/80 shadow-md block leading-tight"
    }, card.value === 11 ? 'كا' : card.value === 12 ? 'تش' : card.value) : /*#__PURE__*/React.createElement("span", {
      className: "bg-[#2a040b]/95 text-white font-black text-[10px] sm:text-xs px-1 py-0.2 rounded-md border border-amber-400/80 shadow-md block leading-tight"
    }, ACTION_INFO[card.type]?.name.slice(-2) || '⚡'))), /*#__PURE__*/React.createElement("div", {
      className: "absolute -bottom-2.5 left-1/2 -translate-x-1/2 z-20"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] sm:text-xs font-black px-2 py-0.5 rounded-full border whitespace-nowrap shadow-lg block",
      style: {
        background: hasNaturalSet ? 'linear-gradient(135deg, #78350f, #451a03)' : isNumber ? card.value >= 11 ? '#451a03' : '#180407' : isAnyTime ? '#450a0a' : '#2e1065',
        color: hasNaturalSet ? '#fef08a' : isNumber ? card.value >= 11 ? '#fef08a' : '#fef3c7' : isAnyTime ? '#fca5a5' : '#e9d5ff',
        borderColor: hasNaturalSet ? '#eab308' : isNumber ? card.value >= 11 ? '#eab308' : 'rgba(212,175,55,0.4)' : isAnyTime ? '#ef4444' : '#a855f7'
      }
    }, hasNaturalSet ? `⭐ ${getCardTitle(card)}` : isAnyTime && !isMyTurn ? `⚡ ` : '', getCardTitle(card))));
  }))), selectedCard && (isMyTurn || ANY_TIME_CARDS.includes(selectedCard.type) || selectedHasNaturalSet) && /*#__PURE__*/React.createElement("div", {
    className: "absolute -top-16 left-3 right-3 sm:left-auto sm:right-auto sm:w-[480px] sm:left-1/2 sm:-translate-x-1/2 bg-gradient-to-r from-gray-900/95 via-black/95 to-gray-900/95 border-2 border-yellow-400 shadow-2xl rounded-2xl p-2.5 flex items-center justify-between z-50"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2 min-w-0"
  }, /*#__PURE__*/React.createElement("img", {
    src: getCardImage(selectedCard),
    className: "w-8 h-11 rounded border border-yellow-300 shrink-0",
    alt: ""
  }), /*#__PURE__*/React.createElement("div", {
    className: "truncate"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-1.5"
  }, /*#__PURE__*/React.createElement("p", {
    className: "text-xs sm:text-sm font-black text-yellow-300 leading-tight truncate"
  }, getCardTitle(selectedCard)), ANY_TIME_CARDS.includes(selectedCard.type) && /*#__PURE__*/React.createElement("span", {
    className: "text-[9px] bg-red-600 text-white font-black px-1.5 py-0.2 rounded-full shrink-0 animate-pulse"
  }, "⚡ في أي وقت"), selectedHasNaturalSet && /*#__PURE__*/React.createElement("span", {
    className: "text-[9px] bg-gradient-to-r from-amber-500 to-yellow-400 text-black font-black px-2 py-0.5 rounded-full shrink-0 shadow animate-bounce"
  }, "⭐ لِمّة جاهزة!"), /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      setInspectCard(selectedCard);
      setCardDetailModal(true);
    },
    className: "bg-amber-500/25 hover:bg-amber-500/40 border border-amber-400/50 text-yellow-300 text-[10px] font-black px-1.5 py-0.2 rounded-md transition flex items-center gap-0.5 shadow shrink-0"
  }, /*#__PURE__*/React.createElement("span", null, "ℹ️"), /*#__PURE__*/React.createElement("span", null, "تفاصيل"))), /*#__PURE__*/React.createElement("p", {
    className: "text-[10px] text-emerald-300 font-bold truncate"
  }, selectedHasNaturalSet ? '⭐ معاك 4 كروت كاملة! اضغط على زرار تنزيل اللِمّة!' : selectedCard.type === 'number' ? '👈 اضغط على أي لاعب فوق لطلبه!' : selectedCard.type === 'kdab' ? '🛡️ كارت رد فعل دفاعي! احتفظ بيه في إيدك، ولما حد يطلب منك رقم هتقدر تكدب عليه وتلبّسه CATCH!' : ['msh_shaifak', 'kefaya_3leik', 'hat_enta', 'sayad', 'bos_bosa', 'badl_edain'].includes(selectedCard.type) ? '👈 اضغط على اللاعب المستهدف فوق لتنفيذ الكارت عليه!' : ACTION_INFO[selectedCard.type]?.desc || ''))), ['special', 'hat_enta'].includes(selectedCard.type) && /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-1 overflow-x-auto max-w-[150px] px-1"
  }, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(num => /*#__PURE__*/React.createElement("button", {
    key: num,
    onClick: () => setCustomValue(num),
    className: `shrink-0 w-6 h-6 rounded-lg text-xs font-black transition ${customValue === num ? 'bg-yellow-400 text-black scale-110' : 'bg-purple-900 text-white hover:bg-purple-700'}`
  }, num === 11 ? 'كا' : num === 12 ? 'تش' : num))), /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-1.5 shrink-0"
  }, selectedHasNaturalSet && /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      soundFx.init();
      soundFx.play('celebration');
      socketRef.current.emit('claim_natural_set', {
        number: selectedCard.value
      });
      setSelectedCard(null);
    },
    className: "btn-gold px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-black shadow-2xl animate-pulse flex items-center gap-1.5 border-2 border-yellow-200"
  }, /*#__PURE__*/React.createElement("span", null, "⭐"), /*#__PURE__*/React.createElement("span", null, "نزل اللِمّة دلوقتي!")), selectedCard.type === 'magnatees' && /*#__PURE__*/React.createElement("button", {
    onClick: () => setMagnetModal(true),
    className: "btn-gold px-3.5 py-1.5 rounded-xl text-xs font-black shadow-lg animate-pulse"
  }, "🧲 اختر الرقم واسحب من الكل!"), selectedCard.type === 'special' && /*#__PURE__*/React.createElement("button", {
    onClick: () => setSpecialModal(true),
    className: "btn-gold px-3.5 py-1.5 rounded-xl text-xs font-black shadow-lg"
  }, customValue !== null ? `💎 رقم [${customValue === 11 ? 'كا' : customValue === 12 ? 'تش' : customValue}]` : '💎 اختر الرقم للطلب'), selectedCard.type === 'joker' && /*#__PURE__*/React.createElement("button", {
    onClick: () => setJokerModal(true),
    className: "btn-gold px-3.5 py-1.5 rounded-xl text-xs font-black shadow-lg animate-pulse"
  }, "🃏 قفل لِمّة بالجوكر (اختياري)"), selectedCard.type === 'herbaiya' && /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      setChameleonSelectedAction(null);
      setChameleonModal(true);
    },
    className: "btn-gold px-3.5 py-1.5 rounded-xl text-xs font-black shadow-lg animate-pulse"
  }, "🦎 قلد كارت من الأرض"), selectedCard.type === 'badl_edain' && /*#__PURE__*/React.createElement("button", {
    onClick: () => setSwapModal(true),
    className: "btn-gold px-3.5 py-1.5 rounded-xl text-xs font-black shadow-lg animate-pulse flex items-center gap-1"
  }, /*#__PURE__*/React.createElement("span", null, "🤝"), /*#__PURE__*/React.createElement("span", null, "خيارات التبديل")), ['el3ab_tani', 'od_le7afak', 'mana3a', 'lef_w_erga3'].includes(selectedCard.type) && /*#__PURE__*/React.createElement("button", {
    onClick: () => handlePlaySelfAction(selectedCard),
    className: "btn-gold px-3.5 py-1.5 rounded-xl text-xs font-black shadow-lg"
  }, "العب الكارت ⚡"), ['msh_shaifak', 'kefaya_3leik', 'hat_enta'].includes(selectedCard.type) && /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      const targetP = roomState.players.find((p, idx) => idx !== roomState.players.findIndex(meP => meP.id === socketRef.current?.id));
      if (targetP) {
        const tIdx = roomState.players.indexOf(targetP);
        handleOpponentSeatClick(tIdx);
      }
    },
    className: "btn-ruby px-3 py-1.5 rounded-xl text-xs font-black shadow-lg text-white"
  }, "العب فوراً ⚡"), /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      setSelectedCard(null);
      setCustomValue(null);
    },
    className: "bg-white/10 hover:bg-white/20 text-white px-2.5 py-1.5 rounded-xl text-xs font-bold transition"
  }, "✕")))), peekData && /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-0 z-[410] flex items-center justify-center p-4 bg-black/80"
  }, /*#__PURE__*/React.createElement("div", {
    className: "w-full max-w-md rounded-3xl p-5 text-center border-2 border-cyan-400/60 shadow-[0_0_40px_rgba(80,220,255,.5)]",
    style: {
      background: 'linear-gradient(160deg,#062a3a,#120424)'
    }
  }, /*#__PURE__*/React.createElement("p", {
    className: "text-lg font-black text-cyan-300"
  }, "👁️ بص بصة على أوراق ", peekData.targetName), /*#__PURE__*/React.createElement("p", {
    className: "text-[11px] text-white/70 font-bold mt-1"
  }, "اختار كارت واحد يتقلب ويظهرلك"), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap justify-center gap-2 mt-4"
  }, Array.from({
    length: peekData.handCount || 5
  }).map((_, i) => {
    const picked = peekPicked === i;
    const c = peekData.card || {};
    const label = c.type === 'number' ? `${c.value}` : ACTION_INFO[c.type]?.name || c.type;
    return /*#__PURE__*/React.createElement("button", {
      key: i,
      disabled: peekPicked !== null,
      onClick: () => setPeekPicked(i),
      className: `w-14 h-20 rounded-xl border-2 font-black transition ${picked ? 'bg-amber-300 text-black border-yellow-200 shadow-[0_0_18px_rgba(255,210,80,.9)] scale-110' : 'bg-[#1e0407] border-amber-400/60 text-amber-200 hover:scale-105'}`
    }, picked ? label : '🂠');
  })), /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      setPeekData(null);
      setPeekPicked(null);
    },
    className: "btn-gold w-full py-2 rounded-xl text-sm font-black mt-4"
  }, "تمام"))), profilePlayer && (() => {
    const exp = profilePlayer.name === 'محمد1' ? 2401000 : profilePlayer.exp || parseInt(localStorage.getItem('catch_exp') || '0');
    const li = getLevelInfo(exp);
    const charId = getCharIdFromAvatar(profilePlayer.avatar);
    const accs = CHARACTER_ACCESSORIES[charId] || CHARACTER_ACCESSORIES['saeedi'];
    const sq = a => {
      const unlocked = a && li.level >= a.level;
      return /*#__PURE__*/React.createElement("div", {
        key: a ? a.name : Math.random(),
        className: `w-16 h-[4.5rem] rounded-xl py-1 border-2 flex flex-col items-center justify-center ${unlocked ? 'border-4 bg-black/80 animate-pulse' : 'border-white/15 bg-black/50 opacity-60'}`
      }, /*#__PURE__*/React.createElement("span", {
        className: "text-2xl leading-none drop-shadow-[0_0_8px_rgba(255,210,60,1)]"
      }, a ? unlocked ? a.icon : '🔒' : '➕'), /*#__PURE__*/React.createElement("span", {
        className: "text-[9px] font-black text-white mt-0.5 px-0.5 text-center leading-tight"
      }, a ? a.name : 'فاضي'), a && /*#__PURE__*/React.createElement("span", {
        className: "text-[7px] text-cyan-300 font-bold"
      }, a.level >= 20 ? 'Super' : a.level >= 10 ? 'Elite' : a.level >= 5 ? 'Unique' : 'Refined', " Lv", a.level));
    };
    return /*#__PURE__*/React.createElement("div", {
      className: "fixed inset-0 z-[9999] flex items-center justify-center p-3 bg-black/80",
      onClick: () => setProfilePlayer(null)
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-full max-w-md rounded-[28px] p-4 text-center border-2 border-amber-400/70 shadow-[0_0_50px_rgba(255,190,40,.55)]",
      style: {
        background: 'radial-gradient(circle at 50% 30%,#4a1470,#16062e 65%,#0d0318)',
        color: '#fff'
      },
      onClick: e => e.stopPropagation()
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-between"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] font-black bg-amber-400 text-black rounded-full px-2 py-0.5"
    }, "Lv ", li.level), /*#__PURE__*/React.createElement("p", {
      className: "text-lg font-black text-yellow-300"
    }, profilePlayer.name), /*#__PURE__*/React.createElement("button", {
      onClick: () => setProfilePlayer(null),
      className: "w-7 h-7 rounded-full bg-red-600 text-white font-black"
    }, "✕")), /*#__PURE__*/React.createElement("p", {
      className: "text-[11px] font-black text-cyan-300"
    }, li.title, " • ", exp, " EXP"), /*#__PURE__*/React.createElement("div", {
      className: "h-2 bg-white/10 rounded-full mt-1.5 overflow-hidden"
    }, /*#__PURE__*/React.createElement("div", {
      className: "h-full bg-gradient-to-l from-amber-400 to-yellow-200",
      style: {
        width: li.pct + '%'
      }
    })), /*#__PURE__*/React.createElement("div", {
      className: "flex items-stretch justify-center gap-2 mt-3"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex flex-col gap-2 justify-center"
    }, sq(accs[0]), sq(accs[1])), /*#__PURE__*/React.createElement("div", {
      className: "flex-1 max-w-[210px] rounded-3xl border-2 border-amber-300/60 overflow-hidden shadow-[0_0_30px_rgba(255,190,40,.45)] bg-black/40"
    }, renderAvatar(charId ? profilePlayer.avatar : './avatars/saeedi.png', 'w-full h-64 object-cover')), /*#__PURE__*/React.createElement("div", {
      className: "flex flex-col gap-2 justify-center"
    }, sq(accs[2]), sq(accs[3]))), /*#__PURE__*/React.createElement("div", {
      className: "grid grid-cols-4 gap-2 mt-3"
    }, [['🪙', 'العملات', coins], ['💎', 'الجواهر', gems], ['🏆', 'اللمّات', profilePlayer.sets || 0], ['⭐', 'EXP', exp]].map(x => /*#__PURE__*/React.createElement("div", {
      key: x[1],
      className: "rounded-xl border border-white/15 bg-black/45 py-1.5"
    }, /*#__PURE__*/React.createElement("div", {
      className: "text-base"
    }, x[0]), /*#__PURE__*/React.createElement("div", {
      className: "text-[9px] font-black text-amber-200"
    }, x[1]), /*#__PURE__*/React.createElement("div", {
      className: "text-[11px] font-black text-white"
    }, x[2])))), /*#__PURE__*/React.createElement("div", {
      className: "flex gap-2 mt-3"
    }, /*#__PURE__*/React.createElement("button", {
      onClick: () => {
        setProfilePlayer(null);
        setIsEditingProfile(true);
      },
      className: "flex-1 btn-gold py-2 rounded-xl text-xs font-black"
    }, "تعديل الشخصية"), /*#__PURE__*/React.createElement("button", {
      onClick: () => setProfilePlayer(null),
      className: "flex-1 py-2 rounded-xl text-xs font-black bg-white/10 text-white border border-white/20"
    }, "إغلاق"))));
  })(), showLog && /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-y-0 left-0 w-80 max-w-[85vw] z-[250] bg-[#120424]/95 backdrop-blur-md border-r-2 border-amber-500/30 flex flex-col shadow-2xl"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between px-4 pt-12 pb-3 border-b border-white/10"
  }, /*#__PURE__*/React.createElement("h3", {
    className: "text-base font-bold text-amber-200"
  }, "📜 سجل أحداث الجولة"), /*#__PURE__*/React.createElement("button", {
    onClick: () => setShowLog(false),
    className: "w-9 h-9 rounded-full bg-red-600 text-white text-lg font-black flex items-center justify-center shrink-0"
  }, "✕")), /*#__PURE__*/React.createElement("div", {
    className: "flex-1 overflow-y-auto p-3 space-y-1.5"
  }, (roomState.logs || []).slice().reverse().map((log, i) => /*#__PURE__*/React.createElement("p", {
    key: i,
    className: "text-xs text-amber-100/90 font-semibold bg-white/5 rounded-xl px-3 py-2 leading-relaxed border border-white/5"
  }, log)))), askShowdown && /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-0 pointer-events-none z-[330] flex items-center justify-center p-3 select-none"
  }, /*#__PURE__*/React.createElement("div", {
    className: `absolute inset-0 bg-black/60 backdrop-blur-[2px] transition-opacity duration-300 ${askShowdown.stage === 'flying' ? 'opacity-0' : 'opacity-100'}`
  }), /*#__PURE__*/React.createElement("div", {
    className: `relative flex flex-col items-center transition-all duration-300 ${askShowdown.stage === 'flying' ? 'pointer-events-none' : 'duel-card-pop'}`,
    style: askShowdown.stage === 'flying' && askShowdown.success ? {
      transform: getAskerFlyTransform(askShowdown.askerId),
      opacity: 0,
      transition: 'transform 0.75s cubic-bezier(0.2, 0.85, 0.25, 1), opacity 0.75s ease'
    } : {}
  }, /*#__PURE__*/React.createElement("div", {
    className: `mb-3 flex items-center gap-2 border-2 ${askShowdown.stage === 'verdict' && askShowdown.success ? 'border-emerald-500 shadow-[0_0_25px_rgba(16,185,129,0.55)]' : askShowdown.stage === 'verdict' && !askShowdown.success ? 'border-red-600 shadow-[0_0_25px_rgba(220,38,38,0.55)]' : 'border-[#d3912b] shadow-[0_8px_24px_rgba(90,45,20,0.35)]'} rounded-2xl px-3.5 py-1.5`,
    style: {
      background: '#fffcf2',
      color: '#302326'
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-1.5"
  }, /*#__PURE__*/React.createElement("span", {
    className: "shrink-0"
  }, renderAvatar(askShowdown.askerAvatar || '👤')), /*#__PURE__*/React.createElement("span", {
    className: "text-xs sm:text-sm font-black max-w-[85px] truncate",
    style: {
      color: '#991b1b'
    }
  }, askShowdown.askerName)), /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-1 px-2 rounded-full py-0.5 border",
    style: {
      background: '#fff3d6',
      borderColor: '#d3912b'
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-[10px] font-black",
    style: {
      color: '#7a4a12'
    }
  }, "طلب كارت"), /*#__PURE__*/React.createElement("span", {
    className: "font-black animate-pulse",
    style: {
      color: '#be272d'
    }
  }, "👈")), /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-1.5"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-xs sm:text-sm font-black max-w-[85px] truncate",
    style: {
      color: '#302326'
    }
  }, askShowdown.targetName), /*#__PURE__*/React.createElement("span", {
    className: "shrink-0"
  }, renderAvatar(askShowdown.targetAvatar || '👤')))), /*#__PURE__*/React.createElement("div", {
    className: "relative"
  }, /*#__PURE__*/React.createElement("div", {
    className: `relative transition-all duration-300 ${askShowdown.stage === 'suspense' ? 'scale-105 animate-pulse' : ''}`
  }, /*#__PURE__*/React.createElement("img", {
    src: getCardImage({
      type: 'number',
      value: askShowdown.cardValue
    }),
    className: `w-28 h-40 sm:w-36 sm:h-52 rounded-2xl border-4 transition-all duration-300 object-cover ${askShowdown.stage === 'verdict' && askShowdown.success ? 'border-emerald-400 shadow-[0_0_40px_rgba(16,185,129,0.95)] ring-4 ring-emerald-300/60' : askShowdown.stage === 'verdict' && !askShowdown.success ? 'border-red-500 shadow-[0_0_40px_rgba(239,68,68,0.95)] grayscale-[0.2]' : 'border-yellow-400 shadow-[0_0_30px_rgba(250,204,21,0.85)]'}`,
    alt: ""
  }), /*#__PURE__*/React.createElement("div", {
    className: "absolute top-2 right-2 pointer-events-none"
  }, /*#__PURE__*/React.createElement("span", {
    className: "bg-black/95 text-yellow-300 font-black text-base sm:text-lg px-2.5 py-0.5 rounded-lg border-2 border-yellow-400 shadow-xl block leading-tight"
  }, askShowdown.cardValue === 11 ? 'كا' : askShowdown.cardValue === 12 ? 'تش' : askShowdown.cardValue)), askShowdown.stage === 'suspense' && /*#__PURE__*/React.createElement("div", {
    className: "absolute inset-0 flex flex-col items-center justify-center bg-black/50 rounded-2xl backdrop-blur-[1px]"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-4xl animate-bounce"
  }, "❓"), /*#__PURE__*/React.createElement("span", {
    className: "text-[11px] font-black text-yellow-300 mt-1 bg-black/85 px-2.5 py-0.5 rounded-full border border-yellow-400/60 shadow"
  }, "معاه ولا معندوش؟")), askShowdown.stage !== 'suspense' && askShowdown.success && /*#__PURE__*/React.createElement("div", {
    className: "absolute inset-0 flex flex-col items-center justify-center bg-emerald-950/35 rounded-2xl verdict-stamp-slam"
  }, /*#__PURE__*/React.createElement("div", {
    className: "w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-gradient-to-br from-emerald-400 to-green-600 border-4 border-white shadow-[0_0_40px_#10b981] flex flex-col items-center justify-center transform -rotate-12"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-4xl sm:text-5xl font-black text-white leading-none"
  }, "✔️"), /*#__PURE__*/React.createElement("span", {
    className: "text-[10px] font-black text-emerald-100 uppercase tracking-wider mt-0.5"
  }, "معاه!"))), askShowdown.stage !== 'suspense' && !askShowdown.success && /*#__PURE__*/React.createElement("div", {
    className: "absolute inset-0 flex flex-col items-center justify-center bg-red-950/45 rounded-2xl verdict-stamp-slam"
  }, /*#__PURE__*/React.createElement("div", {
    className: "w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-gradient-to-br from-red-500 to-red-700 border-4 border-white shadow-[0_0_40px_#ef4444] flex flex-col items-center justify-center transform rotate-12"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-4xl sm:text-5xl font-black text-white leading-none"
  }, "❌"), /*#__PURE__*/React.createElement("span", {
    className: "text-[10px] font-black text-red-100 uppercase tracking-wider mt-0.5"
  }, "CATCH!"))))), askShowdown.stage !== 'suspense' && /*#__PURE__*/React.createElement("div", {
    className: "mt-3.5 animate-bounce"
  }, askShowdown.success ? /*#__PURE__*/React.createElement("div", {
    className: "bg-gradient-to-r from-emerald-600 via-green-500 to-emerald-600 text-white font-black text-xs sm:text-sm px-4 py-2 rounded-2xl border-2 border-white shadow-[0_0_25px_rgba(16,185,129,0.9)] flex items-center gap-2"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-base"
  }, "👏"), /*#__PURE__*/React.createElement("span", null, "معاه الكارت! سلم ", askShowdown.count, " ", askShowdown.count === 1 ? 'كارت' : 'كروت', " لـ ", askShowdown.askerName, "!"), /*#__PURE__*/React.createElement("span", {
    className: "text-base animate-pulse"
  }, "🚀")) : /*#__PURE__*/React.createElement("div", {
    className: "bg-gradient-to-r from-red-700 via-red-600 to-red-700 text-white font-black text-xs sm:text-sm px-4 py-2 rounded-2xl border-2 border-white shadow-[0_0_25px_rgba(239,68,68,0.9)] flex items-center gap-2"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-base"
  }, "🚫"), /*#__PURE__*/React.createElement("span", null, "معندهوش! CATCH على ", askShowdown.askerName, "! غرامة سحب كارت 📥"))))), !askShowdown && catchStamp && /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-0 pointer-events-none z-[320] flex items-center justify-center p-3 sm:p-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "catch-stamp-anim bg-gradient-to-br from-red-600 via-amber-500 to-red-700 text-white font-black px-5 sm:px-8 py-4 sm:py-6 rounded-3xl border-4 border-yellow-300 shadow-[0_0_90px_rgba(239,68,68,0.95)] text-center max-w-[90vw] sm:max-w-md w-full"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-4xl sm:text-6xl block tracking-widest drop-shadow-[0_4px_10px_rgba(0,0,0,0.9)] animate-pulse"
  }, "💥 CATCH!"), catchStamp.askerName && catchStamp.targetName && /*#__PURE__*/React.createElement("p", {
    className: "text-xs sm:text-sm font-bold text-amber-100 mt-1"
  }, catchStamp.askerName, " 🔍 طلب من ", catchStamp.targetName), /*#__PURE__*/React.createElement("p", {
    className: "text-xs sm:text-base font-black text-black bg-yellow-300 px-3 sm:px-4 py-1.5 rounded-xl mt-2 inline-block shadow-lg border border-yellow-100"
  }, "طلع معندوش رقم [ ", (() => {
    const val = catchStamp.value ?? catchStamp.number;
    return val === 11 ? 'كا' : val === 12 ? 'تش' : val;
  })(), " ]! غرامة سحب كارت 📥"))), setExplosion && /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-0 pointer-events-none z-[310] flex items-center justify-center p-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "relative"
  }, [...Array(24)].map((_, i) => /*#__PURE__*/React.createElement("div", {
    key: i,
    className: "confetti-particle absolute w-3 h-3 rounded-sm",
    style: {
      backgroundColor: ['#facc15', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6', '#3b82f6', '#ec4899'][i % 7],
      '--cx': `${Math.cos(i * 15 * Math.PI / 180) * (140 + i % 6 * 35)}px`,
      '--cy': `${Math.sin(i * 15 * Math.PI / 180) * (140 + i % 6 * 35)}px`,
      '--crot': `${i * 60}deg`
    }
  })), /*#__PURE__*/React.createElement("div", {
    className: "set-burst-banner bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-600 text-black font-black px-8 py-5 rounded-3xl border-4 border-yellow-100 shadow-[0_0_80px_rgba(250,204,21,0.95)] text-center"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-4xl mb-1 flex items-center justify-center gap-1"
  }, renderAvatar(setExplosion.pAvatar || setExplosion.avatar || '⭐', 'w-10 h-10 object-cover rounded-full'), " ⭐"), /*#__PURE__*/React.createElement("h3", {
    className: "text-2xl sm:text-3xl font-black tracking-wider drop-shadow"
  }, "🎉 لِمّة جديدة مقفولة!"), /*#__PURE__*/React.createElement("p", {
    className: "text-sm sm:text-base font-black text-amber-950 mt-1"
  }, setExplosion.pName || setExplosion.playerName, " قفل لِمّة سرية جديدة بنجاح! ", setExplosion.isJoker ? '🃏 بالجوكر!' : '🔥!')))), flyingCards.map(fc => /*#__PURE__*/React.createElement("div", {
    key: fc.id,
    className: "card-flying-node fixed",
    style: {
      left: '50%',
      top: '50%',
      '--fx': `${fc.fx}px`,
      '--fy': `${fc.fy}px`,
      '--mx': `${(fc.fx + fc.tx) / 2}px`,
      '--my': `${Math.min(fc.fy, fc.ty) - 70}px`,
      '--tx': `${fc.tx}px`,
      '--ty': `${fc.ty}px`
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: getCardImage(fc.card),
    className: "w-14 h-20 rounded-xl border-2 border-yellow-300 shadow-2xl",
    alt: ""
  }))), showBanterDrawer && /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-x-3 bottom-44 sm:bottom-40 sm:max-w-lg sm:mx-auto z-[250] bg-[#0f172a]/95 border border-slate-700 rounded-3xl p-3.5 shadow-2xl backdrop-blur-md"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between pb-2 mb-2 border-b border-slate-700/60"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-1.5 text-xs font-black text-amber-300"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-base"
  }, "🗣️"), /*#__PURE__*/React.createElement("span", null, "تفاعلات ورسائل الطاولة:")), /*#__PURE__*/React.createElement("button", {
    onClick: () => setShowBanterDrawer(false),
    className: "text-white/60 hover:text-white text-xs font-bold px-2 py-0.5 rounded-lg bg-white/10"
  }, "✕")), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-2 gap-2 max-h-48 overflow-y-auto p-1"
  }, EGYPTIAN_BANTERS.map((b, idx) => /*#__PURE__*/React.createElement("button", {
    key: idx,
    onClick: () => {
      socketRef.current.emit('send_meme_sticker', {
        stickerUrl: b.emoji,
        stickerText: b.text
      });
      soundFx.init();
      soundFx.play(b.sound || 'banter');
      setShowBanterDrawer(false);
    },
    className: "bg-slate-800/90 hover:bg-slate-700/90 border border-slate-700 hover:border-amber-400 text-white hover:text-yellow-300 p-2 rounded-xl text-xs font-bold text-right flex items-center gap-2 transition active:scale-95"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-xl shrink-0"
  }, b.emoji), /*#__PURE__*/React.createElement("span", {
    className: "truncate"
  }, b.text))))), draggingCard && /*#__PURE__*/React.createElement("div", {
    className: "dragging-ghost",
    style: {
      left: `${dragPos.x}px`,
      top: `${dragPos.y}px`
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: getCardImage(draggingCard),
    className: "w-16 h-24 sm:w-20 sm:h-30 rounded-xl border-2 border-yellow-300 shadow-2xl",
    alt: ""
  })), roomState.status === 'gameover' && (() => {
    const sortedWinners = [...roomState.players].sort((a, b) => (b.score || b.sets.length) - (a.score || a.sets.length));
    const first = sortedWinners[0];
    const maxScore = Math.max(...roomState.players.map(p => p.score || p.sets?.length || 0));
    const topWinners = roomState.players.filter(p => (p.score || p.sets?.length || 0) === maxScore);
    const isTie = topWinners.length > 1;
    const winnerDisplay = isTie ? topWinners.map(w => w.name).join(' و ') : first?.name || '';
    return /*#__PURE__*/React.createElement("div", {
      className: "fixed inset-0 z-[9999] bg-black/90 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto"
    }, /*#__PURE__*/React.createElement("div", {
      className: "receipt-paper w-full max-w-sm max-h-[94vh] overflow-y-auto rounded-3xl p-4 shadow-2xl relative my-auto border-t-8 border-b-8 border-yellow-400 text-center font-cairo"
    }, /*#__PURE__*/React.createElement("div", {
      className: "border-b-2 border-dashed border-gray-300 pb-2.5 mb-2.5"
    }, /*#__PURE__*/React.createElement("div", {
      className: "font-mono text-[10px] tracking-widest text-gray-400 select-none mb-0.5"
    }, "||| | |||| || ||| || |||| | ||"), /*#__PURE__*/React.createElement("span", {
      className: "text-2xl block mb-0.5"
    }, "🧾"), /*#__PURE__*/React.createElement("h2", {
      className: "text-lg font-black text-gray-900 tracking-wide"
    }, "فاتورة الحساب - انتهت الجولة"), /*#__PURE__*/React.createElement("p", {
      className: "text-[11px] text-gray-500 font-bold mt-0.5"
    }, "لعبة كاتش الرسمية • طاولة #", roomState.code), first && /*#__PURE__*/React.createElement("div", {
      className: "text-sm font-black mt-2 py-1.5 px-2.5 rounded-xl border shadow-sm flex items-center justify-center gap-1.5 flex-wrap",
      style: {
        background: '#ecfdf5',
        borderColor: '#6ee7b7',
        color: '#065f46'
      }
    }, /*#__PURE__*/React.createElement("span", null, isTie ? `🤝 تعادل في الصدارة: ${winnerDisplay}` : `🏆 البطل المتوج: ${winnerDisplay}`), !isTie && renderAvatar(first.avatar)), roomState.winnerPrize && /*#__PURE__*/React.createElement("div", {
      className: "text-xs font-black text-amber-900 mt-2 bg-gradient-to-r from-yellow-200 via-amber-100 to-yellow-200 py-1.5 px-3 rounded-xl border border-yellow-400 shadow-sm flex items-center justify-between"
    }, /*#__PURE__*/React.createElement("span", {
      className: "flex items-center gap-1"
    }, /*#__PURE__*/React.createElement("span", null, "🏆"), /*#__PURE__*/React.createElement("span", null, "جائزة ", roomState.winnerPrize.tier === 'legend' ? 'روم VIP' : roomState.winnerPrize.tier === 'pro' ? 'روم المحترفين' : 'روم البرونز', ":")), /*#__PURE__*/React.createElement("span", {
      className: "text-emerald-700 font-black"
    }, "+", roomState.winnerPrize.coins, " ⭐ ", roomState.winnerPrize.gems > 0 ? `+${roomState.winnerPrize.gems} 💎` : ''))), /*#__PURE__*/React.createElement("div", {
      className: "space-y-1.5 mb-3"
    }, /*#__PURE__*/React.createElement("div", {
      className: "grid grid-cols-[1.6fr_0.6fr_0.7fr_0.8fr] text-[11px] font-black text-gray-500 border-b pb-1 px-1"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-right"
    }, "اللاعب"), /*#__PURE__*/React.createElement("span", null, "اللِمّات"), /*#__PURE__*/React.createElement("span", null, "المضاعف"), /*#__PURE__*/React.createElement("span", null, "المجموع")), sortedWinners.map((p, idx) => {
      const hasKaTch = p.sets?.includes(11) && p.sets?.includes(12);
      const isTop = (p.score || p.sets?.length || 0) === maxScore;
      return /*#__PURE__*/React.createElement("div", {
        key: p.id,
        className: `grid grid-cols-[1.6fr_0.6fr_0.7fr_0.8fr] items-center p-2 rounded-xl text-xs font-bold transition ${isTop ? 'bg-amber-100 border border-amber-300 text-gray-900 shadow-sm' : 'bg-gray-50 text-gray-700'}`
      }, /*#__PURE__*/React.createElement("div", {
        className: "flex items-center gap-1 text-right min-w-0"
      }, /*#__PURE__*/React.createElement("span", {
        className: "shrink-0"
      }, isTop ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : '👤'), /*#__PURE__*/React.createElement("span", {
        className: "truncate font-black",
        style: {
          color: '#302326'
        }
      }, p.name)), /*#__PURE__*/React.createElement("span", {
        className: "font-bold text-gray-700"
      }, p.sets?.length || 0), /*#__PURE__*/React.createElement("span", {
        className: `text-[10px] font-black px-1.5 py-0.5 rounded-md mx-auto ${hasKaTch ? 'bg-red-600 text-white animate-pulse' : 'bg-gray-200 text-gray-700'}`,
        style: hasKaTch ? {
          background: '#dc2626',
          color: '#fff'
        } : undefined
      }, hasKaTch ? '2X 🔥' : '1X'), /*#__PURE__*/React.createElement("span", {
        className: "font-black text-sm",
        style: {
          color: '#b45309'
        }
      }, "⭐ ", p.score || p.sets?.length || 0));
    })), roomState.jokerUsers && roomState.jokerUsers.length > 0 && /*#__PURE__*/React.createElement("div", {
      className: "catch-dark-box border-2 border-yellow-400 rounded-2xl p-2.5 mb-3 text-right text-xs shadow-md",
      style: {
        background: 'linear-gradient(135deg,#2e1065,#1e1b4b,#3b0764)',
        color: '#ffffff'
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-between font-black text-xs mb-1.5 pb-1 border-b border-purple-400/40",
      style: {
        color: '#fef08a'
      }
    }, /*#__PURE__*/React.createElement("span", {
      className: "flex items-center gap-1",
      style: {
        color: '#fef08a'
      }
    }, /*#__PURE__*/React.createElement("span", null, "🃏"), /*#__PURE__*/React.createElement("span", null, "كشف أسرار الجوكر المخفية!")), /*#__PURE__*/React.createElement("span", {
      className: "catch-pill-gold text-[10px] px-2 py-0.5 rounded-full font-black",
      style: {
        background: '#facc15',
        color: '#1e1b4b'
      }
    }, "خدع ومفاجآت")), /*#__PURE__*/React.createElement("div", {
      className: "space-y-1.5"
    }, roomState.jokerUsers.map((j, idx) => {
      const valLabel = j.value === 11 ? 'كا' : j.value === 12 ? 'تش' : `${j.value}`;
      return /*#__PURE__*/React.createElement("div", {
        key: idx,
        className: "flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-xl text-[11px] border border-white/15",
        style: {
          background: 'rgba(0,0,0,0.45)',
          color: '#ffffff'
        }
      }, /*#__PURE__*/React.createElement("span", {
        className: "font-black flex items-center gap-1 min-w-0 truncate",
        style: {
          color: '#fde68a'
        }
      }, /*#__PURE__*/React.createElement("span", {
        className: "shrink-0"
      }, renderAvatar(j.playerAvatar || '👤')), /*#__PURE__*/React.createElement("span", {
        className: "truncate"
      }, j.playerName)), /*#__PURE__*/React.createElement("div", {
        className: "flex items-center gap-1.5 shrink-0"
      }, /*#__PURE__*/React.createElement("span", {
        className: "font-bold",
        style: {
          color: '#f3e8ff'
        }
      }, "لِمّة ", /*#__PURE__*/React.createElement("span", {
        className: "catch-pill-val px-1.5 py-0.5 rounded font-black border",
        style: {
          background: '#4c1d95',
          color: '#fef08a',
          borderColor: 'rgba(250,204,21,0.6)'
        }
      }, "[", valLabel, "]")), j.busted ? /*#__PURE__*/React.createElement("span", {
        className: "catch-pill-red font-black text-[9px] px-2 py-0.5 rounded-full shadow border flex items-center gap-0.5",
        style: {
          background: '#dc2626',
          color: '#ffffff',
          borderColor: '#fca5a5'
        }
      }, /*#__PURE__*/React.createElement("span", null, "🎯"), /*#__PURE__*/React.createElement("span", null, "كشفه ", j.bustedBy, "!")) : /*#__PURE__*/React.createElement("span", {
        className: "catch-pill-green font-black text-[9px] px-2 py-0.5 rounded-full shadow border",
        style: {
          background: '#059669',
          color: '#ffffff',
          borderColor: '#6ee7b7'
        }
      }, "نجح بالخداع! 🎯")));
    }))), /*#__PURE__*/React.createElement("div", {
      className: "bg-amber-50 border border-amber-300 rounded-2xl p-2.5 mb-3 text-right text-xs"
    }, /*#__PURE__*/React.createElement("p", {
      className: "font-black text-amber-900 flex items-center gap-1"
    }, /*#__PURE__*/React.createElement("span", null, "💡"), /*#__PURE__*/React.createElement("span", null, "نصيحة وتحدي الجولة القادمة:")), /*#__PURE__*/React.createElement("p", {
      className: "text-gray-700 text-[11px] font-bold mt-1 leading-relaxed"
    }, "استعد للتحدي القادم، راقب أوراق خصومك بتركيز لتقتنص الفوز! 🎲")), /*#__PURE__*/React.createElement("div", {
      className: "bg-gray-100 border border-gray-200 rounded-2xl p-2 mb-3.5 flex items-center justify-around text-center text-xs"
    }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] text-gray-500 font-bold block"
    }, "إجمالي فوزك"), /*#__PURE__*/React.createElement("span", {
      className: "text-xs font-black text-amber-600"
    }, "🏆 ", stats.wins)), /*#__PURE__*/React.createElement("div", {
      className: "border-x border-gray-300 px-3"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] text-gray-500 font-bold block"
    }, "جولاتك"), /*#__PURE__*/React.createElement("span", {
      className: "text-xs font-black text-gray-800"
    }, "🎮 ", stats.games)), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] text-gray-500 font-bold block"
    }, "رتبتك"), /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] font-black text-amber-700 block mt-0.5"
    }, vipRank.badge))), /*#__PURE__*/React.createElement("div", {
      className: "space-y-2"
    }, isHost ? /*#__PURE__*/React.createElement("button", {
      onClick: () => socketRef.current.emit('rematch'),
      className: "btn-3d-green w-full py-3 rounded-2xl text-base font-black flex items-center justify-center gap-2 transition"
    }, /*#__PURE__*/React.createElement("span", null, "🔄"), /*#__PURE__*/React.createElement("span", null, "العب دور جديد (ريماتش فوراً)")) : /*#__PURE__*/React.createElement("div", {
      className: "bg-amber-100 border border-amber-300 rounded-2xl p-2.5 text-center text-amber-900 font-bold text-xs animate-pulse"
    }, "⏳ في انتظار المضيف لبدء دور ريماتش جديد..."), /*#__PURE__*/React.createElement("button", {
      onClick: handleLeaveRoom,
      className: "btn-3d-orange w-full py-2.5 rounded-2xl text-xs font-black transition"
    }, "🚪 خروج إلى شاشة الطاولات")), /*#__PURE__*/React.createElement("div", {
      className: "pt-3 mt-3 border-t border-dashed border-gray-300 flex flex-col items-center"
    }, /*#__PURE__*/React.createElement("div", {
      className: "font-mono text-xs tracking-widest text-gray-400 select-none"
    }, "|||| || | ||| |||| | ||"), /*#__PURE__*/React.createElement("span", {
      className: "text-[9px] text-gray-400 mt-0.5"
    }, "نتمنى لكم حظاً سعيداً في الجولة القادمة!"))));
  })(), cardDetailModal && inspectCard && (() => {
    const details = getCardDetailedInfo(inspectCard);
    if (!details) return null;
    return /*#__PURE__*/React.createElement("div", {
      className: "fixed inset-0 z-[320] bg-black/85 backdrop-blur-md flex items-center justify-center p-3"
    }, /*#__PURE__*/React.createElement("div", {
      className: "bg-gradient-to-b from-[#2d050c] via-[#1a0306] to-[#0f0103] border-3 border-yellow-400 rounded-3xl p-4 sm:p-5 w-full max-w-md shadow-[0_0_60px_rgba(250,204,21,0.65)] text-center relative overflow-hidden flex flex-col max-h-[92vh]"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-between pb-2.5 mb-2.5 border-b border-amber-500/30 shrink-0"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-2"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-2xl"
    }, "ℹ️"), /*#__PURE__*/React.createElement("div", {
      className: "text-right"
    }, /*#__PURE__*/React.createElement("h3", {
      className: "text-base sm:text-lg font-black text-amber-300 leading-tight"
    }, "تفاصيل وقوة الكارت"), /*#__PURE__*/React.createElement("p", {
      className: "text-[11px] text-amber-200/80 font-bold"
    }, "دليل خواص وتكتيكات كاتش"))), /*#__PURE__*/React.createElement("button", {
      onClick: () => setCardDetailModal(false),
      className: "w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white text-lg font-black flex items-center justify-center transition"
    }, "✕")), /*#__PURE__*/React.createElement("div", {
      className: "overflow-y-auto space-y-3 pr-1 text-right flex-1"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex flex-col items-center justify-center py-1"
    }, /*#__PURE__*/React.createElement("div", {
      className: "relative group"
    }, /*#__PURE__*/React.createElement("img", {
      src: getCardImage(inspectCard),
      className: "w-24 h-36 sm:w-28 sm:h-40 rounded-2xl border-2 border-yellow-400 shadow-[0_0_30px_rgba(250,204,21,0.7)] object-cover transform hover:scale-105 transition duration-300",
      alt: ""
    }), /*#__PURE__*/React.createElement("div", {
      className: "absolute -bottom-2.5 left-1/2 -translate-x-1/2"
    }, /*#__PURE__*/React.createElement("span", {
      className: `text-[10px] font-black px-2.5 py-0.5 rounded-full border shadow-md whitespace-nowrap ${details.badgeClass}`
    }, details.category))), /*#__PURE__*/React.createElement("h4", {
      className: "text-lg sm:text-xl font-black text-yellow-300 mt-4 leading-tight"
    }, details.name), /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-1.5 mt-1 bg-black/60 px-3 py-1 rounded-full border border-amber-500/30 text-xs font-bold text-amber-200"
    }, /*#__PURE__*/React.createElement("span", null, "⏱️ وقت اللعب:"), /*#__PURE__*/React.createElement("span", {
      className: "text-yellow-400 font-black"
    }, details.when))), /*#__PURE__*/React.createElement("div", {
      className: "bg-black/50 border border-amber-500/40 rounded-2xl p-3 shadow-md space-y-1"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-1.5 text-xs font-black text-yellow-300"
    }, /*#__PURE__*/React.createElement("span", null, "⚡"), /*#__PURE__*/React.createElement("span", null, "قوة وتأثير الكارت:")), /*#__PURE__*/React.createElement("p", {
      className: "text-xs sm:text-sm font-bold text-white/95 leading-relaxed"
    }, details.power)), /*#__PURE__*/React.createElement("div", {
      className: "bg-gradient-to-r from-amber-950/60 to-yellow-950/40 border border-yellow-500/50 rounded-2xl p-3 shadow-md space-y-1"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-1.5 text-xs font-black text-amber-300"
    }, /*#__PURE__*/React.createElement("span", null, "💡"), /*#__PURE__*/React.createElement("span", null, "نصيحة تكتيكية (طريق الاحتراف):")), /*#__PURE__*/React.createElement("p", {
      className: "text-xs sm:text-sm font-bold text-amber-100/95 leading-relaxed"
    }, details.proTip)), me?.hand && me.hand.length > 0 && /*#__PURE__*/React.createElement("div", {
      className: "pt-2 border-t border-amber-500/20"
    }, /*#__PURE__*/React.createElement("p", {
      className: "text-xs font-black text-amber-200 mb-1.5"
    }, "🃏 استعراض بطاقات يدك:"), /*#__PURE__*/React.createElement("div", {
      className: "flex gap-1.5 overflow-x-auto pb-1"
    }, me.hand.map(c => /*#__PURE__*/React.createElement("button", {
      key: c.id,
      onClick: () => setInspectCard(c),
      className: `shrink-0 p-1 rounded-xl border transition ${inspectCard?.id === c.id ? 'border-yellow-400 bg-yellow-400/20 scale-105 shadow-md' : 'border-white/10 bg-black/40 hover:bg-black/60'}`
    }, /*#__PURE__*/React.createElement("img", {
      src: getCardImage(c),
      className: "w-10 h-14 rounded-lg object-cover",
      alt: ""
    }), /*#__PURE__*/React.createElement("span", {
      className: "block text-[8px] font-black text-center text-amber-200 mt-0.5 max-w-[42px] truncate"
    }, getCardTitle(c)))))), /*#__PURE__*/React.createElement("div", {
      className: "pt-2 border-t border-amber-500/20"
    }, /*#__PURE__*/React.createElement("p", {
      className: "text-xs font-black text-amber-200 mb-1.5"
    }, "📖 استعراض جميع كروت الأكشن في اللعبة:"), /*#__PURE__*/React.createElement("div", {
      className: "grid grid-cols-3 gap-1.5 max-h-32 overflow-y-auto p-1"
    }, Object.keys(CARD_DETAILS_GUIDE).map(typeKey => /*#__PURE__*/React.createElement("button", {
      key: typeKey,
      onClick: () => setInspectCard({
        type: typeKey
      }),
      className: `px-2 py-1.5 rounded-xl text-[10px] font-black border transition truncate ${inspectCard?.type === typeKey ? 'btn-gold' : 'bg-black/40 border-amber-500/30 text-amber-200 hover:bg-amber-500/20'}`
    }, CARD_DETAILS_GUIDE[typeKey].name))))), /*#__PURE__*/React.createElement("button", {
      onClick: () => setCardDetailModal(false),
      className: "w-full mt-3 btn-gold py-2 rounded-2xl text-xs font-black shadow-lg shrink-0"
    }, "فهمت، شكراً! 🚀")));
  })(), magnetModal && /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-0 z-[300] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "bg-gradient-to-b from-[#2e050c] via-[#1a0206] to-[#100103] border-3 border-yellow-400 rounded-3xl p-5 w-full max-w-md shadow-[0_0_50px_rgba(250,204,21,0.6)] text-center"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between pb-3 border-b border-amber-500/30"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-3xl"
  }, "🧲"), /*#__PURE__*/React.createElement("div", {
    className: "text-right"
  }, /*#__PURE__*/React.createElement("h3", {
    className: "text-lg font-black text-amber-300"
  }, "كارت المغناطيس الجبار"), /*#__PURE__*/React.createElement("p", {
    className: "text-xs text-amber-200/80 font-bold"
  }, "اطلب أي رقم في إيدك عشان تسحبه من كل اللاعبين فوراً!"))), /*#__PURE__*/React.createElement("button", {
    onClick: () => setMagnetModal(false),
    className: "text-white/60 hover:text-white text-2xl font-bold"
  }, "✕")), /*#__PURE__*/React.createElement("div", {
    className: "my-4"
  }, /*#__PURE__*/React.createElement("p", {
    className: "text-xs font-black text-amber-200 mb-2.5 text-right"
  }, "👇 الأرقام المتوفرة في إيدك الآن (اضغط لسحبه من جميع اللاعبين):"), handNumberCards.length > 0 ? /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-2 gap-2 max-h-48 overflow-y-auto p-1"
  }, handNumberCards.map(({
    value,
    count,
    sampleCard
  }) => /*#__PURE__*/React.createElement("button", {
    key: value,
    onClick: () => executeMagnet(value),
    className: "btn-gold p-2.5 rounded-2xl flex items-center justify-between gap-2 shadow-lg hover:scale-105 active:scale-95 transition"
  }, /*#__PURE__*/React.createElement("img", {
    src: getCardImage(sampleCard),
    className: "w-8 h-12 rounded-lg border border-amber-700 shadow shrink-0",
    alt: ""
  }), /*#__PURE__*/React.createElement("div", {
    className: "text-right flex-1 min-w-0"
  }, /*#__PURE__*/React.createElement("p", {
    className: "text-sm font-black text-gray-950 truncate leading-tight"
  }, value === 11 ? 'كارت كا' : value === 12 ? 'كارت تش' : `رقم ${value}`), /*#__PURE__*/React.createElement("p", {
    className: "text-[10px] text-amber-900 font-bold mt-0.5"
  }, "معاك ", count, " ", count === 1 ? 'كارت' : 'كروت')), /*#__PURE__*/React.createElement("span", {
    className: "text-base"
  }, "🧲")))) : /*#__PURE__*/React.createElement("div", {
    className: "bg-red-950/60 border border-red-500/40 rounded-2xl p-3 text-red-200 text-xs font-bold mb-2"
  }, "⚠️ معندكش كروت أرقام حالياً في إيدك!")), /*#__PURE__*/React.createElement("div", {
    className: "pt-3 border-t border-white/10"
  }, /*#__PURE__*/React.createElement("p", {
    className: "text-[11px] font-bold text-amber-200/70 mb-2 text-right"
  }, "أو اختر أي رقم آخر (0 - 12):"), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-7 gap-1.5"
  }, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(num => /*#__PURE__*/React.createElement("button", {
    key: num,
    onClick: () => executeMagnet(num),
    className: "bg-black/60 hover:bg-amber-500 border border-amber-500/40 hover:border-yellow-300 text-amber-200 hover:text-black py-2 rounded-xl text-xs font-black transition shadow"
  }, num === 11 ? 'كا' : num === 12 ? 'تش' : num)))), /*#__PURE__*/React.createElement("button", {
    onClick: () => setMagnetModal(false),
    className: "w-full mt-4 bg-white/10 hover:bg-white/20 text-white/80 py-2.5 rounded-2xl text-xs font-bold border border-white/10 transition"
  }, "إلغاء ✕"))), specialModal && /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-0 z-[300] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "bg-gradient-to-b from-[#2e050c] via-[#1a0206] to-[#100103] border-3 border-cyan-400 rounded-3xl p-5 w-full max-w-md shadow-[0_0_50px_rgba(34,211,238,0.5)] text-center"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between pb-3 border-b border-cyan-500/30"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-3xl"
  }, "💎"), /*#__PURE__*/React.createElement("div", {
    className: "text-right"
  }, /*#__PURE__*/React.createElement("h3", {
    className: "text-lg font-black text-cyan-300"
  }, "كارت سبيشيال"), /*#__PURE__*/React.createElement("p", {
    className: "text-xs text-cyan-200/80 font-bold"
  }, "اطلب رقم مش في إيدك من أي لاعب!"))), /*#__PURE__*/React.createElement("button", {
    onClick: () => setSpecialModal(false),
    className: "text-white/60 hover:text-white text-2xl font-bold"
  }, "✕")), /*#__PURE__*/React.createElement("div", {
    className: "my-4"
  }, /*#__PURE__*/React.createElement("p", {
    className: "text-xs font-black text-cyan-200 mb-2.5 text-right"
  }, "اختر الرقم الذي ترغب في طلبه من الخصم (ثم اضغط على الخصم):"), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-4 sm:grid-cols-5 gap-2"
  }, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(num => /*#__PURE__*/React.createElement("button", {
    key: num,
    onClick: () => executeSpecial(num),
    className: `py-3 rounded-2xl text-sm font-black transition shadow border ${customValue === num ? 'bg-cyan-400 text-black border-white scale-105' : 'bg-black/60 hover:bg-cyan-600 border-cyan-500/40 text-cyan-200 hover:text-white'}`
  }, num === 11 ? 'كا (11)' : num === 12 ? 'تش (12)' : `رقم ${num}`)))), /*#__PURE__*/React.createElement("button", {
    onClick: () => setSpecialModal(false),
    className: "w-full mt-2 bg-white/10 hover:bg-white/20 text-white/80 py-2.5 rounded-2xl text-xs font-bold border border-white/10 transition"
  }, "إلغاء ✕"))), jokerModal && /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-0 z-[300] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "bg-gradient-to-b from-[#2e1d05] via-[#1c1202] to-[#0f0900] border-3 border-yellow-400 rounded-3xl p-5 w-full max-w-md shadow-[0_0_55px_rgba(250,204,21,0.65)] text-center"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between pb-3 border-b border-yellow-500/30"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-3xl"
  }, "🃏"), /*#__PURE__*/React.createElement("div", {
    className: "text-right"
  }, /*#__PURE__*/React.createElement("h3", {
    className: "text-lg font-black text-yellow-300"
  }, "كارت الجوكر الذهبي (Joker)"), /*#__PURE__*/React.createElement("p", {
    className: "text-xs text-amber-200/85 font-bold"
  }, "الجوكر اختياري! تقدر تقفل بيه أي سيت ناقص (3 كروت + الجوكر = لِمّة)"))), /*#__PURE__*/React.createElement("button", {
    onClick: () => setJokerModal(false),
    className: "text-white/60 hover:text-white text-2xl font-bold"
  }, "✕")), /*#__PURE__*/React.createElement("div", {
    className: "my-4"
  }, handThreeSets.length > 0 ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("p", {
    className: "text-xs font-black text-amber-200 mb-2.5 text-right"
  }, "👇 الأرقام المتوفرة في إيدك (3 كروت) وجاهزة للقفل بالجوكر:"), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-56 overflow-y-auto p-1"
  }, handThreeSets.map(({
    value,
    count,
    sampleCard
  }) => /*#__PURE__*/React.createElement("button", {
    key: value,
    onClick: () => executeJoker(value),
    className: "btn-gold p-3 rounded-2xl flex items-center justify-between gap-2.5 shadow-lg hover:scale-[1.03] active:scale-95 transition"
  }, /*#__PURE__*/React.createElement("img", {
    src: getCardImage(sampleCard),
    className: "w-9 h-13 rounded-lg border border-amber-700 shadow shrink-0",
    alt: ""
  }), /*#__PURE__*/React.createElement("div", {
    className: "text-right flex-1 min-w-0"
  }, /*#__PURE__*/React.createElement("p", {
    className: "text-sm font-black text-gray-950 truncate leading-tight"
  }, value === 11 ? 'كارت كا [11]' : value === 12 ? 'كارت تش [12]' : `رقم ${value}`), /*#__PURE__*/React.createElement("p", {
    className: "text-[11px] text-amber-950 font-bold mt-0.5"
  }, "معاك ", count, " كروت جاهزة!"), /*#__PURE__*/React.createElement("span", {
    className: "inline-block mt-1 bg-black/20 text-black text-[10px] font-black px-2 py-0.5 rounded-full"
  }, "قفل لِمّة ⭐")), /*#__PURE__*/React.createElement("span", {
    className: "text-2xl"
  }, "🃏"))))) : /*#__PURE__*/React.createElement("div", {
    className: "bg-amber-950/50 border border-yellow-500/30 rounded-2xl p-4 text-center space-y-2"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-3xl block"
  }, "💡"), /*#__PURE__*/React.createElement("p", {
    className: "text-sm font-black text-yellow-300"
  }, "معندكش حالياً 3 كروت من نفس الرقم!"), /*#__PURE__*/React.createElement("p", {
    className: "text-xs text-amber-200/80 font-bold leading-relaxed"
  }, "عشان تستخدم الجوكر، لازم تجمع 3 كروت من أي رقم في إيدك الأول.", /*#__PURE__*/React.createElement("br", null), "الجوكر هيفضل محفوظ في إيدك ومش هيتفعل إلا لما انت تقرر!"))), /*#__PURE__*/React.createElement("button", {
    onClick: () => setJokerModal(false),
    className: "w-full mt-2 bg-white/10 hover:bg-white/20 text-white/90 py-2.5 rounded-2xl text-xs font-bold border border-white/10 transition flex items-center justify-center gap-1.5"
  }, /*#__PURE__*/React.createElement("span", null, "⏳"), /*#__PURE__*/React.createElement("span", null, "احتفظ بالجوكر في إيدك لوقت تاني (إلغاء)")))), chameleonModal && /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-0 z-[300] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "bg-gradient-to-b from-[#180a29] via-[#0d0417] to-[#05010a] border-3 border-purple-400 rounded-3xl p-5 w-full max-w-md shadow-[0_0_55px_rgba(168,85,247,0.65)] text-center"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between pb-3 border-b border-purple-500/30"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-3xl"
  }, "🦎"), /*#__PURE__*/React.createElement("div", {
    className: "text-right"
  }, /*#__PURE__*/React.createElement("h3", {
    className: "text-lg font-black text-purple-300"
  }, "كارت الحرباية (Chameleon)"), /*#__PURE__*/React.createElement("p", {
    className: "text-xs text-purple-200/85 font-bold"
  }, chameleonSelectedAction ? `تنفيذ قوة: ${ACTION_INFO[chameleonSelectedAction]?.name || chameleonSelectedAction}` : 'اختر أي كارت نزل على الأرض لتقليد قوته فوراً!'))), /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      setChameleonModal(false);
      setChameleonSelectedAction(null);
    },
    className: "text-white/60 hover:text-white text-2xl font-bold"
  }, "✕")), /*#__PURE__*/React.createElement("div", {
    className: "my-4 text-right"
  }, !chameleonSelectedAction ? (/* Step 1: List of all unique action cards on the floor */
  availableFloorActions.length > 0 ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("p", {
    className: "text-xs font-black text-purple-200 mb-2.5"
  }, "👇 كروت الأكشن المتوفرة في المقبرة/الأرض (اضغط لتقليد القوة):"), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto p-1"
  }, availableFloorActions.map(({
    type,
    count,
    meta
  }) => /*#__PURE__*/React.createElement("button", {
    key: type,
    onClick: () => {
      if (['el3ab_tani', 'mana3a', 'lef_w_erga3'].includes(type)) {
        executeChameleon(type);
      } else {
        setChameleonSelectedAction(type);
      }
    },
    className: "bg-black/60 hover:bg-purple-900/60 border-2 border-purple-500/40 hover:border-purple-300 p-2.5 rounded-2xl flex items-center gap-2.5 shadow-lg transition hover:scale-[1.02] active:scale-95 text-right"
  }, /*#__PURE__*/React.createElement("img", {
    src: getCardImage({
      type
    }),
    className: "w-9 h-13 rounded-lg border border-purple-400 shadow shrink-0",
    alt: ""
  }), /*#__PURE__*/React.createElement("div", {
    className: "flex-1 min-w-0"
  }, /*#__PURE__*/React.createElement("p", {
    className: "text-sm font-black text-purple-200 truncate"
  }, meta.name), /*#__PURE__*/React.createElement("p", {
    className: "text-[10px] text-purple-300/80 font-bold line-clamp-1"
  }, meta.desc), /*#__PURE__*/React.createElement("span", {
    className: "inline-block mt-0.5 text-[9px] bg-purple-950 text-purple-300 border border-purple-500/30 px-2 py-0.5 rounded-full"
  }, "نزل ", count, " ", count === 1 ? 'مرة' : 'مرات', " على الأرض")))))) : /*#__PURE__*/React.createElement("div", {
    className: "bg-purple-950/40 border border-purple-500/30 rounded-2xl p-4 text-center space-y-2"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-3xl block"
  }, "💡"), /*#__PURE__*/React.createElement("p", {
    className: "text-sm font-black text-purple-300"
  }, "لم ينزل أي كارت أكشن على الأرض حتى الآن!"), /*#__PURE__*/React.createElement("p", {
    className: "text-xs text-purple-200/80 font-bold leading-relaxed"
  }, "الأرضية فارغة حالياً. احتفظ بالحرباية في إيدك لحد ما ينزل كارت أكشن في الديسكارد وتقدر تقلده."))) :
  /*#__PURE__*/
  /* Step 2: Extra Input for chosen card */
  React.createElement("div", {
    className: "space-y-3"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between bg-purple-950/40 px-3 py-1.5 rounded-xl border border-purple-400/30"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2"
  }, /*#__PURE__*/React.createElement("img", {
    src: getCardImage({
      type: chameleonSelectedAction
    }),
    className: "w-7 h-10 rounded border border-purple-300",
    alt: ""
  }), /*#__PURE__*/React.createElement("span", {
    className: "text-xs font-black text-purple-200"
  }, ACTION_INFO[chameleonSelectedAction]?.name)), /*#__PURE__*/React.createElement("button", {
    onClick: () => setChameleonSelectedAction(null),
    className: "text-[11px] text-yellow-300 hover:underline font-bold"
  }, "↩ اختيار كارت آخر")), chameleonSelectedAction === 'magnatees' && /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
    className: "text-xs font-black text-amber-200 mb-2"
  }, "اختر الرقم لسحبه من جميع اللاعبين بالمغناطيس:"), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-7 gap-1.5"
  }, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(num => /*#__PURE__*/React.createElement("button", {
    key: num,
    onClick: () => executeChameleon('magnatees', undefined, num),
    className: "bg-black/60 hover:bg-amber-500 border border-amber-500/40 hover:border-yellow-300 text-amber-200 hover:text-black py-2 rounded-xl text-xs font-black transition shadow"
  }, num === 11 ? 'كا' : num === 12 ? 'تش' : num)))), ['sayad', 'badl_edain', 'msh_shaifak', 'kefaya_3leik', 'bos_bosa'].includes(chameleonSelectedAction) && /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
    className: "text-xs font-black text-purple-200 mb-2"
  }, "اضغط على الخصم المستهدف:"), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-2 sm:grid-cols-3 gap-2"
  }, roomState.players.map((p, idx) => {
    if (p.id === socketRef.current?.id) return null;
    return /*#__PURE__*/React.createElement("button", {
      key: p.id,
      onClick: () => executeChameleon(chameleonSelectedAction, idx),
      className: "bg-black/60 hover:bg-purple-800/50 border border-purple-500/40 hover:border-purple-300 p-2.5 rounded-2xl flex flex-col items-center gap-1 transition shadow hover:scale-105 active:scale-95"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-3xl"
    }, renderAvatar(p.avatar)), /*#__PURE__*/React.createElement("span", {
      className: "text-xs font-black text-white truncate max-w-full"
    }, p.name), /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] text-purple-300"
    }, "🃏 ", p.cardCount, " كروت"));
  }))), chameleonSelectedAction === 'special' && (chameleonValue === null ? /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
    className: "text-xs font-black text-cyan-200 mb-2"
  }, "اختر الرقم لطلبه بسبيشيال:"), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-5 gap-1.5"
  }, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(num => /*#__PURE__*/React.createElement("button", {
    key: num,
    onClick: () => setChameleonValue(num),
    className: "bg-black/60 hover:bg-cyan-500 border border-cyan-500/40 hover:border-cyan-300 text-cyan-200 hover:text-black py-2 rounded-xl text-xs font-black transition shadow"
  }, num === 11 ? 'كا' : num === 12 ? 'تش' : num)))) : /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between mb-2"
  }, /*#__PURE__*/React.createElement("p", {
    className: "text-xs font-black text-cyan-200"
  }, "اختر الخصم لطلب رقم [ ", chameleonValue === 11 ? 'كا' : chameleonValue === 12 ? 'تش' : chameleonValue, " ] منه:"), /*#__PURE__*/React.createElement("button", {
    onClick: () => setChameleonValue(null),
    className: "text-[10px] text-yellow-300 underline"
  }, "تغيير الرقم")), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-2 sm:grid-cols-3 gap-2"
  }, roomState.players.map((p, idx) => {
    if (p.id === socketRef.current?.id) return null;
    return /*#__PURE__*/React.createElement("button", {
      key: p.id,
      onClick: () => executeChameleon('special', idx, chameleonValue),
      className: "bg-black/60 hover:bg-cyan-800/50 border border-cyan-500/40 hover:border-cyan-300 p-2.5 rounded-2xl flex flex-col items-center gap-1 transition shadow hover:scale-105 active:scale-95"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-3xl"
    }, renderAvatar(p.avatar)), /*#__PURE__*/React.createElement("span", {
      className: "text-xs font-black text-white truncate max-w-full"
    }, p.name), /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] text-cyan-300"
    }, "🃏 ", p.cardCount, " كروت"));
  })))))), /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      setChameleonModal(false);
      setChameleonSelectedAction(null);
    },
    className: "w-full mt-2 bg-white/10 hover:bg-white/20 text-white/90 py-2.5 rounded-2xl text-xs font-bold border border-white/10 transition"
  }, "إلغاء والاحتفاظ بالحرباية ✕"))), swapModal && /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-0 z-[300] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "bg-gradient-to-b from-[#1a1202] via-[#100a01] to-[#080500] border-3 border-amber-400 rounded-3xl p-5 w-full max-w-md shadow-[0_0_55px_rgba(245,158,11,0.65)] text-center font-cairo"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between pb-3 border-b border-amber-500/30"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-3xl"
  }, "🤝"), /*#__PURE__*/React.createElement("div", {
    className: "text-right"
  }, /*#__PURE__*/React.createElement("h3", {
    className: "text-lg font-black text-amber-300"
  }, "كارت بدل إيدي (Swap Hands)"), /*#__PURE__*/React.createElement("p", {
    className: "text-xs text-amber-200/85 font-bold"
  }, "اختر نوع التبديل واللاعبين المستهدفين"))), /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      setSwapModal(false);
      setSwapTarget1(null);
      setSwapTarget2(null);
    },
    className: "text-white/60 hover:text-white text-2xl font-bold"
  }, "✕")), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-2 gap-2 my-3 p-1 bg-black/50 rounded-2xl border border-amber-500/30"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      setSwapMode('with_me');
      setSwapTarget1(null);
      setSwapTarget2(null);
    },
    className: `py-2 px-2 rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 ${swapMode === 'with_me' ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-black shadow-lg scale-[1.02]' : 'text-amber-200/70 hover:text-white'}`
  }, /*#__PURE__*/React.createElement("span", null, "🔄"), /*#__PURE__*/React.createElement("span", null, "بدّل إيدي مع لاعب")), /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      setSwapMode('two_others');
      setSwapTarget1(null);
      setSwapTarget2(null);
    },
    className: `py-2 px-2 rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 ${swapMode === 'two_others' ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-black shadow-lg scale-[1.02]' : 'text-amber-200/70 hover:text-white'}`
  }, /*#__PURE__*/React.createElement("span", null, "🔀"), /*#__PURE__*/React.createElement("span", null, "بدّل ورق اتنين ببعض"))), swapMode === 'with_me' && /*#__PURE__*/React.createElement("div", {
    className: "my-3 text-right"
  }, /*#__PURE__*/React.createElement("p", {
    className: "text-xs font-black text-amber-200 mb-2"
  }, "اختر اللاعب الذي تريد أن تأخذ كل ورقه وتعطيه كل ورقك:"), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-56 overflow-y-auto p-1"
  }, roomState.players.map((p, idx) => {
    if (p.id === socketRef.current?.id) return null;
    const isSelected = swapTarget1 === idx;
    return /*#__PURE__*/React.createElement("button", {
      key: p.id,
      onClick: () => setSwapTarget1(idx),
      className: `p-2.5 rounded-2xl flex flex-col items-center gap-1 transition shadow border ${isSelected ? 'bg-amber-500/30 border-amber-300 ring-2 ring-yellow-400 scale-105' : 'bg-black/50 border-white/10 hover:border-amber-400/50'}`
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-2xl"
    }, renderAvatar(p.avatar)), /*#__PURE__*/React.createElement("span", {
      className: "text-xs font-black text-white truncate max-w-full"
    }, p.name), /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] text-amber-300"
    }, "🃏 ", p.cardCount, " كروت"));
  })), /*#__PURE__*/React.createElement("button", {
    disabled: swapTarget1 === null,
    onClick: () => {
      const card = selectedCard?.type === 'badl_edain' ? selectedCard : me?.hand?.find(c => c.type === 'badl_edain');
      if (!card || swapTarget1 === null) return;
      soundFx.init();
      soundFx.play('impact');
      socketRef.current.emit('play_action_card', {
        cardId: card.id,
        targetIdx: swapTarget1
      });
      setSwapModal(false);
      setSelectedCard(null);
      setSwapTarget1(null);
    },
    className: `w-full mt-3 py-2.5 rounded-2xl text-xs font-black transition flex items-center justify-center gap-2 shadow-lg ${swapTarget1 !== null ? 'btn-gold cursor-pointer' : 'bg-white/10 text-white/40 cursor-not-allowed'}`
  }, /*#__PURE__*/React.createElement("span", null, "🤝"), /*#__PURE__*/React.createElement("span", null, "بدّل ورقي مع اللاعب المختار!"))), swapMode === 'two_others' && /*#__PURE__*/React.createElement("div", {
    className: "my-3 text-right"
  }, /*#__PURE__*/React.createElement("p", {
    className: "text-xs font-black text-amber-200 mb-2"
  }, "اختر لاعبين مختلفين لتبديل ورقهما ببعض دون أن تلمس ورقك:"), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-56 overflow-y-auto p-1"
  }, roomState.players.map((p, idx) => {
    if (p.id === socketRef.current?.id) return null;
    const isT1 = swapTarget1 === idx;
    const isT2 = swapTarget2 === idx;
    const isSelected = isT1 || isT2;
    return /*#__PURE__*/React.createElement("button", {
      key: p.id,
      onClick: () => {
        if (isT1) {
          setSwapTarget1(null);
        } else if (isT2) {
          setSwapTarget2(null);
        } else if (swapTarget1 === null) {
          setSwapTarget1(idx);
        } else if (swapTarget2 === null) {
          setSwapTarget2(idx);
        } else {
          setSwapTarget1(idx);
        }
      },
      className: `p-2.5 rounded-2xl flex flex-col items-center gap-1 transition shadow border relative ${isSelected ? 'bg-amber-500/30 border-amber-300 ring-2 ring-yellow-400 scale-105' : 'bg-black/50 border-white/10 hover:border-amber-400/50'}`
    }, isT1 && /*#__PURE__*/React.createElement("span", {
      className: "absolute -top-1.5 -right-1.5 bg-yellow-400 text-black text-[9px] font-black w-5 h-5 rounded-full flex items-center justify-center shadow"
    }, "1"), isT2 && /*#__PURE__*/React.createElement("span", {
      className: "absolute -top-1.5 -right-1.5 bg-yellow-400 text-black text-[9px] font-black w-5 h-5 rounded-full flex items-center justify-center shadow"
    }, "2"), /*#__PURE__*/React.createElement("span", {
      className: "text-2xl"
    }, renderAvatar(p.avatar)), /*#__PURE__*/React.createElement("span", {
      className: "text-xs font-black text-white truncate max-w-full"
    }, p.name), /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] text-amber-300"
    }, "🃏 ", p.cardCount, " كروت"));
  })), /*#__PURE__*/React.createElement("button", {
    disabled: swapTarget1 === null || swapTarget2 === null || swapTarget1 === swapTarget2,
    onClick: () => {
      const card = selectedCard?.type === 'badl_edain' ? selectedCard : me?.hand?.find(c => c.type === 'badl_edain');
      if (!card || swapTarget1 === null || swapTarget2 === null || swapTarget1 === swapTarget2) return;
      soundFx.init();
      soundFx.play('impact');
      socketRef.current.emit('play_action_card', {
        cardId: card.id,
        swapTwoOthers: true,
        target1Idx: swapTarget1,
        target2Idx: swapTarget2
      });
      setSwapModal(false);
      setSelectedCard(null);
      setSwapTarget1(null);
      setSwapTarget2(null);
    },
    className: `w-full mt-3 py-2.5 rounded-2xl text-xs font-black transition flex items-center justify-center gap-2 shadow-lg ${swapTarget1 !== null && swapTarget2 !== null && swapTarget1 !== swapTarget2 ? 'btn-gold cursor-pointer' : 'bg-white/10 text-white/40 cursor-not-allowed'}`
  }, /*#__PURE__*/React.createElement("span", null, "🔀"), /*#__PURE__*/React.createElement("span", null, "بدّل أوراق اللاعبين الاثنين الآن!"))), /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      setSwapModal(false);
      setSwapTarget1(null);
      setSwapTarget2(null);
    },
    className: "w-full mt-2 bg-white/10 hover:bg-white/20 text-white/90 py-2 rounded-2xl text-xs font-bold border border-white/10 transition"
  }, "إلغاء ✕"))), isListening && /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-x-4 bottom-44 sm:bottom-40 sm:max-w-md sm:mx-auto z-[250] bg-black/90 border-2 border-yellow-400 rounded-3xl p-4 shadow-[0_0_40px_rgba(250,204,21,0.6)] backdrop-blur-md flex flex-col items-center text-center"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2 mb-2"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-end gap-1 h-6"
  }, /*#__PURE__*/React.createElement("div", {
    className: "voice-wave-bar"
  }), /*#__PURE__*/React.createElement("div", {
    className: "voice-wave-bar"
  }), /*#__PURE__*/React.createElement("div", {
    className: "voice-wave-bar"
  }), /*#__PURE__*/React.createElement("div", {
    className: "voice-wave-bar"
  }), /*#__PURE__*/React.createElement("div", {
    className: "voice-wave-bar"
  })), /*#__PURE__*/React.createElement("span", {
    className: "text-sm font-black text-yellow-300"
  }, "جاري الاستماع لصوتك.. 🎤")), /*#__PURE__*/React.createElement("p", {
    className: "text-sm font-bold text-white bg-white/10 px-4 py-2 rounded-xl w-full border border-white/10 min-h-[42px] flex items-center justify-center"
  }, "« ", voiceTranscript || 'اتكلم دلوقتي (مثال: "اطلب 5 من أحمد" أو "مغناطيس 7")...', " »"), /*#__PURE__*/React.createElement("p", {
    className: "text-[11px] text-amber-200/70 mt-1.5 leading-snug"
  }, "تقدر تقول: \"اطلب 5 من أحمد\" | \"مغناطيس 7\" | \"اسحب كارت\" | \"العب تاني\" | \"صياد على سارة\""), /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      if (recognitionRef.current) recognitionRef.current.stop();
      setIsListening(false);
    },
    className: "mt-2 text-xs text-red-400 hover:text-red-300 underline font-bold"
  }, "إلغاء الأمر الصوتي ✕")), voiceNotice && /*#__PURE__*/React.createElement("div", {
    className: "fixed top-20 left-1/2 -translate-x-1/2 z-[260] bg-emerald-950/95 border-2 border-emerald-400 text-emerald-200 px-5 py-2.5 rounded-2xl font-black text-sm shadow-[0_0_30px_rgba(16,185,129,0.7)] backdrop-blur-md flex items-center gap-2 animate-pulse"
  }, /*#__PURE__*/React.createElement("span", null, "🎙️"), /*#__PURE__*/React.createElement("span", null, voiceNotice)), showEmojiWheel && /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-0 z-[300] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in",
    onClick: () => setShowEmojiWheel(false)
  }, /*#__PURE__*/React.createElement("div", {
    className: "w-full max-w-sm bg-slate-900 border-2 border-slate-700 rounded-3xl p-4 shadow-2xl flex flex-col text-right font-cairo select-none",
    onClick: e => e.stopPropagation()
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between pb-2.5 mb-3 border-b border-slate-800"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-1.5"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => setReactionTab('memes'),
    className: `px-3 py-1.5 rounded-xl text-xs font-black transition ${reactionTab === 'memes' ? 'bg-amber-500 text-slate-950 shadow-md' : 'bg-slate-800 text-slate-300 hover:text-white'}`
  }, "🎭 ميمز المشاهير"), /*#__PURE__*/React.createElement("button", {
    onClick: () => setReactionTab('emojis'),
    className: `px-3 py-1.5 rounded-xl text-xs font-black transition ${reactionTab === 'emojis' ? 'bg-emerald-500 text-slate-950 shadow-md' : 'bg-slate-800 text-slate-300 hover:text-white'}`
  }, "😊 إيموجي سريع")), /*#__PURE__*/React.createElement("button", {
    onClick: () => setShowEmojiWheel(false),
    className: "w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center text-sm font-bold transition"
  }, "✕")), reactionTab === 'memes' && /*#__PURE__*/React.createElement("div", {
    className: "space-y-2"
  }, /*#__PURE__*/React.createElement("p", {
    className: "text-[11px] font-bold",
    style: {
      color: '#6b4b3e'
    }
  }, "اختر الميم لإرسال الكوميك مباشرة على الطاولة:"), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-1 gap-2.5 max-h-72 overflow-y-auto p-1"
  }, COMIC_MEME_STICKERS.map(meme => /*#__PURE__*/React.createElement("div", {
    key: meme.id,
    onClick: () => handleSendMemeSticker(meme),
    className: "catch-sticker-card flex items-center gap-3 p-2.5 rounded-2xl cursor-pointer transition active:scale-95 shadow-md"
  }, /*#__PURE__*/React.createElement("img", {
    src: meme.image,
    alt: meme.actor,
    loading: "eager",
    decoding: "sync",
    className: "w-16 h-16 min-w-[64px] min-h-[64px] rounded-xl object-contain bg-[#fffcf2] border-2 border-[#d3912b] shrink-0 shadow"
  }), /*#__PURE__*/React.createElement("div", {
    className: "flex-1 min-w-0 text-right"
  }, /*#__PURE__*/React.createElement("p", {
    className: "sticker-quote text-sm font-black leading-snug"
  }, "« ", meme.quote, " »"), /*#__PURE__*/React.createElement("p", {
    className: "sticker-actor text-xs font-bold mt-1"
  }, meme.actor, " ", /*#__PURE__*/React.createElement("span", {
    className: "sticker-movie text-[10px]"
  }, "• ", meme.pack))), /*#__PURE__*/React.createElement("span", {
    className: "text-xl shrink-0"
  }, "📢"))))), reactionTab === 'emojis' && /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-5 gap-2.5 p-2 max-h-72 overflow-y-auto"
  }, RADIAL_REACTIONS.map((item, idx) => /*#__PURE__*/React.createElement("button", {
    key: idx,
    onClick: () => handleSendEmojiReaction(item),
    className: "catch-sticker-card flex flex-col items-center justify-center p-2 rounded-2xl transition active:scale-90 shadow"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-2xl mb-1"
  }, item.emoji), /*#__PURE__*/React.createElement("span", {
    className: "sticker-actor text-[10px] font-bold truncate max-w-full"
  }, item.text)))))), /*#__PURE__*/React.createElement(ExitConfirmModal, {
    isOpen: showExitConfirmModal,
    onClose: () => setShowExitConfirmModal(false),
    onConfirm: handleLeaveRoom,
    isPlaying: roomState.status === 'playing' || roomState.status === 'joker_showdown',
    lang: lang
  }), renderErrorToast('bottom-24 left-4 right-4 max-w-sm mx-auto'));
}
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      error: null
    };
  }
  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      error
    };
  }
  componentDidCatch(error, errorInfo) {
    console.error('Catch App ErrorBoundary caught an error:', error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return /*#__PURE__*/React.createElement("div", {
        className: "fixed inset-0 bg-[#061412] text-white flex flex-col items-center justify-center p-6 text-center select-none z-[9999]"
      }, /*#__PURE__*/React.createElement("div", {
        className: "w-20 h-20 bg-emerald-500/10 border-2 border-emerald-400/30 rounded-3xl flex items-center justify-center text-4xl mb-4 shadow-xl"
      }, "🦎"), /*#__PURE__*/React.createElement("h1", {
        className: "text-xl font-black text-amber-300 mb-2 font-display"
      }, "حصل دروب مفاجئ!"), /*#__PURE__*/React.createElement("p", {
        className: "text-xs text-white/70 max-w-xs mb-6 leading-relaxed"
      }, "ولا يهمك، كل بياناتك ورصيدك محفوظين في السيرفر. اضغط على الزر تحت عشان ترجع للطاولة فوراً."), /*#__PURE__*/React.createElement("button", {
        onClick: () => {
          this.setState({
            hasError: false,
            error: null
          });
          window.location.reload();
        },
        className: "px-6 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-black text-sm shadow-lg shadow-emerald-500/25 active:scale-95 transition"
      }, "🔄 إعادة التحميل والعودة للعبة"));
    }
    return this.props.children;
  }
}
ReactDOM.createRoot(document.getElementById('root')).render(/*#__PURE__*/React.createElement(ErrorBoundary, null, /*#__PURE__*/React.createElement(App, null)));