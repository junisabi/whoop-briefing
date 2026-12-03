import { vapid } from '../../lib/push.mjs';
import { json } from '../../lib/http.mjs';

export default async () => json({ publicKey: (await vapid()).publicKey });

export const config = { path: '/api/push/key' };
