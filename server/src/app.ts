import express from 'express';
import type { Pool, PoolClient } from 'pg';

export function createApp(_db?: Pool | PoolClient) { return express(); }

const app = express();

app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

export default app;
