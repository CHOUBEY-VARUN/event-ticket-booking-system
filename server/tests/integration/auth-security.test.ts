import {randomUUID} from 'node:crypto';
import {expect,it,vi} from 'vitest';
import request from 'supertest';
import {createApp} from '../../src/app';
import {createPool,assertDatabaseIdentity} from '../../src/db/pool';
import {localDatabaseUrl} from '../../src/db/config';
import {databaseFixture} from '../helpers/database';
const db=databaseFixture();
const secret='security-test-only-secret-32-bytes';
it('does not trust parser-like properties on unexpected application errors',async()=>{
  const query=vi.spyOn(db(),'query').mockRejectedValueOnce(Object.assign(new Error('private database detail'),{status:415,type:'charset.unsupported'}));
  try {
    await request(createApp(db(),secret)).post('/api/auth/login').send({email:'unexpected@example.com',password:'Failure-Fixture-Password!'}).expect(500,{error:'Internal server error'});
  } finally { query.mockRestore(); }
});
it('rejects malformed JSON without exposing body or parser details',async()=>{
  await request(createApp(db(),secret)).post('/api/auth/register').set('Content-Type','application/json').send('{"password":"sensitive",').expect(400,{error:'Invalid request body'});
});
it('rejects oversized request bodies consistently',async()=>{
  await request(createApp(db(),secret)).post('/api/auth/register').send({email:'a@b.com',password:'x'.repeat(17000)}).expect(400,{error:'Invalid request body'});
});
it('requires JWT configuration when database-backed routes are enabled',()=>{
  expect(()=>createApp(db())).toThrow('JWT_SECRET');
});
it.each([null,[],{email:'a@b.com'},{password:'Fixture-Password!'},{email:null,password:'Fixture-Password!'},{email:'a@b.com',password:null},{email:['a@b.com'],password:'Fixture-Password!'}])('rejects malformed registration fields %j',async body=>{
  await request(createApp(db(),secret)).post('/api/auth/register').set('Content-Type','application/json').send(JSON.stringify(body)).expect(400);
});
it('handles two concurrent registrations through the database constraint',async()=>{
  const pool=createPool(localDatabaseUrl('test'));
  const email=`race-${randomUUID()}@example.com`;
  try {
    const client=await pool.connect();try{await assertDatabaseIdentity(client,'test');}finally{client.release();}
    const app=createApp(pool,secret);
    const results=await Promise.all([email,email.toUpperCase()].map(value=>request(app).post('/api/auth/register').send({email:value,password:'Race-Fixture-Password!'})));
    expect(results.map(r=>r.status).sort()).toEqual([201,409]);
    expect((await pool.query('SELECT count(*)::int AS count FROM users WHERE email=$1',[email])).rows[0].count).toBe(1);
  }finally{try{await pool.query('DELETE FROM users WHERE email=$1',[email]);}finally{await pool.end();}}
});
it('sanitizes unexpected real database failures',async()=>{
  const pool=createPool(localDatabaseUrl('test'));await pool.end();
  await request(createApp(pool,secret)).post('/api/auth/register').send({email:'failure@example.com',password:'Failure-Fixture-Password!'}).expect(500,{error:'Internal server error'});
});
