import { getUser, json } from '../lib/auth.js';
import { runDraw } from '../lib/draw.js';

export async function onRequestPost(ctx) {
  const s = await getUser(ctx);
  const { env } = ctx;
  if (!s || !env.ADMIN_DISCORD_ID || s.id !== env.ADMIN_DISCORD_ID) return json({ error: 'Admin only.' }, 403);
  const DB = env.DB;
  if (await DB.prepare('SELECT 1 FROM winners LIMIT 1').first()) return json({ error: 'Already drawn.' }, 409);

  await runDraw(DB);
  return json({ ok: true });
}
