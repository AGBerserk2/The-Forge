import { Router, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import db from '../db.js';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET ?? 'the-forge-dev-secret';

const resolveCreatorName = (req: Request, fallback: string): string => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return fallback;
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) return fallback;
  try {
    const payload = jwt.verify(token, JWT_SECRET) as { userId?: number };
    const userId = Number(payload.userId);
    if (!Number.isInteger(userId) || userId < 1) return fallback;
    const user = db.prepare('SELECT name FROM users WHERE id = ?').get(userId) as { name: string } | undefined;
    return user?.name || fallback;
  } catch {
    return fallback;
  }
};

// GET all games
router.get('/', (_req: Request, res: Response) => {
  const games = db.prepare("SELECT *, COALESCE(created_by, 'Anonimo') AS created_by FROM games ORDER BY created_at DESC").all();
  res.json(games);
});

// POST create game
router.post('/', (req: Request, res: Response) => {
  const { title, description, image, link, status, snippet, createdBy } = req.body;
  const normalizedCreator =
    typeof createdBy === 'string' && createdBy.trim().length > 0 ? createdBy.trim() : 'Anonimo';
  const creatorName = resolveCreatorName(req, normalizedCreator);
  if (!title || !link) {
    res.status(400).json({ error: 'title y link son requeridos' });
    return;
  }
  const result = db.prepare(`
    INSERT INTO games (title, description, image, link, created_by, status, snippet)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    title,
    description || '',
    image || `https://picsum.photos/seed/${encodeURIComponent(title)}/800/450`,
    link,
    creatorName,
    status || 'Development',
    snippet || ''
  );
  const game = db
    .prepare("SELECT *, COALESCE(created_by, 'Anonimo') AS created_by FROM games WHERE id = ?")
    .get(result.lastInsertRowid);
  res.status(201).json(game);
});

// PATCH update game status
router.patch('/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const { status } = req.body;
  db.prepare('UPDATE games SET status = ? WHERE id = ?').run(status, id);
  const game = db.prepare('SELECT * FROM games WHERE id = ?').get(id);
  res.json(game);
});

// POST record a visit (PLAY NOW click)
router.post('/:id/visit', (req: Request, res: Response) => {
  const { id } = req.params;
  const game = db.prepare('SELECT id FROM games WHERE id = ?').get(id);
  if (!game) {
    res.status(404).json({ error: 'Proyecto no encontrado' });
    return;
  }
  db.prepare('INSERT INTO game_visits (game_id) VALUES (?)').run(id);
  res.status(201).json({ ok: true });
});

// DELETE game
router.delete('/:id', (req: Request, res: Response) => {
  db.prepare('DELETE FROM games WHERE id = ?').run(req.params.id);
  res.status(204).end();
});

export default router;
