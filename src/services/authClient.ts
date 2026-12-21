export type SubscriptionPlan = 'free' | 'pro' | 'elite';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  avatarUrl: string;
  role: 'admin' | 'subscriber';
  plan?: SubscriptionPlan;
  planExpiresAt?: number;
  isActive: boolean;
  providers: string[];
  createdAt: number;
  lastLoginAt: number;
}

export const BIRTHDAY_TREAT_END_MS = new Date('2026-12-28T23:59:59+05:30').getTime();

export interface UserEntitlements {
  isAdmin: boolean;
  isBirthdayTreatActive: boolean;
  effectivePlan: 'admin' | SubscriptionPlan;
  maxCharts: number;
  maxIndicators: number;
  maxAlerts: number;
  allowReplay: boolean;
  allowFrvp: boolean;
  allowPineScript: boolean;
  allowCloudSync: boolean;
  allowCustomScreenshotName: boolean;
}

export function getUserEntitlements(user: AuthUser | null, nowMs: number = Date.now()): UserEntitlements {
  const isBirthdayTreatActive = nowMs <= BIRTHDAY_TREAT_END_MS;

  if (user?.role === 'admin') {
    return {
      isAdmin: true,
      isBirthdayTreatActive,
      effectivePlan: 'admin',
      maxCharts: 4,
      maxIndicators: Infinity,
      maxAlerts: Infinity,
      allowReplay: true,
      allowFrvp: true,
      allowPineScript: true,
      allowCloudSync: true,
      allowCustomScreenshotName: true,
    };
  }

  if (isBirthdayTreatActive) {
    return {
      isAdmin: false,
      isBirthdayTreatActive: true,
      effectivePlan: 'elite',
      maxCharts: 4,
      maxIndicators: Infinity,
      maxAlerts: Infinity,
      allowReplay: true,
      allowFrvp: true,
      allowPineScript: true,
      allowCloudSync: true,
      allowCustomScreenshotName: true,
    };
  }

  const rawPlan = user?.plan || 'free';
  const isExpired = Boolean(user?.planExpiresAt && user.planExpiresAt < nowMs);
  const plan: SubscriptionPlan = isExpired ? 'free' : rawPlan;

  if (plan === 'elite') {
    return {
      isAdmin: false,
      isBirthdayTreatActive: false,
      effectivePlan: 'elite',
      maxCharts: 4,
      maxIndicators: Infinity,
      maxAlerts: Infinity,
      allowReplay: true,
      allowFrvp: true,
      allowPineScript: true,
      allowCloudSync: true,
      allowCustomScreenshotName: true,
    };
  }

  if (plan === 'pro') {
    return {
      isAdmin: false,
      isBirthdayTreatActive: false,
      effectivePlan: 'pro',
      maxCharts: 4,
      maxIndicators: Infinity,
      maxAlerts: 30,
      allowReplay: true,
      allowFrvp: true,
      allowPineScript: false,
      allowCloudSync: true,
      allowCustomScreenshotName: true,
    };
  }

  return {
    isAdmin: false,
    isBirthdayTreatActive: false,
    effectivePlan: 'free',
    maxCharts: 1,
    maxIndicators: 4,
    maxAlerts: 2,
    allowReplay: false,
    allowFrvp: false,
    allowPineScript: false,
    allowCloudSync: false,
    allowCustomScreenshotName: false,
  };
}

const AUTH_TOKEN_KEY = 'tv_auth_token_v1';
const AUTH_API_URL_KEY = 'tv_auth_api_url_v1';
const DEFAULT_AUTH_API_URL = 'https://trade-screener-auth.mttalpharadar.workers.dev';

export function getAuthApiUrl(): string {
  try {
    const custom = localStorage.getItem(AUTH_API_URL_KEY);
    if (custom && custom.startsWith('http')) return custom.replace(/\/+$/, '');
  } catch {}
  return DEFAULT_AUTH_API_URL;
}

export function setAuthApiUrl(url: string) {
  try {
    if (url.trim()) localStorage.setItem(AUTH_API_URL_KEY, url.trim().replace(/\/+$/, ''));
  } catch {}
}

export function getStoredAuthToken(): string | null {
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredAuthToken(token: string | null) {
  try {
    if (token) localStorage.setItem(AUTH_TOKEN_KEY, token);
    else localStorage.removeItem(AUTH_TOKEN_KEY);
  } catch {}
}

let cachedDeviceInfo: { name: string; type: string; model: string } | null = null;

async function resolveClientDeviceInfo() {
  if (cachedDeviceInfo) return cachedDeviceInfo;
  if (typeof navigator === 'undefined') {
    return { name: 'Web Browser', type: 'Desktop', model: '' };
  }
  const ua = navigator.userAgent || '';
  const isNative = Boolean((window as any).Capacitor?.isNativePlatform?.()) || /; wv\)/i.test(ua);
  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)')?.matches ||
    (window.navigator as any).standalone === true;

  const os = /Android/i.test(ua)
    ? isNative
      ? 'Trade Screener APK'
      : 'Android'
    : /iPhone/i.test(ua)
    ? 'iPhone'
    : /iPad/i.test(ua)
    ? 'iPad'
    : /Windows/i.test(ua)
    ? isStandalone
      ? 'Trade Screener Windows App'
      : 'Windows'
    : /Macintosh|Mac OS X/i.test(ua)
    ? 'macOS'
    : 'Linux';

  const browser = isNative
    ? 'Android WebView'
    : /Edg\//i.test(ua)
    ? 'Edge'
    : /Chrome\//i.test(ua)
    ? 'Chrome'
    : /Firefox\//i.test(ua)
    ? 'Firefox'
    : /Safari\//i.test(ua)
    ? 'Safari'
    : 'Browser';

  const type = /iPad|Tablet/i.test(ua)
    ? 'Tablet'
    : isNative
    ? 'Android App'
    : /Android|iPhone|Mobile/i.test(ua)
    ? 'Mobile'
    : isStandalone
    ? 'Windows App'
    : 'Desktop';

  let model = '';
  try {
    const uad = (navigator as any).userAgentData;
    if (uad?.getHighEntropyValues) {
      const hints = await uad.getHighEntropyValues(['model', 'platform', 'platformVersion']);
      if (hints?.model) model = String(hints.model).trim();
    }
  } catch {}

  if (!model) {
    const androidMatch = ua.match(/Android\s+[^;)]+;\s*([^;)]+?)(?:\s+Build\/|\))/i);
    if (androidMatch && androidMatch[1] && androidMatch[1].trim() !== 'K') {
      model = androidMatch[1].trim();
    } else if (/iPhone/i.test(ua)) model = 'Apple iPhone';
    else if (/iPad/i.test(ua)) model = 'Apple iPad';
    else if (/Windows/i.test(ua)) model = 'Windows PC';
    else if (/Macintosh/i.test(ua)) model = 'Apple Mac';
    else if (/Android/i.test(ua)) model = 'Android Device';
  }

  cachedDeviceInfo = {
    name: `${os} · ${browser}`,
    type,
    model,
  };
  return cachedDeviceInfo;
}

async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getStoredAuthToken();
  const deviceInfo = await resolveClientDeviceInfo().catch(() => null);
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((init.headers as Record<string, string>) || {}),
  };
  if (deviceInfo) {
    headers['X-Device-Info'] = JSON.stringify(deviceInfo);
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  const res = await fetch(`${getAuthApiUrl()}${path}`, {
    ...init,
    headers,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as any)?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export async function loginWithEmail(email: string, password: string) {
  const data = await apiFetch<{ token: string; user: AuthUser; settings: any }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  setStoredAuthToken(data.token);
  return data;
}

export async function registerWithEmail(email: string, password: string, name: string) {
  const data = await apiFetch<{ token: string; user: AuthUser; settings: any }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, password, name }),
  });
  setStoredAuthToken(data.token);
  return data;
}

export function startGoogleOAuth() {
  const isNativeAndroid =
    typeof window !== 'undefined' &&
    (Boolean((window as any).Capacitor?.isNativePlatform?.()) ||
      /; wv\)/i.test(navigator.userAgent || ''));
  const redirect = isNativeAndroid
    ? 'tradescreener://auth'
    : typeof window !== 'undefined'
    ? `${window.location.origin}${window.location.pathname}`
    : '';
  window.location.href = `${getAuthApiUrl()}/api/auth/google?redirect=${encodeURIComponent(redirect)}`;
}

export async function fetchCurrentSession() {
  const token = getStoredAuthToken();
  if (!token) return null;
  try {
    return await apiFetch<{ user: AuthUser; settings: any }>('/api/auth/me');
  } catch {
    setStoredAuthToken(null);
    return null;
  }
}

export async function logoutSession() {
  try {
    await apiFetch('/api/auth/logout', { method: 'POST' });
  } catch {}
  setStoredAuthToken(null);
  try {
    const keysToClear: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith('tv_')) keysToClear.push(k);
    }
    keysToClear.forEach((k) => window.localStorage.removeItem(k));
  } catch {}
}

export async function fetchCloudUserSettings(
  sinceUpdatedAt?: number | null
): Promise<{ settings?: any; updatedAt: number | null; unchanged?: boolean } | null> {
  if (!getStoredAuthToken()) return null;
  try {
    const qs = sinceUpdatedAt ? `?since=${encodeURIComponent(String(sinceUpdatedAt))}` : '';
    return await apiFetch<{ settings?: any; updatedAt: number | null; unchanged?: boolean }>(
      `/api/user/settings${qs}`
    );
  } catch {
    return null;
  }
}

export async function saveCloudUserSettings(settings: Record<string, unknown>): Promise<{ updatedAt?: number } | null> {
  if (!getStoredAuthToken()) return null;
  return apiFetch<{ ok: boolean; updatedAt?: number }>('/api/user/settings', {
    method: 'PUT',
    body: JSON.stringify(settings),
  });
}

export interface UserDevice {
  id: string;
  deviceName: string;
  deviceType: string;
  deviceModel: string;
  lastActiveAt: number;
  createdAt: number;
  expiresAt: number;
  isCurrent: boolean;
}

export async function fetchUserDevices(): Promise<UserDevice[]> {
  const res = await apiFetch<{ devices: UserDevice[] }>('/api/user/devices');
  return res.devices || [];
}

export async function revokeUserDevice(deviceId: string) {
  return apiFetch<{ ok: boolean }>(`/api/user/devices/${encodeURIComponent(deviceId)}`, {
    method: 'DELETE',
  });
}

export async function logoutOtherDevices() {
  return apiFetch<{ ok: boolean }>('/api/user/devices/logout-others', {
    method: 'POST',
  });
}

export async function fetchAdminUsers() {
  return apiFetch<{ users: AuthUser[] }>('/api/admin/users');
}

export async function updateAdminUser(
  userId: string,
  payload: { role?: 'admin' | 'subscriber'; isActive?: boolean; plan?: SubscriptionPlan }
) {
  return apiFetch<{ user: AuthUser }>(`/api/admin/users/${encodeURIComponent(userId)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}
