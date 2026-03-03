import { randomBytes, scryptSync, timingSafeEqual } from 'crypto';
import { Router, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import db from '../db.js';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET ?? 'the-forge-dev-secret';

interface UserRow {
  id: number;
  name: string;
  email: string;
  password: string;
  age: number;
  sex: string | null;
}

interface SafeUser {
  id: number;
  name: string;
  email: string;
  age: number;
  sex?: string;
}

const hashPassword = (password: string): string => {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
};

const verifyPassword = (password: string, storedHash: string): boolean => {
  const [salt, storedKey] = storedHash.split(':');
  if (!salt || !storedKey) return false;
  const generatedKey = scryptSync(password, salt, 64);
  const storedKeyBuffer = Buffer.from(storedKey, 'hex');
  if (generatedKey.length !== storedKeyBuffer.length) return false;
  return timingSafeEqual(generatedKey, storedKeyBuffer);
};

const getSafeUser = (user: Omit<UserRow, 'password'>): SafeUser => ({
  id: user.id,
  name: user.name,
  email: user.email,
  age: user.age,
  sex: user.sex ?? undefined,
});

const createToken = (userId: number): string =>
  jwt.sign({ userId }, JWT_SECRET, { expiresIn: '7d' });

const getBearerToken = (req: Request): string | null => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  return authHeader.slice('Bearer '.length).trim() || null;
};

router.post('/register', (req: Request, res: Response) => {
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const age = Number(req.body.age);
  const sex = typeof req.body.sex === 'string' ? req.body.sex.trim() : '';

  if (!name || !email || !password || !Number.isInteger(age) || age < 1) {
    res.status(400).json({ error: 'nombre, mail, contraseña y edad válida son requeridos' });
    return;
  }

  const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get(email) as { id: number } | undefined;
  if (existingUser) {
    res.status(409).json({ error: 'Ese mail ya está registrado' });
    return;
  }

  const result = db
    .prepare('INSERT INTO users (name, email, password, age, sex) VALUES (?, ?, ?, ?, ?)')
    .run(name, email, hashPassword(password), age, sex || null);

  const user = db
    .prepare('SELECT id, name, email, age, sex FROM users WHERE id = ?')
    .get(result.lastInsertRowid) as Omit<UserRow, 'password'>;

  res.status(201).json({ token: createToken(user.id), user: getSafeUser(user) });
});

router.post('/login', (req: Request, res: Response) => {
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!email || !password) {
    res.status(400).json({ error: 'mail y contraseña son requeridos' });
    return;
  }

  const user = db
    .prepare('SELECT id, name, email, password, age, sex FROM users WHERE email = ?')
    .get(email) as UserRow | undefined;

  if (!user || !verifyPassword(password, user.password)) {
    res.status(401).json({ error: 'Credenciales inválidas' });
    return;
  }

  const { password: _password, ...safeUserData } = user;
  res.json({ token: createToken(user.id), user: getSafeUser(safeUserData) });
});

router.get('/me', (req: Request, res: Response) => {
  const token = getBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Token no enviado' });
    return;
  }

  let userId = 0;
  try {
    const payload = jwt.verify(token, JWT_SECRET) as { userId?: number };
    userId = Number(payload.userId);
  } catch {
    res.status(401).json({ error: 'Token inválido o expirado' });
    return;
  }

  if (!Number.isInteger(userId) || userId < 1) {
    res.status(401).json({ error: 'Token inválido' });
    return;
  }

  const user = db.prepare('SELECT id, name, email, age, sex FROM users WHERE id = ?').get(userId) as Omit<UserRow, 'password'> | undefined;
  if (!user) {
    res.status(401).json({ error: 'Usuario no encontrado' });
    return;
  }

  res.json({ user: getSafeUser(user) });
});

export default router;
