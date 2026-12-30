// Only 3 device preferences are ever stored in localStorage:
// 1. Auth token (server-verified on every call)
// 2. UI language ('ar' | 'en')
// 3. Sound mute preference ('1' | '0')
export const STORAGE_KEYS = {
  TOKEN: 'catch_v3_token',
  LANG: 'catch_v3_lang',
  MUTED: 'catch_v3_muted',
  MUSIC: 'catch_v3_music',
  ROOM_CODE: 'catch_v3_room_code',
  GUEST_ID: 'catch_v3_guest_id'
};

export function getGuestId() {
  try {
    let id = localStorage.getItem(STORAGE_KEYS.GUEST_ID);
    if (!id) {
      id = 'g_' + Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
      localStorage.setItem(STORAGE_KEYS.GUEST_ID, id);
    }
    return id;
  } catch { return ''; }
}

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
  let res;
  try {
    res = await fetch(`${base}${path}`, {
      method,
      headers,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {})
    });
  } catch {
    return { ok: false, status: 0, data: { success: false, error: 'مفيش اتصال، اتأكد من النت وحاول تاني.' } };
  }
  let data = {};
  try { data = await res.json(); } catch {}
  // Password rotated while this page was open: reload into the gate page.
  if (res.status === 401 && data.code === 'site_password_required' && typeof window !== 'undefined') window.location.reload();
  if (!res.ok && !data.error) data = { ...data, error: 'حصلت مشكلة، حاول تاني.' };
  return { ok: res.ok, status: res.status, data };
}

// If the site password rotates while this page stays open (no API call,
// socket still connected), poll the gate and reload into the password
// page as soon as the old cookie stops being accepted.
if (typeof window !== 'undefined') {
  const checkGate = async () => {
    try {
      const res = await fetch(`${getServerBaseUrl()}/__gate/status`, { credentials: 'include', cache: 'no-store' });
      if (res.status === 401) window.location.reload();
    } catch {}
  };
  setInterval(checkGate, 10000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) checkGate(); });
  window.addEventListener('focus', checkGate);
}

export function formatNumber(n) {
  return Number(n || 0).toLocaleString('en-US');
}
