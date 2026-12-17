import { getUser, json } from '../lib/auth.js';
import { drawAt } from '../lib/draw.js';

export async function onRequestPost(ctx) {
  const s = await getUser(ctx);
  if (!s) return json({ error: 'Log in with Discord first.' }, 401);
  let body;
  try { body = await ctx.request.json(); } catch { return json({ error: 'Bad request.' }, 400); }
  const prize = Number(body.prize);
  const DB = ctx.env.DB;

  if (s.id !== ctx.env.ADMIN_DISCORD_ID && !(await DB.prepare('SELECT 1 FROM allowed WHERE id = ?').bind(s.id).first())) {
    return json({ error: "This account isn't on the list." }, 403);
  }

  if (Date.now() >= drawAt(ctx.env)) return json({ error: 'Entries closed at 8am Christmas Day.' }, 409);
  if (await DB.prepare('SELECT 1 FROM winners LIMIT 1').first()) return json({ error: 'The draw is done, entries are closed.' }, 409);

  if (body.on === false) {
    await DB.prepare('DELETE FROM entries WHERE user_id = ? AND prize_id = ?').bind(s.id, prize).run();
    return json({ ok: true });
  }

  // One atomic statement: only inserts if this person has fewer than 2 tickets in play and the prize exists.
  const r = await DB.prepare(
    `INSERT OR IGNORE INTO entries (user_id, prize_id)
     SELECT ?1, ?2
     WHERE (SELECT COUNT(*) FROM entries WHERE user_id = ?1) < 2
       AND EXISTS (SELECT 1 FROM prizes WHERE id = ?2)`
  ).bind(s.id, prize).run();

  if (!r.meta.changes) {
    const already = await DB.prepare('SELECT 1 FROM entries WHERE user_id = ? AND prize_id = ?').bind(s.id, prize).first();
    if (!already) return json({ error: "You've used both tickets. Withdraw one to switch." }, 409);
  }
  return json({ ok: true });
}
