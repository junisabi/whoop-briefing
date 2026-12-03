import { getStore } from '@netlify/blobs';

const API = 'https://api.prod.whoop.com/developer/v2';
export const AUTH_URL = 'https://api.prod.whoop.com/oauth/oauth2/auth';
const TOKEN_URL = 'https://api.prod.whoop.com/oauth/oauth2/token';
export const SCOPES = 'read:recovery read:cycles read:sleep read:workout read:profile offline';

export const env = (k) => (globalThis.Netlify?.env?.get(k) ?? process.env[k]);
export const store = () => getStore({ name: 'whoop-briefing', consistency: 'strong' });

export async function exchangeCode(code, redirectUri) {
  return tokenRequest({ grant_type: 'authorization_code', code, redirect_uri: redirectUri });
}

async function tokenRequest(params) {
  const body = new URLSearchParams({
    ...params,
    client_id: env('WHOOP_CLIENT_ID'),
    client_secret: env('WHOOP_CLIENT_SECRET'),
  });
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  if (!res.ok) throw new Error(`WHOOP-Token-Fehler ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const t = await res.json();
  const old = (await store().get('tokens', { type: 'json' })) || {};
  const tokens = {
    access_token: t.access_token,
    refresh_token: t.refresh_token || old.refresh_token,
    expires_at: Date.now() + (t.expires_in || 3600) * 1000,
  };
  await store().setJSON('tokens', tokens);
  return tokens;
}

export async function isConnected() {
  const t = await store().get('tokens', { type: 'json' });
  return Boolean(t?.refresh_token);
}

async function accessToken(force = false) {
  const t = await store().get('tokens', { type: 'json' });
  if (!t?.refresh_token) throw new Error('NOT_CONNECTED');
  if (!force && t.expires_at - 60_000 > Date.now()) return t.access_token;
  const fresh = await tokenRequest({ grant_type: 'refresh_token', refresh_token: t.refresh_token, scope: 'offline' });
  return fresh.access_token;
}

export async function whoopGet(path, params = {}) {
  const url = new URL(API + path);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  let token = await accessToken();
  let res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (res.status === 401) {
    token = await accessToken(true);
    res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  }
  if (!res.ok) throw new Error(`WHOOP-API ${path}: ${res.status}`);
  return res.json();
}

export async function fetchAll() {
  const [recovery, sleep, cycles, workouts] = await Promise.all([
    whoopGet('/recovery', { limit: 15 }),
    whoopGet('/activity/sleep', { limit: 25 }),
    whoopGet('/cycle', { limit: 15 }),
    whoopGet('/activity/workout', { limit: 15 }),
  ]);
  return { recovery, sleep, cycles, workouts };
}
