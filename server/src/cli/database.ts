import 'dotenv/config';
import { setTimeout as delay } from 'node:timers/promises';
import { DatabaseConfigurationError, localDatabaseUrl, type DatabaseTarget } from '../db/config';
import { assertDatabaseIdentity, createPool } from '../db/pool';
import { migrate } from '../db/migrate';

async function main(): Promise<void> {
  const [command, target, confirmation, ...extra] = process.argv.slice(2);
  if (!['ready', 'up', 'down'].includes(command ?? '') || !['dev', 'test'].includes(target ?? '') ||
      extra.length || (command === 'down' ? confirmation !== '--confirm-test-rollback' : confirmation !== undefined)) {
    throw new DatabaseConfigurationError('Usage: database <ready|up> <dev|test>, or database down test --confirm-test-rollback');
  }
  const selected = target as DatabaseTarget;
  localDatabaseUrl(selected); // Fail invalid configuration before retrying.
  if (command === 'ready') {
    const pool = createPool(localDatabaseUrl(selected));
    try {
      for (let attempt = 0; attempt < 30; attempt++) {
        try {
          const client = await pool.connect();
          try { await assertDatabaseIdentity(client, selected); } finally { client.release(); }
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

