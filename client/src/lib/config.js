// Only 3 device preferences are ever stored in localStorage:
// 1. Auth token (server-verified on every call)
// 2. UI language ('ar' | 'en')
// 3. Sound mute preference ('1' | '0')
export const STORAGE_KEYS = {
  TOKEN: 'catch_v3_token',
  LANG: 'catch_v3_lang',
  MUTED: 'catch_v3_muted'
};

export const PROD_SERVER_URL = 'https://ca-tch-production.up.railway.app';

export function isNativeCapacitor() {
  if (typeof window === 'undefined') return false;
  return Boolean(
    window.Capacitor?.isNativePlatform?.() ||
    window.location.protocol === 'capacitor:' ||
    window.location.protocol === 'file:'
  );
}

export function getServerBaseUrl() {
  if (isNativeCapacitor()) return PROD_SERVER_URL;
  if (typeof window !== 'undefined' && window.location?.origin?.startsWith('http')) {
    return window.location.origin;
  }
  return PROD_SERVER_URL;
}

export function getToken() {
  try { return localStorage.getItem(STORAGE_KEYS.TOKEN) || ''; } catch { return ''; }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(STORAGE_KEYS.TOKEN, token);
    else localStorage.removeItem(STORAGE_KEYS.TOKEN);
  } catch {}
}

export async function apiFetch(path, { method = 'GET', body, token } = {}) {
  const base = getServerBaseUrl();
  const activeToken = token !== undefined ? token : getToken();
  const headers = { 'Content-Type': 'application/json' };
  if (activeToken) headers.Authorization = `Bearer ${activeToken}`;
  const res = await fetch(`${base}${path}`, {
    method,
    headers,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {})
  });
  let data = {};
  try { data = await res.json(); } catch {}
  return { ok: res.ok, status: res.status, data };
}

export function formatNumber(n) {
  return Number(n || 0).toLocaleString('en-US');
}
