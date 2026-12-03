import { addSubscription } from '../../lib/push.mjs';
import { requirePin, json } from '../../lib/http.mjs';

export default async (req) => {
  const denied = requirePin(req);
  if (denied) return denied;
  if (req.method !== 'POST') return json({ error: 'POST erwartet' }, 405);
  const sub = await req.json();
  if (!sub?.endpoint || !sub?.keys?.p256dh) return json({ error: 'Ungültiges Abo' }, 400);
  const count = await addSubscription({ endpoint: sub.endpoint, keys: sub.keys });
  return json({ ok: true, devices: count });
};

export const config = { path: '/api/push/subscribe' };
