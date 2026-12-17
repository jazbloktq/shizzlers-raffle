import { getUser, json, avatarUrl } from '../lib/auth.js';

export async function onRequestGet(ctx) {
  const { env } = ctx;
  const s = await getUser(ctx);
  const DB = env.DB;
  const [prizes, counts, mine, win, me] = await Promise.all([
    DB.prepare('SELECT id, name, blurb, tint FROM prizes ORDER BY id').all(),
    DB.prepare('SELECT prize_id, COUNT(*) AS n FROM entries GROUP BY prize_id').all(),
    s ? DB.prepare('SELECT prize_id FROM entries WHERE user_id = ?').bind(s.id).all() : { results: [] },
    DB.prepare('SELECT w.prize_id, w.user_id, u.name, u.avatar FROM winners w LEFT JOIN users u ON u.id = w.user_id').all(),
    s ? DB.prepare('SELECT id, name, avatar FROM users WHERE id = ?').bind(s.id).first() : null,
  ]);
  const count = Object.fromEntries(counts.results.map((r) => [r.prize_id, r.n]));
  const winners = {};
  for (const w of win.results) {
    winners[w.prize_id] = w.user_id ? { id: w.user_id, name: w.name, avatar: avatarUrl(w.user_id, w.avatar) } : null;
  }
  return json({
    me: me ? { id: me.id, name: me.name, avatar: avatarUrl(me.id, me.avatar) } : null,
    isAdmin: !!(s && env.ADMIN_DISCORD_ID && s.id === env.ADMIN_DISCORD_ID),
    drawn: win.results.length > 0,
    mine: mine.results.map((r) => r.prize_id),
    prizes: prizes.results.map((p) => ({ ...p, entrants: count[p.id] || 0 })),
    winners,
  });
}
