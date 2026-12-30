/**
 * CATCH v3 — Single Source of Truth Catalog
 * Shared by Server (authoritative validation/pricing/rewards) and Client (UI display).
 * Never trust prices, rewards, ownership, or levels sent from the client.
 */

const EGYPT_TIMEZONE = 'Africa/Cairo';

function getCairoDateStr(date = new Date()) {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: EGYPT_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
  return fmt.format(date); // YYYY-MM-DD in Africa/Cairo
}

function getCairoYesterdayStr(date = new Date()) {
  return getCairoDateStr(new Date(date.getTime() - 86400000));
}

// --- LEVEL & EXP SYSTEM ---
const LEVEL_TITLES = ['مبتدئ', 'لاعب', 'محترف', 'خبير', 'أسطورة', 'ملك كاتش'];

const EXP_REWARDS = {
  casualWin: 100,
  casualLoss: 25,
  proWin: 160,
  proLoss: 40,
  legendWin: 260,
  legendLoss: 65,
  botTraining: 15,
  botTrainingDailyCap: 5,
  completedSet: 20,
  successfulKdab: 15,
  dailyQuest: 30,
  dailyStreak: 10
};

function getExpForLevel(level) {
  const l = Math.max(1, Math.floor(level));
  return (l - 1) * (l - 1) * 250;
}

function getLevelInfo(rawExp) {
  const exp = Math.max(0, Math.floor(Number(rawExp) || 0));
  const level = Math.floor(Math.sqrt(exp / 250)) + 1;
  const curBase = getExpForLevel(level);
  const nextBase = getExpForLevel(level + 1);
  const expIntoLevel = exp - curBase;
  const expForNextLevel = Math.max(1, nextBase - curBase);
  const expRemaining = Math.max(0, nextBase - exp);
  const pct = Math.min(100, Math.max(0, Math.round((expIntoLevel / expForNextLevel) * 100)));
  const title = LEVEL_TITLES[Math.min(LEVEL_TITLES.length - 1, Math.floor((level - 1) / 5))];
  return {
    exp,
    level,
    title,
    curBase,
    nextBase,
    expIntoLevel,
    expForNextLevel,
    expRemaining,
    pct
  };
}

function getVipRank(gamesWon) {
  const wins = Number(gamesWon) || 0;
  if (wins >= 25) return 'أسطورة VIP';
  if (wins >= 12) return 'دايموند VIP';
  if (wins >= 6) return 'كابتن ذهبي';
  if (wins >= 3) return 'صائد فضي';
  return 'مبتدئ برونزي';
}

// --- OWNER ACCOUNT (server-side one-time EXP grant to level 99) ---
const OWNER_USERNAME = 'محمد1';
const OWNER_LEVEL = 99;
const OWNER_EXP = getExpForLevel(OWNER_LEVEL);
function isOwnerUsername(name) { return String(name || '').trim() === OWNER_USERNAME; }
// Reserved owner name: look-alike variants (spaces, tatweel, diacritics,
// Arabic-Indic digits, separators) normalize to the same key and are blocked
// for registration/rename/guest names, so nobody can impersonate the owner
// or rename into the level-99 grant. The exact name itself stays unique in DB.
function normalizeUsernameKey(name) {
  return String(name || '').normalize('NFKC')
    .replace(/[\u0640\u064B-\u0652\u0670\s_\-.]/g, '')
    .replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .toLowerCase();
}
function isReservedOwnerName(name) {
  return normalizeUsernameKey(name) === normalizeUsernameKey(OWNER_USERNAME);
}
function isOwnerNameVariant(name) {
  return isReservedOwnerName(name) && !isOwnerUsername(name);
}

// --- CARTOON AVATARS (Only real assets inside /public/avatars/) ---
const AVATARS = [
  { id: 'saeedi', name: 'الحاج فزّاع', nameEn: 'Hajj Fazzaa', image: '/avatars/saeedi.png', desc: 'صعيدي ما بيخسرش', cost: 0, free: true },
  { id: 'kid', name: 'سيد فرخة', nameEn: 'Sayed Farkha', image: '/avatars/kid.png', desc: 'سرعة وجرأة', cost: 0, free: true },
  { id: 'qahwagy', name: 'عم عبده القهوجي', nameEn: 'Am Abdo', image: '/avatars/qahwagy.png', desc: 'شايه مظبوط ولعبه أظبط', cost: 20, free: false },
  { id: 'fan', name: 'كابتن حمادة', nameEn: 'Captain Hamada', image: '/avatars/fan.png', desc: 'مشجع ما بيهداش', cost: 20, free: false },
  { id: 'grandma', name: 'الحاجة أم حسن', nameEn: 'Om Hassan', image: '/avatars/grandma.png', desc: 'هدوء يقفل لمّات', cost: 20, free: false },
  { id: 'nubian', name: 'عم حسن النوبي', nameEn: 'Am Hassan', image: '/avatars/nubian.png', desc: 'ضحكته بتخوف الخصم', cost: 20, free: false },
  { id: 'fisherman', name: 'ريّس بحري', nameEn: 'Rayes Bahry', image: '/avatars/fisherman.png', desc: 'صياد كروت من إسكندرية', cost: 20, free: false },
  { id: 'girl', name: 'البنوتة لولو', nameEn: 'Lolo', image: '/avatars/girl.png', desc: 'كيوت بس بتكسب', cost: 20, free: false },
  { id: 'pharaoh', name: 'الملك رمسيس', nameEn: 'King Ramses', image: '/avatars/pharaoh.png', desc: 'فرعون الطاولة', cost: 50, free: false },
  { id: 'chameleon', name: 'الحرباية', nameEn: 'Chameleon', image: '/avatars/chameleon.png', desc: 'بيتلون على حسب اللعب', cost: 50, free: false }
];

const DEFAULT_UNLOCKED_AVATARS = AVATARS.filter(a => a.free).map(a => a.id);

// --- LEVEL-UP REWARDS (once per level, server ledger; deliberately modest) ---
// Level 2: 40 coins + 1 gem, +10 coins per level up to 500, +1 gem every 15 levels up to 5.
// Existing/owner accounts are baselined at their current level, so no retroactive payout.
const LEVEL_UP_REWARD = {
  baseCoins: 40, coinsPerLevel: 10, maxCoins: 500,
  baseGems: 1, gemsEveryLevels: 15, maxGems: 5
};

function getLevelUpReward(level) {
  const l = Math.floor(Number(level) || 0);
  if (l < 2) return { level: l, coins: 0, gems: 0 };
  return {
    level: l,
    coins: Math.min(LEVEL_UP_REWARD.maxCoins, LEVEL_UP_REWARD.baseCoins + LEVEL_UP_REWARD.coinsPerLevel * (l - 2)),
    gems: Math.min(LEVEL_UP_REWARD.maxGems, LEVEL_UP_REWARD.baseGems + Math.floor((l - 2) / LEVEL_UP_REWARD.gemsEveryLevels))
  };
}

// --- CHARACTER ACCESSORIES (Reachable milestones: Lv1 Refined, Lv5 Unique, Lv10 Elite, Lv20 Super) ---
// Each unlocked piece adds a fixed match-EXP bonus; pieces stack: Lv1 +2%, Lv5 +7%, Lv10 +17%, Lv20 +37%.
const ACCESSORY_TIERS = {
  1: { key: 'refined', label: 'Refined', labelAr: 'مميّز', expBonusPct: 2, color: '#34d399', border: 'rgba(52,211,153,0.85)', glow: '0 0 14px rgba(52,211,153,0.55)', bg: 'linear-gradient(145deg, rgba(6,78,59,0.85), rgba(6,40,34,0.92))' },
  5: { key: 'unique', label: 'Unique', labelAr: 'نادر', expBonusPct: 5, color: '#38bdf8', border: 'rgba(56,189,248,0.9)', glow: '0 0 16px rgba(56,189,248,0.65)', bg: 'linear-gradient(145deg, rgba(12,74,110,0.85), rgba(8,47,73,0.92))' },
  10: { key: 'elite', label: 'Elite', labelAr: 'نخبة', expBonusPct: 10, color: '#c084fc', border: 'rgba(192,132,252,0.92)', glow: '0 0 18px rgba(192,132,252,0.72)', bg: 'linear-gradient(145deg, rgba(88,28,135,0.88), rgba(46,16,101,0.94))' },
  20: { key: 'super', label: 'Super', labelAr: 'أسطوري', expBonusPct: 20, color: '#fbbf24', border: 'rgba(251,191,36,0.98)', glow: '0 0 22px rgba(251,191,36,0.85)', bg: 'linear-gradient(145deg, rgba(146,64,14,0.9), rgba(69,26,3,0.95))' }
};

const CHARACTER_ACCESSORIES = {
  fan: [
    { id: 'fan_ball', icon: '/accessories/fan_ball.png?v=20261230b', name: 'كورة', level: 1 },
    { id: 'fan_boots', icon: '/accessories/fan_boots.png?v=20261230b', name: 'جزمة كورة', level: 5 },
    { id: 'fan_cap', icon: '/accessories/fan_cap.png?v=20261230b', name: 'كاب', level: 10 },
    { id: 'fan_cup', icon: '/accessories/fan_cup.png?v=20261230b', name: 'كأس البطولة', level: 20 }
  ],
  qahwagy: [
    { id: 'qah_tea', icon: '/accessories/qah_tea.png?v=20261230b', name: 'كوباية شاي', level: 1 },
    { id: 'qah_galabeya', icon: '/accessories/qah_galabeya.png?v=20261230b', name: 'جلابية', level: 5 },
    { id: 'qah_turban', icon: '/accessories/qah_turban.png?v=20261230b', name: 'عمّة', level: 10 },
    { id: 'qah_pot', icon: '/accessories/qah_pot.png?v=20261230b', name: 'براد', level: 20 }
  ],
  saeedi: [
    { id: 'sae_robe', icon: '/accessories/sae_robe.png?v=20261230b', name: 'جلباب صعيدي', level: 1 },
    { id: 'sae_horse', icon: '/accessories/sae_horse.png?v=20261230b', name: 'حصان أصيل', level: 5 },
    { id: 'sae_turban', icon: '/accessories/sae_turban.png?v=20261230b', name: 'عمّة صعيدي', level: 10 },
    { id: 'sae_cane', icon: '/accessories/sae_cane.png?v=20261230b', name: 'عكاز الصعيدي', level: 20 }
  ],
  grandma: [
    { id: 'gra_yarn', icon: '/accessories/gra_yarn.png?v=20261230b', name: 'تريكو', level: 1 },
    { id: 'gra_glasses', icon: '/accessories/gra_glasses.png?v=20261230b', name: 'نضارة الحاجة', level: 5 },
    { id: 'gra_bag', icon: '/accessories/gra_bag.png?v=20261230b', name: 'شنطة', level: 10 },
    { id: 'gra_wallet', icon: '/accessories/gra_wallet.png?v=20261230b', name: 'بوك', level: 20 }
  ],
  pharaoh: [
    { id: 'pha_staff', icon: '/accessories/pha_staff.png?v=20261230b', name: 'صولجان', level: 1 },
    { id: 'pha_cobra', icon: '/accessories/pha_cobra.png?v=20261230b', name: 'كوبرا ملكية', level: 5 },
    { id: 'pha_sun', icon: '/accessories/pha_chariot.png?v=20261230b', name: 'عجلة حربية', level: 10 },
    { id: 'pha_crown', icon: '/accessories/pha_crown.png?v=20261230b', name: 'تاج الفرعون', level: 20 }
  ],
  kid: [
    { id: 'kid_cap', icon: '/accessories/kid_cap.png?v=20261230b', name: 'كاب', level: 1 },
    { id: 'kid_yoyo', icon: '/accessories/kid_yoyo.png?v=20261230b', name: 'يويو سريع', level: 5 },
    { id: 'kid_bag', icon: '/accessories/kid_bag.png?v=20261230b', name: 'شنطة المدرسة', level: 10 },
    { id: 'kid_ball', icon: '/accessories/kid_ball.png?v=20261230b', name: 'كورة', level: 20 }
  ],
  nubian: [
    { id: 'nub_cap', icon: '/accessories/nub_cap.png?v=20261230b', name: 'طاقية نوبية', level: 1 },
    { id: 'nub_galabeya', icon: '/accessories/nub_galabeya.png?v=20261230b', name: 'جلابية نوبية', level: 5 },
    { id: 'nub_boat', icon: '/accessories/nub_boat.png?v=20261230b', name: 'مركب نوبي', level: 10 },
    { id: 'nub_house', icon: '/accessories/nub_house.png?v=20261230b', name: 'بيت نوبي', level: 20 }
  ],
  fisherman: [
    { id: 'fis_rod', icon: '/accessories/fis_rod.png?v=20261230b', name: 'صنارة', level: 1 },
    { id: 'fis_fish', icon: '/accessories/fis_fish.png?v=20261230b', name: 'سمكة', level: 5 },
    { id: 'fis_anchor', icon: '/accessories/fis_anchor.png?v=20261230b', name: 'مرساة بحري', level: 10 },
    { id: 'fis_ship', icon: '/accessories/fis_ship.png?v=20261230b', name: 'سفينة الريّس', level: 20 }
  ],
  girl: [
    { id: 'gir_bow', icon: '/accessories/gir_bow.png?v=20261230b', name: 'فيونكة', level: 1 },
    { id: 'gir_bear', icon: '/accessories/gir_bear.png?v=20261230b', name: 'دبدوب', level: 5 },
    { id: 'gir_flower', icon: '/accessories/gir_flower.png?v=20261230b', name: 'وردة', level: 10 },
    { id: 'gir_bag', icon: '/accessories/gir_bag.png?v=20261230b', name: 'شنطة لولو', level: 20 }
  ],
  chameleon: [
    { id: 'cha_branch', icon: '/accessories/cha_branch.png?v=20261230b', name: 'غصن أخضر', level: 1 },
    { id: 'cha_butterfly', icon: '/accessories/cha_butterfly.png?v=20261230b', name: 'فراشة', level: 5 },
    { id: 'cha_tongue', icon: '/accessories/cha_tongue.png?v=20261230b', name: 'لسان الحرباية', level: 10 },
    { id: 'cha_eye', icon: '/accessories/cha_eye.png?v=20261230b', name: 'عين الحرباية', level: 20 }
  ]
};

function getAccessoryExpBonusPct(level) {
  const l = Math.max(1, Math.floor(Number(level) || 1));
  return Object.entries(ACCESSORY_TIERS)
    .filter(([unlockLevel]) => l >= Number(unlockLevel))
    .reduce((sum, [, tier]) => sum + tier.expBonusPct, 0);
}

function applyAccessoryExpBonus(baseExp, level) {
  const base = Math.max(0, Math.floor(Number(baseExp) || 0));
  const bonusPct = getAccessoryExpBonusPct(level);
  const bonusExp = Math.floor(base * bonusPct / 100);
  return { baseExp: base, bonusPct, bonusExp, totalExp: base + bonusExp };
}

// --- AVATAR FRAMES (Bespoke luminous tiers with SVG crest accents, not plain emoji circles) ---
const FRAMES = [
  { id: 'none', name: 'بدون إطار', tier: 'common', cost: 0, free: true, primary: '#64748b', secondary: '#334155', accent: '#cbd5e1', glow: 'rgba(148,163,184,0.25)', animated: false },
  { id: 'silver', name: 'الإطار الفضي', tier: 'common', cost: 40, free: false, primary: '#f1f5f9', secondary: '#64748b', accent: '#e2e8f0', glow: 'rgba(226,232,240,0.65)', animated: false },
  { id: 'gold', name: 'الإطار الذهبي', tier: 'rare', cost: 50, free: false, primary: '#fde68a', secondary: '#b45309', accent: '#fbbf24', glow: 'rgba(251,191,36,0.85)', animated: true },
  { id: 'ramadan', name: 'إطار رمضان', tier: 'rare', cost: 80, free: false, primary: '#10b981', secondary: '#064e3b', accent: '#fbbf24', glow: 'rgba(16,185,129,0.75)', animated: true },
  { id: 'ice', name: 'إطار الجليد', tier: 'rare', cost: 90, free: false, primary: '#bae6fd', secondary: '#0369a1', accent: '#38bdf8', glow: 'rgba(56,189,248,0.88)', animated: true },
  { id: 'neon', name: 'إطار النيون', tier: 'epic', cost: 90, free: false, primary: '#2dd4bf', secondary: '#ec4899', accent: '#a855f7', glow: 'rgba(236,72,153,0.9)', animated: true },
  { id: 'y2027', name: 'إطار 2027', tier: 'epic', cost: 100, free: false, primary: '#fb7185', secondary: '#7c3aed', accent: '#fbbf24', glow: 'rgba(251,113,133,0.88)', animated: true },
  { id: 'pharaoh', name: 'الإطار الفرعوني', tier: 'epic', cost: 120, free: false, primary: '#f59e0b', secondary: '#1e3a8a', accent: '#fde047', glow: 'rgba(245,158,11,0.9)', animated: true },
  { id: 'diamond', name: 'الإطار الألماسي', tier: 'epic', cost: 150, free: false, primary: '#e0f2fe', secondary: '#6366f1', accent: '#67e8f9', glow: 'rgba(103,232,249,0.95)', animated: true },
  { id: 'royal', name: 'الإطار الملكي', tier: 'legendary', cost: 160, free: false, primary: '#c084fc', secondary: '#581c87', accent: '#fbbf24', glow: 'rgba(192,132,252,0.95)', animated: true },
  { id: 'dragon', name: 'إطار التنين الناري', tier: 'legendary', cost: 180, free: false, primary: '#fb923c', secondary: '#991b1b', accent: '#fde047', glow: 'rgba(249,115,22,0.98)', animated: true },
  { id: 'crown', name: 'إطار التاج الملكي', tier: 'legendary', cost: 200, free: false, primary: '#fde047', secondary: '#b45309', accent: '#fff7ed', glow: 'rgba(253,224,71,0.98)', animated: true },
  { id: 'falcon', name: 'إطار الصقر الذهبي', tier: 'legendary', cost: 220, free: false, primary: '#facc15', secondary: '#713f12', accent: '#ffffff', glow: 'rgba(250,204,21,1)', animated: true }
];

const DEFAULT_UNLOCKED_FRAMES = ['none'];

// --- CARD BACK SKINS (Used BOTH in shop AND on the actual live table!) ---
const CARD_BACKS = [
  { id: 'classic', name: 'كاتش كلاسيك', cost: 0, free: true, type: 'image', image: '/cards/card_back.png', bg: 'linear-gradient(145deg,#f59e0b,#92400e)', border: '#fde68a', emblem: 'CATCH', pattern: 'classic' },
  { id: 'purple_radial', name: 'الموف الملكي', cost: 20, free: false, type: 'css', bg: 'radial-gradient(circle at 50% 45%,#a855f7 0%,#581c87 55%,#1e1b4b 100%)', border: '#d8b4fe', emblem: 'VIP', pattern: 'radial' },
  { id: 'gold_pharaoh', name: 'الذهب الفرعوني', cost: 20, free: false, type: 'css', bg: 'linear-gradient(135deg,#fde047 0%,#b45309 45%,#1e3a8a 100%)', border: '#fef08a', emblem: 'eye_of_horus', pattern: 'diamonds' },
  { id: 'crystal_blue', name: 'الأزرق الكريستالي', cost: 20, free: false, type: 'css', bg: 'linear-gradient(145deg,#38bdf8 0%,#1d4ed8 55%,#0c4a6e 100%)', border: '#bae6fd', emblem: '❖', pattern: 'grid' },
  { id: 'ruby_velvet', name: 'المخمل الأحمر', cost: 20, free: false, type: 'css', bg: 'radial-gradient(circle at 50% 35%,#f43f5e 0%,#9f1239 55%,#4c0519 100%)', border: '#fecdd3', emblem: '♛', pattern: 'stripes' }
];

const DEFAULT_UNLOCKED_BACKS = ['classic'];

// --- STICKER PACKS & STICKERS ---
const STICKER_PACKS = [
  { id: 'free', name: 'الباكدج المجانية', cost: 0, free: true, desc: '5 استيكرات كلاسيكية مجاناً' },
  { id: 'stars', name: 'باكدج النجوم', cost: 50, free: false, desc: '5 استيكرات مشاهير كوميدية' },
  { id: 'kings', name: 'باكدج الملوك', cost: 100, free: false, desc: '5 استيكرات الملوك الأسطورية' }
];

const DEFAULT_UNLOCKED_PACKS = ['free'];

const STICKERS = [
  { id: 'adel_catch', actor: 'عادل إمام', quote: 'كاتش! مش معايا', image: '/stickers/adel_catch.png', packId: 'free', sound: 'banter' },
  { id: 'henedi_shock', actor: 'محمد هنيدي', quote: 'يا لهوي! خد الكارت', image: '/stickers/henedi_shock.png', packId: 'free', sound: 'banter' },
  { id: 'lomby_kdab', actor: 'اللمبي', quote: 'كداب؟ أنا؟ أبداً', image: '/stickers/lomby_kdab.png', packId: 'free', sound: 'banter' },
  { id: 'alaa_dead', actor: 'علاء ولي الدين', quote: 'اعمل نفسك ميت', image: '/stickers/alaa_dead.png', packId: 'free', sound: 'banter' },
  { id: 'samir_lamma', actor: 'سمير غانم', quote: 'يا حلاوة! لمّة', image: '/stickers/samir_lamma.png', packId: 'free', sound: 'banter' },

  { id: 'hasan_shock', actor: 'حسن حسني', quote: 'إيه ده يا بني!', image: '/stickers/hasan_shock.png', packId: 'stars', sound: 'banter' },
  { id: 'helmy_blind', actor: 'أحمد حلمي', quote: 'أنا مش شايفك', image: '/stickers/helmy_blind.png', packId: 'stars', sound: 'banter' },
  { id: 'karim_hat', actor: 'كريم عبد العزيز', quote: 'هات انت!', image: '/stickers/karim_hat.png', packId: 'stars', sound: 'banter' },
  { id: 'chico_spin', actor: 'شيكو', quote: 'لف وارجع', image: '/stickers/chico_spin.png', packId: 'stars', sound: 'banter' },
  { id: 'hesham_peek', actor: 'هشام ماجد', quote: 'بص بصة', image: '/stickers/hesham_peek.png', packId: 'stars', sound: 'banter' },

  { id: 'akram_measure', actor: 'صلاح عبد الله', quote: 'على قد لحافك', image: '/stickers/akram_measure.png', packId: 'kings', sound: 'banter' },
  { id: 'bayoumi_stop', actor: 'بيومي فؤاد', quote: 'كفاية عليك!', image: '/stickers/bayoumi_stop.png', packId: 'kings', sound: 'banter' },
  { id: 'ramadan_king', actor: 'محمد رمضان', quote: 'أنا الملك هنا', image: '/stickers/ramadan_king.png', packId: 'kings', sound: 'banter' },
  { id: 'mekky_kabir', actor: 'يحيى الفخراني', quote: 'كبير أوي عليك', image: '/stickers/mekky_kabir.png', packId: 'kings', sound: 'banter' },
  { id: 'ashraf_special', actor: 'أحمد السقا', quote: 'اسبيشيال يا وحش', image: '/stickers/ashraf_special.png', packId: 'kings', sound: 'banter' }
];

// --- CONSUMABLES (Unified prices across UI, server, and messages!) ---
const CONSUMABLES = {
  name_change_card: {
    id: 'name_change_card',
    name: 'كارت تغيير الاسم',
    cost: 1200,
    currency: 'gems',
    desc: 'يُستخدم من الإعدادات لتغيير اسم حسابك نهائياً (كل كارت لتغيير واحد).'
  },
  reborn_card: {
    id: 'reborn_card',
    name: 'كارت الريبورن (Reborn)',
    cost: 500,
    currency: 'gems',
    levelPenalty: 20,
    desc: 'يفتح لك تغيير شخصيتك الأساسية مرة جديدة. لو ليفلك فوق 20 هينقص 20 ليفل، ولو 20 أو أقل مش هينقص حاجة.'
  }
};

// Real-money packs shown honestly as Coming Soon until Google Play Billing / server receipt validation is integrated
const STORE_TOPUP_PACKS = [
  { id: 'coins_sm', title: 'صرة كاتشايات صغيرة', amount: '+2,000 كاتشاية', priceEgp: '49.99 ج.م', comingSoon: true },
  { id: 'coins_lg', title: 'كيس كاتشايات كبير', amount: '+6,000 كاتشاية', priceEgp: '129.99 ج.م', comingSoon: true },
  { id: 'coins_xl', title: 'خزانة كاتشايات ملكية', amount: '+15,000 كاتشاية', priceEgp: '299.99 ج.م', comingSoon: true },
  { id: 'gems_sm', title: 'حفنة جواهر', amount: '+100 جوهرة', priceEgp: '49.99 ج.م', comingSoon: true },
  { id: 'gems_md', title: 'كيس جواهر', amount: '+220 جوهرة', priceEgp: '99.99 ج.م', comingSoon: true },
  { id: 'gems_lg', title: 'صندوق جواهر', amount: '+600 جوهرة', priceEgp: '199.99 ج.م', comingSoon: true },
  { id: 'gems_xl', title: 'كنز الجواهر', amount: '+1,300 جوهرة', priceEgp: '299.99 ج.م', comingSoon: true }
];

// --- TABLE TIERS & PRIZE-POOL ECONOMY (2026-12-29, Mohamed's decision) ---
// Coin prizes are funded ONLY from entry fees actually collected from human
// players at that table: the single winner takes the pool minus a 10% rake,
// losers get 0 coins. Total coins paid can therefore never exceed total
// fees collected, so alt-account collusion cannot mint coins.
//   casual fee 50:   4 humans -> pool 200,   winner 180   (was 200 + 3x50 minted)
//                    8 humans -> pool 400,   winner 360
//   pro fee 500:     4 humans -> pool 2,000, winner 1,800 (was 2,000 + 3x100)
//                    8 humans -> pool 4,000, winner 3,600
//   legend fee 2500: 4 humans -> pool 10,000, winner 9,000 (was 10,000 + 3x250)
//                    8 humans -> pool 20,000, winner 18,000
// A table containing original bots charges NO entry fee at all and pays
// training rewards only (0 coins/gems), so bot tables are free practice.
const PRIZE_RAKE_PCT = 10;
const TABLE_TIERS = [
  { id: 'casual', name: 'روم البرونز', fee: 50, rakePct: PRIZE_RAKE_PCT, winGems: 1, expWin: EXP_REWARDS.casualWin, expLoss: EXP_REWARDS.casualLoss, desc: 'دخول 50 كاتشاية • الفائز ياخد 90% من مجموع رسوم الطاولة + 1 جوهرة • الخاسر 0 كاتشاية' },
  { id: 'pro', name: 'روم المحترفين', fee: 500, rakePct: PRIZE_RAKE_PCT, winGems: 2, expWin: EXP_REWARDS.proWin, expLoss: EXP_REWARDS.proLoss, desc: 'دخول 500 كاتشاية • الفائز ياخد 90% من مجموع رسوم الطاولة + 2 جوهرة • الخاسر 0 كاتشاية' },
  { id: 'legend', name: 'روم VIP', fee: 2500, rakePct: PRIZE_RAKE_PCT, winGems: 10, expWin: EXP_REWARDS.legendWin, expLoss: EXP_REWARDS.legendLoss, desc: 'دخول 2,500 كاتشاية • الفائز ياخد 90% من مجموع رسوم الطاولة + 10 جواهر • الخاسر 0 كاتشاية' }
];

function getTierConfig(tierId) {
  return TABLE_TIERS.find(t => t.id === tierId) || TABLE_TIERS[0];
}

// Winner's coin prize from fees actually collected (never mints coins).
function computePrizePool(collectedFees, rakePct = PRIZE_RAKE_PCT) {
  const pool = Math.max(0, Math.floor(Number(collectedFees) || 0));
  const rake = Math.min(100, Math.max(0, Number(rakePct) || 0));
  return Math.floor(pool * (100 - rake) / 100);
}

// --- DAILY QUESTS (Server-tracked progress & authoritative rewards) ---
const QUESTS = [
  { id: 'q1', text: 'العب 3 جولات أونلاين اليوم', textEn: 'Play 3 online rounds today', target: 3, rewardType: 'gems', rewardAmount: 5, expReward: EXP_REWARDS.dailyQuest },
  { id: 'q2', text: 'اقفل لِمّة واحدة في جولة أونلاين', textEn: 'Complete 1 set in an online round', target: 1, rewardType: 'coins', rewardAmount: 40, expReward: EXP_REWARDS.dailyQuest },
  { id: 'q3', text: 'مكافأة الدخول اليومية المجانية', textEn: 'Daily free login bonus', target: 1, rewardType: 'coins', rewardAmount: 30, expReward: EXP_REWARDS.dailyQuest }
];

// --- LUCKY WHEEL ---
const WHEEL_SLICES = [
  { id: 0, label: '100 كاتشاية', type: 'coins', amount: 100, color: '#f59e0b', weight: 25 },
  { id: 1, label: '300 كاتشاية', type: 'coins', amount: 300, color: '#10b981', weight: 20 },
  { id: 2, label: '5 جواهر', type: 'gems', amount: 5, color: '#0284c7', weight: 15 },
  { id: 3, label: '500 كاتشاية', type: 'coins', amount: 500, color: '#8b5cf6', weight: 15 },
  { id: 4, label: '15 جوهرة', type: 'gems', amount: 15, color: '#ec4899', weight: 10 },
  { id: 5, label: '1,000 كاتشاية', type: 'coins', amount: 1000, color: '#ea580c', weight: 8 },
  { id: 6, label: '50 كاتشاية', type: 'coins', amount: 50, color: '#475569', weight: 5 },
  { id: 7, label: '2,500 كاتشاية', type: 'coins', amount: 2500, color: '#eab308', weight: 2 }
];

// --- 7-DAY STREAK ---
const STREAK_REWARDS = [
  { day: 1, text: '150 كاتشاية', type: 'coins', amount: 150 },
  { day: 2, text: '300 كاتشاية', type: 'coins', amount: 300 },
  { day: 3, text: '5 جواهر', type: 'gems', amount: 5 },
  { day: 4, text: '750 كاتشاية', type: 'coins', amount: 750 },
  { day: 5, text: '1,500 كاتشاية', type: 'coins', amount: 1500 },
  { day: 6, text: '15 جوهرة', type: 'gems', amount: 15 },
  { day: 7, text: '3,000 كاتشاية + 25 جوهرة', type: 'both', coins: 3000, gems: 25 }
];

// --- ACTION CARDS METADATA (Unified rules) ---
const ACTION_CARDS_META = {
  magnatees:    { name: 'مغناطيس', count: 3, color: 'teal', desc: 'اطلب رقم معاك يجيلك من كل اللاعبين (المناعة لا تمنعه)' },
  special:      { name: 'اسبيشيال', count: 3, color: 'teal', desc: 'اطلب أي رقم حتى لو مش معاك' },
  el3ab_tani:   { name: 'العب تاني', count: 3, color: 'teal', desc: 'دور إضافي فوراً' },
  od_le7afak:   { name: 'قد لحافك', count: 2, color: 'teal', desc: 'اسرق لِمّة برقم عدد كروت إيدك (بعد لعب هذا الكارت)' },
  badl_edain:   { name: 'بدل إيدي', count: 2, color: 'teal', desc: 'بدّل إيدك مع لاعب أو بدّل اتنين ببعض' },
  bos_bosa:     { name: 'بص بصة', count: 2, color: 'teal', desc: 'اختار كارت محدد من إيد منافسك وبص عليه سراً' },
  sayad:        { name: 'صياد', count: 2, color: 'teal', desc: 'اسحب كارت عشوائي من لاعب' },
  hat_enta:     { name: 'هات انت', count: 2, color: 'ruby', desc: 'رد فعل دفاعي فوري: لما حد يطلب منك تعكس الطلب وتاخد انت والدور يكمل عادي' },
  kefaya_3leik: { name: 'كفاية عليك', count: 2, color: 'ruby', desc: 'يوقف سلسلة لاعب بعد أول طلب ناجح' },
  joker:        { name: 'جوكر', count: 2, color: 'gold', desc: '3 كروت بنفس الرقم + جوكر = لِمّة سرية (احذر مواجهة الكارت اليتيم!)' },
  msh_shaifak:  { name: 'مش شايفك', count: 2, color: 'ruby', desc: 'تخطي الدور القادم للاعب مستهدف' },
  kdab:         { name: 'كداب', count: 2, color: 'ruby', desc: 'رد فعل دفاعي: كذبة واحدة بس لكل كارت كداب، وبعدها يترمي على الأرض في دورك' },
  mana3a:       { name: 'مناعة', count: 2, color: 'ruby', desc: 'حماية راوند كامل (دور كل خصم مرة) من كل طلب وأكشن إلا المغناطيس' },
  lef_w_erga3:  { name: 'لف وارجع', count: 2, color: 'ruby', desc: 'اعكس اتجاه اللعب' },
  herbaiya:     { name: 'الحرباية', count: 2, color: 'purple', desc: 'قلّد أي كارت أكشن نزل فعلاً على الأرض — بما فيه هات انت وكداب وجوكر (ما عدا الحرباية)' }
};

// Note: hat_enta & kdab are strictly reactive prompts (not arbitrary out-of-turn steals!)
const OUT_OF_TURN_ACTION_CARDS = ['msh_shaifak', 'mana3a', 'lef_w_erga3', 'kefaya_3leik'];

const QUICK_CHAT_PHRASES = [
  { id: 'c1', text: 'يا حلاوة اللِمّة!', emoji: '🔥' },
  { id: 'c2', text: 'هات الرقم اللي معاك بالذوق', emoji: '😏' },
  { id: 'c3', text: 'كاتش على أصوله!', emoji: '🚫' },
  { id: 'c4', text: 'عاش يا بطل!', emoji: '👏' },
  { id: 'c5', text: 'تركيز يا شباب', emoji: '☕' },
  { id: 'c6', text: 'مفاجأة جامدة!', emoji: '😱' },
  { id: 'c7', text: 'ضحك السنين', emoji: '😂' },
  { id: 'c8', text: 'استعد للجولة الجاية', emoji: '⚡' }
];

const CHAR_VOICE_EMOTES = {
  saeedi: { label: 'زئير الصعيد', wave: 'triangle', notes: [130, 110, 95], dur: 0.19 },
  qahwagy: { label: 'رنّة الفنجان', wave: 'sine', notes: [523, 659, 523], dur: 0.12 },
  fan: { label: 'صفارة التشجيع', wave: 'sine', notes: [660, 880, 990], dur: 0.14 },
  grandma: { label: 'يا حلاوة!', wave: 'sine', notes: [440, 494, 523], dur: 0.15 },
  pharaoh: { label: 'بوق الفرعون', wave: 'sawtooth', notes: [196, 262, 392], dur: 0.2 },
  kid: { label: 'شقاوة!', wave: 'square', notes: [587, 784, 988], dur: 0.1 },
  nubian: { label: 'إيقاع النوبة', wave: 'triangle', notes: [262, 330, 392, 523], dur: 0.12 },
  fisherman: { label: 'صفارة البحر', wave: 'sine', notes: [220, 293, 330], dur: 0.16 },
  girl: { label: 'نغمة لولو', wave: 'sine', notes: [784, 988, 1175], dur: 0.12 },
  chameleon: { label: 'صوت الحرباية', wave: 'triangle', notes: [330, 415, 523, 415], dur: 0.1 }
};

function getCharIdFromAvatar(av) {
  if (typeof av !== 'string') return null;
  const m = av.match(/avatars\/([a-z0-9_]+)\.png/i);
  if (m && CHARACTER_ACCESSORIES[m[1]]) return m[1];
  const byId = AVATARS.find(a => a.id === av || a.image === av);
  return byId ? byId.id : null;
}

function getAvatarByIdOrImage(val) {
  if (typeof val !== 'string') return AVATARS[0];
  return AVATARS.find(a => a.id === val || a.image === val) || AVATARS[0];
}

function getPublicCatalog() {
  return {
    timezone: EGYPT_TIMEZONE,
    avatars: AVATARS,
    accessoryTiers: ACCESSORY_TIERS,
    accessories: CHARACTER_ACCESSORIES,
    frames: FRAMES,
    cardBacks: CARD_BACKS,
    stickerPacks: STICKER_PACKS,
    stickers: STICKERS,
    consumables: CONSUMABLES,
    topupPacks: STORE_TOPUP_PACKS,
    tableTiers: TABLE_TIERS,
    prizeRakePct: PRIZE_RAKE_PCT,
    quests: QUESTS,
    wheelSlices: WHEEL_SLICES.map(({ weight, ...rest }) => rest),
    streakRewards: STREAK_REWARDS,
    expRewards: EXP_REWARDS,
    levelUpReward: LEVEL_UP_REWARD,
    levelTitles: LEVEL_TITLES,
    actionCards: ACTION_CARDS_META,
    outOfTurnCards: OUT_OF_TURN_ACTION_CARDS,
    quickChats: QUICK_CHAT_PHRASES,
    charVoiceEmotes: CHAR_VOICE_EMOTES
  };
}

module.exports = {
  EGYPT_TIMEZONE,
  getCairoDateStr,
  getCairoYesterdayStr,
  LEVEL_TITLES,
  EXP_REWARDS,
  LEVEL_UP_REWARD,
  getLevelUpReward,
  getAccessoryExpBonusPct,
  applyAccessoryExpBonus,
  getExpForLevel,
  getLevelInfo,
  getVipRank,
  OWNER_USERNAME,
  OWNER_LEVEL,
  OWNER_EXP,
  isOwnerUsername,
  normalizeUsernameKey,
  isReservedOwnerName,
  isOwnerNameVariant,
  AVATARS,
  DEFAULT_UNLOCKED_AVATARS,
  ACCESSORY_TIERS,
  CHARACTER_ACCESSORIES,
  FRAMES,
  DEFAULT_UNLOCKED_FRAMES,
  CARD_BACKS,
  DEFAULT_UNLOCKED_BACKS,
  STICKER_PACKS,
  DEFAULT_UNLOCKED_PACKS,
  STICKERS,
  CONSUMABLES,
  STORE_TOPUP_PACKS,
  TABLE_TIERS,
  PRIZE_RAKE_PCT,
  computePrizePool,
  getTierConfig,
  QUESTS,
  WHEEL_SLICES,
  STREAK_REWARDS,
  ACTION_CARDS_META,
  OUT_OF_TURN_ACTION_CARDS,
  QUICK_CHAT_PHRASES,
  CHAR_VOICE_EMOTES,
  getCharIdFromAvatar,
  getAvatarByIdOrImage,
  getPublicCatalog
};
