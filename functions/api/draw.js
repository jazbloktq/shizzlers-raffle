import { getUser, json, randInt } from '../lib/auth.js';

export async function onRequestPost(ctx) {
  const s = await getUser(ctx);
  const { env } = ctx;
  if (!s || !env.ADMIN_DISCORD_ID || s.id !== env.ADMIN_DISCORD_ID) return json({ error: 'Admin only.' }, 403);
  const DB = env.DB;
  if (await DB.prepare('SELECT 1 FROM winners LIMIT 1').first()) return json({ error: 'Already drawn.' }, 409);

  const prizes = (await DB.prepare('SELECT id FROM prizes').all()).results.map((p) => p.id);
  const entries = (await DB.prepare('SELECT user_id, prize_id FROM entries').all()).results;
  const byPrize = Object.fromEntries(prizes.map((id) => [id, []]));
  for (const e of entries) byPrize[e.prize_id]?.push(e.user_id);

  // Shuffle first so ties break randomly, then draw the prizes with the fewest entrants first.
  for (let i = prizes.length - 1; i > 0; i--) { const j = randInt(i + 1); [prizes[i], prizes[j]] = [prizes[j], prizes[i]]; }
  prizes.sort((a, b) => byPrize[a].length - byPrize[b].length);

  const won = new Set();
  const stmts = [];
  for (const id of prizes) {
    const pool = byPrize[id].filter((u) => !won.has(u));
    const winner = pool.length ? pool[randInt(pool.length)] : null;
    if (winner) won.add(winner);
    stmts.push(DB.prepare('INSERT OR IGNORE INTO winners (prize_id, user_id) VALUES (?, ?)').bind(id, winner));
  }
  await DB.batch(stmts);
  return json({ ok: true });
}
