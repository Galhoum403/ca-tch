/**
 * CATCH v3 — Hardened Transactional Local Store Adapter
 * Used automatically when DATABASE_URL (PostgreSQL) is not configured.
 * - Async mutex guarantees serialized atomic operations (no partial state mutations).
 * - Atomic tmp-file write + rename.
 * - Rotating automatic backups inside <DATA_DIR>/backups/.
 * - NEVER silently wipes the database on JSON parse failure (restores latest valid backup or throws).
 * - Caps in-memory wallet_ledger retention to prevent unbounded growth.
 */

const fs = require('fs');
const path = require('path');
const config = require('../config');
const catalog = require('../../shared/catalog');
const H = require('./helpers');

const MAX_LEDGER_ROWS = 5000;
const MAX_BACKUPS = 5;

function createEmptyState() {
  return {
    version: 3,
    meta: { nextUserId: 1, nextLedgerId: 1, nextMatchId: 1, nextAuditId: 1 },
    users: [],
    sessions: [],
    admin_audit_log: [],
    wallet_ledger: [],
    matches: [],
    settings: { wheelSlices: null }
  };
}

class LocalStore {
  constructor(dataDir = config.DATA_DIR) {
    this.adapterName = 'local-atomic-store';
    this.dataDir = dataDir;
    this.backupDir = path.join(dataDir, 'backups');
    this.dbPath = path.join(dataDir, 'store.json');
    this.state = createEmptyState();
    this._mutex = Promise.resolve();
    this._lastBackupAt = 0;
  }

  async init() {
    fs.mkdirSync(this.dataDir, { recursive: true });
    fs.mkdirSync(this.backupDir, { recursive: true });

    if (!fs.existsSync(this.dbPath)) {
      this.state = createEmptyState();
      await this._persistNow(true);
      console.log(`📦 [DB] Initialized fresh local atomic store at ${this.dbPath}`);
      return;
    }

    try {
      const raw = fs.readFileSync(this.dbPath, 'utf-8');
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.users)) {
        throw new Error('Invalid store schema');
      }
      this.state = {
        ...createEmptyState(),
        ...parsed,
        settings: {
          wheelSlices: parsed.settings?.wheelSlices ?? null
        },
        meta: {
          nextUserId: parsed.meta?.nextUserId || (parsed.users.reduce((m, u) => Math.max(m, u.id || 0), 0) + 1),
          nextLedgerId: parsed.meta?.nextLedgerId || ((parsed.wallet_ledger || []).reduce((m, l) => Math.max(m, l.id || 0), 0) + 1),
          nextMatchId: parsed.meta?.nextMatchId || ((parsed.matches || []).reduce((m, x) => Math.max(m, x.id || 0), 0) + 1),
          nextAuditId: parsed.meta?.nextAuditId || ((parsed.admin_audit_log || []).reduce((m, x) => Math.max(m, x.id || 0), 0) + 1)
        }
      };
      this._pruneExpiredSessions();
      if (this._migrateSessionTokens() > 0) await this._persistNow(false);
      console.log(`📦 [DB] Local store loaded (${this.state.users.length} users)`);
    } catch (err) {
      console.error(`💥 [DB] Corrupt store detected at ${this.dbPath}: ${err.message}`);
      const restored = this._tryRestoreLatestBackup();
      if (restored) {
        console.warn('♻️ [DB] Successfully restored from latest valid backup!');
        // Preserve corrupt file for forensics instead of overwriting silently
        const corruptCopy = path.join(this.backupDir, `corrupt-${Date.now()}.json`);
        try { fs.copyFileSync(this.dbPath, corruptCopy); } catch (e) {}
        this._pruneExpiredSessions();
        this._migrateSessionTokens();
        await this._persistNow(false);
      } else {
        throw new Error(`Database file is corrupted and no valid backup exists: ${err.message}`);
      }
    }
  }

  _tryRestoreLatestBackup() {
    try {
      const files = fs.readdirSync(this.backupDir)
        .filter(f => f.startsWith('store-') && f.endsWith('.json'))
        .sort()
        .reverse();
      for (const file of files) {
        try {
          const parsed = JSON.parse(fs.readFileSync(path.join(this.backupDir, file), 'utf-8'));
          if (parsed && Array.isArray(parsed.users)) {
            this.state = { ...createEmptyState(), ...parsed };
            return true;
          }
        } catch (e) {}
      }
    } catch (e) {}
    return false;
  }

  _runExclusive(fn) {
    const next = this._mutex.then(() => fn(), () => fn());
    this._mutex = next.catch(() => {});
    return next;
  }

  _pruneExpiredSessions() {
    const now = Date.now();
    this.state.sessions = (this.state.sessions || []).filter(s => !s.expires_at || Date.parse(s.expires_at) > now);
  }

  // Smooth migration: hash any legacy plaintext session tokens in place.
  // The token the player holds does not change, so nobody is logged out.
  _migrateSessionTokens() {
    let migrated = 0;
    for (const s of this.state.sessions || []) {
      if (s && typeof s.token === 'string' && s.token && !H.isHashedSessionToken(s.token)) {
        s.token = H.hashSessionToken(s.token);
        migrated += 1;
      }
    }
    if (migrated) console.log(`🔐 [DB] Migrated ${migrated} session token(s) to hashed storage`);
    return migrated;
  }

  _appendLedger(entry) {
    const id = this.state.meta.nextLedgerId++;
    this.state.wallet_ledger.push({
      id,
      user_id: entry.userId,
      delta_coins: entry.deltaCoins || 0,
      delta_gems: entry.deltaGems || 0,
      delta_exp: entry.deltaExp || 0,
      coins_after: entry.coinsAfter,
      gems_after: entry.gemsAfter,
      exp_after: entry.expAfter,
      reason: entry.reason,
      item_id: entry.itemId || null,
      created_at: H.nowIso()
    });
    if (this.state.wallet_ledger.length > MAX_LEDGER_ROWS) {
      this.state.wallet_ledger = this.state.wallet_ledger.slice(-MAX_LEDGER_ROWS);
    }
  }

  // Level-up coins/gems: once per level ever (level_rewarded_up_to is the high-water
  // mark, so Reborn drops cannot re-farm). Accounts predating this system (field
  // missing, incl. owner Lv99 grant) are baselined at their pre-gain level: no
  // retroactive payout for levels already reached.
  _grantLevelUpRewards(u, levelBefore, levelAfter) {
    const rewards = [];
    const baseline = u.level_rewarded_up_to == null ? levelBefore : u.level_rewarded_up_to;
    const start = Math.max(baseline, levelBefore);
    for (let level = start + 1; level <= levelAfter; level++) {
      const reward = catalog.getLevelUpReward(level);
      u.coins += reward.coins;
      u.gems += reward.gems;
      this._appendLedger({
        userId: u.id, deltaCoins: reward.coins, deltaGems: reward.gems, deltaExp: 0,
        coinsAfter: u.coins, gemsAfter: u.gems, expAfter: u.exp || 0,
        reason: 'level_up_reward', itemId: String(level)
      });
      rewards.push(reward);
    }
    u.level_rewarded_up_to = Math.max(baseline, levelAfter);
    return rewards;
  }

  async _persistNow(forceBackup = false) {
    const serialized = JSON.stringify(this.state);
    const tmpPath = `${this.dbPath}.${process.pid}.${Date.now()}.tmp`;
    // fsync the tmp file BEFORE the atomic rename and fsync the directory
    // after it, so a crash/redeploy cannot resurrect an older store.json
    // and silently roll back coins/gems/EXP/ownership that the player
    // already saw confirmed.
    const fh = await fs.promises.open(tmpPath, 'w');
    try {
      await fh.writeFile(serialized, 'utf-8');
      await fh.sync();
    } finally {
      await fh.close();
    }
    await fs.promises.rename(tmpPath, this.dbPath);
    try {
      const dh = await fs.promises.open(this.dataDir, 'r');
      try { await dh.sync(); } finally { await dh.close(); }
    } catch (e) { /* directory fsync unsupported on some filesystems */ }

    const now = Date.now();
    if (forceBackup || now - this._lastBackupAt > 10 * 60 * 1000) {
      this._lastBackupAt = now;
      try {
        const bakName = `store-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
        await fs.promises.writeFile(path.join(this.backupDir, bakName), serialized, 'utf-8');
        const all = fs.readdirSync(this.backupDir)
          .filter(f => f.startsWith('store-') && f.endsWith('.json'))
          .sort();
        while (all.length > MAX_BACKUPS) {
          const old = all.shift();
          try { await fs.promises.unlink(path.join(this.backupDir, old)); } catch (e) {}
        }
      } catch (e) {
        console.warn('[DB] Backup rotation warning:', e.message);
      }
    }
  }

  async flush() {
    return this._runExclusive(() => this._persistNow(true));
  }

  _findUserById(id) {
    const num = Number(id);
    if (!Number.isInteger(num) || num <= 0) return null;
    return this.state.users.find(u => u.id === num) || null;
  }

  _findUserByName(name) {
    const q = String(name || '').trim().toLowerCase();
    if (!q) return null;
    return this.state.users.find(u => u.username.toLowerCase() === q) || null;
  }

  _createSession(userId) {
    this._pruneExpiredSessions();
    // Single-device session enforcement
    this.state.sessions = this.state.sessions.filter(s => s.user_id !== userId);
    const token = H.generateToken();
    const now = Date.now();
    this.state.sessions.push({
      token: H.hashSessionToken(token),
      user_id: userId,
      created_at: new Date(now).toISOString(),
      expires_at: new Date(now + config.SESSION_TTL_DAYS * 86400000).toISOString()
    });
    return token;
  }

  // --- AUTH ---
  async registerUser(username, password) {
    const cleanUsername = H.validateUsername(username);
    const cleanPassword = H.validatePassword(password);
    const passwordHash = await H.hashPassword(cleanPassword);
    const { plain: recoveryCodes, hashes: recoveryHashes } = H.generateRecoveryCodes(8);

    return this._runExclusive(async () => {
      if (this._findUserByName(cleanUsername)) {
        throw new Error('اسم المستخدم محجوز بالفعل! اختر اسماً آخر.');
      }
      const now = H.nowIso();
      const id = this.state.meta.nextUserId++;
      const newUser = {
        id,
        username: cleanUsername,
        password_hash: passwordHash,
        avatar: catalog.AVATARS[0].image,
        character_locked: false,
        active_frame: 'none',
        active_card_back: 'classic',
        coins: 500,
        gems: 30,
        exp: catalog.isOwnerUsername(cleanUsername) ? catalog.OWNER_EXP : 0,
        level_rewarded_up_to: catalog.isOwnerUsername(cleanUsername) ? catalog.OWNER_LEVEL : 1,
        games_played: 0,
        games_won: 0,
        sets_completed: 0,
        name_change_cards: 0,
        unlocked_avatars: [...catalog.DEFAULT_UNLOCKED_AVATARS],
        unlocked_frames: [...catalog.DEFAULT_UNLOCKED_FRAMES],
        unlocked_backs: [...catalog.DEFAULT_UNLOCKED_BACKS],
        unlocked_packs: [...catalog.DEFAULT_UNLOCKED_PACKS],
        quest_data: {},
        last_daily_claim: null,
        last_spin_date: null,
        extra_wheel_spins: catalog.isOwnerUsername(cleanUsername) ? 10 : 0,
        extra_wheel_spins_granted: catalog.isOwnerUsername(cleanUsername),
        login_streak: 1,
        last_streak_claim_date: null,
        bot_exp_date: null,
        bot_exp_count: 0,
        friends: [],
        friend_requests: [],
        recovery_codes_hash: recoveryHashes,
        is_banned: false,
        is_admin: false,
        created_at: now,
        last_login: now
      };
      this.state.users.push(newUser);
      const token = this._createSession(id);
      this._appendLedger({
        userId: id, deltaCoins: 500, deltaGems: 30, deltaExp: newUser.exp,
        coinsAfter: 500, gemsAfter: 30, expAfter: newUser.exp,
        reason: catalog.isOwnerUsername(cleanUsername) ? 'owner_level_99_grant' : 'register_welcome'
      });
      await this._persistNow(false);
      return { token, user: H.sanitizeUser(newUser), recoveryCodes };
    });
  }

  async loginUser(username, password) {
    const cleanUsername = String(username || '').trim();
    const pwd = String(password || '');
    const found = await this._runExclusive(async () => {
      const u = this._findUserByName(cleanUsername);
      return u ? { id: u.id, password_hash: u.password_hash, is_banned: u.is_banned } : null;
    });
    if (!found) {
      throw new Error('اسم المستخدم أو كلمة المرور غير صحيحة');
    }
    if (found.is_banned) {
      throw new Error('تم حظر هذا الحساب من اللعب! يرجى التواصل مع الإدارة.');
    }
    const ok = await H.verifyPassword(pwd, found.password_hash);
    if (!ok) {
      throw new Error('اسم المستخدم أو كلمة المرور غير صحيحة');
    }
    return this._runExclusive(async () => {
      const user = this._findUserById(found.id);
      if (!user || user.is_banned) {
        throw new Error('تم حظر هذا الحساب من اللعب! يرجى التواصل مع الإدارة.');
      }
      user.last_login = H.nowIso();
      // Owner account: one-time server-side EXP grant to level 99 (ledger-checked,
      // so a later Reborn still drops 20 levels normally and is not re-granted).
      if (catalog.isOwnerUsername(user.username) && (user.exp || 0) < catalog.OWNER_EXP &&
          !this.state.wallet_ledger.some(e => e.user_id === user.id && e.reason === 'owner_level_99_grant')) {
        const deltaExp = catalog.OWNER_EXP - (user.exp || 0);
        user.exp = catalog.OWNER_EXP;
        user.level_rewarded_up_to = catalog.OWNER_LEVEL; // grant pays no level-up rewards
        this._appendLedger({
          userId: user.id, deltaCoins: 0, deltaGems: 0, deltaExp,
          coinsAfter: user.coins, gemsAfter: user.gems, expAfter: user.exp,
          reason: 'owner_level_99_grant'
        });
      }
      // Owner account: one-time grant of 10 extra wheel spins (flag-guarded,
      // server-side only; no endpoint can add spins).
      if (catalog.isOwnerUsername(user.username) && !user.extra_wheel_spins_granted) {
        user.extra_wheel_spins = (Number(user.extra_wheel_spins) || 0) + 10;
        user.extra_wheel_spins_granted = true;
        this._appendLedger({
          userId: user.id, deltaCoins: 0, deltaGems: 0, deltaExp: 0,
          coinsAfter: user.coins, gemsAfter: user.gems, expAfter: user.exp || 0,
          reason: 'owner_extra_wheel_spins_grant'
        });
      }
      const token = this._createSession(user.id);
      await this._persistNow(false);
      return { token, user: H.sanitizeUser(user) };
    });
  }

  async getUserByToken(token) {
    if (!token || typeof token !== 'string') return null;
    return this._runExclusive(async () => {
      this._pruneExpiredSessions();
      const hashed = H.hashSessionToken(token);
      let sess = this.state.sessions.find(s => s.token === hashed);
      if (!sess) {
        // Legacy plaintext row (e.g. restored old backup): accept once, upgrade.
        sess = this.state.sessions.find(s => s.token === token);
        if (sess) { sess.token = hashed; await this._persistNow(false); }
      }
      if (!sess) return null;
      const u = this._findUserById(sess.user_id);
      if (!u || u.is_banned) return null;
      if (catalog.isOwnerUsername(u.username) && !u.extra_wheel_spins_granted) {
        u.extra_wheel_spins = (Number(u.extra_wheel_spins) || 0) + 10;
        u.extra_wheel_spins_granted = true;
        this._appendLedger({
          userId: u.id, deltaCoins: 0, deltaGems: 0, deltaExp: 0,
          coinsAfter: u.coins, gemsAfter: u.gems, expAfter: u.exp || 0,
          reason: 'owner_extra_wheel_spins_grant'
        });
        await this._persistNow(false);
      }
      return H.sanitizeUser(u);
    });
  }

  async logoutToken(token) {
    if (!token) return;
    return this._runExclusive(async () => {
      const hashed = H.hashSessionToken(token);
      this.state.sessions = this.state.sessions.filter(s => s.token !== token && s.token !== hashed);
      await this._persistNow(false);
    });
  }

  async getUserById(id) {
    return this._runExclusive(async () => {
      const u = this._findUserById(id);
      return u ? H.sanitizeUser(u) : null;
    });
  }

  async getPublicProfile(id) {
    return this._runExclusive(async () => {
      const u = this._findUserById(id);
      return u && !u.is_banned ? H.toPublicProfile(u) : null;
    });
  }

  async isUsernameTaken(name, excludeUserId = null) {
    if (catalog.isOwnerNameVariant(name)) return true;
    return this._runExclusive(async () => {
      const u = this._findUserByName(name);
      if (!u) return false;
      if (excludeUserId && u.id === Number(excludeUserId)) return false;
      return true;
    });
  }

  async changePassword(userId, oldPassword, newPassword, keepToken = null) {
    const cleanNew = H.validatePassword(newPassword);
    const snapshot = await this._runExclusive(async () => {
      const u = this._findUserById(userId);
      if (!u) throw new Error('الحساب غير موجود');
      return { hash: u.password_hash };
    });
    const ok = await H.verifyPassword(oldPassword, snapshot.hash);
    if (!ok) throw new Error('كلمة المرور الحالية غير صحيحة');
    const newHash = await H.hashPassword(cleanNew);
    return this._runExclusive(async () => {
      const u = this._findUserById(userId);
      if (!u) throw new Error('الحساب غير موجود');
      u.password_hash = newHash;
      const keepHash = keepToken ? H.hashSessionToken(keepToken) : null;
      this.state.sessions = this.state.sessions.filter(
        s => s.user_id !== u.id || (keepToken && (s.token === keepToken || s.token === keepHash))
      );
      await this._persistNow(false);
      return true;
    });
  }

  async recoverAccountWithCode(username, recoveryCode, newPassword) {
    const cleanNew = H.validatePassword(newPassword);
    const targetHash = H.hashRecoveryCode(recoveryCode);
    if (!recoveryCode || String(recoveryCode).replace(/[^A-Za-z0-9]/g, '').length < 8) {
      throw new Error('كود الاسترجاع غير صالح');
    }
    const newPassHash = await H.hashPassword(cleanNew);

    return this._runExclusive(async () => {
      const u = this._findUserByName(username);
      if (!u || u.is_banned) {
        throw new Error('البيانات غير صحيحة أو الكود مستخدم من قبل');
      }
      const list = H.normalizeArray(u.recovery_codes_hash, []);
      const idx = list.indexOf(targetHash);
      if (idx === -1) {
        throw new Error('البيانات غير صحيحة أو الكود مستخدم من قبل');
      }
      list.splice(idx, 1);
      u.recovery_codes_hash = list;
      u.password_hash = newPassHash;
      u.last_login = H.nowIso();
      const token = this._createSession(u.id);
      await this._persistNow(false);
      return { token, user: H.sanitizeUser(u) };
    });
  }

  async regenerateRecoveryCodes(userId, currentPassword) {
    const snapshot = await this._runExclusive(async () => {
      const u = this._findUserById(userId);
      if (!u) throw new Error('الحساب غير موجود');
      return { hash: u.password_hash };
    });
    const ok = await H.verifyPassword(currentPassword, snapshot.hash);
    if (!ok) throw new Error('كلمة المرور غير صحيحة');
    const { plain, hashes } = H.generateRecoveryCodes(8);
    return this._runExclusive(async () => {
      const u = this._findUserById(userId);
      if (!u) throw new Error('الحساب غير موجود');
      u.recovery_codes_hash = hashes;
      await this._persistNow(false);
      return { recoveryCodes: plain, remaining: hashes.length };
    });
  }

  // --- AUTHORITATIVE ECONOMY (ATOMIC) ---
  async purchaseItem(userId, type, itemId) {
    return this._runExclusive(async () => {
      const u = this._findUserById(userId);
      if (!u || u.is_banned) throw new Error('الحساب غير موجود أو محظور');

      let cost = 0;
      let label = '';
      let reason = '';

      if (type === 'avatar') {
        const av = catalog.AVATARS.find(a => a.id === itemId);
        if (!av) throw new Error('الشخصية غير موجودة');
        const owned = H.normalizeArray(u.unlocked_avatars, catalog.DEFAULT_UNLOCKED_AVATARS);
        if (owned.includes(av.id) || av.free) throw new Error('أنت تملك هذه الشخصية بالفعل');
        if (u.gems < av.cost) throw new Error(`جواهرك غير كافية (تحتاج ${av.cost} جوهرة)`);
        cost = av.cost;
        label = av.name;
        reason = 'buy_avatar';
        u.gems -= cost;
        owned.push(av.id);
        u.unlocked_avatars = owned;
      } else if (type === 'frame') {
        const fr = catalog.FRAMES.find(f => f.id === itemId);
        if (!fr) throw new Error('الإطار غير موجود');
        const owned = H.normalizeArray(u.unlocked_frames, catalog.DEFAULT_UNLOCKED_FRAMES);
        if (owned.includes(fr.id) || fr.free) throw new Error('أنت تملك هذا الإطار بالفعل');
        if (u.gems < fr.cost) throw new Error(`جواهرك غير كافية (تحتاج ${fr.cost} جوهرة)`);
        cost = fr.cost;
        label = fr.name;
        reason = 'buy_frame';
        u.gems -= cost;
        owned.push(fr.id);
        u.unlocked_frames = owned;
        u.active_frame = fr.id;
      } else if (type === 'card_back') {
        const cb = catalog.CARD_BACKS.find(c => c.id === itemId);
        if (!cb) throw new Error('ضهر الكارت غير موجود');
        const owned = H.normalizeArray(u.unlocked_backs, catalog.DEFAULT_UNLOCKED_BACKS);
        if (owned.includes(cb.id) || cb.free) throw new Error('أنت تملك هذا المظهر بالفعل');
        if (u.gems < cb.cost) throw new Error(`جواهرك غير كافية (تحتاج ${cb.cost} جوهرة)`);
        cost = cb.cost;
        label = cb.name;
        reason = 'buy_card_back';
        u.gems -= cost;
        owned.push(cb.id);
        u.unlocked_backs = owned;
        u.active_card_back = cb.id;
      } else if (type === 'sticker_pack') {
        const pack = catalog.STICKER_PACKS.find(p => p.id === itemId);
        if (!pack) throw new Error('الباكدج غير موجود');
        const owned = H.normalizeArray(u.unlocked_packs, catalog.DEFAULT_UNLOCKED_PACKS);
        if (owned.includes(pack.id) || pack.free) throw new Error('أنت تملك هذه الباكدج بالفعل');
        if (u.gems < pack.cost) throw new Error(`جواهرك غير كافية (تحتاج ${pack.cost} جوهرة)`);
        cost = pack.cost;
        label = pack.name;
        reason = 'buy_sticker_pack';
        u.gems -= cost;
        owned.push(pack.id);
        u.unlocked_packs = owned;
      } else if (type === 'name_change_card') {
        const cfg = catalog.CONSUMABLES.name_change_card;
        if (u.gems < cfg.cost) throw new Error(`جواهرك غير كافية (تحتاج ${cfg.cost} جوهرة)`);
        cost = cfg.cost;
        label = cfg.name;
        reason = 'buy_name_change_card';
        u.gems -= cost;
        u.name_change_cards = (u.name_change_cards || 0) + 1;
      } else if (type === 'reborn_card') {
        const cfg = catalog.CONSUMABLES.reborn_card;
        const lvInfo = catalog.getLevelInfo(u.exp || 0);
        if (!u.character_locked) {
          throw new Error('شخصيتك غير مقفولة حالياً! يمكنك اختيار شخصية جديدة مجاناً من خزانة التخصيص.');
        }
        if (u.gems < cfg.cost) throw new Error(`جواهرك غير كافية (تحتاج ${cfg.cost} جوهرة)`);
        cost = cfg.cost;
        label = cfg.name;
        reason = 'buy_reborn_card';
        // Above level 20: drop 20 levels. Level 20 or below: keep EXP untouched.
        const nextLevel = lvInfo.level > cfg.levelPenalty ? lvInfo.level - cfg.levelPenalty : lvInfo.level;
        const nextExp = lvInfo.level > cfg.levelPenalty ? catalog.getExpForLevel(nextLevel) : (u.exp || 0);
        const deltaExp = nextExp - (u.exp || 0);
        u.gems -= cost;
        u.exp = nextExp;
        u.character_locked = false;
        this._appendLedger({
          userId: u.id, deltaCoins: 0, deltaGems: -cost, deltaExp,
          coinsAfter: u.coins, gemsAfter: u.gems, expAfter: u.exp, reason, itemId: type
        });
        await this._persistNow(false);
        return { user: H.sanitizeUser(u), message: lvInfo.level > cfg.levelPenalty ? `تم تفعيل ${label}! تم فتح تغيير الشخصية ونزولك إلى ليفل ${nextLevel}.` : `تم تفعيل ${label}! تم فتح تغيير الشخصية من غير ما ينقص ليفلك.` };
      } else {
        throw new Error('نوع العنصر غير صالح');
      }

      this._appendLedger({
        userId: u.id, deltaCoins: 0, deltaGems: -cost, deltaExp: 0,
        coinsAfter: u.coins, gemsAfter: u.gems, expAfter: u.exp || 0, reason, itemId
      });
      await this._persistNow(false);
      return { user: H.sanitizeUser(u), message: `تم شراء ${label} بنجاح!` };
    });
  }

  async equipItem(userId, type, itemId) {
    return this._runExclusive(async () => {
      const u = this._findUserById(userId);
      if (!u || u.is_banned) throw new Error('الحساب غير موجود أو محظور');

      if (type === 'avatar') {
        const av = catalog.AVATARS.find(a => a.id === itemId);
        if (!av) throw new Error('الشخصية غير موجودة');
        const owned = H.normalizeArray(u.unlocked_avatars, catalog.DEFAULT_UNLOCKED_AVATARS);
        if (!owned.includes(av.id) && !av.free) {
          throw new Error('يجب شراء هذه الشخصية أولاً من المتجر');
        }
        const currentAv = catalog.getAvatarByIdOrImage(u.avatar);
        if (u.character_locked && currentAv.id !== av.id) {
          throw new Error('شخصيتك الأساسية مقفولة! استخدم كارت الريبورن (500 جوهرة) لتغييرها.');
        }
        u.avatar = av.image;
        u.character_locked = true;
      } else if (type === 'frame') {
        const fr = catalog.FRAMES.find(f => f.id === itemId);
        if (!fr) throw new Error('الإطار غير موجود');
        const owned = H.normalizeArray(u.unlocked_frames, catalog.DEFAULT_UNLOCKED_FRAMES);
        if (!owned.includes(fr.id) && !fr.free) {
          throw new Error('يجب شراء هذا الإطار أولاً من المتجر');
        }
        u.active_frame = fr.id;
      } else if (type === 'card_back') {
        const cb = catalog.CARD_BACKS.find(c => c.id === itemId);
        if (!cb) throw new Error('ضهر الكارت غير موجود');
        const owned = H.normalizeArray(u.unlocked_backs, catalog.DEFAULT_UNLOCKED_BACKS);
        if (!owned.includes(cb.id) && !cb.free) {
          throw new Error('يجب شراء هذا المظهر أولاً من المتجر');
        }
        u.active_card_back = cb.id;
      } else {
        throw new Error('نوع العنصر غير صالح');
      }

      await this._persistNow(false);
      return H.sanitizeUser(u);
    });
  }

  async renameUserWithCard(userId, newName) {
    const cleanName = H.validateUsername(newName);
    if (catalog.isReservedOwnerName(cleanName)) throw new Error('هذا الاسم محجوز لصاحب اللعبة');
    return this._runExclusive(async () => {
      const u = this._findUserById(userId);
      if (!u || u.is_banned) throw new Error('الحساب غير موجود أو محظور');
      if ((u.name_change_cards || 0) < 1) {
        throw new Error(`لا تملك كارت تغيير الاسم! اشتريه أولاً من المتجر بـ ${catalog.CONSUMABLES.name_change_card.cost} جوهرة.`);
      }
      if (u.username.toLowerCase() === cleanName.toLowerCase()) {
        throw new Error('هذا هو اسمك الحالي بالفعل');
      }
      if (this._findUserByName(cleanName)) {
        throw new Error('هذا الاسم مستخدم بالفعل في حساب آخر! اختر اسماً مختلفاً.');
      }
      u.name_change_cards -= 1;
      u.username = cleanName;
      this._appendLedger({
        userId: u.id, deltaCoins: 0, deltaGems: 0, deltaExp: 0,
        coinsAfter: u.coins, gemsAfter: u.gems, expAfter: u.exp || 0,
        reason: 'use_name_change_card', itemId: cleanName
      });
      await this._persistNow(false);
      return H.sanitizeUser(u);
    });
  }

  async claimQuest(userId, questId) {
    const q = catalog.QUESTS.find(item => item.id === questId);
    if (!q) throw new Error('المهمة غير موجودة');

    return this._runExclusive(async () => {
      const u = this._findUserById(userId);
      if (!u || u.is_banned) throw new Error('الحساب غير موجود');

      const today = catalog.getCairoDateStr();
      const qData = H.normalizeObj(u.quest_data);
      if (qData.date !== today) {
        qData.date = today;
        qData.progress = {};
        qData.claimed = {};
      }

      if (q.id === 'q3') {
        if (u.last_daily_claim === today) {
          throw new Error('لقد استلمت هديتك اليومية بالفعل اليوم! عد غداً.');
        }
        u.last_daily_claim = today;
      } else {
        if (qData.claimed[q.id]) {
          throw new Error('لقد استلمت جائزة هذه المهمة اليوم بالفعل!');
        }
        const prog = Number(qData.progress[q.id] || 0);
        if (prog < q.target) {
          throw new Error(`لم تكمل المهمة بعد (${prog}/${q.target})`);
        }
        qData.claimed[q.id] = true;
      }

      u.quest_data = qData;
      const levelBefore = catalog.getLevelInfo(u.exp || 0).level;
      const addCoins = q.rewardType === 'coins' ? q.rewardAmount : 0;
      const addGems = q.rewardType === 'gems' ? q.rewardAmount : 0;
      const addExp = q.expReward || 0;
      u.coins += addCoins;
      u.gems += addGems;
      u.exp = (u.exp || 0) + addExp;
      this._appendLedger({
        userId: u.id, deltaCoins: addCoins, deltaGems: addGems, deltaExp: addExp,
        coinsAfter: u.coins, gemsAfter: u.gems, expAfter: u.exp, reason: `quest_${q.id}`
      });
      const levelUpRewards = this._grantLevelUpRewards(u, levelBefore, catalog.getLevelInfo(u.exp).level);
      await this._persistNow(false);
      return { user: H.sanitizeUser(u), reward: { type: q.rewardType, amount: q.rewardAmount, exp: addExp, levelUpRewards } };
    });
  }

  async spinLuckyWheel(userId) {
    return this._runExclusive(async () => {
      const u = this._findUserById(userId);
      if (!u || u.is_banned) throw new Error('الحساب غير موجود');
      const today = catalog.getCairoDateStr();
      // One-time owner grant, applied here too so an already logged-in
      // owner session receives it without re-login. Flag prevents repeats.
      if (catalog.isOwnerUsername(u.username) && !u.extra_wheel_spins_granted) {
        u.extra_wheel_spins = (Number(u.extra_wheel_spins) || 0) + 10;
        u.extra_wheel_spins_granted = true;
        this._appendLedger({
          userId: u.id, deltaCoins: 0, deltaGems: 0, deltaExp: 0,
          coinsAfter: u.coins, gemsAfter: u.gems, expAfter: u.exp || 0,
          reason: 'owner_extra_wheel_spins_grant'
        });
      }
      const useExtraSpin = u.last_spin_date === today;
      if (useExtraSpin && !(Number(u.extra_wheel_spins) > 0)) {
        throw new Error('لقد قمت بلف العجلة اليوم بالفعل! عد غداً.');
      }
      const { sliceIndex, reward, wheelSlices } = H.rollWheelSlice(this.state.settings?.wheelSlices);
      const addCoins = reward.type === 'coins' ? reward.amount : 0;
      const addGems = reward.type === 'gems' ? reward.amount : 0;
      u.coins += addCoins;
      u.gems += addGems;
      if (useExtraSpin) u.extra_wheel_spins = Math.max(0, (Number(u.extra_wheel_spins) || 0) - 1);
      else u.last_spin_date = today;
      this._appendLedger({
        userId: u.id, deltaCoins: addCoins, deltaGems: addGems, deltaExp: 0,
        coinsAfter: u.coins, gemsAfter: u.gems, expAfter: u.exp || 0,
        reason: useExtraSpin ? 'extra_wheel' : 'daily_wheel'
      });
      await this._persistNow(false);
      return { sliceIndex, reward, wheelSlices, user: H.sanitizeUser(u) };
    });
  }

  // Admin-tunable wheel config, persisted in the store file on the volume
  // (survives redeploys). Null/invalid stored value -> catalog defaults.
  async getWheelSlices() {
    return this._runExclusive(async () => H.resolveWheelSlices(this.state.settings?.wheelSlices));
  }

  async setWheelSlices(input) {
    const slices = H.validateWheelSlices(input); // throws before any mutation
    return this._runExclusive(async () => {
      this.state.settings = { ...(this.state.settings || {}), wheelSlices: slices };
      await this._persistNow(false);
      return slices;
    });
  }

  async resetWheelSlices() {
    return this._runExclusive(async () => {
      this.state.settings = { ...(this.state.settings || {}), wheelSlices: null };
      await this._persistNow(false);
      return H.defaultWheelSlices();
    });
  }

  async getStreakInfo(userId) {
    return this._runExclusive(async () => {
      const u = this._findUserById(userId);
      if (!u) return null;
      const info = H.computeStreakInfo(u);
      if (info.streak !== u.login_streak) {
        u.login_streak = info.streak;
        await this._persistNow(false);
      }
      return info;
    });
  }

  async claimLoginStreak(userId) {
    return this._runExclusive(async () => {
      const u = this._findUserById(userId);
      if (!u || u.is_banned) throw new Error('الحساب غير موجود');
      const today = catalog.getCairoDateStr();
      if (u.last_streak_claim_date === today) {
        throw new Error('لقد استلمت مكافأة الدخول اليوم بالفعل! عد غداً.');
      }
      const info = H.computeStreakInfo(u);
      const nextStreak = info.activeDay;
      const reward = catalog.STREAK_REWARDS[nextStreak - 1];
      const addCoins = reward.type === 'coins' ? reward.amount : (reward.coins || 0);
      const addGems = reward.type === 'gems' ? reward.amount : (reward.gems || 0);
      const addExp = catalog.EXP_REWARDS.dailyStreak;
      const levelBefore = catalog.getLevelInfo(u.exp || 0).level;
      u.coins += addCoins;
      u.gems += addGems;
      u.exp = (u.exp || 0) + addExp;
      u.login_streak = nextStreak;
      u.last_streak_claim_date = today;
      this._appendLedger({
        userId: u.id, deltaCoins: addCoins, deltaGems: addGems, deltaExp: addExp,
        coinsAfter: u.coins, gemsAfter: u.gems, expAfter: u.exp, reason: `streak_day_${nextStreak}`
      });
      const levelUpRewards = this._grantLevelUpRewards(u, levelBefore, catalog.getLevelInfo(u.exp).level);
      await this._persistNow(false);
      return { streak: nextStreak, reward: { ...reward, exp: addExp, levelUpRewards }, info: H.computeStreakInfo(u), user: H.sanitizeUser(u) };
    });
  }

  // --- TABLE FEES & MATCH RESULTS ---
  async deductTableFeeStrict(userId, fee, reason = 'table_entry_fee') {
    const numFee = Math.max(0, Math.floor(Number(fee) || 0));
    return this._runExclusive(async () => {
      const u = this._findUserById(userId);
      if (!u || u.is_banned) return { ok: false, error: 'الحساب غير موجود أو محظور' };
      if (numFee > 0 && u.coins < numFee) {
        return { ok: false, error: `رصيدك (${u.coins}) غير كافٍ لدفع رسوم الطاولة (${numFee})`, coins: u.coins };
      }
      u.coins -= numFee;
      this._appendLedger({
        userId: u.id, deltaCoins: -numFee, deltaGems: 0, deltaExp: 0,
        coinsAfter: u.coins, gemsAfter: u.gems, expAfter: u.exp || 0, reason
      });
      await this._persistNow(false);
      return { ok: true, user: H.sanitizeUser(u) };
    });
  }

  async refundTableFee(userId, fee, reason = 'table_fee_refund') {
    const numFee = Math.max(0, Math.floor(Number(fee) || 0));
    if (numFee <= 0) return null;
    return this._runExclusive(async () => {
      const u = this._findUserById(userId);
      if (!u) return null;
      u.coins += numFee;
      this._appendLedger({
        userId: u.id, deltaCoins: numFee, deltaGems: 0, deltaExp: 0,
        coinsAfter: u.coins, gemsAfter: u.gems, expAfter: u.exp || 0, reason
      });
      await this._persistNow(false);
      return H.sanitizeUser(u);
    });
  }

  async recordMatchResult(userId, { tier, isWinner, setsWon = 0, kdabBluffs = 0, isBotTraining = false, prizeCoins = 0, roomCode = '' }) {
    return this._runExclusive(async () => {
      const u = this._findUserById(userId);
      if (!u) return null;

      const today = catalog.getCairoDateStr();
      const levelBefore = catalog.getLevelInfo(u.exp || 0).level;
      let deltaCoins = 0;
      let deltaGems = 0;
      let deltaExp = 0;

      if (isBotTraining) {
        // Anti-farming: bot training gives 0 coins/gems and capped daily EXP!
        if (u.bot_exp_date !== today) {
          u.bot_exp_date = today;
          u.bot_exp_count = 0;
        }
        if ((u.bot_exp_count || 0) < catalog.EXP_REWARDS.botTrainingDailyCap) {
          deltaExp = catalog.EXP_REWARDS.botTraining;
          u.bot_exp_count = (u.bot_exp_count || 0) + 1;
        }
      } else {
        const tierCfg = catalog.getTierConfig(tier);
        // Coins come only from the collected-fee pool (engine-computed,
        // capped here at a full 8-human table minus rake); losers get 0.
        deltaCoins = isWinner ? Math.max(0, Math.min(Math.floor(Number(prizeCoins) || 0), catalog.computePrizePool(tierCfg.fee * 8, tierCfg.rakePct))) : 0;
        deltaGems = isWinner ? tierCfg.winGems : 0;
        const safeSets = Math.max(0, Math.min(13, Math.floor(Number(setsWon) || 0)));
        const safeBluffs = Math.max(0, Math.min(10, Math.floor(Number(kdabBluffs) || 0)));
        deltaExp = (isWinner ? tierCfg.expWin : tierCfg.expLoss)
          + (safeSets * catalog.EXP_REWARDS.completedSet)
          + (safeBluffs * catalog.EXP_REWARDS.successfulKdab);

        u.games_played = (u.games_played || 0) + 1;
        if (isWinner) u.games_won = (u.games_won || 0) + 1;
        u.sets_completed = (u.sets_completed || 0) + safeSets;

        // Track daily server-side quest progress
        const qData = H.normalizeObj(u.quest_data);
        if (qData.date !== today) {
          qData.date = today;
          qData.progress = {};
          qData.claimed = {};
        }
        qData.progress.q1 = (Number(qData.progress.q1) || 0) + 1;
        if (safeSets > 0) {
          qData.progress.q2 = (Number(qData.progress.q2) || 0) + safeSets;
        }
        u.quest_data = qData;
      }

      // Accessory pieces unlocked at the pre-match level add a fixed EXP bonus.
      const accessoryBonus = catalog.applyAccessoryExpBonus(deltaExp, levelBefore);
      const baseExp = deltaExp;
      deltaExp = accessoryBonus.totalExp;

      u.coins += deltaCoins;
      u.gems += deltaGems;
      u.exp = (u.exp || 0) + deltaExp;

      this._appendLedger({
        userId: u.id, deltaCoins, deltaGems, deltaExp,
        coinsAfter: u.coins, gemsAfter: u.gems, expAfter: u.exp,
        reason: isBotTraining ? 'bot_training' : (isWinner ? `match_win_${tier}` : `match_finish_${tier}`),
        itemId: roomCode || null
      });
      const levelUpRewards = this._grantLevelUpRewards(u, levelBefore, catalog.getLevelInfo(u.exp).level);
      await this._persistNow(false);
      return {
        user: H.sanitizeUser(u), deltaCoins, deltaGems, deltaExp, baseExp,
        accessoryBonusPct: accessoryBonus.bonusPct, accessoryBonusExp: accessoryBonus.bonusExp,
        levelUpRewards
      };
    });
  }

  async logMatchHistory(summary) {
    return this._runExclusive(async () => {
      const id = this.state.meta.nextMatchId++;
      this.state.matches.push({ id, ...summary, ended_at: H.nowIso() });
      if (this.state.matches.length > 500) {
        this.state.matches = this.state.matches.slice(-500);
      }
      await this._persistNow(false);
    });
  }

  // --- SOCIAL & LEADERBOARD ---
  async sendFriendRequest(fromUserId, targetStr) {
    const cleanTarget = String(targetStr || '').trim().replace(/^#CATCH-?/i, '');
    if (!cleanTarget) throw new Error('يرجى كتابة اسم المستخدم أو رقم الحساب ID');
    return this._runExclusive(async () => {
      const fromUser = this._findUserById(fromUserId);
      if (!fromUser) throw new Error('حسابك غير موجود');
      let target = /^\d+$/.test(cleanTarget) ? this._findUserById(cleanTarget) : null;
      if (!target) target = this._findUserByName(cleanTarget);
      if (!target || target.is_banned) throw new Error('لم يتم العثور على أي لاعب بهذا الاسم أو الـ ID');
      if (target.id === fromUser.id) throw new Error('لا يمكنك إضافة نفسك كصديق');

      const fromFriends = H.normalizeArray(fromUser.friends, []);
      if (fromFriends.includes(target.id)) throw new Error('هذا اللاعب مضاف بالفعل في قائمة أصدقائك');
      const targetReqs = H.normalizeArray(target.friend_requests, []);
      if (targetReqs.includes(fromUser.id)) throw new Error('لقد أرسلت طلباً لهذا اللاعب بالفعل');

      targetReqs.push(fromUser.id);
      target.friend_requests = targetReqs;
      await this._persistNow(false);
      return {
        message: `تم إرسال طلب الصداقة إلى ${target.username}`,
        targetId: target.id,
        targetUsername: target.username
      };
    });
  }

  async respondFriendRequest(userId, requesterId, action) {
    return this._runExclusive(async () => {
      const user = this._findUserById(userId);
      const reqUser = this._findUserById(requesterId);
      if (!user || !reqUser) throw new Error('اللاعب غير موجود');
      const reqs = H.normalizeArray(user.friend_requests, []);
      if (!reqs.includes(reqUser.id)) throw new Error('لا يوجد طلب صداقة معلق من هذا اللاعب');
      user.friend_requests = reqs.filter(id => id !== reqUser.id);
      if (action === 'accept') {
        const uf = H.normalizeArray(user.friends, []);
        if (!uf.includes(reqUser.id)) uf.push(reqUser.id);
        user.friends = uf;
        const rf = H.normalizeArray(reqUser.friends, []);
        if (!rf.includes(user.id)) rf.push(user.id);
        reqUser.friends = rf;
      }
      await this._persistNow(false);
      return { action, requesterId: reqUser.id };
    });
  }

  async removeFriend(userId, friendId) {
    const fNum = Number(friendId);
    return this._runExclusive(async () => {
      const user = this._findUserById(userId);
      const friend = this._findUserById(fNum);
      if (user) user.friends = H.normalizeArray(user.friends, []).filter(id => id !== fNum);
      if (friend) friend.friends = H.normalizeArray(friend.friends, []).filter(id => id !== Number(userId));
      await this._persistNow(false);
      return true;
    });
  }

  async getFriendsData(userId) {
    return this._runExclusive(async () => {
      const user = this._findUserById(userId);
      if (!user) return { friends: [], requests: [] };
      const friends = H.normalizeArray(user.friends, [])
        .map(fid => this._findUserById(fid))
        .filter(f => f && !f.is_banned)
        .map(f => H.toPublicProfile(f)); // Privacy: does NOT leak friend's coins/gems!
      const requests = H.normalizeArray(user.friend_requests, [])
        .map(rid => this._findUserById(rid))
        .filter(r => r && !r.is_banned)
        .map(r => H.toPublicProfile(r));
      return { friends, requests };
    });
  }

  async getLeaderboard(sortBy = 'wins') {
    return this._runExclusive(async () => {
      const list = this.state.users
        .filter(u => !u.is_banned)
        .slice()
        .sort((a, b) => {
          if (sortBy === 'level') return (b.exp || 0) - (a.exp || 0);
          if (sortBy === 'wins') return (b.games_won || 0) - (a.games_won || 0);
          return (b.exp || 0) - (a.exp || 0);
        })
        .slice(0, 30)
        .map((u, idx) => ({ rank: idx + 1, ...H.toPublicProfile(u) }));
      return list;
    });
  }

  // --- ADMIN ---
  async getAllPlayersForAdmin(search = '') {
    return this._runExclusive(async () => {
      const q = String(search || '').trim().toLowerCase();
      return this.state.users
        .filter(u => !q || u.username.toLowerCase().includes(q) || String(u.id) === q)
        .slice()
        .sort((a, b) => b.id - a.id)
        .slice(0, 500)
        .map(u => {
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
    });
  }

  async adminUpdateBalance(userId, coins, gems) {
    return this._runExclusive(async () => {
      const u = this._findUserById(userId);
      if (!u) return null;
      const nextCoins = Math.max(0, Math.floor(Number(coins)));
      const nextGems = Math.max(0, Math.floor(Number(gems)));
      if (!Number.isFinite(nextCoins) || !Number.isFinite(nextGems)) {
        throw new Error('قيم الرصيد غير صالحة');
      }
      const dC = nextCoins - u.coins;
      const dG = nextGems - u.gems;
      u.coins = nextCoins;
      u.gems = nextGems;
      this._appendLedger({
        userId: u.id, deltaCoins: dC, deltaGems: dG, deltaExp: 0,
        coinsAfter: u.coins, gemsAfter: u.gems, expAfter: u.exp || 0, reason: 'admin_manual_edit'
      });
      await this._persistNow(false);
      return H.sanitizeUser(u);
    });
  }

  async adminGrantPack(userId, { coins = 0, gems = 0, pack = null } = {}) {
    return this._runExclusive(async () => {
      const u = this._findUserById(userId);
      if (!u) return null;
      const addCoins = Math.max(0, Math.floor(Number(coins) || 0));
      const addGems = Math.max(0, Math.floor(Number(gems) || 0));
      if (pack && !catalog.STICKER_PACKS.some(p => p.id === pack)) {
        throw new Error('الباكدج غير موجود');
      }
      u.coins += addCoins;
      u.gems += addGems;
      if (pack) {
        const packs = H.normalizeArray(u.unlocked_packs, catalog.DEFAULT_UNLOCKED_PACKS);
        if (!packs.includes(pack)) packs.push(pack);
        u.unlocked_packs = packs;
      }
      this._appendLedger({
        userId: u.id, deltaCoins: addCoins, deltaGems: addGems, deltaExp: 0,
        coinsAfter: u.coins, gemsAfter: u.gems, expAfter: u.exp || 0,
        reason: 'admin_grant_pack', itemId: pack || null
      });
      await this._persistNow(false);
      return H.sanitizeUser(u);
    });
  }

  async setPlayerBan(userId, isBanned) {
    return this._runExclusive(async () => {
      const u = this._findUserById(userId);
      if (!u) return false;
      u.is_banned = Boolean(isBanned);
      if (u.is_banned) {
        this.state.sessions = this.state.sessions.filter(s => s.user_id !== u.id);
      }
      await this._persistNow(false);
      return true;
    });
  }

  async adminResetPassword(userId, newPassword) {
    const cleanNew = H.validatePassword(newPassword);
    const hash = await H.hashPassword(cleanNew);
    return this._runExclusive(async () => {
      const u = this._findUserById(userId);
      if (!u) return false;
      u.password_hash = hash;
      this.state.sessions = this.state.sessions.filter(s => s.user_id !== u.id);
      await this._persistNow(false);
      return true;
    });
  }

  async getServerStats() {
    return this._runExclusive(async () => {
      const users = this.state.users;
      return {
        adapter: this.adapterName,
        totalUsers: users.length,
        totalCoins: users.reduce((s, u) => s + (u.coins || 0), 0),
        totalGems: users.reduce((s, u) => s + (u.gems || 0), 0),
        totalGames: users.reduce((s, u) => s + (u.games_played || 0), 0),
        recentLedger: this.state.wallet_ledger.slice(-20).reverse()
      };
    });
  }

  // Admin audit trail: who (IP) did what, when, to whom. NEVER store keys,
  // passwords or tokens here — callers pass only safe detail fields.
  async recordAdminAudit({ action, ip = null, targetUserId = null, details = null } = {}) {
    return this._runExclusive(async () => {
      if (!Array.isArray(this.state.admin_audit_log)) this.state.admin_audit_log = [];
      const entry = {
        id: this.state.meta.nextAuditId++,
        action: String(action || 'unknown').slice(0, 64),
        ip: ip ? String(ip).slice(0, 64) : null,
        target_user_id: targetUserId != null && Number.isFinite(Number(targetUserId)) ? Number(targetUserId) : null,
        details: details && typeof details === 'object' ? details : null,
        created_at: H.nowIso()
      };
      this.state.admin_audit_log.push(entry);
      if (this.state.admin_audit_log.length > 1000) {
        this.state.admin_audit_log = this.state.admin_audit_log.slice(-1000);
      }
      await this._persistNow(false);
      return entry;
    });
  }

  async getAdminAuditLog(limit = 100) {
    const cap = Math.min(500, Math.max(1, Math.floor(Number(limit)) || 100));
    return this._runExclusive(async () =>
      (Array.isArray(this.state.admin_audit_log) ? this.state.admin_audit_log : []).slice(-cap).reverse()
    );
  }

  async exportBackupSnapshot() {
    return this._runExclusive(async () => ({
      exported_at: H.nowIso(),
      adapter: this.adapterName,
      users: this.state.users.map(({ password_hash, recovery_codes_hash, ...safe }) => safe),
      wallet_ledger: this.state.wallet_ledger,
      admin_audit_log: this.state.admin_audit_log || [],
      matches: this.state.matches,
      settings: this.state.settings || { wheelSlices: null }
    }));
  }
}

module.exports = { LocalStore };
