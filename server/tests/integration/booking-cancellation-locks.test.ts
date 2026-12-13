import {randomUUID} from 'node:crypto';
import {expect,it,vi} from 'vitest';
import request from 'supertest';
import {createApp} from '../../src/app';
import {cancel} from '../../src/bookings/service';
import {createPool,assertDatabaseIdentity} from '../../src/db/pool';
import {localDatabaseUrl} from '../../src/db/config';
import {tokenService} from '../../src/auth/tokens';
import {eventInput,eventSecret} from '../helpers/events';

async function scenario(kind:'double'|'purchase'|'start') {
  const pool=createPool(localDatabaseUrl('test'));
  const holder=await pool.connect();
  const input=eventInput(),email=randomUUID()+'@example.com';
  let pending:Promise<request.Response>|undefined;
  try {
    await assertDatabaseIdentity(holder,'test');
    const app=createApp(pool,eventSecret);
    const user=(await pool.query("INSERT INTO users(email,password_hash) VALUES($1,'fixture') RETURNING id,email,role",[email])).rows[0];
    const auth='Bearer '+tokenService(eventSecret).sign(user);
    const created=(await pool.query(`INSERT INTO events(event_code,name,venue,category,starts_at,ticket_price_paise,total_seats,available_seats)
      VALUES($1,'Concert','Hall','Music',$2,100,10,10) RETURNING id`,[input.eventCode,input.startsAt])).rows[0];
    const first=(await request(app).post('/api/events/'+created.id+'/book').set('Authorization',auth).send({quantity:3,quotedUnitPricePaise:'100'}).expect(201)).body;
    await holder.query('BEGIN');
    const pid=(await holder.query('SELECT pg_backend_pid() AS pid')).rows[0].pid;
    if(kind==='double')await request(createApp(holder,eventSecret)).post('/api/bookings/'+first.id+'/cancel').set('Authorization',auth).expect(200);
    else if(kind==='purchase')await request(createApp(holder,eventSecret)).post('/api/events/'+created.id+'/book').set('Authorization',auth).send({quantity:2,quotedUnitPricePaise:'100'}).expect(201);
    else await holder.query("UPDATE events SET starts_at=clock_timestamp()+interval '1 second' WHERE id=$1",[created.id]);
    pending=request(app).post('/api/bookings/'+first.id+'/cancel').set('Authorization',auth).then(r=>r);
    await vi.waitFor(async()=>{
      expect((await pool.query('SELECT 1 FROM pg_stat_activity WHERE $1=ANY(pg_blocking_pids(pid))',[pid])).rowCount).toBeGreaterThan(0);
    },{timeout:3500,interval:20});
    if(kind==='start')await holder.query('SELECT pg_sleep(GREATEST(0,extract(epoch FROM starts_at-clock_timestamp()))) FROM events WHERE id=$1',[created.id]);
    await holder.query('COMMIT');
    const response=await pending;
    expect(response.status).toBe(kind==='purchase'?200:409);
    const state=(await pool.query('SELECT available_seats,total_seats FROM events WHERE id=$1',[created.id])).rows[0];
    expect(state.available_seats).toBe(kind==='start'?7:kind==='purchase'?8:10);
    expect(state.total_seats).toBe(10);
    expect((await pool.query('SELECT status FROM bookings WHERE id=$1',[first.id])).rows[0].status).toBe(kind==='start'?'CONFIRMED':'CANCELLED');
  }finally{
    await holder.query('ROLLBACK');holder.release();
    if(pending)await pending;
    await pool.query('DELETE FROM bookings WHERE user_id IN (SELECT id FROM users WHERE email=$1)',[email]);
    await pool.query('DELETE FROM users WHERE email=$1',[email]);
    await pool.query('DELETE FROM events WHERE event_code=$1',[input.eventCode]);
    await pool.end();
  }
}
it('restores inventory once under simultaneous cancellation',()=>scenario('double'));
it('serializes two cancellation requests for the same booking',async()=>{
  const pool=createPool(localDatabaseUrl('test')),secondPool=createPool(localDatabaseUrl('test')),holder=await pool.connect(),email=randomUUID()+'@example.com',code=('EV-'+randomUUID()).toUpperCase();
  let requests: Promise<unknown>[]=[];
  try {
    await assertDatabaseIdentity(holder,'test');
    const user=(await pool.query("INSERT INTO users(email,password_hash) VALUES($1,'fixture') RETURNING id,email,role",[email])).rows[0];
    const event=(await pool.query(`INSERT INTO events(event_code,name,venue,category,starts_at,ticket_price_paise,total_seats,available_seats)
      VALUES($1,'Concert','Hall','Music',clock_timestamp()+interval '1 day',100,10,7) RETURNING id`,[code])).rows[0];
    const booking=(await pool.query('INSERT INTO bookings(user_id,event_id,quantity,unit_price_paise) VALUES($1,$2,3,100) RETURNING id',[user.id,event.id])).rows[0];
    await holder.query('BEGIN');
    const pid=(await holder.query('SELECT pg_backend_pid() AS pid')).rows[0].pid;
    await holder.query('SELECT id FROM events WHERE id=$1 FOR UPDATE',[event.id]);
    requests=[cancel(pool,booking.id,user.id).then(value=>({ok:true,value}),reason=>({ok:false,reason})),
      cancel(secondPool,booking.id,user.id).then(value=>({ok:true,value}),reason=>({ok:false,reason}))];
    await vi.waitFor(async()=>{
      const blocked=await pool.query("SELECT count(*)::int AS count FROM pg_stat_activity WHERE pid<>$1 AND wait_event_type='Lock' AND query ILIKE '%FOR UPDATE%'",[pid]);
      expect(blocked.rows[0].count).toBeGreaterThanOrEqual(2);
    },{timeout:3500,interval:20});
    await holder.query('COMMIT');
    const responses=await Promise.all(requests) as Array<{ok:boolean;reason?:{status:number}}>;
    expect(responses.filter(result=>result.ok)).toHaveLength(1);
    expect(responses.filter(result=>!result.ok && result.reason?.status===409)).toHaveLength(1);
    expect((await pool.query('SELECT status FROM bookings WHERE id=$1',[booking.id])).rows[0].status).toBe('CANCELLED');
    expect((await pool.query('SELECT available_seats FROM events WHERE id=$1',[event.id])).rows[0].available_seats).toBe(10);
  } finally {
    try { await holder.query('ROLLBACK'); } catch {}
    holder.release();
    await Promise.allSettled(requests);
    await pool.query('DELETE FROM bookings WHERE user_id IN (SELECT id FROM users WHERE email=$1)',[email]);
    await pool.query('DELETE FROM users WHERE email=$1',[email]);
    await pool.query('DELETE FROM events WHERE event_code=$1',[code]);
    await pool.end();
    await secondPool.end();
  }
});
it('serializes purchase and cancellation on one event',()=>scenario('purchase'));
it('rejects cancellation if start passes during lock wait',()=>scenario('start'));
it('rolls back a status update when inventory restoration fails',async()=>{
  const pool=createPool(localDatabaseUrl('test'));
  const client=await pool.connect(),email=randomUUID()+'@example.com',code=('EV-'+randomUUID()).toUpperCase();
  try {
    await assertDatabaseIdentity(client,'test');
    await client.query('BEGIN');
    const user=(await client.query("INSERT INTO users(email,password_hash) VALUES($1,'fixture') RETURNING id",[email])).rows[0];
    const event=(await client.query(`INSERT INTO events(event_code,name,venue,category,starts_at,ticket_price_paise,total_seats,available_seats)
      VALUES($1,'Concert','Hall','Music',clock_timestamp()+interval '1 day',100,10,7) RETURNING id`,[code])).rows[0];
    const booking=(await client.query('INSERT INTO bookings(user_id,event_id,quantity,unit_price_paise) VALUES($1,$2,3,100) RETURNING id',[user.id,event.id])).rows[0];
    const intercepted=new Proxy(client,{get(target,key,receiver){
      if(key==='query')return (...args: Parameters<typeof client.query>)=>{
        if(typeof args[0]==='string'&&args[0].startsWith('UPDATE events SET available_seats'))throw new Error('injected restoration failure');
        return target.query(...args);
      };
      return Reflect.get(target,key,receiver);
    }});
    await expect(cancel(intercepted,booking.id,user.id)).rejects.toThrow('injected restoration failure');
    expect((await client.query('SELECT status,cancelled_at FROM bookings WHERE id=$1',[booking.id])).rows[0]).toEqual({status:'CONFIRMED',cancelled_at:null});
    expect((await client.query('SELECT available_seats FROM events WHERE id=$1',[event.id])).rows[0].available_seats).toBe(7);
  }finally{await client.query('ROLLBACK');client.release();await pool.end();}
});
