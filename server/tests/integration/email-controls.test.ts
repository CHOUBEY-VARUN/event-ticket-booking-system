import { expect, it, vi } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcrypt';
import { createApp } from '../../src/app';
import { databaseFixture } from '../helpers/database';
const db = databaseFixture();
for (const route of ['register', 'login']) {
  it.each(['bad\0@example.com', 'bad\x01@example.com', 'bad\x7f@example.com', 'bad\x85@example.com', '\tuser@example.com'])(`${route} rejects control characters before hashing or SQL: %j`, async email => {
    const query = vi.spyOn(db(), 'query');
    const hash = vi.spyOn(bcrypt, 'hash');
    try {
      const response = await request(createApp(db(), 'control-test-only-secret-material-32')).post(`/api/auth/${route}`).send({email, password:'Control-Fixture-Password!'});
      expect(response.status).toBe(400);
      expect(response.body).toEqual({error:'Invalid credentials input'});
      expect(query).not.toHaveBeenCalled();
      expect(hash).not.toHaveBeenCalled();
    } finally { query.mockRestore(); hash.mockRestore(); }
  });
}
