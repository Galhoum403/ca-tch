const crypto = require('crypto');

// Site password gate for the whole game. The password itself never lives
// in code (the repo is public): only its SHA-256 hash is the built-in
// default, and setting SITE_PASSWORD in the server environment (Railway
// Variables) overrides it without a code change. Changing the password
// invalidates every existing gate cookie, because the cookie value is
// derived from the current password hash.
const DEFAULT_PASSWORD_HASH = '9adc6a24ebb6633465e86194a38137539a290998fc780808f32469715f5e4c55';
const COOKIE = 'catch_gate';

function sha256(value) {
  return crypto.createHash('sha256').update(String(value || '')).digest('hex');
}

function passwordHash() {
  const fromEnv = (process.env.SITE_PASSWORD || process.env.CATCH_SITE_PASSWORD || '').trim();
  return fromEnv ? sha256(fromEnv) : DEFAULT_PASSWORD_HASH;
}

function timingSafeEqualHex(a, b) {
  const ba = Buffer.from(String(a || ''));
  const bb = Buffer.from(String(b || ''));
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}

function checkPassword(input) {
  if (!input) return false;
  return timingSafeEqualHex(sha256(String(input).trim()), passwordHash());
}

function cookieValue() {
  return sha256(`catch-gate:${passwordHash()}`);
}

function cookieToken(header) {
  if (!header) return '';
  for (const part of String(header).split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === COOKIE) {
      try { return decodeURIComponent(rest.join('=') || ''); } catch { return ''; }
    }
  }
  return '';
}

function isAuthed(cookieHeader) {
  const token = cookieToken(cookieHeader);
  return Boolean(token) && timingSafeEqualHex(token, cookieValue());
}

function gatePage({ error = false, next = '/' } = {}) {
  const safeNext = typeof next === 'string' && next.startsWith('/') && !next.startsWith('//')
    ? next.replace(/"/g, '&quot;')
    : '/';
  return `<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>كاتش — كلمة المرور</title>
<style>body{font-family:sans-serif;background:#140306;color:#fff;text-align:center;padding:70px 20px}form{max-width:320px;margin:0 auto}input{width:100%;box-sizing:border-box;padding:14px;border-radius:12px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#fff;font-size:18px;text-align:center}button{width:100%;margin-top:14px;padding:14px;border:0;border-radius:12px;background:#f5b301;color:#1c1002;font-size:18px;font-weight:900;cursor:pointer}.err{color:#ff8a8a;font-weight:700}</style>
</head><body>
<h2>🃏 كاتش</h2>
<p>اللعبة مقفولة بكلمة مرور، اكتبها عشان تدخل.</p>
${error ? '<p class="err">كلمة المرور غلط، حاول تاني.</p>' : ''}
<form method="post" action="/__gate">
<input type="hidden" name="next" value="${safeNext}">
<input type="password" name="password" autocomplete="current-password" autofocus required placeholder="كلمة المرور">
<button type="submit">دخول</button>
</form>
</body></html>`;
}

module.exports = { COOKIE, checkPassword, cookieValue, isAuthed, gatePage };
