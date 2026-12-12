import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest';
import type { PoolClient } from 'pg';
import { localDatabaseUrl } from '../../src/db/config';
import { assertDatabaseIdentity, createPool } from '../../src/db/pool';

// Each test gets a transaction and its own connection. No truncate/drop cleanup.
export function databaseFixture() {
  const pool = createPool(localDatabaseUrl('test'));
  let client: PoolClient;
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
      try { await client.query('ROLLBACK'); } finally { client.release(); }
    }
  });
  afterAll(async () => { await pool.end(); });
  return () => client;
}

