import { fetchAll } from '../../lib/whoop.mjs';
import { morningBriefing, eveningBriefing } from '../../lib/briefing.mjs';
import { deliver } from '../../lib/push.mjs';
import { requirePin, json } from '../../lib/http.mjs';

// Schickt sofort ein Briefing (morning|evening) als Push – zum Testen.
export default async (req) => {
  const denied = requirePin(req);
  if (denied) return denied;
  const type = new URL(req.url).searchParams.get('type') === 'evening' ? 'evening' : 'morning';
  const d = await fetchAll();
  const b = type === 'evening' ? eveningBriefing(d) : morningBriefing(d);
  const result = await deliver({ ...b, type }, new URL(req.url).origin);
  return json({ ok: true, ...result, title: b.title });
};

export const config = { path: '/api/push/test' };
