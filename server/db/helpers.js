const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const config = require('../config');
const catalog = require('../../shared/catalog');

async function hashPassword(password) {
  return bcrypt.hash(String(password), config.BCRYPT_COST);
}

async function verifyPassword(password, hash) {
  if (!password || !hash) return false;
  return bcrypt.compare(String(password), String(hash));
}

function generateToken() {
  return 'tok_' + crypto.randomBytes(32).toString('hex');
}

function generateAdminSessionToken() {
  return 'adm_' + crypto.randomBytes(32).toString('hex');
}

// Session tokens are stored ONLY as this hash ('sha256:<hex>'), never in
// plaintext: a leaked store.json / DB dump / backup cannot be replayed as a
// login. Legacy plaintext rows are migrated on startup / first use, so
// existing sessions keep working without forcing everyone to log in again.
function hashSessionToken(token) {
  return 'sha256:' + crypto.createHash('sha256').update('catch_sess_v1:' + String(token || '')).digest('hex');
}

function isHashedSessionToken(stored) {
  return typeof stored === 'string' && stored.startsWith('sha256:');
}

function hashRecoveryCode(code) {
  const normalized = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return crypto.createHash('sha256').update('catch_rc_v3:' + normalized).digest('hex');
}

function generateRecoveryCodes(count = 8) {
  // 12 chars from a 32-symbol unambiguous alphabet = 60 bits (was 8 chars /
  // ~40 bits). Old 8-char codes already issued keep working: verification
  // hashes whatever was typed, so only NEW codes get the longer format.
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const plain = [];
  const hashes = [];
  for (let i = 0; i < count; i++) {
    let raw = '';
    for (let j = 0; j < 12; j++) {
      raw += alphabet[crypto.randomInt(0, alphabet.length)];
    }
    const formatted = `${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
    plain.push(formatted);
    hashes.push(hashRecoveryCode(formatted));
  }
  return { plain, hashes };
}

function normalizeArray(val, fallback) {
  if (Array.isArray(val)) return Array.from(new Set(val.filter(Boolean)));
  if (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val);
      if (Array.isArray(parsed)) return Array.from(new Set(parsed.filter(Boolean)));
    } catch (e) {}
  }
  return [...fallback];
}

function normalizeObj(val) {
  if (val && typeof val === 'object' && !Array.isArray(val)) return val;
  if (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
    } catch (e) {}
  }
  return {};
}

function validateUsername(raw) {
  const clean = String(raw || '').replace(/[\u0000-\u001F\u007F<>'"`&/\\]/g, '').trim();
  if (clean.length < 3 || clean.length > 20) {
    throw new Error('اسم المستخدم يجب أن يكون بين 3 و 20 حرفاً');
  }
  if (/^bot_/i.test(clean)) {
    throw new Error('هذا الاسم محجوز للنظام');
  }
  if (catalog.isOwnerNameVariant(clean)) {
    throw new Error('هذا الاسم محجوز لصاحب اللعبة');
  }
  return clean;
}

function validatePassword(raw) {
  const pwd = String(raw || '');
  if (pwd.length < 6 || pwd.length > 100) {
    throw new Error('كلمة المرور يجب أن تكون بين 6 و 100 حرف');
  }
  return pwd;
}

function buildQuestState(user, today = catalog.getCairoDateStr()) {
  const qData = normalizeObj(user.quest_data);
  const progressMap = qData.date === today && qData.progress ? qData.progress : {};
  const claimedMap = qData.date === today && qData.claimed ? qData.claimed : {};

  return catalog.QUESTS.map(q => {
    const isDaily = q.id === 'q3';
    const progress = isDaily ? q.target : Math.min(q.target, Math.max(0, Number(progressMap[q.id] || 0)));
    const claimed = isDaily
      ? user.last_daily_claim === today
      : Boolean(claimedMap[q.id]);
    return {
      ...q,
      progress,
      claimed,
      canClaim: !claimed && progress >= q.target
    };
  });
}

function sanitizeUser(user) {
  if (!user) return null;
  const today = catalog.getCairoDateStr();
  const exp = Math.max(0, Math.floor(Number(user.exp) || 0));
  const levelInfo = catalog.getLevelInfo(exp);
  const unlockedAvatars = normalizeArray(user.unlocked_avatars, catalog.DEFAULT_UNLOCKED_AVATARS);
  // Ensure free avatars are always included
  for (const freeId of catalog.DEFAULT_UNLOCKED_AVATARS) {
    if (!unlockedAvatars.includes(freeId)) unlockedAvatars.push(freeId);
  }
  const unlockedFrames = normalizeArray(user.unlocked_frames, catalog.DEFAULT_UNLOCKED_FRAMES);
  if (!unlockedFrames.includes('none')) unlockedFrames.unshift('none');

  const unlockedBacks = normalizeArray(user.unlocked_backs, catalog.DEFAULT_UNLOCKED_BACKS);
  if (!unlockedBacks.includes('classic')) unlockedBacks.unshift('classic');

  const unlockedPacks = normalizeArray(user.unlocked_packs, catalog.DEFAULT_UNLOCKED_PACKS);
  if (!unlockedPacks.includes('free')) unlockedPacks.unshift('free');

  const avatarObj = catalog.getAvatarByIdOrImage(user.avatar);
  const activeFrame = unlockedFrames.includes(user.active_frame) ? user.active_frame : 'none';
  const activeCardBack = unlockedBacks.includes(user.active_card_back) ? user.active_card_back : 'classic';
  const recoveryHashes = normalizeArray(user.recovery_codes_hash, []);

  return {
    id: Number(user.id),
    username: user.username,
    avatar: avatarObj.image,
    avatar_id: avatarObj.id,
    character_locked: Boolean(user.character_locked),
    active_frame: activeFrame,
    active_card_back: activeCardBack,
    coins: Math.max(0, Math.floor(Number(user.coins) || 0)),
    gems: Math.max(0, Math.floor(Number(user.gems) || 0)),
    exp,
    level: levelInfo.level,
    level_info: levelInfo,
    games_played: Math.max(0, Math.floor(Number(user.games_played) || 0)),
    games_won: Math.max(0, Math.floor(Number(user.games_won) || 0)),
    sets_completed: Math.max(0, Math.floor(Number(user.sets_completed) || 0)),
    vip_rank: catalog.getVipRank(user.games_won),
    name_change_cards: Math.max(0, Math.floor(Number(user.name_change_cards) || 0)),
    unlocked_avatars: unlockedAvatars,
    unlocked_frames: unlockedFrames,
    unlocked_backs: unlockedBacks,
    unlocked_packs: unlockedPacks,
    quests: buildQuestState(user, today),
    last_spin_date: user.last_spin_date || null,
    has_spun_today: user.last_spin_date === today,
    extra_wheel_spins: Math.max(0, Math.floor(Number(user.extra_wheel_spins) || 0)),
    login_streak: Math.min(7, Math.max(1, Number(user.login_streak) || 1)),
    last_streak_claim_date: user.last_streak_claim_date || null,
    recovery_codes_remaining: recoveryHashes.length,
    is_banned: Boolean(user.is_banned),
    is_admin: Boolean(user.is_admin),
    created_at: user.created_at,
    last_login: user.last_login
  };
}

/**
 * Strictly public view of any player — NEVER exposes coins, gems, password_hash, tokens, or friend requests!
 */
function toPublicProfile(user) {
  if (!user) return null;
  const safe = sanitizeUser(user);
  return {
    id: safe.id,
    username: safe.username,
    avatar: safe.avatar,
    avatar_id: safe.avatar_id,
    active_frame: safe.active_frame,
    exp: safe.exp,
    level: safe.level,
    level_info: safe.level_info,
    vip_rank: safe.vip_rank,
    games_played: safe.games_played,
    games_won: safe.games_won,
    sets_completed: safe.sets_completed,
    unlocked_avatars_count: safe.unlocked_avatars.length,
    unlocked_frames_count: safe.unlocked_frames.length
  };
}

function nowIso() {
  return new Date().toISOString();
}

function computeStreakInfo(user) {
  const today = catalog.getCairoDateStr();
  const yesterday = catalog.getCairoYesterdayStr();
  const rawStreak = Math.max(1, Math.min(7, Number(user.login_streak) || 1));
  const lastClaim = user.last_streak_claim_date || null;
  const canClaimToday = lastClaim !== today;

  let effectiveStreak = rawStreak;
  let activeDay = rawStreak;

  if (lastClaim && lastClaim !== today && lastClaim !== yesterday) {
    effectiveStreak = 1;
    activeDay = 1;
  } else if (canClaimToday) {
    activeDay = lastClaim === yesterday ? (rawStreak >= 7 ? 1 : rawStreak + 1) : 1;
  }

  return {
    streak: effectiveStreak,
    activeDay: Math.min(7, Math.max(1, activeDay)),
    canClaimToday,
    lastClaimDate: lastClaim,
    rewards: catalog.STREAK_REWARDS
  };
}

// --- LUCKY WHEEL CONFIG (admin-tunable, persisted server-side) ---
// `weight` is the slice's stop probability in percent; all slices must sum to 100.
function wheelSliceLabel(type, amount) {
  const unit = type === 'gems' ? (amount === 1 ? 'جوهرة' : 'جواهر') : 'عملة';
  return `${Number(amount).toLocaleString('en-US')} ${unit}`;
}

function defaultWheelSlices() {
  return catalog.WHEEL_SLICES.map(s => ({ ...s }));
}

// Throws an Arabic, admin-facing error on any invalid input; returns normalized slices.
function validateWheelSlices(input) {
  const expected = catalog.WHEEL_SLICES.length;
  if (!Array.isArray(input) || input.length !== expected) {
    throw new Error(`عجلة الحظ لازم تكون ${expected} شرائح بالظبط.`);
  }
  const slices = input.map((raw, i) => {
    const s = raw && typeof raw === 'object' ? raw : {};
    const type = s.type === 'gems' ? 'gems' : s.type === 'coins' ? 'coins' : null;
    if (!type) throw new Error(`الشريحة ${i + 1}: نوع الجائزة لازم يكون عملات أو جواهر.`);
    const amount = Math.floor(Number(s.amount));
    if (!Number.isFinite(amount) || amount < 1 || amount > 1000000) {
      throw new Error(`الشريحة ${i + 1}: قيمة الجائزة لازم تكون رقم من 1 لحد 1,000,000.`);
    }
    const color = String(s.color || '').trim().toLowerCase();
    if (!/^#[0-9a-f]{6}$/.test(color)) {
      throw new Error(`الشريحة ${i + 1}: اللون لازم يكون بصيغة #RRGGBB.`);
    }
    const weight = Math.round(Number(s.weight) * 100) / 100;
    if (!Number.isFinite(weight) || weight < 0 || weight > 100) {
      throw new Error(`الشريحة ${i + 1}: النسبة لازم تكون من 0% لحد 100%.`);
    }
    return { id: i, label: wheelSliceLabel(type, amount), type, amount, color, weight };
  });
  const total = Math.round(slices.reduce((sum, s) => sum + s.weight, 0) * 100) / 100;
  if (Math.abs(total - 100) > 0.001) {
    throw new Error(`مجموع نسب العجلة لازم يكون 100% بالظبط، والمجموع الحالي ${total}%. عدّل النسب وحاول تاني.`);
  }
  return slices;
}

// Stored config -> usable slices; anything missing/invalid falls back to catalog defaults.
function resolveWheelSlices(stored) {
  try {
    return validateWheelSlices(stored);
  } catch (e) {
    return defaultWheelSlices();
  }
}

function rollWheelSlice(slices, random = Math.random) {
  const usable = resolveWheelSlices(slices);
  const totalWeight = usable.reduce((sum, s) => sum + s.weight, 0);
  let r = random() * totalWeight;
  for (let i = 0; i < usable.length; i++) {
    if (r < usable[i].weight) {
      return { sliceIndex: i, reward: usable[i], wheelSlices: usable };
    }
    r -= usable[i].weight;
  }
  const last = usable.length - 1;
  return { sliceIndex: last, reward: usable[last], wheelSlices: usable };
}

module.exports = {
  hashPassword,
  verifyPassword,
  generateToken,
  hashSessionToken,
  isHashedSessionToken,
  generateAdminSessionToken,
  hashRecoveryCode,
  generateRecoveryCodes,
  normalizeArray,
  normalizeObj,
  validateUsername,
  validatePassword,
  buildQuestState,
  sanitizeUser,
  toPublicProfile,
  nowIso,
  computeStreakInfo,
  defaultWheelSlices,
  validateWheelSlices,
  resolveWheelSlices,
  rollWheelSlice
};
