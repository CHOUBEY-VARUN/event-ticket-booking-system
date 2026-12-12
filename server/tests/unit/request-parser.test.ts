import { expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app';
it('returns sanitized 415 for unsupported JSON charset', async () => {
  const result = await request(createApp()).post('/api/auth/register').set('Content-Type','application/json; charset=iso-8859-1').send('{}');
  expect(result.status).toBe(415);
  expect(result.body).toEqual({error:'Unsupported request encoding'});
});
it('returns sanitized 415 for unsupported content encoding', async () => {
  const result = await request(createApp()).post('/api/auth/register').set('Content-Type','application/json').set('Content-Encoding','unknown').send('{}');
  expect(result.status).toBe(415);
  expect(result.body).toEqual({error:'Unsupported request encoding'});
});
