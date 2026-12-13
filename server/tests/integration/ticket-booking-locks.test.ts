import {randomUUID} from 'node:crypto';
import {expect,it,vi} from 'vitest';
import request from 'supertest';
import {createApp} from '../../src/app';
import {createPool,assertDatabaseIdentity} from '../../src/db/pool';
import {localDatabaseUrl} from '../../src/db/config';
import {tokenService} from '../../src/auth/tokens';
import {eventInput,eventSecret,bearer} from '../helpers/events';

async function race(first:string, second:string, quantity:number, expected:number, seats:number, bookings:number) {
  const pool=createPool(localDatabaseUrl('test'));
  const holder=await pool.connect();
  const input=eventInput();
  const email=randomUUID()+'@example.com';
  let pending:Promise<request.Response>|undefined;
  try {
    await assertDatabaseIdentity(holder,'test');
    const app=createApp(pool,eventSecret);
    const user=(await pool.query("INSERT INTO users(email,password_hash,role) VALUES($1,'fixture','ADMIN') RETURNING id,email,role",[email])).rows[0];
    const auth='Bearer '+tokenService(eventSecret).sign(user);
    const event=(await request(app).post('/api/events').set('Authorization',auth).send(input).expect(201)).body;
    const path='/api/events/'+event.id;
    await holder.query('BEGIN');
    const pid=(await holder.query('SELECT pg_backend_pid() AS pid')).rows[0].pid;
    const owner=request(createApp(holder,eventSecret));
    if(first==='delete') await owner.delete(path).set('Authorization',auth).expect(204);
    else if(first==='price'){
      const {totalSeats,...metadata}=input;
      await owner.put(path).set('Authorization',auth).send({...metadata,ticketPricePaise:'7'}).expect(200);
    }else if(first==='start'){
      await holder.query("UPDATE events SET starts_at=clock_timestamp()+interval '1 second' WHERE id=$1",[event.id]);
    }else await owner.post(path+'/'+first).set('Authorization',auth).send({quantity:6,...(first==='book'?{quotedUnitPricePaise:event.ticketPricePaise}:{})}).expect(first==='book'?201:200);
    pending=request(app).post(path+'/'+second).set('Authorization',auth).send({quantity,...(second==='book'?{quotedUnitPricePaise:event.ticketPricePaise}:{})}).then(r=>r);
    await vi.waitFor(async()=>{
      const result=await pool.query('SELECT 1 FROM pg_stat_activity WHERE $1=ANY(pg_blocking_pids(pid))',[pid]);
      expect(result.rowCount).toBeGreaterThan(0);
    },{timeout:3500,interval:20});
    if(first==='start')await holder.query('SELECT pg_sleep(GREATEST(0,extract(epoch FROM starts_at-clock_timestamp()))) FROM events WHERE id=$1',[event.id]);
    await holder.query('COMMIT');
    const response=await pending;
    expect(response.status).toBe(expected);
    if(first==='price')expect(response.body.error).toMatch(/Ticket price changed/);
    const state=(await pool.query('SELECT available_seats,total_seats FROM events WHERE id=$1',[event.id])).rows[0];
    expect(state.available_seats).toBe(seats);
    const rows=(await pool.query('SELECT quantity,unit_price_paise,total_price_paise FROM bookings WHERE event_id=$1',[event.id])).rows;
    expect(rows).toHaveLength(bookings);
    expect(rows.reduce((n,r)=>n+r.quantity,0)).toBe(state.total_seats-seats);
    for(const row of rows)expect(BigInt(row.total_price_paise)).toBe(BigInt(row.unit_price_paise)*BigInt(row.quantity));
    expect(pool.totalCount-pool.idleCount).toBe(1);
  }finally{
    await holder.query('ROLLBACK');holder.release();
    try{
      if(pending)await pending;
      await pool.query('DELETE FROM bookings WHERE user_id IN (SELECT id FROM users WHERE email=$1)',[email]);
      await pool.query('DELETE FROM users WHERE email=$1',[email]);
      await pool.query('DELETE FROM events WHERE event_code=$1',[input.eventCode]);
    }finally{await pool.end();}
  }
}
it('serializes purchases exceeding availability',()=>race('book','book',5,409,4,1));
it('serializes purchases fitting availability',()=>race('book','book',4,201,0,2));
it('sees deletion committed during lock wait',()=>race('delete','book',1,404,10,0));
it('rejects the old quote after a price change committed during lock wait',()=>race('price','book',2,409,10,0));
it('checks start time after the lock wait',()=>race('start','book',1,409,10,0));
it('serializes two seat additions',()=>race('add-seats','add-seats',4,200,20,0));
it('books from newly committed inventory',()=>race('add-seats','book',15,201,1,1));
