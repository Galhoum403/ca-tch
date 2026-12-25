/**
 * CATCH v3 — Admin Authentication & Session Management
 * - Never returns the raw ADMIN_KEY to the browser.
 * - Issues random short-lived session tokens stored in memory with TTL.
 * - Accepts auth via Authorization Bearer or x-admin-key header ONLY (never query strings!).
 */

const crypto = require('crypto');
const config = require('./config');
const H = require('./db/helpers');

const adminSessions = new Map(); // token -> expiresAtMs

function pruneAdminSessions() {
  const now = Date.now();
  for (const [tok, exp] of adminSessions.entries()) {
    if (exp <= now) adminSessions.delete(tok);
  }
}

function timingSafeEqualsStr(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function createAdminSession(password) {
  if (!config.HAS_ADMIN_KEY) {
    return { ok: false, status: 503, error: 'لوحة التحكم معطّلة حتى يتم ضبط ADMIN_KEY (8 أحرف على الأقل) في متغيرات السيرفر.' };
  }
  if (!timingSafeEqualsStr(String(password || ''), config.ADMIN_KEY)) {
    return { ok: false, status: 401, error: 'كلمة مرور الإدارة غير صحيحة!' };
  }
  pruneAdminSessions();
  const token = H.generateAdminSessionToken();
  adminSessions.set(token, Date.now() + config.ADMIN_SESSION_TTL_MS);
  return { ok: true, token, expiresInMs: config.ADMIN_SESSION_TTL_MS };
}

function revokeAdminSession(token) {
  if (token) adminSessions.delete(token);
}

function extractHeaderToken(req) {
  const auth = req.headers.authorization || '';
  if (/^Bearer\s+/i.test(auth)) return auth.replace(/^Bearer\s+/i, '').trim();
  const xKey = req.headers['x-admin-key'];
  if (typeof xKey === 'string' && xKey.trim()) return xKey.trim();
  return '';
}

function requireAdminAuth(req, res, next) {
  // Reject query string keys completely
  if (req.query && (req.query.adminKey || req.query.admin_key)) {
    return res.status(403).json({ success: false, error: 'ممنوع تمرير مفاتيح الإدارة داخل الرابط.' });
  }
  pruneAdminSessions();
  const token = extractHeaderToken(req);
  if (!token) return res.status(403).json({ success: false, error: 'غير مصرح بالدخول' });

  const exp = adminSessions.get(token);
  if (exp && exp > Date.now()) {
    req.adminSessionToken = token;
    return next();
  }
  // Optional direct header support for CLI automation when ADMIN_KEY is configured
  if (config.HAS_ADMIN_KEY && req.headers['x-admin-key'] && timingSafeEqualsStr(token, config.ADMIN_KEY)) {
    return next();
  }
  return res.status(403).json({ success: false, error: 'انتهت جلسة الإدارة أو كلمة المرور غير صحيحة' });
}

module.exports = { createAdminSession, revokeAdminSession, requireAdminAuth, extractHeaderToken };
