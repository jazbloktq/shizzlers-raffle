CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, name TEXT NOT NULL, avatar TEXT);
CREATE TABLE IF NOT EXISTS prizes (id INTEGER PRIMARY KEY, name TEXT NOT NULL, blurb TEXT NOT NULL, tint TEXT NOT NULL DEFAULT 'lavender');
CREATE TABLE IF NOT EXISTS entries (user_id TEXT NOT NULL, prize_id INTEGER NOT NULL, PRIMARY KEY (user_id, prize_id));
CREATE TABLE IF NOT EXISTS allowed (id TEXT PRIMARY KEY, note TEXT);
CREATE TABLE IF NOT EXISTS winners (prize_id INTEGER PRIMARY KEY, user_id TEXT);

-- tint options: purple, violet, lavender, lilac, mist, iris
INSERT OR IGNORE INTO prizes (id, name, blurb, tint) VALUES
 (1, '$5 Steam gift card', 'Wallet credit for any game on Steam.', 'purple'),
 (2, 'Nitro Basic', 'One month of custom emoji everywhere.', 'lavender'),
 (3, 'Pet Simulator 99 Huge pet', 'A Huge pet sent to your Roblox account.', 'violet'),
 (4, '$10 Roblox gift card', 'Robux or credit, sent as a code.', 'lilac');

-- Only these Discord user IDs can log in (you are always allowed). Add one row per friend.
-- INSERT OR IGNORE INTO allowed (id, note) VALUES ('123456789012345678', 'Sam');
