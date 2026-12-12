import { Pool, type ClientBase } from 'pg';
import { DatabaseConfigurationError, databaseUrl, type DatabaseTarget } from './config';

export function createPool(connectionString = databaseUrl('DATABASE_URL')): Pool {
  const pool = new Pool({
    connectionString,
    max: 5,
    connectionTimeoutMillis: 5000,
    idleTimeoutMillis: 10000,
    statement_timeout: 10000,
  });
  pool.on('error', () => {
    // pg discards the failed idle connection. Do not log credentials or SQL values.
    console.error('An idle database connection failed');
  });
  return pool;
}

export async function assertDatabaseIdentity(client: ClientBase, target: DatabaseTarget): Promise<void> {
  const { rows } = await client.query<{
    database: string; username: string; version: string;
  }>("SELECT current_database() AS database, current_user AS username, current_setting('server_version_num') AS version");
  const row = rows[0];
  const suffix = target === 'test' ? 'test' : 'dev';
  if (!row || row.database !== `event_booking_${suffix}` || row.username !== `event_${suffix}` ||
      Math.floor(Number(row.version) / 10000) !== 17) {
    throw new DatabaseConfigurationError('Refusing database operation: unexpected database, role, or PostgreSQL major version');
  }
}

