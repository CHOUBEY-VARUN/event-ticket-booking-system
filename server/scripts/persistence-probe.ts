import 'dotenv/config';
import assert from 'node:assert/strict';
import { localDatabaseUrl } from '../src/db/config';
import { createPool, assertDatabaseIdentity } from '../src/db/pool';

// Used by the restart verification scripts. Each run owns exactly one UUID marker.
async function main() {
  const [action, marker] = process.argv.slice(2);
  if (!['write', 'verify', 'clean'].includes(action ?? '') || !marker ||
      !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(marker) || process.argv.length !== 4) {
    throw new Error('Usage: persistence-probe <write|verify|clean> <uuid>');
  }
  const pool = createPool(localDatabaseUrl('test'));
  const email = `restart-${marker}@example.com`;
  try {
    const client = await pool.connect();
    try { await assertDatabaseIdentity(client, 'test'); } finally { client.release(); }
    if (action === 'write') {
      await pool.query('INSERT INTO users (id,email,password_hash) VALUES ($1,$2,$3)', [marker, email, 'restart-probe']);
    } else if (action === 'verify') {
      assert.equal((await pool.query('SELECT email FROM users WHERE id=$1', [marker])).rows[0]?.email, email);
      // Reading the development database must not find the test record.
      const development = createPool(localDatabaseUrl('dev'));
      try {
        const client = await development.connect();
        try { await assertDatabaseIdentity(client, 'dev'); } finally { client.release(); }
        assert.equal((await development.query('SELECT id FROM users WHERE id=$1', [marker])).rowCount, 0);
      } finally { await development.end(); }
    } else {
      await pool.query('DELETE FROM users WHERE id=$1 AND email=$2', [marker, email]);
    }
    console.log(`Persistence probe ${action} succeeded`);
  } finally { await pool.end(); }
}
main().catch(() => {
  console.error('Persistence probe failed. Check database configuration, migrations and the probe identifier.');
  process.exitCode = 1;
});

