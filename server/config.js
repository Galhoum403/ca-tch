const path = require('path');

function parseTurnServers() {
  const urlsRaw = (process.env.TURN_URLS || '').trim();
  const base = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' }
  ];
  if (!urlsRaw) return base;
  const urls = urlsRaw.split(',').map(s => s.trim()).filter(Boolean);
  if (!urls.length) return base;
  const turnEntry = { urls };
  if (process.env.TURN_USERNAME) turnEntry.username = process.env.TURN_USERNAME;
  if (process.env.TURN_CREDENTIAL) turnEntry.credential = process.env.TURN_CREDENTIAL;
  return [...base, turnEntry];
}

function getAllowedOrigins() {
  const raw = (process.env.ALLOWED_ORIGIN || '').trim();
  const defaults = [
    'https://ca-tch-production.up.railway.app',
    'capacitor://localhost',
    'https://localhost',
    'http://localhost:5173',
    'http://localhost:3000',
    'http://127.0.0.1:3000'
  ];
  if (!raw || raw === '*') return defaults;
  return Array.from(new Set([...defaults, ...raw.split(',').map(s => s.trim()).filter(Boolean)]));
}

const ADMIN_KEY = (process.env.ADMIN_KEY || '').trim();
// Recommended minimum for a NEW admin key. A legacy key of 8..15 chars keeps
// working so the owner is never locked out by an upgrade; it is flagged as
// weak (startup log + admin login/stats warning) until it is rotated to
// >= ADMIN_KEY_MIN_LENGTH chars in the server environment.
const ADMIN_KEY_MIN_LENGTH = 16;
const ADMIN_KEY_LEGACY_MIN_LENGTH = 8;
if (ADMIN_KEY.length >= ADMIN_KEY_LEGACY_MIN_LENGTH && ADMIN_KEY.length < ADMIN_KEY_MIN_LENGTH) {
  console.warn(`[security] ADMIN_KEY is shorter than the recommended ${ADMIN_KEY_MIN_LENGTH} characters; rotate it in the server environment (existing login still works).`);
}
const ADMIN_PATH_RAW = (process.env.ADMIN_PATH || '').trim();
const ADMIN_PATH = ADMIN_PATH_RAW
  ? (ADMIN_PATH_RAW.startsWith('/') ? ADMIN_PATH_RAW : `/${ADMIN_PATH_RAW}`)
  : '';

module.exports = {
  PORT: parseInt(process.env.PORT, 10) || 3000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  DATABASE_URL: (process.env.DATABASE_URL || '').trim(),
  DATA_DIR: process.env.DATA_DIR || path.join(__dirname, '..', 'data'),
  ADMIN_KEY,
  HAS_ADMIN_KEY: ADMIN_KEY.length >= ADMIN_KEY_LEGACY_MIN_LENGTH,
  ADMIN_KEY_MIN_LENGTH,
  ADMIN_KEY_WEAK: ADMIN_KEY.length >= ADMIN_KEY_LEGACY_MIN_LENGTH && ADMIN_KEY.length < ADMIN_KEY_MIN_LENGTH,
  ADMIN_PATH,
  ADMIN_SESSION_TTL_MS: 4 * 60 * 60 * 1000, // 4 hours
  APK_DOWNLOAD_URL: process.env.APK_DOWNLOAD_URL || 'https://github.com/Galhoum403/ca-tch/releases/latest/download/CATCH.apk',
  ALLOWED_ORIGINS: getAllowedOrigins(),
  ICE_SERVERS: parseTurnServers(),
  HAS_TURN: Boolean((process.env.TURN_URLS || '').trim()),
  SESSION_TTL_DAYS: 30,
  BCRYPT_COST: parseInt(process.env.BCRYPT_COST, 10) || 10
};
