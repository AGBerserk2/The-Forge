import express from 'express';
import gamesRouter from './routes/games.js';
import analyticsRouter from './routes/analytics.js';
import authRouter from './routes/auth.js';

const app = express();
const PORT = 3001;

app.use(express.json());

app.use('/api/games', gamesRouter);
app.use('/api/analytics', analyticsRouter);
app.use('/api/auth', authRouter);

app.listen(PORT, () => {
  console.log(`🎮 The Forge API → http://localhost:${PORT}`);
});
