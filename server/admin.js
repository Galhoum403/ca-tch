/**
 * CATCH — Admin Authentication & Session Management
 * - Never returns the raw ADMIN_KEY to the browser, and the raw key is NOT
 *   accepted as a request header anymore: login once, then use the
 *   short-lived session token (Authorization: Bearer <token>).
 * - Session tokens are stored only as SHA-256 hashes in memory, so a memory
 *   dump / log leak never yields a usable token.
 * - Key comparison hashes both sides first, so timingSafeEqual always runs
 *   on equal-length digests (no length leak, no early exit).
 * - A legacy ADMIN_KEY of 8..15 chars still logs in (no lockout on upgrade)
 *   but is reported as weak until rotated to >= 16 chars. See config.js.
 */

const crypto = require('crypto');
const config = require('./config');
const H = require('./db/helpers');

const adminSessions = new Map(); // sha256(token) hex -> expiresAtMs

function hashAdminToken(token) {
  return crypto.createHash('sha256').update('catch_admin_sess_v1:' + String(token || '')).digest('hex');
}

function pruneAdminSessions() {
  const now = Date.now();
  for (const [tokHash, exp] of adminSessions.entries()) {
    if (exp <= now) adminSessions.delete(tokHash);
  }
}

function timingSafeEqualsStr(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const digestA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const digestB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function createAdminSession(password) {
  if (!config.HAS_ADMIN_KEY) {
    return { ok: false, status: 503, error: `لوحة التحكم معطّلة حتى يتم ضبط ADMIN_KEY (${config.ADMIN_KEY_MIN_LENGTH} حرفاً على الأقل) في متغيرات السيرفر.` };
  }
  if (!timingSafeEqualsStr(String(password || ''), config.ADMIN_KEY)) {
    return { ok: false, status: 401, error: 'كلمة مرور الإدارة غير صحيحة!' };
  }
  pruneAdminSessions();
  const token = H.generateAdminSessionToken();
  adminSessions.set(hashAdminToken(token), Date.now() + config.ADMIN_SESSION_TTL_MS);
  return {
    ok: true,
    token,
    expiresInMs: config.ADMIN_SESSION_TTL_MS,
    ...(config.ADMIN_KEY_WEAK
      ? { warning: `مفتاح الإدارة الحالي أقصر من ${config.ADMIN_KEY_MIN_LENGTH} حرفاً — غيّره من إعدادات السيرفر لمفتاح أطول. الدخول الحالي شغال عادي.` }
      : {})
  };
}

function revokeAdminSession(token) {
  if (token) adminSessions.delete(hashAdminToken(token));
}

function extractHeaderToken(req) {
  const auth = req.headers.authorization || '';
  if (/^Bearer\s+/i.test(auth)) return auth.replace(/^Bearer\s+/i, '').trim();
  return '';
}

function requireAdminAuth(req, res, next) {
  // Reject query-string keys and raw-key headers completely: session token only.
  if ((req.query && (req.query.adminKey || req.query.admin_key)) || req.headers['x-admin-key']) {
    return res.status(403).json({ success: false, error: 'ممنوع تمرير مفاتيح الإدارة داخل الرابط أو كهيدر خام — سجّل دخول الأدمن واستخدم توكن الجلسة.' });
  }
  pruneAdminSessions();
  const token = extractHeaderToken(req);
  if (!token) return res.status(403).json({ success: false, error: 'غير مصرح بالدخول' });

  const exp = adminSessions.get(hashAdminToken(token));
  if (exp && exp > Date.now()) {
    req.adminSessionToken = token;
    return next();
  }
  return res.status(403).json({ success: false, error: 'انتهت جلسة الإدارة أو كلمة المرور غير صحيحة' });
}

module.exports = { createAdminSession, revokeAdminSession, requireAdminAuth, extractHeaderToken, timingSafeEqualsStr };
