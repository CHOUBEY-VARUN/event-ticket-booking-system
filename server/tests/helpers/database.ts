import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest';
import type { PoolClient } from 'pg';
import { localDatabaseUrl } from '../../src/db/config';
import { assertDatabaseIdentity, createPool } from '../../src/db/pool';

// Each test gets a transaction and its own connection. No truncate/drop cleanup.
export function databaseFixture() {
  const pool = createPool(localDatabaseUrl('test'));
  let client: PoolClient | undefined;
  beforeAll(async () => {
    const probe = await pool.connect();
    try { await assertDatabaseIdentity(probe, 'test'); } finally { probe.release(); }
  });
  beforeEach(async () => {
    client = await pool.connect();
    await client.query('BEGIN');
  });
  afterEach(async () => {
    if (client) {
      try { await client.query('ROLLBACK'); } finally { client.release(); client = undefined; }
    }
  });
  afterAll(async () => { await pool.end(); });
  return () => {
    if (!client) throw new Error('Database fixture is not active');
    return client;
  };
}

