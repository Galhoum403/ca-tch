const express = require('express');
const path = require('path');
const fs = require('fs');
const http = require('http');
const { Server } = require('socket.io');
const helmet = require('helmet');

const config = require('./config');
const catalog = require('../shared/catalog');
const adminAuth = require('./admin');
const monitor = require('./monitor');
const gate = require('./gate');
const { GameEngine } = require('./game/engine');
const { createRealtime } = require('./realtime');

function createRateLimiter({ max, windowMs, keyByUser = false }) {
  const buckets = new Map();
  const cleanup = setInterval(() => {
    const now = Date.now();
    for (const [k, list] of buckets.entries()) {
      const alive = list.filter(t => now - t < windowMs);
      if (!alive.length) buckets.delete(k);
      else buckets.set(k, alive);
    }
  }, 5 * 60 * 1000);
  if (cleanup.unref) cleanup.unref();

  return (req, res, next) => {
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    // Authenticated actions are limited per account as well as per IP, so
    // rotating IPs does not reset the budget and shared NATs are not punished
    // for one abusive account.
    const who = keyByUser && req.user?.id ? `user:${req.user.id}` : ip;
    const key = `${who}:${req.baseUrl}${req.path}`;
    const now = Date.now();
    const list = (buckets.get(key) || []).filter(t => now - t < windowMs);
    if (list.length >= max) {
      return res.status(429).json({ success: false, error: 'محاولات كتير، استنى شوية وحاول تاني.' });
    }
    list.push(now);
    buckets.set(key, list);
    next();
  };
}

function extractBearer(req) {
  const h = req.headers.authorization || '';
  if (/^Bearer\s+/i.test(h)) return h.replace(/^Bearer\s+/i, '').trim();
  return '';
}

function createServerApp({ db }) {
  const app = express();
  const server = http.createServer(app);
  const io = new Server(server, {
    cors: { origin: config.ALLOWED_ORIGINS, credentials: true },
    maxHttpBufferSize: 1e5
  });

  io.use((socket, next) => {
    if (!gate.isAuthed(socket.handshake?.headers?.cookie)) return next(new Error('site_password_required'));
    next();
  });
  let realtime;
  const engine = new GameEngine({
    db,
    emitToRoom: (code, ev, data) => realtime.emitToRoom(code, ev, data),
    emitToPlayer: (id, ev, data) => realtime.emitToPlayer(id, ev, data),
    broadcastRoomState: (room) => realtime.broadcastRoomState(room),
    onUserUpdated: (uid, user) => {
      realtime.emitToUser(uid, 'user_updated', user);
      realtime.syncUpdatedUserToRoom(user);
    }
  });
  realtime = createRealtime({ io, server, db, engine });

  // Correct client IP behind Railway reverse proxy!
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
    referrerPolicy: { policy: 'no-referrer' }
  }));
  app.use(express.json({ limit: '100kb' }));
  app.use(express.urlencoded({ extended: false, limit: '10kb' }));

  // Site password gate: the whole game sits behind one shared password
  // (server/gate.js; override with SITE_PASSWORD in the server env).
  // The admin panel keeps its own hidden path + key and is NOT gated
  // here, and /health stays open for the host's health checks.
  const gateLimiter = createRateLimiter({ max: 10, windowMs: 15 * 60 * 1000 });
  app.post('/__gate', gateLimiter, (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const nextPath = typeof req.body?.next === 'string' && req.body.next.startsWith('/') && !req.body.next.startsWith('//')
      ? req.body.next
      : '/';
    if (!gate.checkPassword(req.body?.password)) {
      return res.status(401).type('html').send(gate.gatePage({ error: true, next: nextPath }));
    }
    const maxAge = 30 * 24 * 60 * 60;
    const secure = req.secure ? '; Secure' : '';
    res.setHeader('Set-Cookie', `${gate.COOKIE}=${gate.cookieValue()}; Path=/; Max-Age=${maxAge}; HttpOnly; SameSite=Lax${secure}`);
    return res.redirect(302, nextPath);
  });
  app.get('/__gate/status', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (gate.isAuthed(req.headers.cookie)) return res.json({ success: true });
    return res.status(401).json({ success: false, code: 'site_password_required' });
  });
  app.use((req, res, next) => {
    if (req.path === '/health' || req.path === '/__gate' || req.path === '/__gate/status') return next();
    if (config.ADMIN_PATH && req.path === config.ADMIN_PATH) return next();
    if (req.path.startsWith('/api/admin')) return next();
    if (gate.isAuthed(req.headers.cookie)) return next();
    res.setHeader('Cache-Control', 'no-store');
    if (req.path.startsWith('/api/') || req.path.startsWith('/socket.io/')) {
      return res.status(401).json({ success: false, code: 'site_password_required', error: 'اللعبة مقفولة بكلمة مرور.' });
    }
    if (req.method === 'GET') {
      return res.status(401).type('html').send(gate.gatePage({ next: req.originalUrl }));
    }
    return res.status(401).json({ success: false, code: 'site_password_required', error: 'اللعبة مقفولة بكلمة مرور.' });
  });
  // The temporary trial link is cancelled for good: /try/* is a plain 404
  // (not the SPA fallback), even for browsers holding the gate cookie.
  app.all(['/try', '/try/*'], (req, res) => res.status(404).send('Not Found'));

  // Auth middleware helper
  async function requireAuth(req, res, next) {
    try {
      const token = extractBearer(req);
      if (!token) return res.status(401).json({ success: false, error: 'يجب تسجيل الدخول أولاً' });
      const user = await db.getUserByToken(token);
      if (!user) return res.status(401).json({ success: false, error: 'انتهت جلستك أو تم تسجيل الدخول من جهاز آخر' });
      req.user = user;
      req.token = token;
      next();
    } catch (err) {
      res.status(500).json({ success: false, error: 'خطأ في التحقق من الجلسة' });
    }
  }

  // CORS for API calls from Capacitor native shell
  app.use('/api', (req, res, next) => {
    const origin = req.headers.origin;
    if (origin && config.ALLOWED_ORIGINS.includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Credentials', 'true');
    }
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
  });

  // Rate limiters
  const authLimiter = createRateLimiter({ max: 15, windowMs: 15 * 60 * 1000 });
  const registerLimiter = createRateLimiter({ max: 10, windowMs: 60 * 60 * 1000 });
  const nameCheckLimiter = createRateLimiter({ max: 30, windowMs: 60 * 1000 });
  const adminLimiter = createRateLimiter({ max: 40, windowMs: 15 * 60 * 1000 });
  const adminLoginLimiter = createRateLimiter({ max: 10, windowMs: 15 * 60 * 1000 });
  const recoverLimiter = createRateLimiter({ max: 8, windowMs: 15 * 60 * 1000 });
  const publicLimiter = createRateLimiter({ max: 120, windowMs: 60 * 1000 });
  const publicReadLimiter = createRateLimiter({ max: 60, windowMs: 60 * 1000 });
  // Economy/social actions: generous for real play (these are button taps,
  // not gameplay), tight enough to stop scripted abuse.
  const userActionLimiter = createRateLimiter({ max: 60, windowMs: 60 * 1000, keyByUser: true });
  const friendRequestLimiter = createRateLimiter({ max: 30, windowMs: 10 * 60 * 1000, keyByUser: true });
  const iceLimiter = createRateLimiter({ max: 30, windowMs: 60 * 1000, keyByUser: true });
  const clientErrorLimiter = createRateLimiter({ max: 30, windowMs: 15 * 60 * 1000 });

  // Wheel probabilities are admin-only: never send slice weights to players.
  const publicWheelSlices = (slices) => (slices || []).map(({ weight, ...rest }) => rest);

  // Health & Config
  app.get('/health', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    // Public health stays minimal: no commit, db type, admin state or
    // error counters for anonymous callers.
    res.status(200).json({ ok: true });
  });
  // Client-side error reports (rate-limited, size-capped, no PII stored).
  app.post('/api/client-error', clientErrorLimiter, (req, res) => {
    const { message, source } = req.body || {};
    if (message) monitor.recordError(`client:${String(source || 'web').slice(0, 20)}`, new Error(String(message).slice(0, 300)));
    res.json({ success: true });
  });
  app.get('/api/catalog', publicLimiter, async (req, res) => {
    try {
      const wheelSlices = publicWheelSlices(await db.getWheelSlices());
      res.json({ success: true, catalog: { ...catalog.getPublicCatalog(), wheelSlices } });
    } catch (err) {
      res.json({ success: true, catalog: catalog.getPublicCatalog() });
    }
  });
  // ICE/TURN config requires a logged-in account: TURN credentials (when
  // configured) must never be served to anonymous callers who could abuse
  // the relay. Voice chat only happens inside rooms, which already require
  // an account for online tables. no-store so credentials are not cached.
  app.get('/api/ice-servers', requireAuth, iceLimiter, (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ success: true, iceServers: config.ICE_SERVERS, hasTurn: config.HAS_TURN });
  });

  // Latest Android APK redirect (prevents stale bundled APKs inside public/)
  app.get(['/catch.apk', '/catch-live.apk'], (req, res) => {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.redirect(302, config.APK_DOWNLOAD_URL);
  });

  // Explicitly block any legacy /admin.html probes
  app.use((req, res, next) => {
    if (req.path.toLowerCase() === '/admin.html') return res.status(404).send('Not Found');
    next();
  });

  // --- AUTH ---
  app.post('/api/register', registerLimiter, async (req, res) => {
    try {
      const { username, password } = req.body || {};
      const result = await db.registerUser(username, password);
      res.json({ success: true, ...result });
    } catch (err) {
      res.status(400).json({ success: false, error: err.message });
    }
  });

  app.post('/api/login', authLimiter, async (req, res) => {
    try {
      const { username, password } = req.body || {};
      const result = await db.loginUser(username, password);
      realtime.kickUser(result.user.id, { reason: 'multiple_logins' });
      res.json({ success: true, ...result });
    } catch (err) {
      res.status(400).json({ success: false, error: err.message });
    }
  });

  app.post('/api/logout', requireAuth, userActionLimiter, async (req, res) => {
    await db.logoutToken(req.token);
    // Logout must also evict the live socket(s), not just the HTTP token.
    realtime.kickUser(req.user.id, { reason: 'logged_out', message: 'تم تسجيل الخروج.' });
    res.json({ success: true });
  });

  app.get('/api/me', requireAuth, userActionLimiter, (req, res) => {
    res.json({ success: true, user: req.user });
  });

  app.get('/api/check-name', nameCheckLimiter, async (req, res) => {
    const taken = await db.isUsernameTaken(req.query.name || '');
    res.json({ taken });
  });

  app.post('/api/change-password', authLimiter, requireAuth, async (req, res) => {
    try {
      await db.changePassword(req.user.id, req.body?.oldPassword, req.body?.newPassword, req.token);
      // Password change evicts every other live socket; the current session
      // (kept token) stays connected.
      realtime.kickUser(req.user.id, { exceptToken: req.token, reason: 'password_changed', message: 'تم تغيير كلمة المرور، سجّل دخولك تاني.' });
      res.json({ success: true });
    } catch (err) {
      res.status(400).json({ success: false, error: err.message });
    }
  });

  app.post('/api/auth/recover', recoverLimiter, async (req, res) => {
    try {
      const { username, recoveryCode, newPassword } = req.body || {};
      const result = await db.recoverAccountWithCode(username, recoveryCode, newPassword);
      realtime.kickUser(result.user.id, { reason: 'password_reset' });
      res.json({ success: true, ...result });
    } catch (err) {
      res.status(400).json({ success: false, error: err.message });
    }
  });

  app.post('/api/auth/recovery-codes/regenerate', authLimiter, requireAuth, async (req, res) => {
    try {
      const result = await db.regenerateRecoveryCodes(req.user.id, req.body?.password);
      res.json({ success: true, ...result });
    } catch (err) {
      res.status(400).json({ success: false, error: err.message });
    }
  });

  // --- AUTHORITATIVE ECONOMY ---
  app.post('/api/shop/buy', requireAuth, userActionLimiter, async (req, res) => {
    try {
      const { type, itemId } = req.body || {};
      const result = await db.purchaseItem(req.user.id, type, itemId);
      realtime.syncUpdatedUserToRoom(result.user);
      res.json({ success: true, ...result });
    } catch (err) {
      res.status(400).json({ success: false, error: err.message });
    }
  });

  app.post('/api/account/equip', requireAuth, userActionLimiter, async (req, res) => {
    try {
      const { type, itemId } = req.body || {};
      const user = await db.equipItem(req.user.id, type, itemId);
      realtime.syncUpdatedUserToRoom(user);
      res.json({ success: true, user });
    } catch (err) {
      res.status(400).json({ success: false, error: err.message });
    }
  });

  app.post('/api/account/rename', requireAuth, userActionLimiter, async (req, res) => {
    try {
      const user = await db.renameUserWithCard(req.user.id, req.body?.newName);
      realtime.syncUpdatedUserToRoom(user);
      res.json({ success: true, user });
    } catch (err) {
      res.status(400).json({ success: false, error: err.message });
    }
  });

  // Public profile (never exposes wallet!)
  app.get('/api/profile/:userId', publicReadLimiter, async (req, res) => {
    const profile = await db.getPublicProfile(req.params.userId);
    if (!profile) return res.status(404).json({ success: false, error: 'اللاعب غير موجود' });
    res.json({ success: true, profile });
  });

  // Quests, Wheel & Streak (Auth strictly required — no guest exploits!)
  app.post('/api/quests/claim', requireAuth, userActionLimiter, async (req, res) => {
    try {
      const result = await db.claimQuest(req.user.id, req.body?.questId);
      realtime.syncUpdatedUserToRoom(result.user);
      res.json({ success: true, ...result });
    } catch (err) {
      res.status(400).json({ success: false, error: err.message });
    }
  });

  app.post('/api/wheel/spin', requireAuth, userActionLimiter, async (req, res) => {
    try {
      const result = await db.spinLuckyWheel(req.user.id);
      if (result.wheelSlices) result.wheelSlices = publicWheelSlices(result.wheelSlices);
      res.json({ success: true, ...result });
    } catch (err) {
      res.status(400).json({ success: false, error: err.message });
    }
  });

  app.get('/api/streak', requireAuth, userActionLimiter, async (req, res) => {
    const info = await db.getStreakInfo(req.user.id);
    res.json({ success: true, info });
  });

  app.post('/api/streak/claim', requireAuth, userActionLimiter, async (req, res) => {
    try {
      const result = await db.claimLoginStreak(req.user.id);
      realtime.syncUpdatedUserToRoom(result.user);
      res.json({ success: true, ...result });
    } catch (err) {
      res.status(400).json({ success: false, error: err.message });
    }
  });

  // Disable old vulnerable endpoints permanently
  app.all(['/api/customization', '/api/claim-quest', '/api/spin-wheel', '/api/claim-streak', '/api/streak-info'], (req, res) => {
    res.status(410).json({ success: false, error: 'تم تحديث اللعبة — حدّث الصفحة أو التطبيق وحاول تاني.' });
  });

  // --- SOCIAL & LEADERBOARD ---
  app.get('/api/friends', requireAuth, userActionLimiter, async (req, res) => {
    const data = await db.getFriendsData(req.user.id);
    data.friends = data.friends.map(f => ({ ...f, isOnline: realtime.isUserOnline(f.id) }));
    res.json({ success: true, ...data });
  });

  app.post('/api/friends/request', requireAuth, friendRequestLimiter, async (req, res) => {
    try {
      const result = await db.sendFriendRequest(req.user.id, req.body?.target);
      realtime.emitToUser(result.targetId, 'friend_request_received', {
        fromId: req.user.id, fromUsername: req.user.username, fromAvatar: req.user.avatar
      });
      res.json({ success: true, ...result });
    } catch (err) {
      res.status(400).json({ success: false, error: err.message });
    }
  });

  app.post('/api/friends/respond', requireAuth, userActionLimiter, async (req, res) => {
    try {
      const result = await db.respondFriendRequest(req.user.id, req.body?.requesterId, req.body?.action);
      res.json({ success: true, ...result });
    } catch (err) {
      res.status(400).json({ success: false, error: err.message });
    }
  });

  app.post('/api/friends/remove', requireAuth, userActionLimiter, async (req, res) => {
    await db.removeFriend(req.user.id, req.body?.friendId);
    res.json({ success: true });
  });

  app.get('/api/leaderboard', publicReadLimiter, async (req, res) => {
    const sort = req.query.sort === 'level' ? 'level' : 'wins';
    const list = await db.getLeaderboard(sort);
    res.json({ success: true, list });
  });

  // --- ADMIN ---
  // Audit every admin action (login success/failure included). Details are
  // whitelisted safe fields only — never keys, passwords or tokens.
  function auditAdmin(req, action, targetUserId = null, details = null) {
    Promise.resolve(db.recordAdminAudit?.({
      action,
      ip: req.ip || req.socket?.remoteAddress || null,
      targetUserId,
      details
    })).catch(err => console.warn('[admin-audit] failed to record', action, err.message));
  }

  app.post('/api/admin/login', adminLoginLimiter, (req, res) => {
    const result = adminAuth.createAdminSession(req.body?.password);
    if (!result.ok) {
      auditAdmin(req, 'admin_login_failed', null, { status: result.status });
      return res.status(result.status).json({ success: false, error: result.error });
    }
    auditAdmin(req, 'admin_login', null, config.ADMIN_KEY_WEAK ? { weakKey: true } : null);
    res.json({ success: true, token: result.token, expiresInMs: result.expiresInMs, ...(result.warning ? { warning: result.warning } : {}) });
  });

  app.post('/api/admin/logout', adminLimiter, adminAuth.requireAdminAuth, (req, res) => {
    adminAuth.revokeAdminSession(req.adminSessionToken);
    auditAdmin(req, 'admin_logout');
    res.json({ success: true });
  });

  app.get('/api/admin/audit-log', adminLimiter, adminAuth.requireAdminAuth, async (req, res) => {
    const entries = await db.getAdminAuditLog(req.query.limit);
    res.json({ success: true, entries });
  });

  app.get('/api/admin/stats', adminLimiter, adminAuth.requireAdminAuth, async (req, res) => {
    const stats = await db.getServerStats();
    const rooms = Array.from(engine.rooms.values()).map(r => ({
      code: r.code, status: r.status, tier: r.tier, playerCount: r.players.length, maxPlayers: r.maxPlayers,
      players: r.players.map(p => ({ name: p.name, isBot: p.isBot }))
    }));
    res.json({ success: true, stats: { ...stats, activeRooms: rooms.length, connectedSockets: io.engine.clientsCount, adminKeyWeak: config.ADMIN_KEY_WEAK, adminKeyMinLength: config.ADMIN_KEY_MIN_LENGTH }, rooms });
  });

  app.get('/api/admin/players', adminLimiter, adminAuth.requireAdminAuth, async (req, res) => {
    const players = await db.getAllPlayersForAdmin(req.query.search || '');
    res.json({ success: true, players });
  });

  app.post('/api/admin/update-balance', adminLimiter, adminAuth.requireAdminAuth, async (req, res) => {
    try {
      const user = await db.adminUpdateBalance(req.body?.userId, req.body?.coins, req.body?.gems);
      if (!user) return res.status(404).json({ success: false, error: 'اللاعب غير موجود' });
      auditAdmin(req, 'admin_update_balance', user.id, { coins: user.coins, gems: user.gems });
      realtime.emitToUser(user.id, 'user_updated', user);
      res.json({ success: true, user });
    } catch (err) {
      res.status(400).json({ success: false, error: err.message });
    }
  });

  app.post('/api/admin/grant-pack', adminLimiter, adminAuth.requireAdminAuth, async (req, res) => {
    try {
      const user = await db.adminGrantPack(req.body?.userId, req.body || {});
      if (!user) return res.status(404).json({ success: false, error: 'اللاعب غير موجود' });
      auditAdmin(req, 'admin_grant_pack', user.id, {
        coins: Math.max(0, Math.floor(Number(req.body?.coins) || 0)),
        gems: Math.max(0, Math.floor(Number(req.body?.gems) || 0)),
        pack: typeof req.body?.pack === 'string' ? req.body.pack.slice(0, 32) : null
      });
      realtime.emitToUser(user.id, 'user_updated', user);
      res.json({ success: true, user });
    } catch (err) {
      res.status(400).json({ success: false, error: err.message });
    }
  });

  app.post('/api/admin/ban', adminLimiter, adminAuth.requireAdminAuth, async (req, res) => {
    const { userId, isBanned } = req.body || {};
    await db.setPlayerBan(userId, isBanned);
    auditAdmin(req, isBanned ? 'admin_ban' : 'admin_unban', userId);
    if (isBanned) realtime.kickUser(userId, { reason: 'banned', message: 'تم حظر حسابك من قِبل الإدارة!' });
    res.json({ success: true, isBanned: Boolean(isBanned) });
  });

  app.post('/api/admin/reset-password', adminLimiter, adminAuth.requireAdminAuth, async (req, res) => {
    try {
      const ok = await db.adminResetPassword(req.body?.userId, req.body?.newPassword);
      if (!ok) return res.status(404).json({ success: false, error: 'اللاعب غير موجود' });
      auditAdmin(req, 'admin_reset_password', req.body?.userId);
      realtime.kickUser(req.body?.userId, { reason: 'password_reset', message: 'تم إعادة تعيين كلمة المرور من الإدارة.' });
      res.json({ success: true });
    } catch (err) {
      res.status(400).json({ success: false, error: err.message });
    }
  });

  app.get('/api/admin/wheel', adminLimiter, adminAuth.requireAdminAuth, async (req, res) => {
    const wheelSlices = await db.getWheelSlices();
    res.json({ success: true, wheelSlices });
  });

  app.post('/api/admin/wheel', adminLimiter, adminAuth.requireAdminAuth, async (req, res) => {
    try {
      const wheelSlices = req.body?.reset
        ? await db.resetWheelSlices()
        : await db.setWheelSlices(req.body?.slices);
      auditAdmin(req, req.body?.reset ? 'admin_wheel_reset' : 'admin_wheel_update', null, { slices: wheelSlices.length });
      res.json({ success: true, wheelSlices });
    } catch (err) {
      res.status(400).json({ success: false, error: err.message });
    }
  });

  app.get('/api/admin/errors', adminLimiter, adminAuth.requireAdminAuth, (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ success: true, errors: monitor.listErrors() });
  });

  app.get('/api/admin/reports', adminLimiter, adminAuth.requireAdminAuth, (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ success: true, reports: monitor.listReports() });
  });

  app.get('/api/admin/backup', adminLimiter, adminAuth.requireAdminAuth, async (req, res) => {
    auditAdmin(req, 'admin_backup_export');
    const snap = await db.exportBackupSnapshot();
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.json(snap);
  });

  // Hidden Admin Panel Route (served strictly from server/views/admin.html outside static dir!)
  if (config.ADMIN_PATH) {
    app.get(config.ADMIN_PATH, (req, res) => {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.sendFile(path.join(__dirname, 'views', 'admin.html'));
    });
  }

  // Room invite landing: /join/CODE is what share buttons send. On Android
  // it tries to open the installed app (catch://join/CODE) and falls back
  // to the browser game with the same room code; everywhere else it goes
  // straight to the browser game. Verified https App Links still need
  // /.well-known/assetlinks.json with the release signing fingerprint.
  app.get('/join/:code', publicLimiter, (req, res) => {
    const code = String(req.params.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    if (code.length < 4) return res.redirect(302, '/');
    const origin = `${req.protocol}://${req.get('host')}`;
    const browserUrl = `${origin}/?room=${code}`;
    const intentUrl = `intent://join/${code}#Intent;scheme=catch;package=com.catchgame.vip;S.browser_fallback_url=${encodeURIComponent(browserUrl)};end`;
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.type('html').send(`<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>دعوة طاولة كاتش ${code}</title>
<style>body{font-family:sans-serif;background:#140306;color:#fff;text-align:center;padding:48px 20px}a{display:block;max-width:320px;margin:14px auto;padding:14px;border-radius:14px;background:#f5b301;color:#1c1002;font-weight:900;text-decoration:none}a.alt{background:rgba(255,255,255,.12);color:#fff}</style>
</head><body>
<h2>دعوة لطاولة كاتش</h2>
<p>كود الطاولة: <b dir="ltr">${code}</b></p>
<a id="app" href="${intentUrl}">افتح التطبيق وادخل الطاولة</a>
<a class="alt" href="${browserUrl}">العب من المتصفح</a>
<script>
(function () {
  var isAndroid = /Android/i.test(navigator.userAgent || '');
  if (!isAndroid) { location.replace(${JSON.stringify(browserUrl)}); return; }
  // Try the app first; if it is not installed Chrome uses
  // browser_fallback_url, and the timer covers other browsers.
  location.href = ${JSON.stringify(intentUrl)};
  setTimeout(function () {
    if (!document.hidden) location.replace(${JSON.stringify(browserUrl)});
  }, 1600);
})();
</script>
</body></html>`);
  });

  // Some images were uploaded through a text-only snapshot push, so on disk
  // they are base64 text rather than binary images and browsers cannot
  // render them. Decode them back to real image bytes when serving.
  app.get('/table_cream.jpg', (req, res, next) => {
    const filePath = path.join(__dirname, '..', 'public', 'table_cream.jpg');
    fs.readFile(filePath, (err, data) => {
      if (err) return next();
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.type('jpg');
      const text = data.toString('utf8').trim();
      if (/^[A-Za-z0-9+/=]+$/.test(text) && text.startsWith('/9j/')) {
        return res.send(Buffer.from(text, 'base64'));
      }
      return res.send(data);
    });
  });

  app.get('/accessories/:file', (req, res, next) => {
    const file = req.params.file;
    if (!/^[a-z0-9_]+\.png$/i.test(file)) return next();
    const filePath = path.join(__dirname, '..', 'public', 'accessories', file);
    fs.readFile(filePath, (err, data) => {
      if (err) return next();
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.type('png');
      const text = data.toString('utf8').trim();
      if (/^[A-Za-z0-9+/=]+$/.test(text) && text.startsWith('iVBOR')) {
        return res.send(Buffer.from(text, 'base64'));
      }
      return res.send(data);
    });
  });

  // Static frontend (prefer compiled Vite output in dist/, fallback to public/)
  const distDir = path.join(__dirname, '..', 'dist');
  const publicDir = path.join(__dirname, '..', 'public');
  const staticRoot = fs.existsSync(path.join(distDir, 'index.html')) ? distDir : publicDir;

  // Prefer the optimized dist/ copies (scripts/optimize-assets.mjs thumbnails
  // stickers/avatars/logo; cards lossless-only) and fall back to public/.
  for (const assetDir of ['stickers', 'avatars', 'cards']) {
    const distAssets = path.join(distDir, assetDir);
    const assetRoot = fs.existsSync(distAssets) ? distAssets : path.join(publicDir, assetDir);
    app.use(`/${assetDir}`, express.static(assetRoot, { maxAge: '30d', immutable: true }));
  }

  app.use(express.static(staticRoot, {
    setHeaders(res, filePath) {
      if (filePath.endsWith('.html') || filePath.endsWith('sw.js')) {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      } else if (/\/assets\//.test(filePath.replace(/\\/g, '/'))) {
        // Vite emits content-hashed bundles under /assets/: cache forever.
        // index.html (no-store above) always points at the current hash.
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      } else if (/\.(js|css|png|jpg|jpeg|webp|svg|ico|woff2?)$/i.test(filePath)) {
        res.setHeader('Cache-Control', 'public, max-age=86400');
      }
    }
  }));

  app.get('*', (req, res) => {
    if (req.path.startsWith('/api/')) return res.status(404).json({ success: false, error: 'Not Found' });
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.sendFile(path.join(staticRoot, 'index.html'));
  });

  // Last-resort error handler: record for /api/admin/errors, never leak stacks.
  app.use((err, req, res, next) => {
    monitor.recordError(`http:${req.method} ${req.path}`, err);
    console.error('💥 HTTP error:', err);
    if (res.headersSent) return next(err);
    res.status(err.status || 500).json({ success: false, error: 'حصل خطأ في السيرفر، حاول تاني.' });
  });

  return { app, server, io, engine, realtime };
}

module.exports = { createServerApp };
