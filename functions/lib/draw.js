import { randInt } from './auth.js';

// 8am Christmas Day, Melbourne/Sydney time (daylight saving, UTC+11).
// For Brisbane time use +10:00.
export const drawAt = () => Date.parse('2026-12-25T08:00:00+11:00');

// Gift card prizes, and the Cloudflare secret that holds each one's code or link.
export const CODE_SECRETS = { 1: 'STEAM_CODE', 4: 'ROBLOX_CODE' };

export async function runDraw(DB) {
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
    // The batch is one transaction, so if two visitors trigger this at once only the first result is kept.
    stmts.push(DB.prepare('INSERT OR IGNORE INTO winners (prize_id, user_id) VALUES (?, ?)').bind(id, winner));
  }
  await DB.batch(stmts);
}
