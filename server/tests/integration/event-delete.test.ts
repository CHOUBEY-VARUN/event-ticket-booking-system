import {expect,it} from 'vitest';
import request from 'supertest';
import {randomUUID} from 'node:crypto';
import {createApp} from '../../src/app';
import {databaseFixture} from '../helpers/database';
import {bearer,eventInput,eventSecret} from '../helpers/events';
import {createPool,assertDatabaseIdentity} from '../../src/db/pool';
import {localDatabaseUrl} from '../../src/db/config';
const db=databaseFixture();
it.each(['NONE','CONFIRMED','CANCELLED'])('enforces soft-deletion policy for %s bookings',async status=>{
 const app=createApp(db(),eventSecret),input=eventInput();
 const event=(await request(app).post('/api/events').set('Authorization',bearer()).send(input)).body;
 if(status!=='NONE'){
   const user=(await db().query("INSERT INTO users(email,password_hash) VALUES($1,'fixture') RETURNING id",[`${randomUUID()}@example.com`])).rows[0];
   await db().query('INSERT INTO bookings(user_id,event_id,quantity,unit_price_paise,status,cancelled_at) VALUES($1,$2,1,100,$3,$4)',[user.id,event.id,status,status==='CANCELLED'?new Date():null]);
 }
 const response=await request(app).delete(`/api/events/${event.id}`).set('Authorization',bearer()).expect(status==='CONFIRMED'?409:204);
 if(status!=='CONFIRMED'){
   expect(response.text).toBe('');
   expect((await db().query('SELECT deleted_at FROM events WHERE id=$1',[event.id])).rows[0].deleted_at).toBeInstanceOf(Date);
   await request(app).delete(`/api/events/${event.id}`).set('Authorization',bearer()).expect(404);
   await request(app).post('/api/events').set('Authorization',bearer()).send(input).expect(409);
 }else expect((await db().query('SELECT deleted_at FROM events WHERE id=$1',[event.id])).rows[0].deleted_at).toBeNull();
 expect((await db().query('SELECT count(*)::int AS n FROM bookings WHERE event_id=$1',[event.id])).rows[0].n).toBe(status==='NONE'?0:1);
 // The caller-owned transaction remains active and rollbackable.
 await db().query('SAVEPOINT still_active');
});
it('rejects missing/malformed identifiers and unauthorized deletion',async()=>{
 const app=createApp(db(),eventSecret);
 await request(app).delete('/api/events/bad').set('Authorization',bearer()).expect(400);
 await request(app).delete(`/api/events/${randomUUID()}`).set('Authorization',bearer()).expect(404);
 await request(app).delete(`/api/events/${randomUUID()}`).set('Authorization',bearer('USER')).expect(403);
 await request(app).delete(`/api/events/${randomUUID()}`).expect(401);
});
it('serializes concurrent deletions and releases owned pool connections',async()=>{
 const pool=createPool(localDatabaseUrl('test')),input=eventInput();
 try{
   const c=await pool.connect();try{await assertDatabaseIdentity(c,'test');}finally{c.release();}
   const app=createApp(pool,eventSecret);
   const event=(await request(app).post('/api/events').set('Authorization',bearer()).send(input)).body;
   const results=await Promise.all([1,2].map(()=>request(app).delete(`/api/events/${event.id}`).set('Authorization',bearer())));
   expect(results.map(r=>r.status).sort()).toEqual([204,404]);
   expect(pool.totalCount).toBe(pool.idleCount);
 }finally{try{await pool.query('DELETE FROM events WHERE event_code=$1',[input.eventCode]);}finally{await pool.end();}}
});
