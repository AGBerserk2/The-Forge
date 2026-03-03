import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(path.join(dataDir, 'forge.db'));

db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS games (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    image TEXT DEFAULT '',
    link TEXT NOT NULL,
    created_by TEXT DEFAULT 'Anonimo',
    players TEXT DEFAULT '0',
    rating REAL DEFAULT 5.0,
    status TEXT DEFAULT 'Development',
    snippet TEXT DEFAULT '',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS analytics_performance (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    time TEXT NOT NULL,
    players INTEGER DEFAULT 0,
    latency INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS analytics_stats (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    new_followers INTEGER DEFAULT 0,
    bug_reports INTEGER DEFAULT 0,
    active_sessions INTEGER DEFAULT 0,
    recorded_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS badges (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    icon TEXT NOT NULL,
    color TEXT NOT NULL,
    streak INTEGER,
    count TEXT
  );

  CREATE TABLE IF NOT EXISTS game_visits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    game_id INTEGER NOT NULL,
    visited_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    password TEXT NOT NULL,
    age INTEGER NOT NULL,
    sex TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email ON users(email);
`);

const gameColumns = db.prepare('PRAGMA table_info(games)').all() as { name: string }[];
if (!gameColumns.some(column => column.name === 'created_by')) {
  db.prepare("ALTER TABLE games ADD COLUMN created_by TEXT DEFAULT 'Anonimo'").run();
}

// Seed performance data if empty
const perfCount = (db.prepare('SELECT COUNT(*) as c FROM analytics_performance').get() as { c: number }).c;
if (perfCount === 0) {
  const insert = db.prepare('INSERT INTO analytics_performance (time, players, latency) VALUES (?, ?, ?)');
  [
    ['00:00', 1200, 45],
    ['04:00', 800, 42],
    ['08:00', 2400, 48],
    ['12:00', 4500, 52],
    ['16:00', 3800, 50],
    ['20:00', 5200, 55],
    ['23:59', 3100, 47],
  ].forEach(([t, p, l]) => insert.run(t, p, l));
}

// Seed stats if empty
const statsCount = (db.prepare('SELECT COUNT(*) as c FROM analytics_stats').get() as { c: number }).c;
if (statsCount === 0) {
  db.prepare('INSERT INTO analytics_stats (new_followers, bug_reports, active_sessions) VALUES (?, ?, ?)').run(124, 3, 1240);
}

// Seed badges if empty
const badgesCount = (db.prepare('SELECT COUNT(*) as c FROM badges').get() as { c: number }).c;
if (badgesCount === 0) {
  const insert = db.prepare('INSERT INTO badges (name, icon, color, streak, count) VALUES (?, ?, ?, ?, ?)');
  insert.run('Daily Builder', 'Flame', 'text-orange-500', 12, null);
  insert.run('Bug Crusher', 'Zap', 'text-yellow-400', null, '150');
}

db.prepare('DELETE FROM badges WHERE icon = ? AND color = ? AND count = ?').run('Users', 'text-cyan-400', '5k');

export default db;
