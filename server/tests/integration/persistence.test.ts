import { randomUUID } from 'node:crypto';
import { expect, it } from 'vitest';
import { localDatabaseUrl } from '../../src/db/config';
import { migrate } from '../../src/db/migrate';
import { assertDatabaseIdentity, createPool } from '../../src/db/pool';

it('keeps a committed record after disconnecting and reconnecting', async () => {
  const url = localDatabaseUrl('test');
  const email = `reconnect-${randomUUID()}@example.com`;
  const first = createPool(url);
  try {
    await first.query('INSERT INTO users (email,password_hash) VALUES ($1,$2)', [email, 'fixture-hash']);
  } finally {
    await first.end();
  }
  const second = createPool(url);
  try {
    const { rows } = await second.query('SELECT email FROM users WHERE email=$1', [email]);
    expect(rows).toEqual([{ email }]);
  } finally {
    try { await second.query('DELETE FROM users WHERE email=$1', [email]); } finally { await second.end(); }
  }
});

it('safely repeats completed migrations', async () => {
  expect(await migrate('test')).toBe(0);
  expect(await migrate('test')).toBe(0);
});

it('refuses development rollback before connecting', async () => {
  await expect(migrate('dev', 'down')).rejects.toThrow('only against the isolated test database');
});

it('checks the live database identity before mutations', async () => {
  const pool = createPool(localDatabaseUrl('test'));
  try {
    const client = await pool.connect();
    try {
      await expect(assertDatabaseIdentity(client, 'dev')).rejects.toThrow('unexpected database');
    } finally { client.release(); }
  } finally { await pool.end(); }
});

it('creates the requested access-path indexes without a user/event uniqueness constraint', async () => {
  const pool = createPool(localDatabaseUrl('test'));
  try {
    const { rows } = await pool.query("SELECT indexname,indexdef FROM pg_indexes WHERE schemaname='public'");
    const indexes = new Map(rows.map(row => [row.indexname, row.indexdef]));
    expect(indexes.get('users_email_key')).toContain('UNIQUE INDEX');
    expect(indexes.get('events_event_code_key')).toContain('UNIQUE INDEX');
    expect(indexes.get('events_starts_at_idx')).toContain('(starts_at)');
    expect(indexes.get('bookings_user_booked_at_idx')).toContain('(user_id, booked_at DESC)');
    expect(indexes.get('bookings_event_id_idx')).toContain('(event_id)');
  } finally { await pool.end(); }
});

