import 'dotenv/config';
import assert from 'node:assert/strict';
import { localDatabaseUrl } from '../src/db/config';
import { createPool, assertDatabaseIdentity } from '../src/db/pool';
import { migrate } from '../src/db/migrate';

async function main() {
  if (process.argv[2] !== '--confirm-test-reset' || process.argv.length !== 3) {
    throw new Error('Explicit --confirm-test-reset is required; this removes all isolated test data');
  }
  const pool = createPool(localDatabaseUrl('test'));
  try {
    const client = await pool.connect();
    try { await assertDatabaseIdentity(client, 'test'); } finally { client.release(); }
    let rolledBack = 0;
    while (await migrate('test', 'down')) rolledBack++;
    assert.equal((await pool.query("SELECT to_regclass('public.users') AS users, to_regclass('public.events') AS events, to_regclass('public.bookings') AS bookings")).rows[0].users, null);
    const tables = (await pool.query("SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename")).rows.map(row => row.tablename);
    assert.deepEqual(tables, ['pgmigrations']);
    assert.equal(await migrate('test'), 3);
    assert.equal(await migrate('test'), 0);
    assert.deepEqual((await pool.query("SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename")).rows.map(row => row.tablename),
      ['bookings', 'events', 'pgmigrations', 'users']);
    console.log(`Verified ${rolledBack} rollbacks, empty schema, 3 reapplied migrations and a no-op repeat`);
  } finally { await pool.end(); }
}
main().catch(() => {
  console.error('Migration verification failed. Use the explicit test reset flag and check test database configuration/readiness.');
  process.exitCode = 1;
});

