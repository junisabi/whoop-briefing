import { env } from './whoop.mjs';

export const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });

function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// Prüft die App-PIN (Header x-app-pin oder ?pin=). Gibt eine Fehler-Response zurück oder null.
export function requirePin(req) {
  const expected = env('APP_PIN');
  if (!expected) return json({ error: 'APP_PIN ist in Netlify nicht gesetzt.' }, 500);
  const given = req.headers.get('x-app-pin') || new URL(req.url).searchParams.get('pin') || '';
  return safeEqual(given, expected) ? null : json({ error: 'Falsche PIN' }, 401);
}
