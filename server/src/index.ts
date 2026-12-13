import 'dotenv/config';
import { createApp } from './app';
import { createPool } from './db/pool';
import { tokenService } from './auth/tokens';
import { databaseUrl, productionDatabaseUrl } from './db/config';

const port = Number(process.env.PORT ?? 3000);

try {
  // Fail before opening sockets; never fall back to a built-in signing secret.
  tokenService(process.env.JWT_SECRET);
  const production = process.env.NODE_ENV === 'production';
  const pool = production
    ? createPool(productionDatabaseUrl('DATABASE_URL'), true)
    : createPool(databaseUrl('DATABASE_URL'));
  const app = createApp(pool, process.env.JWT_SECRET, process.env.CORS_ORIGIN);
  const server = app.listen(port, () => { console.log(`Server running on port ${port}`); });
  let closing = false;
  const shutdown = () => {
    if (closing) return;
    closing = true;
    server.close(() => { void pool.end().catch(() => { process.exitCode = 1; }); });
  };
  server.on('error', () => { console.error('Server failed to listen'); process.exitCode = 1; void pool.end(); });
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
} catch {
  console.error('Server configuration invalid. Set DATABASE_URL and JWT_SECRET (at least 32 bytes).');
  process.exitCode = 1;
}
