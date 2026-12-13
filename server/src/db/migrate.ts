import path from 'node:path';
import { runner } from 'node-pg-migrate';
import { DatabaseConfigurationError, localDatabaseUrl, productionDatabaseUrl, type DatabaseTarget } from './config';
import { assertDatabaseIdentity, assertProductionIdentity, createPool } from './pool';

export async function migrate(target: DatabaseTarget, direction: 'up' | 'down' = 'up'): Promise<number> {
  if (direction === 'down' && target !== 'test') {
    throw new DatabaseConfigurationError('Rollback is allowed only against the isolated test database');
  }
  const connectionString = target === 'prod' ? productionDatabaseUrl('MIGRATION_DATABASE_URL') : localDatabaseUrl(target);
  const pool = createPool(connectionString, target === 'prod');
  try {
    const client = await pool.connect();
    try {
      if (target === 'prod') await assertProductionIdentity(client, connectionString);
      else await assertDatabaseIdentity(client, target);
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
