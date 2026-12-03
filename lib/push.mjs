import webpush from 'web-push';
import { store } from './whoop.mjs';

// VAPID-Schlüssel werden beim ersten Aufruf erzeugt und in Netlify Blobs gespeichert.
export async function vapid() {
  let keys = await store().get('vapid', { type: 'json' });
  if (!keys) {
    keys = webpush.generateVAPIDKeys();
    await store().setJSON('vapid', keys);
  }
  return keys;
}

export async function addSubscription(sub) {
  const subs = (await store().get('subs', { type: 'json' })) || [];
  const next = subs.filter((s) => s.endpoint !== sub.endpoint);
  next.push(sub);
  await store().setJSON('subs', next);
  return next.length;
}

export async function sendToAll(payload, siteUrl) {
  const keys = await vapid();
  webpush.setVapidDetails(siteUrl || 'mailto:whoop-briefing@example.org', keys.publicKey, keys.privateKey);
  const subs = (await store().get('subs', { type: 'json' })) || [];
  const keep = [];
  let sent = 0;
  for (const s of subs) {
    try {
      await webpush.sendNotification(s, JSON.stringify(payload), { TTL: 6 * 3600, urgency: 'high' });
      keep.push(s);
      sent++;
    } catch (e) {
      if (e.statusCode !== 404 && e.statusCode !== 410) keep.push(s);
      console.error('Push fehlgeschlagen', e.statusCode, e.body);
    }
  }
  if (keep.length !== subs.length) await store().setJSON('subs', keep);
  return { sent, total: subs.length };
}

// Briefing speichern (für die App) und als Push verschicken
export async function deliver(briefing, siteUrl) {
  await store().setJSON(`briefing-${briefing.type || 'morning'}`, { ...briefing, sentAt: new Date().toISOString() });
  return sendToAll({ title: briefing.title, body: briefing.body, url: `/?b=${briefing.type || 'morning'}` }, siteUrl);
}
