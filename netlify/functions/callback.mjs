import { exchangeCode, store } from '../../lib/whoop.mjs';

export default async (req) => {
  const u = new URL(req.url);
  const code = u.searchParams.get('code');
  const state = u.searchParams.get('state');
  const saved = await store().get('oauth-state', { type: 'json' });
  const back = (q) => Response.redirect(`${u.origin}/?${q}`, 302);
  if (u.searchParams.get('error')) return back('error=' + encodeURIComponent(u.searchParams.get('error')));
  if (!code || !saved || saved.state !== state || Date.now() - saved.at > 15 * 60 * 1000) {
    return back('error=state');
  }
  await store().delete('oauth-state');
  try {
    await exchangeCode(code, `${u.origin}/api/callback`);
  } catch (e) {
    console.error(e);
    return back('error=token');
  }
  return back('connected=1');
};

export const config = { path: '/api/callback' };
