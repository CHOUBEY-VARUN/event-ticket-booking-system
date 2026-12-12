import {randomUUID} from 'node:crypto';
import {expect,it,vi} from 'vitest';
import request from 'supertest';
import {createApp} from '../../src/app';
import {createPool,assertDatabaseIdentity} from '../../src/db/pool';
import {localDatabaseUrl} from '../../src/db/config';
import {eventTransaction} from '../../src/events/transaction';
import {bearer,eventInput,eventSecret} from '../helpers/events';
it('waits for the event lock and sees a confirmed booking committed by its holder',async()=>{
 const pool=createPool(localDatabaseUrl('test')),input=eventInput(),email=`lock-${randomUUID()}@example.com`;
 const holder=await pool.connect();let pending:Promise<request.Response>|undefined;
 try{
  await assertDatabaseIdentity(holder,'test');
  const app=createApp(pool,eventSecret);
  const event=(await request(app).post('/api/events').set('Authorization',bearer()).send(input)).body;
  const user=(await pool.query("INSERT INTO users(email,password_hash) VALUES($1,'fixture') RETURNING id",[email])).rows[0];
  await holder.query('BEGIN');
  const pid=(await holder.query('SELECT pg_backend_pid() AS pid')).rows[0].pid;
  await holder.query('SELECT id FROM events WHERE id=$1 FOR UPDATE',[event.id]);
  pending=request(app).delete(`/api/events/${event.id}`).set('Authorization',bearer()).then(response=>response);
  await vi.waitFor(async()=>{
    const waiting=await pool.query('SELECT count(*)::int AS n FROM pg_stat_activity WHERE $1=ANY(pg_blocking_pids(pid))',[pid]);
    expect(waiting.rows[0].n).toBeGreaterThan(0);
  },{timeout:4000,interval:25});
  await holder.query('INSERT INTO bookings(user_id,event_id,quantity,unit_price_paise) VALUES($1,$2,1,100)',[user.id,event.id]);
  await holder.query('COMMIT');
  expect((await pending).status).toBe(409);
  expect((await pool.query('SELECT deleted_at FROM events WHERE id=$1',[event.id])).rows[0].deleted_at).toBeNull();
 }finally{
  await holder.query('ROLLBACK');holder.release();if(pending)await pending;
  try{await pool.query('DELETE FROM bookings WHERE user_id IN (SELECT id FROM users WHERE email=$1)',[email]);await pool.query('DELETE FROM users WHERE email=$1',[email]);await pool.query('DELETE FROM events WHERE event_code=$1',[input.eventCode]);}finally{await pool.end();}
 }
});
it('rolls back an owned transaction and releases its connection on a real SQL error',async()=>{
 const pool=createPool(localDatabaseUrl('test')),email=`rollback-${randomUUID()}@example.com`;
 try{
  await expect(eventTransaction(pool,async client=>{
   await assertDatabaseIdentity(client,'test');
   await client.query("INSERT INTO users(email,password_hash) VALUES($1,'fixture')",[email]);
   await client.query('SELECT 1/0');
  })).rejects.toMatchObject({code:'22012'});
  expect((await pool.query('SELECT count(*)::int AS n FROM users WHERE email=$1',[email])).rows[0].n).toBe(0);
  expect(pool.totalCount).toBe(pool.idleCount);
 }finally{try{await pool.query('DELETE FROM users WHERE email=$1',[email]);}finally{await pool.end();}}
});
