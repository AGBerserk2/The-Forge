import { Router, Request, Response } from 'express';
import db from '../db.js';

const router = Router();

// GET performance data (chart)
router.get('/performance', (_req: Request, res: Response) => {
  const data = db.prepare('SELECT time, players, latency FROM analytics_performance ORDER BY id ASC').all();
  res.json(data);
});

// GET latest stats
router.get('/stats', (_req: Request, res: Response) => {
  const stats = db
    .prepare('SELECT new_followers, bug_reports, active_sessions FROM analytics_stats ORDER BY recorded_at DESC LIMIT 1')
    .get();
  res.json(stats ?? { new_followers: 0, bug_reports: 0, active_sessions: 0 });
});

// GET visits chart — last 7 days with real click counts
router.get('/visits', (_req: Request, res: Response) => {
  const rows = db.prepare(`
    SELECT date(visited_at) as date, COUNT(*) as visits
    FROM game_visits
    WHERE visited_at >= datetime('now', '-6 days', 'start of day')
    GROUP BY date(visited_at)
  `).all() as { date: string; visits: number }[];

  const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const chart = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    const found = rows.find(r => r.date === dateStr);
    chart.push({ day: DAY_NAMES[d.getDay()], visits: found ? found.visits : 0 });
  }

  const total = (db.prepare('SELECT COUNT(*) as c FROM game_visits').get() as { c: number }).c;
  const today = (db.prepare("SELECT COUNT(*) as c FROM game_visits WHERE date(visited_at) = date('now')").get() as { c: number }).c;

  res.json({ chart, total, today });
});

// GET full analytics summary for the analytics view
router.get('/summary', (_req: Request, res: Response) => {
  const totalProjects = (db.prepare('SELECT COUNT(*) as c FROM games').get() as { c: number }).c;
  const statusRows = db.prepare('SELECT status, COUNT(*) as count FROM games GROUP BY status ORDER BY count DESC').all() as { status: string; count: number }[];
  const liveCount = statusRows.find(r => r.status === 'Live')?.count ?? 0;
  const livePercentage = totalProjects > 0 ? Math.round((liveCount / totalProjects) * 100) : 0;

  const totalVisits = (db.prepare('SELECT COUNT(*) as c FROM game_visits').get() as { c: number }).c;
  const todayVisits = (db.prepare("SELECT COUNT(*) as c FROM game_visits WHERE date(visited_at) = date('now')").get() as { c: number }).c;
  const weekVisits = (db.prepare("SELECT COUNT(*) as c FROM game_visits WHERE visited_at >= datetime('now', '-7 days')").get() as { c: number }).c;
  const avgDailyVisits = +(weekVisits / 7).toFixed(1);

  const visitsByProject = db.prepare(`
    SELECT g.title, COUNT(v.id) as visits
    FROM games g
    LEFT JOIN game_visits v ON g.id = v.game_id
    GROUP BY g.id
    ORDER BY visits DESC
    LIMIT 10
  `).all() as { title: string; visits: number }[];

  const statusBreakdown = totalProjects > 0
    ? statusRows.map(r => ({
        status: r.status,
        count: r.count,
        percentage: +((r.count / totalProjects) * 100).toFixed(1),
      }))
    : [];

  const trendRows = db.prepare(`
    SELECT date(visited_at) as date, COUNT(*) as visits
    FROM game_visits
    WHERE visited_at >= datetime('now', '-6 days', 'start of day')
    GROUP BY date(visited_at)
  `).all() as { date: string; visits: number }[];

  const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const visitTrend = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    const found = trendRows.find(r => r.date === dateStr);
    visitTrend.push({ day: DAY_NAMES[d.getDay()], visits: found ? found.visits : 0 });
  }

  res.json({
    totalProjects,
    liveCount,
    livePercentage,
    totalVisits,
    todayVisits,
    avgDailyVisits,
    visitsByProject,
    statusBreakdown,
    visitTrend,
  });
});

// GET badges / dev milestones
router.get('/badges', (_req: Request, res: Response) => {
  const badges = db.prepare('SELECT * FROM badges ORDER BY id ASC').all();
  res.json(badges);
});

// POST record a new performance snapshot
router.post('/performance', (req: Request, res: Response) => {
  const { time, players, latency } = req.body;
  if (!time || players == null || latency == null) {
    res.status(400).json({ error: 'time, players y latency son requeridos' });
    return;
  }
  const result = db
    .prepare('INSERT INTO analytics_performance (time, players, latency) VALUES (?, ?, ?)')
    .run(time, players, latency);
  res.status(201).json({ id: result.lastInsertRowid, time, players, latency });
});

// POST record new stats snapshot
router.post('/stats', (req: Request, res: Response) => {
  const { new_followers, bug_reports, active_sessions } = req.body;
  db.prepare('INSERT INTO analytics_stats (new_followers, bug_reports, active_sessions) VALUES (?, ?, ?)')
    .run(new_followers ?? 0, bug_reports ?? 0, active_sessions ?? 0);
  res.status(201).json({ ok: true });
});

export default router;
