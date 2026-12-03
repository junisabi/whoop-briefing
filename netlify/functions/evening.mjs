import { fetchAll, isConnected, store, env } from '../../lib/whoop.mjs';
import { berlin, eveningBriefing } from '../../lib/briefing.mjs';
import { deliver } from '../../lib/push.mjs';

// Zwei UTC-Zeiten, damit es Sommer- wie Winterzeit um 21:17 Uhr in Berlin kommt.
export default async () => {
  const now = new Date();
  const b = berlin(now);
  if (b.hour !== 21) return;
  if (!(await isConnected())) return;
  if ((await store().get('evening-sent-date')) === b.key) return;
  const briefing = eveningBriefing(await fetchAll(), now);
  await deliver({ ...briefing, type: 'evening' }, env('URL'));
  await store().set('evening-sent-date', b.key);
};

export const config = { schedule: '17 19,20 * * *' };
