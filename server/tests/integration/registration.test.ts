import { describe, expect, it } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcrypt';
import { createApp } from '../../src/app';
import { databaseFixture } from '../helpers/database';

const db = databaseFixture();
const password = 'Valid-Fixture-Password!';
describe('Registration HTTP contract', () => {
  it('persists a normalized USER with a cost-12 hash and safe response', async () => {
    const response = await request(createApp(db(), 'registration-test-only-secret-32-bytes')).post('/api/auth/register').send({ email: ' Register@Example.COM ', password });
    expect(response.status).toBe(201);
    expect(response.body).toEqual({ id: expect.any(String), email: 'register@example.com', role: 'USER' });
    const row = (await db().query('SELECT * FROM users WHERE id=$1', [response.body.id])).rows[0];
    expect(row.password_hash).not.toBe(password);
    expect(row.password_hash).toMatch(/^\$2b\$12\$/);
    expect(await bcrypt.compare(password, row.password_hash)).toBe(true);
  });
  it.each([{}, {email: 1,password}, {email:'bad',password}, {email:'a@b.com',password:12}, {email:'a@b.com',password:'short'}, {email:'a@b.com',password:'é'.repeat(37)}, {email:'a@b.com',password:'x'.repeat(73)}, {email:'a@b.com',password:'long-password\0'}, {email:'a@b.com',password,role:'ADMIN'}, {email:'a@b.com',password,role:'USER'}])('rejects invalid input %j', async body => {
    const response = await request(createApp(db(), 'registration-test-only-secret-32-bytes')).post('/api/auth/register').send(body);
    expect(response.status).toBe(400);
    expect(response.body).toEqual({error: expect.any(String)});
  });
  it('rejects normalized duplicates', async () => {
    const app = createApp(db(), 'registration-test-only-secret-32-bytes');
    await request(app).post('/api/auth/register').send({email:'duplicate@example.com',password}).expect(201);
    await request(app).post('/api/auth/register').send({email:' DUPLICATE@example.com ',password}).expect(409);
  });
  it.each(['x'.repeat(12), 'x'.repeat(72), 'é'.repeat(36), '😀'.repeat(12)])('accepts boundary passwords', async value => {
    await request(createApp(db(), 'registration-test-only-secret-32-bytes')).post('/api/auth/register').send({email:'boundary@example.com',password:value}).expect(201);
  });
});
