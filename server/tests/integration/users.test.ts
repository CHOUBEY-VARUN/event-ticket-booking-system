import { describe, expect, it } from 'vitest';
import { databaseFixture } from '../helpers/database';

const db = databaseFixture();
describe('Users persistence', () => {
  it('initializes the users table', async () => {
    const result = await db().query("SELECT to_regclass('public.users') AS name");
    expect(result.rows[0].name).toBe('users');
  });
  it('persists a valid user with a generated UUID, USER role and timestamp', async () => {
    const { rows } = await db().query("INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING *",
      ['person@example.com', 'fixture-hash']);
    expect(rows[0]).toMatchObject({ email: 'person@example.com', password_hash: 'fixture-hash', role: 'USER' });
    expect(rows[0].id).toMatch(/^[0-9a-f-]{36}$/);
    expect(rows[0].created_at).toBeInstanceOf(Date);
  });
  it('rejects duplicate email addresses', async () => {
    await db().query("INSERT INTO users (email, password_hash) VALUES ($1, $2)", ['same@example.com', 'hash']);
    await expect(db().query("INSERT INTO users (email, password_hash) VALUES ($1, $2)", ['same@example.com', 'other']))
      .rejects.toMatchObject({ code: '23505' });
  });
  it.each(['Mixed@example.com', ' user@example.com ', '', ' ', '\t\n'])('rejects non-normalized or empty email %j', async (email) => {
    await expect(db().query("INSERT INTO users (email, password_hash) VALUES ($1, $2)", [email, 'hash']))
      .rejects.toMatchObject({ code: '23514' });
  });
  it.each(['', ' ', '\t\n'])('rejects blank password hash %j', async (hash) => {
    await expect(db().query("INSERT INTO users (email, password_hash) VALUES ($1, $2)", ['user@example.com', hash]))
      .rejects.toMatchObject({ code: '23514' });
  });
  it('rejects invalid roles', async () => {
    await expect(db().query("INSERT INTO users (email, password_hash, role) VALUES ($1, $2, $3)",
      ['user@example.com', 'hash', 'SUPERUSER'])).rejects.toMatchObject({ code: '23514' });
  });
  it.each(['id', 'email', 'password_hash', 'role', 'created_at'])('requires %s', async (column) => {
    // Identifier comes exclusively from the fixed test cases, never user input.
    const values: Record<string, unknown> = { id: '00000000-0000-0000-0000-000000000001', email: 'user@example.com',
      password_hash: 'hash', role: 'USER', created_at: '2026-01-01T00:00:00Z' };
    values[column] = null;
    await expect(db().query('INSERT INTO users (id,email,password_hash,role,created_at) VALUES ($1,$2,$3,$4,$5)',
      Object.values(values))).rejects.toMatchObject({ code: '23502' });
  });
});

