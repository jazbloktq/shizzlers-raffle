import { getUser, json } from '../lib/auth.js';
import { CODE_PRIZES } from '../lib/draw.js';

// Admin only: save, replace or (with an empty value) remove a gift card code or link.
export async function onRequestPost(ctx) {
  const s = await getUser(ctx);
  const { env } = ctx;
  if (!s || !env.ADMIN_DISCORD_ID || s.id !== env.ADMIN_DISCORD_ID) return json({ error: 'Admin only.' }, 403);
  const body = await ctx.request.json().catch(() => ({}));
  const prize = Number(body.prize);
  const code = String(body.code || '').trim();
  if (!CODE_PRIZES.includes(prize) || code.length > 300) return json({ error: 'Bad request.' }, 400);
  if (code) await env.DB.prepare('INSERT OR REPLACE INTO codes (prize_id, code) VALUES (?, ?)').bind(prize, code).run();
  else await env.DB.prepare('DELETE FROM codes WHERE prize_id = ?').bind(prize).run();
  return json({ ok: true });
}
