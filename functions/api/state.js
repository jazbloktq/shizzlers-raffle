import { getUser, json, avatarUrl } from '../lib/auth.js';
import { drawAt, runDraw, CODE_SECRETS } from '../lib/draw.js';

export async function onRequestGet(ctx) {
  const { env } = ctx;
  const s = await getUser(ctx);
  const DB = env.DB;
  if (Date.now() >= drawAt(env) && !(await DB.prepare('SELECT 1 FROM winners LIMIT 1').first())) await runDraw(DB);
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
  const isAdmin = !!(s && env.ADMIN_DISCORD_ID && s.id === env.ADMIN_DISCORD_ID);
  // A code is only ever sent to the person who won that prize.
  const myWin = s ? win.results.find((w) => w.user_id === s.id && CODE_SECRETS[w.prize_id]) : null;
  const reward = myWin ? { prize: myWin.prize_id, code: (env[CODE_SECRETS[myWin.prize_id]] || '').trim() || null } : null;
  return json({
    reward,
    codePrizes: Object.keys(CODE_SECRETS).map(Number),
    drawIn: drawAt(env) - Date.now(),
    drawAt: drawAt(env),
    me: me ? { id: me.id, name: me.name, avatar: avatarUrl(me.id, me.avatar) } : null,
    isAdmin,
    drawn: win.results.length > 0,
    mine: mine.results.map((r) => r.prize_id),
    prizes: prizes.results.map((p) => ({ ...p, entrants: count[p.id] || 0 })),
    winners,
  });
}
