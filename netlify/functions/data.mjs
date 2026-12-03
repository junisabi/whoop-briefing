import { fetchAll, isConnected, store } from '../../lib/whoop.mjs';
import { morningBriefing, eveningBriefing, history } from '../../lib/briefing.mjs';
import { requirePin, json } from '../../lib/http.mjs';

export default async (req) => {
  const denied = requirePin(req);
  if (denied) return denied;
  if (!(await isConnected())) return json({ connected: false });
  try {
    const d = await fetchAll();
    const now = new Date();
    const subs = (await store().get('subs', { type: 'json' })) || [];
    return json({
      connected: true,
      pushDevices: subs.length,
      morning: morningBriefing(d, now),
      evening: eveningBriefing(d, now),
      history: history(d),
      lastSent: {
        morning: await store().get('briefing-morning', { type: 'json' }),
        evening: await store().get('briefing-evening', { type: 'json' }),
      },
    });
  } catch (e) {
    console.error(e);
    if (e.message === 'NOT_CONNECTED') return json({ connected: false });
    return json({ connected: true, error: e.message }, 502);
  }
};

export const config = { path: '/api/data' };
