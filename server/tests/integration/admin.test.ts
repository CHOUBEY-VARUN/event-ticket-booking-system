import bcrypt from 'bcrypt';
import { describe, expect, it } from 'vitest';
import { provisionAdministrator } from '../../src/admin/provision';
import { databaseFixture } from '../helpers/database';

const db = databaseFixture();
const password = 'Fixture-Only-Passphrase-123!';
describe('Administrator provisioning', () => {
  it('creates ADMIN with normalized email and a verifiable bcrypt hash', async () => {
    const admin = await provisionAdministrator(db(), '  ADMIN@Example.COM  ', password);
    expect(admin).toMatchObject({ email: 'admin@example.com', role: 'ADMIN' });
    expect(admin).not.toHaveProperty('password_hash');
    const { rows } = await db().query('SELECT * FROM users WHERE id=$1', [admin.id]);
    expect(rows[0].password_hash).not.toBe(password);
    expect(rows[0].password_hash).toMatch(/^\$2[aby]\$12\$/);
    expect(await bcrypt.compare(password, rows[0].password_hash)).toBe(true);
  });
  it('handles duplicate administrator email without changing the existing hash', async () => {
    const admin = await provisionAdministrator(db(), 'admin@example.com', password);
    const original = (await db().query('SELECT password_hash FROM users WHERE id=$1', [admin.id])).rows[0];
    await expect(provisionAdministrator(db(), 'ADMIN@example.com', 'Different-Password-123!')).rejects.toThrow('already exists');
    expect((await db().query('SELECT password_hash FROM users WHERE id=$1', [admin.id])).rows[0]).toEqual(original);
  });
  it('does not silently promote an existing USER or replace its hash', async () => {
    await db().query('INSERT INTO users (email,password_hash) VALUES ($1,$2)', ['ordinary@example.com', 'original-hash']);
    await expect(provisionAdministrator(db(), ' ORDINARY@example.com ', password)).rejects.toThrow('already exists');
    const { rows } = await db().query('SELECT role,password_hash FROM users WHERE email=$1', ['ordinary@example.com']);
    expect(rows[0]).toEqual({ role: 'USER', password_hash: 'original-hash' });
  });
  it('safely persists an email containing an SQL quote', async () => {
    const admin = await provisionAdministrator(db(), "o'connor@example.com", password);
    expect(admin.email).toBe("o'connor@example.com");
    expect((await db().query('SELECT count(*)::int AS count FROM users WHERE email=$1', [admin.email])).rows[0].count).toBe(1);
  });
  it.each(['', 'bad-address', 'two@@example.com', 'a b@example.com'])('rejects invalid email %j', async (email) => {
    await expect(provisionAdministrator(db(), email, password)).rejects.toThrow('valid email');
    expect((await db().query('SELECT count(*)::int AS count FROM users WHERE email=$1', [email.trim().toLowerCase()])).rows[0].count).toBe(0);
  });
  it.each(['short', 'x'.repeat(73), 'é'.repeat(37), 'long-enough-\0-password'])('rejects invalid password without persisting a user', async (value) => {
    await expect(provisionAdministrator(db(), 'admin@example.com', value)).rejects.toThrow('Password must');
    expect((await db().query('SELECT count(*)::int AS count FROM users WHERE email=$1', ['admin@example.com'])).rows[0].count).toBe(0);
  });
});

