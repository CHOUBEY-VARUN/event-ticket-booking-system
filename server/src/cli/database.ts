import 'dotenv/config';
import { setTimeout as delay } from 'node:timers/promises';
import { DatabaseConfigurationError, localDatabaseUrl, productionDatabaseUrl, type DatabaseTarget } from '../db/config';
import { assertDatabaseIdentity, assertProductionIdentity, createPool } from '../db/pool';
import { migrate } from '../db/migrate';

async function main(): Promise<void> {
  const [command, target, confirmation, ...extra] = process.argv.slice(2);
  if (!['ready', 'up', 'down'].includes(command ?? '') || !['dev', 'test', 'prod'].includes(target ?? '') ||
      extra.length || (command === 'down' ? confirmation !== '--confirm-test-rollback' : confirmation !== undefined)) {
    throw new DatabaseConfigurationError('Usage: database <ready|up|down> <dev|test|prod>, or database down test --confirm-test-rollback');
  }
  if (target === 'prod' && command === 'down') throw new DatabaseConfigurationError('Production rollback is not supported');
  const selected = target as DatabaseTarget;
  const connectionString = selected === 'prod' ? productionDatabaseUrl('MIGRATION_DATABASE_URL') : localDatabaseUrl(selected);
  if (command === 'ready') {
    const pool = createPool(connectionString, selected === 'prod');
    try {
      for (let attempt = 0; attempt < 30; attempt++) {
        try {
          const client = await pool.connect();
          try {
            if (selected === 'prod') await assertProductionIdentity(client, connectionString);
            else await assertDatabaseIdentity(client, selected);
          } finally { client.release(); }
          console.log(`PostgreSQL 17 ${selected} database is ready`);
          return;
        } catch (error) {
          if (error instanceof DatabaseConfigurationError) throw error;
          if (attempt === 29) throw new DatabaseConfigurationError('Database did not become ready; check the local service and configuration');
          await delay(1000);
        }
      }
    } finally {
      await pool.end();
    }
  } else {
    const count = await migrate(selected, command === 'down' ? 'down' : 'up');
    console.log(`${count} migration(s) applied ${command} to ${selected}`);
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof DatabaseConfigurationError ? error.message
    : 'Database command failed. Check readiness and migration files. No credentials or query values are logged.');
  process.exitCode = 1;
});
