import path from 'node:path';
import { runner } from 'node-pg-migrate';
import { DatabaseConfigurationError, localDatabaseUrl, type DatabaseTarget } from './config';
import { assertDatabaseIdentity, createPool } from './pool';

export async function migrate(target: DatabaseTarget, direction: 'up' | 'down' = 'up'): Promise<number> {
  if (direction === 'down' && target !== 'test') {
    throw new DatabaseConfigurationError('Rollback is allowed only against the isolated test database');
  }
  const pool = createPool(localDatabaseUrl(target));
  try {
    const client = await pool.connect();
    try {
      await assertDatabaseIdentity(client, target);
      const migrations = await runner({
        dbClient: client,
        dir: path.resolve(__dirname, '../../migrations'),
        migrationsTable: 'pgmigrations',
        direction,
        count: direction === 'down' ? 1 : Infinity,
        singleTransaction: true,
        checkOrder: true,
        verbose: false,
        logger: { info: () => {}, warn: () => {}, error: () => {} },
      });
      return migrations.length;
    } finally {
      client.release();
    }
  } finally {
    await pool.end();
  }
}

