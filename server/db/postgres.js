/**
 * CATCH v3 — PostgreSQL Production Database Adapter
 * Automatically activated when DATABASE_URL is configured (e.g., Railway PostgreSQL plugin).
 * Uses real SQL transactions with SELECT ... FOR UPDATE row locking so economy operations
 * are 100% atomic and race-condition proof under heavy concurrent load.
 */

const { Pool } = require('pg');
const config = require('../config');
const catalog = require('../../shared/catalog');
const H = require('./helpers');

class PostgresStore {
  constructor(connectionString = config.DATABASE_URL) {
    this.adapterName = 'postgresql';
    const isLocal = /localhost|127\.0\.0\.1/.test(connectionString);
    this.pool = new Pool({
      connectionString,
      max: 15,
      ssl: isLocal ? false : { rejectUnauthorized: false }
    });
  }

  async init() {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username TEXT NOT NULL,
        username_lower TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        avatar TEXT NOT NULL DEFAULT '/avatars/saeedi.png',
        character_locked BOOLEAN NOT NULL DEFAULT FALSE,
        active_frame TEXT NOT NULL DEFAULT 'none',
        active_card_back TEXT NOT NULL DEFAULT 'classic',
        coins INTEGER NOT NULL DEFAULT 500 CHECK (coins >= 0),
        gems INTEGER NOT NULL DEFAULT 30 CHECK (gems >= 0),
        exp INTEGER NOT NULL DEFAULT 0 CHECK (exp >= 0),
        level_rewarded_up_to INTEGER,
        games_played INTEGER NOT NULL DEFAULT 0,
        games_won INTEGER NOT NULL DEFAULT 0,
        sets_completed INTEGER NOT NULL DEFAULT 0,
        name_change_cards INTEGER NOT NULL DEFAULT 0 CHECK (name_change_cards >= 0),
        unlocked_avatars JSONB NOT NULL DEFAULT '["saeedi","kid"]'::jsonb,
        unlocked_frames JSONB NOT NULL DEFAULT '["none"]'::jsonb,
        unlocked_backs JSONB NOT NULL DEFAULT '["classic"]'::jsonb,
        unlocked_packs JSONB NOT NULL DEFAULT '["free"]'::jsonb,
        quest_data JSONB NOT NULL DEFAULT '{}'::jsonb,
        last_daily_claim TEXT,
        last_spin_date TEXT,
        extra_wheel_spins INTEGER NOT NULL DEFAULT 0 CHECK (extra_wheel_spins >= 0),
        extra_wheel_spins_granted BOOLEAN NOT NULL DEFAULT FALSE,
        login_streak INTEGER NOT NULL DEFAULT 1,
        last_streak_claim_date TEXT,
        bot_exp_date TEXT,
        bot_exp_count INTEGER NOT NULL DEFAULT 0,
        friends JSONB NOT NULL DEFAULT '[]'::jsonb,
        friend_requests JSONB NOT NULL DEFAULT '[]'::jsonb,
        recovery_codes_hash JSONB NOT NULL DEFAULT '[]'::jsonb,
        is_banned BOOLEAN NOT NULL DEFAULT FALSE,
        is_admin BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        last_login TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      ALTER TABLE users ALTER COLUMN gems SET DEFAULT 30;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS extra_wheel_spins INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS extra_wheel_spins_granted BOOLEAN NOT NULL DEFAULT FALSE;
      CREATE TABLE IF NOT EXISTS sessions (
        token TEXT PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        expires_at TIMESTAMPTZ NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
      CREATE TABLE IF NOT EXISTS wallet_ledger (
        id BIGSERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        delta_coins INTEGER NOT NULL DEFAULT 0,
        delta_gems INTEGER NOT NULL DEFAULT 0,
        delta_exp INTEGER NOT NULL DEFAULT 0,
        coins_after INTEGER NOT NULL,
        gems_after INTEGER NOT NULL,
        exp_after INTEGER NOT NULL,
        reason TEXT NOT NULL,
        item_id TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_ledger_user ON wallet_ledger(user_id);
      CREATE TABLE IF NOT EXISTS matches (
        id BIGSERIAL PRIMARY KEY,
        room_code TEXT,
        tier TEXT,
        winner_ids JSONB,
        player_count INTEGER,
        is_bot_training BOOLEAN NOT NULL DEFAULT FALSE,
        ended_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
    await this.pool.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS level_rewarded_up_to INTEGER');
    // Smooth migration: hash legacy plaintext session tokens in place.
    // Players keep the same token; only the stored form changes.
    await this.pool.query(
      `UPDATE sessions
       SET token = 'sha256:' || encode(sha256(('catch_sess_v1:' || token)::bytea), 'hex')
       WHERE token NOT LIKE 'sha256:%'`
    );
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS admin_audit_log (
        id BIGSERIAL PRIMARY KEY,
        action TEXT NOT NULL,
        ip TEXT,
        target_user_id INTEGER,
        details JSONB,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_admin_audit_created ON admin_audit_log(created_at DESC);
    `);
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
    console.log('🐘 [DB] PostgreSQL adapter connected and schema verified');
  }

  async flush() {
    // PostgreSQL commits are durable immediately.
  }

  async _withTx(fn) {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const res = await fn(client);
      await client.query('COMMIT');
      return res;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async _ledger(client, { userId, deltaCoins = 0, deltaGems = 0, deltaExp = 0, coinsAfter, gemsAfter, expAfter, reason, itemId = null }) {
    await client.query(
      `INSERT INTO wallet_ledger (user_id, delta_coins, delta_gems, delta_exp, coins_after, gems_after, exp_after, reason, item_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [userId, deltaCoins, deltaGems, deltaExp, coinsAfter, gemsAfter, expAfter, reason, itemId]
    );
  }

  // Level-up coins/gems: once per level ever (level_rewarded_up_to high-water mark,
  // so Reborn cannot re-farm). Pre-existing accounts (NULL, incl. owner Lv99) are
  // baselined at their pre-gain level: no retroactive payout. u = post-gain row.
  async _grantLevelUpRewards(client, u, levelBefore, levelAfter) {
    const rewards = [];
    const baseline = u.level_rewarded_up_to == null ? levelBefore : u.level_rewarded_up_to;
    const start = Math.max(baseline, levelBefore);
    let current = u;
    for (let level = start + 1; level <= levelAfter; level++) {
      const reward = catalog.getLevelUpReward(level);
      const { rows } = await client.query(
        'UPDATE users SET coins=coins+$1, gems=gems+$2, level_rewarded_up_to=$3 WHERE id=$4 RETURNING *',
        [reward.coins, reward.gems, level, u.id]
      );
      current = rows[0];
      await this._ledger(client, {
        userId: u.id, deltaCoins: reward.coins, deltaGems: reward.gems, deltaExp: 0,
        coinsAfter: current.coins, gemsAfter: current.gems, expAfter: current.exp,
        reason: 'level_up_reward', itemId: String(level)
      });
      rewards.push(reward);
    }
    const highWater = Math.max(baseline, levelAfter);
    if (current.level_rewarded_up_to !== highWater) {
      const { rows } = await client.query(
        'UPDATE users SET level_rewarded_up_to=$1 WHERE id=$2 RETURNING *', [highWater, u.id]
      );
      current = rows[0];
    }
    return { rewards, user: current };
  }

  async _createSession(client, userId) {
    await client.query('DELETE FROM sessions WHERE user_id = $1 OR expires_at <= NOW()', [userId]);
    const token = H.generateToken();
    const expiresAt = new Date(Date.now() + config.SESSION_TTL_DAYS * 86400000);
    await client.query('INSERT INTO sessions (token, user_id, expires_at) VALUES ($1,$2,$3)', [H.hashSessionToken(token), userId, expiresAt]);
    return token;
  }

  async registerUser(username, password) {
    const clean = H.validateUsername(username);
    const pwd = H.validatePassword(password);
    const hash = await H.hashPassword(pwd);
    const { plain: recoveryCodes, hashes } = H.generateRecoveryCodes(8);
    try {
      return await this._withTx(async (client) => {
        const ownerExp = catalog.isOwnerUsername(clean) ? catalog.OWNER_EXP : 0;
        const { rows } = await client.query(
          `INSERT INTO users (username, username_lower, password_hash, exp, level_rewarded_up_to, unlocked_avatars, recovery_codes_hash, extra_wheel_spins, extra_wheel_spins_granted)
           VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7::jsonb,$8,$9) RETURNING *`,
          [clean, clean.toLowerCase(), hash, ownerExp, ownerExp ? catalog.OWNER_LEVEL : 1, JSON.stringify(catalog.DEFAULT_UNLOCKED_AVATARS), JSON.stringify(hashes), ownerExp ? 10 : 0, Boolean(ownerExp)]
        );
        const u = rows[0];
        const token = await this._createSession(client, u.id);
        await this._ledger(client, {
          userId: u.id, deltaCoins: 500, deltaGems: 30, deltaExp: ownerExp,
          coinsAfter: 500, gemsAfter: 30, expAfter: ownerExp,
          reason: ownerExp ? 'owner_level_99_grant' : 'register_welcome'
        });
        return { token, user: H.sanitizeUser(u), recoveryCodes };
      });
    } catch (err) {
      if (err.code === '23505') throw new Error('اسم المستخدم محجوز بالفعل! اختر اسماً آخر.');
      throw err;
    }
  }

  async loginUser(username, password) {
    const clean = String(username || '').trim().toLowerCase();
    const { rows } = await this.pool.query('SELECT * FROM users WHERE username_lower = $1', [clean]);
    const user = rows[0];
    if (!user) throw new Error('اسم المستخدم أو كلمة المرور غير صحيحة');
    if (user.is_banned) throw new Error('تم حظر هذا الحساب من اللعب! يرجى التواصل مع الإدارة.');
    const ok = await H.verifyPassword(password, user.password_hash);
    if (!ok) throw new Error('اسم المستخدم أو كلمة المرور غير صحيحة');

    return this._withTx(async (client) => {
      const { rows: updated } = await client.query(
        'UPDATE users SET last_login = NOW() WHERE id = $1 AND is_banned = FALSE RETURNING *',
        [user.id]
      );
      if (!updated[0]) throw new Error('تم حظر هذا الحساب من اللعب!');
      let current = updated[0];
      // Owner account: one-time server-side EXP grant to level 99 (ledger-checked,
      // so a later Reborn still drops 20 levels normally and is not re-granted).
      if (catalog.isOwnerUsername(current.username) && current.exp < catalog.OWNER_EXP) {
        const { rows: granted } = await client.query(
          "SELECT 1 FROM wallet_ledger WHERE user_id = $1 AND reason = 'owner_level_99_grant' LIMIT 1",
          [current.id]
        );
        if (!granted[0]) {
          const { rows: topped } = await client.query(
            'UPDATE users SET exp = $1, level_rewarded_up_to = $3 WHERE id = $2 RETURNING *',
            [catalog.OWNER_EXP, current.id, catalog.OWNER_LEVEL]
          );
          await this._ledger(client, {
            userId: current.id, deltaExp: catalog.OWNER_EXP - current.exp,
            coinsAfter: current.coins, gemsAfter: current.gems, expAfter: catalog.OWNER_EXP,
            reason: 'owner_level_99_grant'
          });
          current = topped[0];
        }
      }
      // Owner account: one-time grant of 10 extra wheel spins (flag-guarded).
      if (catalog.isOwnerUsername(current.username) && !current.extra_wheel_spins_granted) {
        const { rows: spun } = await client.query(
          'UPDATE users SET extra_wheel_spins = extra_wheel_spins + 10, extra_wheel_spins_granted = TRUE WHERE id = $1 AND extra_wheel_spins_granted = FALSE RETURNING *',
          [current.id]
        );
        if (spun[0]) {
          await this._ledger(client, {
            userId: current.id, deltaCoins: 0, deltaGems: 0, deltaExp: 0,
            coinsAfter: current.coins, gemsAfter: current.gems, expAfter: current.exp,
            reason: 'owner_extra_wheel_spins_grant'
          });
          current = spun[0];
        }
      }
      const token = await this._createSession(client, user.id);
      return { token, user: H.sanitizeUser(current) };
    });
  }

  async getUserByToken(token) {
    if (!token || typeof token !== 'string') return null;
    const hashed = H.hashSessionToken(token);
    const { rows } = await this.pool.query(
      `SELECT u.*, s.token AS _session_stored FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token IN ($1, $2) AND s.expires_at > NOW() AND u.is_banned = FALSE`,
      [hashed, token]
    );
    if (!rows[0]) return null;
    if (rows[0]._session_stored === token) {
      // Legacy plaintext row: upgrade it so it is never stored raw again.
      await this.pool.query('UPDATE sessions SET token = $1 WHERE token = $2', [hashed, token]).catch(() => {});
    }
    const { _session_stored, ...user } = rows[0];
    if (catalog.isOwnerUsername(user.username) && !user.extra_wheel_spins_granted) {
      const { rows: spun } = await this.pool.query(
        'UPDATE users SET extra_wheel_spins = extra_wheel_spins + 10, extra_wheel_spins_granted = TRUE WHERE id = $1 AND extra_wheel_spins_granted = FALSE RETURNING *',
        [user.id]
      );
      if (spun[0]) return H.sanitizeUser(spun[0]);
    }
    return H.sanitizeUser(user);
  }

  async logoutToken(token) {
    if (!token) return;
    await this.pool.query('DELETE FROM sessions WHERE token IN ($1, $2)', [H.hashSessionToken(token), token]);
  }

  async getUserById(id) {
    const num = Number(id);
    if (!Number.isInteger(num) || num <= 0) return null;
    const { rows } = await this.pool.query('SELECT * FROM users WHERE id = $1', [num]);
    return rows[0] ? H.sanitizeUser(rows[0]) : null;
  }

  async getPublicProfile(id) {
    const num = Number(id);
    if (!Number.isInteger(num) || num <= 0) return null;
    const { rows } = await this.pool.query('SELECT * FROM users WHERE id = $1 AND is_banned = FALSE', [num]);
    return rows[0] ? H.toPublicProfile(rows[0]) : null;
  }

  async isUsernameTaken(name, excludeUserId = null) {
    if (catalog.isOwnerNameVariant(name)) return true;
    const q = String(name || '').trim().toLowerCase();
    if (!q) return false;
    const { rows } = await this.pool.query(
      'SELECT id FROM users WHERE username_lower = $1',
      [q]
    );
    if (!rows[0]) return false;
    if (excludeUserId && Number(rows[0].id) === Number(excludeUserId)) return false;
    return true;
  }

  async changePassword(userId, oldPassword, newPassword, keepToken = null) {
    const cleanNew = H.validatePassword(newPassword);
    const { rows } = await this.pool.query('SELECT password_hash FROM users WHERE id = $1', [Number(userId)]);
    if (!rows[0]) throw new Error('الحساب غير موجود');
    const ok = await H.verifyPassword(oldPassword, rows[0].password_hash);
    if (!ok) throw new Error('كلمة المرور الحالية غير صحيحة');
    const newHash = await H.hashPassword(cleanNew);
    await this._withTx(async (client) => {
      await client.query('UPDATE users SET password_hash = $1 WHERE id = $2', [newHash, Number(userId)]);
      if (keepToken) {
        await client.query('DELETE FROM sessions WHERE user_id = $1 AND token NOT IN ($2, $3)', [Number(userId), H.hashSessionToken(keepToken), keepToken]);
      } else {
        await client.query('DELETE FROM sessions WHERE user_id = $1', [Number(userId)]);
      }
    });
    return true;
  }

  async recoverAccountWithCode(username, recoveryCode, newPassword) {
    const cleanNew = H.validatePassword(newPassword);
    const targetHash = H.hashRecoveryCode(recoveryCode);
    const newPassHash = await H.hashPassword(cleanNew);
    return this._withTx(async (client) => {
      const { rows } = await client.query('SELECT * FROM users WHERE username_lower = $1 FOR UPDATE', [String(username || '').trim().toLowerCase()]);
      const u = rows[0];
      if (!u || u.is_banned) throw new Error('البيانات غير صحيحة أو الكود مستخدم من قبل');
      const list = H.normalizeArray(u.recovery_codes_hash, []);
      const idx = list.indexOf(targetHash);
      if (idx === -1) throw new Error('البيانات غير صحيحة أو الكود مستخدم من قبل');
      list.splice(idx, 1);
      const { rows: updated } = await client.query(
        'UPDATE users SET recovery_codes_hash = $1::jsonb, password_hash = $2, last_login = NOW() WHERE id = $3 RETURNING *',
        [JSON.stringify(list), newPassHash, u.id]
      );
      const token = await this._createSession(client, u.id);
      return { token, user: H.sanitizeUser(updated[0]) };
    });
  }

  async regenerateRecoveryCodes(userId, currentPassword) {
    const { rows } = await this.pool.query('SELECT password_hash FROM users WHERE id = $1', [Number(userId)]);
    if (!rows[0]) throw new Error('الحساب غير موجود');
    if (!(await H.verifyPassword(currentPassword, rows[0].password_hash))) throw new Error('كلمة المرور غير صحيحة');
    const { plain, hashes } = H.generateRecoveryCodes(8);
    await this.pool.query('UPDATE users SET recovery_codes_hash = $1::jsonb WHERE id = $2', [JSON.stringify(hashes), Number(userId)]);
    return { recoveryCodes: plain, remaining: hashes.length };
  }

  async purchaseItem(userId, type, itemId) {
    return this._withTx(async (client) => {
      const { rows } = await client.query('SELECT * FROM users WHERE id = $1 FOR UPDATE', [Number(userId)]);
      const u = rows[0];
      if (!u || u.is_banned) throw new Error('الحساب غير موجود أو محظور');

      let cost = 0; let deltaExp = 0; let label = ''; let reason = '';
      let unlockedAvatars = H.normalizeArray(u.unlocked_avatars, catalog.DEFAULT_UNLOCKED_AVATARS);
      let unlockedFrames = H.normalizeArray(u.unlocked_frames, catalog.DEFAULT_UNLOCKED_FRAMES);
      let unlockedBacks = H.normalizeArray(u.unlocked_backs, catalog.DEFAULT_UNLOCKED_BACKS);
      let unlockedPacks = H.normalizeArray(u.unlocked_packs, catalog.DEFAULT_UNLOCKED_PACKS);
      let activeFrame = u.active_frame;
      let activeBack = u.active_card_back;
      let nameCards = u.name_change_cards;
      let charLocked = u.character_locked;
      let exp = u.exp;
      let msg = '';

      if (type === 'avatar') {
        const av = catalog.AVATARS.find(a => a.id === itemId);
        if (!av) throw new Error('الشخصية غير موجودة');
        if (unlockedAvatars.includes(av.id) || av.free) throw new Error('أنت تملك هذه الشخصية بالفعل');
        cost = av.cost; label = av.name; reason = 'buy_avatar'; unlockedAvatars.push(av.id);
      } else if (type === 'frame') {
        const fr = catalog.FRAMES.find(f => f.id === itemId);
        if (!fr) throw new Error('الإطار غير موجود');
        if (unlockedFrames.includes(fr.id) || fr.free) throw new Error('أنت تملك هذا الإطار بالفعل');
        cost = fr.cost; label = fr.name; reason = 'buy_frame'; unlockedFrames.push(fr.id); activeFrame = fr.id;
      } else if (type === 'card_back') {
        const cb = catalog.CARD_BACKS.find(c => c.id === itemId);
        if (!cb) throw new Error('ضهر الكارت غير موجود');
        if (unlockedBacks.includes(cb.id) || cb.free) throw new Error('أنت تملك هذا المظهر بالفعل');
        cost = cb.cost; label = cb.name; reason = 'buy_card_back'; unlockedBacks.push(cb.id); activeBack = cb.id;
      } else if (type === 'sticker_pack') {
        const pack = catalog.STICKER_PACKS.find(p => p.id === itemId);
        if (!pack) throw new Error('الباكدج غير موجود');
        if (unlockedPacks.includes(pack.id) || pack.free) throw new Error('أنت تملك هذه الباكدج بالفعل');
        cost = pack.cost; label = pack.name; reason = 'buy_sticker_pack'; unlockedPacks.push(pack.id);
      } else if (type === 'name_change_card') {
        const cfg = catalog.CONSUMABLES.name_change_card;
        cost = cfg.cost; label = cfg.name; reason = 'buy_name_change_card'; nameCards += 1;
      } else if (type === 'reborn_card') {
        const cfg = catalog.CONSUMABLES.reborn_card;
        const lvInfo = catalog.getLevelInfo(exp);
        if (!charLocked) throw new Error('شخصيتك غير مقفولة حالياً! يمكنك اختيار شخصية جديدة مجاناً من خزانة التخصيص.');
        cost = cfg.cost; label = cfg.name; reason = 'buy_reborn_card';
        // Above level 20: drop 20 levels. Level 20 or below: keep EXP untouched.
        const nextLevel = lvInfo.level > cfg.levelPenalty ? lvInfo.level - cfg.levelPenalty : lvInfo.level;
        const nextExp = lvInfo.level > cfg.levelPenalty ? catalog.getExpForLevel(nextLevel) : exp;
        deltaExp = nextExp - exp;
        exp = nextExp;
        charLocked = false;
        msg = lvInfo.level > cfg.levelPenalty
          ? `تم تفعيل ${label}! تم فتح تغيير الشخصية ونزولك إلى ليفل ${nextLevel}.`
          : `تم تفعيل ${label}! تم فتح تغيير الشخصية من غير ما ينقص ليفلك.`;
      } else {
        throw new Error('نوع العنصر غير صالح');
      }

      if (u.gems < cost) throw new Error(`جواهرك غير كافية (تحتاج ${cost} جوهرة)`);
      const nextGems = u.gems - cost;
      const { rows: updated } = await client.query(
        `UPDATE users SET gems=$1, exp=$2, character_locked=$3, active_frame=$4, active_card_back=$5,
         name_change_cards=$6, unlocked_avatars=$7::jsonb, unlocked_frames=$8::jsonb, unlocked_backs=$9::jsonb, unlocked_packs=$10::jsonb
         WHERE id=$11 RETURNING *`,
        [nextGems, exp, charLocked, activeFrame, activeBack, nameCards,
         JSON.stringify(unlockedAvatars), JSON.stringify(unlockedFrames), JSON.stringify(unlockedBacks), JSON.stringify(unlockedPacks), u.id]
      );
      await this._ledger(client, {
        userId: u.id, deltaCoins: 0, deltaGems: -cost, deltaExp,
        coinsAfter: u.coins, gemsAfter: nextGems, expAfter: exp, reason, itemId
      });
      return { user: H.sanitizeUser(updated[0]), message: msg || `تم شراء ${label} بنجاح!` };
    });
  }

  async equipItem(userId, type, itemId) {
    return this._withTx(async (client) => {
      const { rows } = await client.query('SELECT * FROM users WHERE id = $1 FOR UPDATE', [Number(userId)]);
      const u = rows[0];
      if (!u || u.is_banned) throw new Error('الحساب غير موجود أو محظور');
      if (type === 'avatar') {
        const av = catalog.AVATARS.find(a => a.id === itemId);
        if (!av) throw new Error('الشخصية غير موجودة');
        const owned = H.normalizeArray(u.unlocked_avatars, catalog.DEFAULT_UNLOCKED_AVATARS);
        if (!owned.includes(av.id) && !av.free) throw new Error('يجب شراء هذه الشخصية أولاً من المتجر');
        const curAv = catalog.getAvatarByIdOrImage(u.avatar);
        if (u.character_locked && curAv.id !== av.id) throw new Error('شخصيتك الأساسية مقفولة! استخدم كارت الريبورن (500 جوهرة) لتغييرها.');
        const { rows: upd } = await client.query('UPDATE users SET avatar=$1, character_locked=TRUE WHERE id=$2 RETURNING *', [av.image, u.id]);
        return H.sanitizeUser(upd[0]);
      } else if (type === 'frame') {
        const fr = catalog.FRAMES.find(f => f.id === itemId);
        if (!fr) throw new Error('الإطار غير موجود');
        const owned = H.normalizeArray(u.unlocked_frames, catalog.DEFAULT_UNLOCKED_FRAMES);
        if (!owned.includes(fr.id) && !fr.free) throw new Error('يجب شراء هذا الإطار أولاً من المتجر');
        const { rows: upd } = await client.query('UPDATE users SET active_frame=$1 WHERE id=$2 RETURNING *', [fr.id, u.id]);
        return H.sanitizeUser(upd[0]);
      } else if (type === 'card_back') {
        const cb = catalog.CARD_BACKS.find(c => c.id === itemId);
        if (!cb) throw new Error('ضهر الكارت غير موجود');
        const owned = H.normalizeArray(u.unlocked_backs, catalog.DEFAULT_UNLOCKED_BACKS);
        if (!owned.includes(cb.id) && !cb.free) throw new Error('يجب شراء هذا المظهر أولاً من المتجر');
        const { rows: upd } = await client.query('UPDATE users SET active_card_back=$1 WHERE id=$2 RETURNING *', [cb.id, u.id]);
        return H.sanitizeUser(upd[0]);
      }
      throw new Error('نوع العنصر غير صالح');
    });
  }

  async renameUserWithCard(userId, newName) {
    const clean = H.validateUsername(newName);
    if (catalog.isReservedOwnerName(clean)) throw new Error('هذا الاسم محجوز لصاحب اللعبة');
    try {
      return await this._withTx(async (client) => {
        const { rows } = await client.query('SELECT * FROM users WHERE id = $1 FOR UPDATE', [Number(userId)]);
        const u = rows[0];
        if (!u || u.is_banned) throw new Error('الحساب غير موجود أو محظور');
        if (u.name_change_cards < 1) throw new Error(`لا تملك كارت تغيير الاسم! اشتريه أولاً من المتجر بـ ${catalog.CONSUMABLES.name_change_card.cost} جوهرة.`);
        if (u.username_lower === clean.toLowerCase()) throw new Error('هذا هو اسمك الحالي بالفعل');
        const { rows: upd } = await client.query(
          'UPDATE users SET username=$1, username_lower=$2, name_change_cards=name_change_cards-1 WHERE id=$3 RETURNING *',
          [clean, clean.toLowerCase(), u.id]
        );
        await this._ledger(client, {
          userId: u.id, coinsAfter: u.coins, gemsAfter: u.gems, expAfter: u.exp,
          reason: 'use_name_change_card', itemId: clean
        });
        return H.sanitizeUser(upd[0]);
      });
    } catch (err) {
      if (err.code === '23505') throw new Error('هذا الاسم مستخدم بالفعل في حساب آخر! اختر اسماً مختلفاً.');
      throw err;
    }
  }

  async claimQuest(userId, questId) {
    const q = catalog.QUESTS.find(item => item.id === questId);
    if (!q) throw new Error('المهمة غير موجودة');
    return this._withTx(async (client) => {
      const { rows } = await client.query('SELECT * FROM users WHERE id = $1 FOR UPDATE', [Number(userId)]);
      const u = rows[0];
      if (!u || u.is_banned) throw new Error('الحساب غير موجود');
      const today = catalog.getCairoDateStr();
      const qData = H.normalizeObj(u.quest_data);
      if (qData.date !== today) { qData.date = today; qData.progress = {}; qData.claimed = {}; }
      let lastDaily = u.last_daily_claim;
      if (q.id === 'q3') {
        if (lastDaily === today) throw new Error('لقد استلمت هديتك اليومية بالفعل اليوم! عد غداً.');
        lastDaily = today;
      } else {
        if (qData.claimed[q.id]) throw new Error('لقد استلمت جائزة هذه المهمة اليوم بالفعل!');
        const prog = Number(qData.progress[q.id] || 0);
        if (prog < q.target) throw new Error(`لم تكمل المهمة بعد (${prog}/${q.target})`);
        qData.claimed[q.id] = true;
      }
      const levelBefore = catalog.getLevelInfo(u.exp || 0).level;
      const addCoins = q.rewardType === 'coins' ? q.rewardAmount : 0;
      const addGems = q.rewardType === 'gems' ? q.rewardAmount : 0;
      const addExp = q.expReward || 0;
      const { rows: upd } = await client.query(
        'UPDATE users SET coins=coins+$1, gems=gems+$2, exp=exp+$3, quest_data=$4::jsonb, last_daily_claim=$5 WHERE id=$6 RETURNING *',
        [addCoins, addGems, addExp, JSON.stringify(qData), lastDaily, u.id]
      );
      await this._ledger(client, {
        userId: u.id, deltaCoins: addCoins, deltaGems: addGems, deltaExp: addExp,
        coinsAfter: upd[0].coins, gemsAfter: upd[0].gems, expAfter: upd[0].exp, reason: `quest_${q.id}`
      });
      const granted = await this._grantLevelUpRewards(client, upd[0], levelBefore, catalog.getLevelInfo(upd[0].exp).level);
      return { user: H.sanitizeUser(granted.user), reward: { type: q.rewardType, amount: q.rewardAmount, exp: addExp, levelUpRewards: granted.rewards } };
    });
  }

  async spinLuckyWheel(userId) {
    return this._withTx(async (client) => {
      const { rows } = await client.query('SELECT * FROM users WHERE id = $1 FOR UPDATE', [Number(userId)]);
      const u = rows[0];
      if (!u || u.is_banned) throw new Error('الحساب غير موجود');
      const today = catalog.getCairoDateStr();
      let extraSpins = Number(u.extra_wheel_spins) || 0;
      if (catalog.isOwnerUsername(u.username) && !u.extra_wheel_spins_granted) {
        extraSpins += 10;
        await client.query('UPDATE users SET extra_wheel_spins = $1, extra_wheel_spins_granted = TRUE WHERE id = $2', [extraSpins, u.id]);
        await this._ledger(client, {
          userId: u.id, deltaCoins: 0, deltaGems: 0, deltaExp: 0,
          coinsAfter: u.coins, gemsAfter: u.gems, expAfter: u.exp,
          reason: 'owner_extra_wheel_spins_grant'
        });
      }
      const useExtraSpin = u.last_spin_date === today;
      if (useExtraSpin && extraSpins <= 0) throw new Error('لقد قمت بلف العجلة اليوم بالفعل! عد غداً.');
      const cfg = await client.query("SELECT value FROM settings WHERE key = 'wheel_slices'");
      const { sliceIndex, reward, wheelSlices } = H.rollWheelSlice(cfg.rows[0]?.value);
      const addCoins = reward.type === 'coins' ? reward.amount : 0;
      const addGems = reward.type === 'gems' ? reward.amount : 0;
      const { rows: upd } = await client.query(
        useExtraSpin
          ? 'UPDATE users SET coins=coins+$1, gems=gems+$2, extra_wheel_spins=GREATEST(extra_wheel_spins-1,0) WHERE id=$4 RETURNING *'
          : 'UPDATE users SET coins=coins+$1, gems=gems+$2, last_spin_date=$3 WHERE id=$4 RETURNING *',
        [addCoins, addGems, today, u.id]
      );
      await this._ledger(client, {
        userId: u.id, deltaCoins: addCoins, deltaGems: addGems,
        coinsAfter: upd[0].coins, gemsAfter: upd[0].gems, expAfter: upd[0].exp,
        reason: useExtraSpin ? 'extra_wheel' : 'daily_wheel'
      });
      return { sliceIndex, reward, wheelSlices, user: H.sanitizeUser(upd[0]) };
    });
  }

  // Admin-tunable wheel config in the settings table (survives redeploys).
  // Missing/invalid stored value -> catalog defaults.
  async getWheelSlices() {
    const { rows } = await this.pool.query("SELECT value FROM settings WHERE key = 'wheel_slices'");
    return H.resolveWheelSlices(rows[0]?.value);
  }

  async setWheelSlices(input) {
    const slices = H.validateWheelSlices(input); // throws before any write
    await this.pool.query(
      `INSERT INTO settings (key, value, updated_at) VALUES ('wheel_slices', $1::jsonb, NOW())
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
      [JSON.stringify(slices)]
    );
    return slices;
  }

  async resetWheelSlices() {
    await this.pool.query("DELETE FROM settings WHERE key = 'wheel_slices'");
    return H.defaultWheelSlices();
  }

  async getStreakInfo(userId) {
    const { rows } = await this.pool.query('SELECT * FROM users WHERE id = $1', [Number(userId)]);
    if (!rows[0]) return null;
    const info = H.computeStreakInfo(rows[0]);
    if (info.streak !== rows[0].login_streak) {
      await this.pool.query('UPDATE users SET login_streak=$1 WHERE id=$2', [info.streak, Number(userId)]);
    }
    return info;
  }

  async claimLoginStreak(userId) {
    return this._withTx(async (client) => {
      const { rows } = await client.query('SELECT * FROM users WHERE id = $1 FOR UPDATE', [Number(userId)]);
      const u = rows[0];
      if (!u || u.is_banned) throw new Error('الحساب غير موجود');
      const today = catalog.getCairoDateStr();
      if (u.last_streak_claim_date === today) throw new Error('لقد استلمت مكافأة الدخول اليوم بالفعل! عد غداً.');
      const info = H.computeStreakInfo(u);
      const nextStreak = info.activeDay;
      const reward = catalog.STREAK_REWARDS[nextStreak - 1];
      const addCoins = reward.type === 'coins' ? reward.amount : (reward.coins || 0);
      const addGems = reward.type === 'gems' ? reward.amount : (reward.gems || 0);
      const addExp = catalog.EXP_REWARDS.dailyStreak;
      const levelBefore = catalog.getLevelInfo(u.exp || 0).level;
      const { rows: upd } = await client.query(
        'UPDATE users SET coins=coins+$1, gems=gems+$2, exp=exp+$3, login_streak=$4, last_streak_claim_date=$5 WHERE id=$6 RETURNING *',
        [addCoins, addGems, addExp, nextStreak, today, u.id]
      );
      await this._ledger(client, {
        userId: u.id, deltaCoins: addCoins, deltaGems: addGems, deltaExp: addExp,
        coinsAfter: upd[0].coins, gemsAfter: upd[0].gems, expAfter: upd[0].exp, reason: `streak_day_${nextStreak}`
      });
      const granted = await this._grantLevelUpRewards(client, upd[0], levelBefore, catalog.getLevelInfo(upd[0].exp).level);
      return { streak: nextStreak, reward: { ...reward, exp: addExp, levelUpRewards: granted.rewards }, info: H.computeStreakInfo(granted.user), user: H.sanitizeUser(granted.user) };
    });
  }

  async deductTableFeeStrict(userId, fee, reason = 'table_entry_fee') {
    const numFee = Math.max(0, Math.floor(Number(fee) || 0));
    return this._withTx(async (client) => {
      const { rows } = await client.query('SELECT * FROM users WHERE id = $1 FOR UPDATE', [Number(userId)]);
      const u = rows[0];
      if (!u || u.is_banned) return { ok: false, error: 'الحساب غير موجود أو محظور' };
      if (numFee > 0 && u.coins < numFee) return { ok: false, error: `رصيدك (${u.coins}) غير كافٍ لدفع رسوم الطاولة (${numFee})`, coins: u.coins };
      const { rows: upd } = await client.query('UPDATE users SET coins=coins-$1 WHERE id=$2 RETURNING *', [numFee, u.id]);
      await this._ledger(client, {
        userId: u.id, deltaCoins: -numFee, coinsAfter: upd[0].coins, gemsAfter: upd[0].gems, expAfter: upd[0].exp, reason
      });
      return { ok: true, user: H.sanitizeUser(upd[0]) };
    });
  }

  async refundTableFee(userId, fee, reason = 'table_fee_refund') {
    const numFee = Math.max(0, Math.floor(Number(fee) || 0));
    if (numFee <= 0) return null;
    return this._withTx(async (client) => {
      const { rows: upd } = await client.query('UPDATE users SET coins=coins+$1 WHERE id=$2 RETURNING *', [numFee, Number(userId)]);
      if (!upd[0]) return null;
      await this._ledger(client, {
        userId: Number(userId), deltaCoins: numFee, coinsAfter: upd[0].coins, gemsAfter: upd[0].gems, expAfter: upd[0].exp, reason
      });
      return H.sanitizeUser(upd[0]);
    });
  }

  async recordMatchResult(userId, { tier, isWinner, setsWon = 0, kdabBluffs = 0, isBotTraining = false, prizeCoins = 0, roomCode = '' }) {
    return this._withTx(async (client) => {
      const { rows } = await client.query('SELECT * FROM users WHERE id = $1 FOR UPDATE', [Number(userId)]);
      const u = rows[0];
      if (!u) return null;
      const today = catalog.getCairoDateStr();
      const levelBefore = catalog.getLevelInfo(u.exp || 0).level;
      let dC = 0, dG = 0, dE = 0;
      let gamesPlayed = u.games_played, gamesWon = u.games_won, setsCompleted = u.sets_completed;
      let qData = H.normalizeObj(u.quest_data);
      let botDate = u.bot_exp_date, botCount = u.bot_exp_count || 0;

      if (isBotTraining) {
        if (botDate !== today) { botDate = today; botCount = 0; }
        if (botCount < catalog.EXP_REWARDS.botTrainingDailyCap) {
          dE = catalog.EXP_REWARDS.botTraining;
          botCount += 1;
        }
      } else {
        const tierCfg = catalog.getTierConfig(tier);
        // Coins come only from the collected-fee pool (engine-computed,
        // capped here at a full 8-human table minus rake); losers get 0.
        dC = isWinner ? Math.max(0, Math.min(Math.floor(Number(prizeCoins) || 0), catalog.computePrizePool(tierCfg.fee * 8, tierCfg.rakePct))) : 0;
        dG = isWinner ? tierCfg.winGems : 0;
        const safeSets = Math.max(0, Math.min(13, Math.floor(Number(setsWon) || 0)));
        const safeBluffs = Math.max(0, Math.min(10, Math.floor(Number(kdabBluffs) || 0)));
        dE = (isWinner ? tierCfg.expWin : tierCfg.expLoss) + (safeSets * catalog.EXP_REWARDS.completedSet) + (safeBluffs * catalog.EXP_REWARDS.successfulKdab);
        gamesPlayed += 1; if (isWinner) gamesWon += 1; setsCompleted += safeSets;
        if (qData.date !== today) { qData.date = today; qData.progress = {}; qData.claimed = {}; }
        qData.progress.q1 = (Number(qData.progress.q1) || 0) + 1;
        if (safeSets > 0) qData.progress.q2 = (Number(qData.progress.q2) || 0) + safeSets;
      }

      // Accessory pieces unlocked at the pre-match level add a fixed EXP bonus.
      const accessoryBonus = catalog.applyAccessoryExpBonus(dE, levelBefore);
      const baseExp = dE;
      dE = accessoryBonus.totalExp;

      const { rows: upd } = await client.query(
        `UPDATE users SET coins=coins+$1, gems=gems+$2, exp=exp+$3, games_played=$4, games_won=$5,
         sets_completed=$6, quest_data=$7::jsonb, bot_exp_date=$8, bot_exp_count=$9 WHERE id=$10 RETURNING *`,
        [dC, dG, dE, gamesPlayed, gamesWon, setsCompleted, JSON.stringify(qData), botDate, botCount, u.id]
      );
      await this._ledger(client, {
        userId: u.id, deltaCoins: dC, deltaGems: dG, deltaExp: dE,
        coinsAfter: upd[0].coins, gemsAfter: upd[0].gems, expAfter: upd[0].exp,
        reason: isBotTraining ? 'bot_training' : (isWinner ? `match_win_${tier}` : `match_finish_${tier}`),
        itemId: roomCode || null
      });
      const granted = await this._grantLevelUpRewards(client, upd[0], levelBefore, catalog.getLevelInfo(upd[0].exp).level);
      return {
        user: H.sanitizeUser(granted.user), deltaCoins: dC, deltaGems: dG, deltaExp: dE, baseExp,
        accessoryBonusPct: accessoryBonus.bonusPct, accessoryBonusExp: accessoryBonus.bonusExp,
        levelUpRewards: granted.rewards
      };
    });
  }

  async logMatchHistory(summary) {
    await this.pool.query(
      'INSERT INTO matches (room_code, tier, winner_ids, player_count, is_bot_training) VALUES ($1,$2,$3::jsonb,$4,$5)',
      [summary.roomCode || '', summary.tier || 'casual', JSON.stringify(summary.winnerIds || []), summary.playerCount || 0, Boolean(summary.isBotTraining)]
    );
  }

  async sendFriendRequest(fromUserId, targetStr) {
    const cleanTarget = String(targetStr || '').trim().replace(/^#CATCH-?/i, '');
    if (!cleanTarget) throw new Error('يرجى كتابة اسم المستخدم أو رقم الحساب ID');
    return this._withTx(async (client) => {
      const { rows: fRows } = await client.query('SELECT * FROM users WHERE id=$1', [Number(fromUserId)]);
      const fromUser = fRows[0];
      if (!fromUser) throw new Error('حسابك غير موجود');
      const { rows: tRows } = /^\d+$/.test(cleanTarget)
        ? await client.query('SELECT * FROM users WHERE id=$1 FOR UPDATE', [Number(cleanTarget)])
        : await client.query('SELECT * FROM users WHERE username_lower=$1 FOR UPDATE', [cleanTarget.toLowerCase()]);
      const target = tRows[0];
      if (!target || target.is_banned) throw new Error('لم يتم العثور على أي لاعب بهذا الاسم أو الـ ID');
      if (target.id === fromUser.id) throw new Error('لا يمكنك إضافة نفسك كصديق');
      if (H.normalizeArray(fromUser.friends, []).includes(target.id)) throw new Error('هذا اللاعب مضاف بالفعل في قائمة أصدقائك');
      const reqs = H.normalizeArray(target.friend_requests, []);
      if (reqs.includes(fromUser.id)) throw new Error('لقد أرسلت طلباً لهذا اللاعب بالفعل');
      reqs.push(fromUser.id);
      await client.query('UPDATE users SET friend_requests=$1::jsonb WHERE id=$2', [JSON.stringify(reqs), target.id]);
      return { message: `تم إرسال طلب الصداقة إلى ${target.username}`, targetId: target.id, targetUsername: target.username };
    });
  }

  async respondFriendRequest(userId, requesterId, action) {
    return this._withTx(async (client) => {
      const ids = [Number(userId), Number(requesterId)].sort((a, b) => a - b);
      const { rows } = await client.query('SELECT * FROM users WHERE id = ANY($1::int[]) FOR UPDATE', [ids]);
      const user = rows.find(r => r.id === Number(userId));
      const reqUser = rows.find(r => r.id === Number(requesterId));
      if (!user || !reqUser) throw new Error('اللاعب غير موجود');
      const reqs = H.normalizeArray(user.friend_requests, []);
      if (!reqs.includes(reqUser.id)) throw new Error('لا يوجد طلب صداقة معلق من هذا اللاعب');
      await client.query('UPDATE users SET friend_requests=$1::jsonb WHERE id=$2', [JSON.stringify(reqs.filter(i => i !== reqUser.id)), user.id]);
      if (action === 'accept') {
        const uf = H.normalizeArray(user.friends, []); if (!uf.includes(reqUser.id)) uf.push(reqUser.id);
        const rf = H.normalizeArray(reqUser.friends, []); if (!rf.includes(user.id)) rf.push(user.id);
        await client.query('UPDATE users SET friends=$1::jsonb WHERE id=$2', [JSON.stringify(uf), user.id]);
        await client.query('UPDATE users SET friends=$1::jsonb WHERE id=$2', [JSON.stringify(rf), reqUser.id]);
      }
      return { action, requesterId: reqUser.id };
    });
  }

  async removeFriend(userId, friendId) {
    const fNum = Number(friendId);
    await this._withTx(async (client) => {
      const ids = [Number(userId), fNum].sort((a, b) => a - b);
      const { rows } = await client.query('SELECT id, friends FROM users WHERE id = ANY($1::int[]) FOR UPDATE', [ids]);
      for (const r of rows) {
        const other = r.id === Number(userId) ? fNum : Number(userId);
        await client.query('UPDATE users SET friends=$1::jsonb WHERE id=$2', [JSON.stringify(H.normalizeArray(r.friends, []).filter(i => i !== other)), r.id]);
      }
    });
    return true;
  }

  async getFriendsData(userId) {
    const { rows } = await this.pool.query('SELECT friends, friend_requests FROM users WHERE id=$1', [Number(userId)]);
    if (!rows[0]) return { friends: [], requests: [] };
    const fIds = H.normalizeArray(rows[0].friends, []);
    const rIds = H.normalizeArray(rows[0].friend_requests, []);
    const fetchList = async (ids) => {
      if (!ids.length) return [];
      const res = await this.pool.query('SELECT * FROM users WHERE id = ANY($1::int[]) AND is_banned = FALSE', [ids]);
      return res.rows.map(H.toPublicProfile);
    };
    return { friends: await fetchList(fIds), requests: await fetchList(rIds) };
  }

  async getLeaderboard(sortBy = 'wins') {
    const col = sortBy === 'level' ? 'exp' : 'games_won';
    const { rows } = await this.pool.query(`SELECT * FROM users WHERE is_banned = FALSE ORDER BY ${col} DESC, id ASC LIMIT 30`);
    return rows.map((u, idx) => ({ rank: idx + 1, ...H.toPublicProfile(u) }));
  }

  async getAllPlayersForAdmin(search = '') {
    const q = String(search || '').trim();
    const { rows } = q
      ? await this.pool.query('SELECT * FROM users WHERE username_lower LIKE $1 OR id::text = $2 ORDER BY id DESC LIMIT 500', [`%${q.toLowerCase()}%`, q])
      : await this.pool.query('SELECT * FROM users ORDER BY id DESC LIMIT 500');
    return rows.map(u => {
      const s = H.sanitizeUser(u);
      return {
        id: s.id, username: s.username, avatar: s.avatar, coins: s.coins, gems: s.gems,
        exp: s.exp, level: s.level, active_frame: s.active_frame,
        character_locked: s.character_locked, name_change_cards: s.name_change_cards,
        unlocked_packs: s.unlocked_packs, games_played: s.games_played, games_won: s.games_won,
        sets_completed: s.sets_completed, vip_rank: s.vip_rank, is_banned: s.is_banned,
        created_at: s.created_at, last_login: s.last_login
      };
    });
  }

  async adminUpdateBalance(userId, coins, gems) {
    const nextCoins = Math.max(0, Math.floor(Number(coins)));
    const nextGems = Math.max(0, Math.floor(Number(gems)));
    if (!Number.isFinite(nextCoins) || !Number.isFinite(nextGems)) throw new Error('قيم الرصيد غير صالحة');
    return this._withTx(async (client) => {
      const { rows } = await client.query('SELECT * FROM users WHERE id=$1 FOR UPDATE', [Number(userId)]);
      if (!rows[0]) return null;
      const u = rows[0];
      const { rows: upd } = await client.query('UPDATE users SET coins=$1, gems=$2 WHERE id=$3 RETURNING *', [nextCoins, nextGems, u.id]);
      await this._ledger(client, {
        userId: u.id, deltaCoins: nextCoins - u.coins, deltaGems: nextGems - u.gems,
        coinsAfter: nextCoins, gemsAfter: nextGems, expAfter: u.exp, reason: 'admin_manual_edit'
      });
      return H.sanitizeUser(upd[0]);
    });
  }

  async adminGrantPack(userId, { coins = 0, gems = 0, pack = null } = {}) {
    const addCoins = Math.max(0, Math.floor(Number(coins) || 0));
    const addGems = Math.max(0, Math.floor(Number(gems) || 0));
    if (pack && !catalog.STICKER_PACKS.some(p => p.id === pack)) throw new Error('الباكدج غير موجود');
    return this._withTx(async (client) => {
      const { rows } = await client.query('SELECT * FROM users WHERE id=$1 FOR UPDATE', [Number(userId)]);
      if (!rows[0]) return null;
      const u = rows[0];
      const packs = H.normalizeArray(u.unlocked_packs, catalog.DEFAULT_UNLOCKED_PACKS);
      if (pack && !packs.includes(pack)) packs.push(pack);
      const { rows: upd } = await client.query(
        'UPDATE users SET coins=coins+$1, gems=gems+$2, unlocked_packs=$3::jsonb WHERE id=$4 RETURNING *',
        [addCoins, addGems, JSON.stringify(packs), u.id]
      );
      await this._ledger(client, {
        userId: u.id, deltaCoins: addCoins, deltaGems: addGems,
        coinsAfter: upd[0].coins, gemsAfter: upd[0].gems, expAfter: upd[0].exp,
        reason: 'admin_grant_pack', itemId: pack || null
      });
      return H.sanitizeUser(upd[0]);
    });
  }

  async setPlayerBan(userId, isBanned) {
    return this._withTx(async (client) => {
      const { rowCount } = await client.query('UPDATE users SET is_banned=$1 WHERE id=$2', [Boolean(isBanned), Number(userId)]);
      if (isBanned) await client.query('DELETE FROM sessions WHERE user_id=$1', [Number(userId)]);
      return rowCount > 0;
    });
  }

  async adminResetPassword(userId, newPassword) {
    const cleanNew = H.validatePassword(newPassword);
    const hash = await H.hashPassword(cleanNew);
    return this._withTx(async (client) => {
      const { rowCount } = await client.query('UPDATE users SET password_hash=$1 WHERE id=$2', [hash, Number(userId)]);
      await client.query('DELETE FROM sessions WHERE user_id=$1', [Number(userId)]);
      return rowCount > 0;
    });
  }

  async getServerStats() {
    const statsRes = await this.pool.query(
      'SELECT COUNT(*)::int AS total_users, COALESCE(SUM(coins),0)::bigint AS total_coins, COALESCE(SUM(gems),0)::bigint AS total_gems, COALESCE(SUM(games_played),0)::bigint AS total_games FROM users'
    );
    const ledgerRes = await this.pool.query('SELECT * FROM wallet_ledger ORDER BY id DESC LIMIT 20');
    const r = statsRes.rows[0];
    return {
      adapter: this.adapterName,
      totalUsers: r.total_users,
      totalCoins: Number(r.total_coins),
      totalGems: Number(r.total_gems),
      totalGames: Number(r.total_games),
      recentLedger: ledgerRes.rows
    };
  }

  // Admin audit trail: NEVER store keys, passwords or tokens in details.
  async recordAdminAudit({ action, ip = null, targetUserId = null, details = null } = {}) {
    const { rows } = await this.pool.query(
      `INSERT INTO admin_audit_log (action, ip, target_user_id, details)
       VALUES ($1,$2,$3,$4::jsonb) RETURNING *`,
      [
        String(action || 'unknown').slice(0, 64),
        ip ? String(ip).slice(0, 64) : null,
        targetUserId != null && Number.isFinite(Number(targetUserId)) ? Number(targetUserId) : null,
        details && typeof details === 'object' ? JSON.stringify(details) : null
      ]
    );
    return rows[0];
  }

  async getAdminAuditLog(limit = 100) {
    const cap = Math.min(500, Math.max(1, Math.floor(Number(limit)) || 100));
    const { rows } = await this.pool.query(
      'SELECT id, action, ip, target_user_id, details, created_at FROM admin_audit_log ORDER BY id DESC LIMIT $1',
      [cap]
    );
    return rows;
  }

  async exportBackupSnapshot() {
    const users = await this.pool.query(
      'SELECT id, username, avatar, character_locked, active_frame, active_card_back, coins, gems, exp, games_played, games_won, sets_completed, name_change_cards, unlocked_avatars, unlocked_frames, unlocked_backs, unlocked_packs, is_banned, created_at, last_login FROM users ORDER BY id ASC'
    );
    const ledger = await this.pool.query('SELECT * FROM wallet_ledger ORDER BY id DESC LIMIT 5000');
    const matches = await this.pool.query('SELECT * FROM matches ORDER BY id DESC LIMIT 500');
    const wheelSlices = await this.getWheelSlices();
    const audit = await this.getAdminAuditLog(500);
    return { exported_at: H.nowIso(), adapter: this.adapterName, users: users.rows, wallet_ledger: ledger.rows, admin_audit_log: audit, matches: matches.rows, settings: { wheelSlices } };
  }
}

module.exports = { PostgresStore };
