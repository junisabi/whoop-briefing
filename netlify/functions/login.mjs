import { AUTH_URL, SCOPES, env, store } from '../../lib/whoop.mjs';
import { requirePin, json } from '../../lib/http.mjs';

export default async (req) => {
  const denied = requirePin(req);
  if (denied) return denied;
  if (!env('WHOOP_CLIENT_ID')) return json({ error: 'WHOOP_CLIENT_ID fehlt in Netlify.' }, 500);
  const origin = new URL(req.url).origin;
  const state = crypto.randomUUID().replace(/-/g, '');
  await store().setJSON('oauth-state', { state, at: Date.now() });
  const url = new URL(AUTH_URL);
  url.search = new URLSearchParams({
    client_id: env('WHOOP_CLIENT_ID'),
    redirect_uri: `${origin}/api/callback`,
    response_type: 'code',
    scope: SCOPES,
    state,
  });
  return Response.redirect(url.toString(), 302);
};

export const config = { path: '/api/login' };
