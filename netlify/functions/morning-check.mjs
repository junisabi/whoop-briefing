import { whoopGet, fetchAll, isConnected, store, env } from '../../lib/whoop.mjs';
import { berlin, morningBriefing, todaysRecovery } from '../../lib/briefing.mjs';
import { deliver } from '../../lib/push.mjs';

// Läuft alle 15 Min am Morgen. Schickt das Briefing, sobald WHOOP die Nacht ausgewertet hat
// (also kurz nach dem Aufwachen) – spätestens um 11:45 Uhr mit einem Hinweis.
export default async () => {
  const now = new Date();
  const b = berlin(now);
  if (b.hour < 5 || b.hour > 11) return;
  if (!(await isConnected())) return;
  const sent = await store().get('morning-sent-date');
  if (sent === b.key) return;

  const recovery = await whoopGet('/recovery', { limit: 1 });
  const ready = todaysRecovery(recovery, now);
  const lastChance = b.hour === 11 && b.minute >= 45;
  if (!ready && !lastChance) return;

  const data = await fetchAll();
  const briefing = morningBriefing(data, now);
  await deliver({ ...briefing, type: 'morning' }, env('URL'));
  await store().set('morning-sent-date', b.key);
};

export const config = { schedule: '*/15 3-10 * * *' };
