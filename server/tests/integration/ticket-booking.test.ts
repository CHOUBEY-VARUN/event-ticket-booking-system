import {randomUUID} from 'node:crypto';
import {expect,it} from 'vitest';
import request from 'supertest';
import {createApp} from '../../src/app';
import {tokenService} from '../../src/auth/tokens';
import {databaseFixture} from '../helpers/database';
import {eventInput,eventSecret,bearer} from '../helpers/events';

const db=databaseFixture();
async function fixture(role: 'USER'|'ADMIN'='USER') {
  const client=db();
  const app=createApp(client,eventSecret);
  const email=randomUUID()+'@example.com';
  const user=(await client.query("INSERT INTO users(email,password_hash,role) VALUES ($1,'fixture',$2) RETURNING id,email,role",[email,role])).rows[0];
  const auth='Bearer '+tokenService(eventSecret).sign(user);
  const event=(await request(app).post('/api/events').set('Authorization',bearer()).send(eventInput()).expect(201)).body;
  const post=(action:string,body:object,id=event.id)=>request(app).post('/api/events/'+id+'/'+action).set('Authorization',auth).send(body);
  return {app,user,event,auth,post};
}
it.each(['ADMIN','USER'] as const)('persists a confirmed booking by a %s and deducts inventory',async role=>{
  const {post,user,event}=await fixture(role);
  const result=await post('book',{quantity:2,quotedUnitPricePaise:event.ticketPricePaise}).expect(201);
  expect(result.body).toEqual({id:expect.any(String),eventId:event.id,userId:user.id,quantity:2,unitPricePaise:event.ticketPricePaise,totalPricePaise:'18014398509481986',status:'CONFIRMED',bookedAt:expect.stringMatching(/Z$/),cancelledAt:null});
  expect((await db().query('SELECT available_seats FROM events WHERE id=$1',[event.id])).rows[0].available_seats).toBe(8);
  expect((await db().query('SELECT quantity FROM bookings WHERE id=$1',[result.body.id])).rows[0].quantity).toBe(2);
});
it('requires valid booking authentication',async()=>{
  const {app,event}=await fixture();
  for(const token of ['','Bearer invalid'])await request(app).post('/api/events/'+event.id+'/book').set('Authorization',token).send({quantity:1}).expect(401);
});
it('rejects malformed quantities, identifiers and client-owned booking details',async()=>{
  const {post,event}=await fixture();
  for(const body of [{},[],...[0,-1,1.2,'1',null,2147483648].map(quantity=>({quantity,quotedUnitPricePaise:event.ticketPricePaise})),
    ...['status','userId','eventId','unitPricePaise','totalPricePaise'].map(key=>({quantity:1,quotedUnitPricePaise:event.ticketPricePaise,[key]:'x'}))]){
    await post('book',body).expect(400);
  }
  await post('book',{quantity:1,quotedUnitPricePaise:event.ticketPricePaise},'invalid').expect(400);
});
it('rejects absent, deleted and started events',async()=>{
  const {post,event}=await fixture();
  await post('book',{quantity:1,quotedUnitPricePaise:event.ticketPricePaise},randomUUID()).expect(404);
  await db().query("UPDATE events SET starts_at=clock_timestamp() WHERE id=$1",[event.id]);
  await post('book',{quantity:1,quotedUnitPricePaise:event.ticketPricePaise}).expect(409);
  await db().query('UPDATE events SET deleted_at=clock_timestamp() WHERE id=$1',[event.id]);
  await post('book',{quantity:1,quotedUnitPricePaise:event.ticketPricePaise}).expect(404);
});
it('rejects excessive demand and allows multiple bookings up to the last seat',async()=>{
 const {post,event}=await fixture();
 await post('book',{quantity:11,quotedUnitPricePaise:event.ticketPricePaise}).expect(409);
 await post('book',{quantity:4,quotedUnitPricePaise:event.ticketPricePaise}).expect(201);
 await post('book',{quantity:6,quotedUnitPricePaise:event.ticketPricePaise}).expect(201);
 await post('book',{quantity:1,quotedUnitPricePaise:event.ticketPricePaise}).expect(409);
 expect((await db().query('SELECT quantity FROM bookings WHERE event_id=$1 ORDER BY quantity',[event.id])).rows).toEqual([{quantity:4},{quantity:6}]);
 expect((await db().query('SELECT available_seats FROM events WHERE id=$1',[event.id])).rows[0].available_seats).toBe(0);
});
it('snapshots exact prices including free tickets and rejects BIGINT overflow',async()=>{
 const {event,post}=await fixture();
 const original=await post('book',{quantity:2,quotedUnitPricePaise:event.ticketPricePaise}).expect(201);
 await db().query('UPDATE events SET ticket_price_paise=0 WHERE id=$1',[event.id]);
 expect((await post('book',{quantity:1,quotedUnitPricePaise:'0'}).expect(201)).body.totalPricePaise).toBe('0');
 await db().query('UPDATE events SET ticket_price_paise=9223372036854775807 WHERE id=$1',[event.id]);
 await post('book',{quantity:2,quotedUnitPricePaise:'9223372036854775807'}).expect(400);
 expect((await db().query('SELECT unit_price_paise,total_price_paise FROM bookings WHERE id=$1',[original.body.id])).rows[0]).toEqual({unit_price_paise:event.ticketPricePaise,total_price_paise:'18014398509481986'});
 expect((await db().query('SELECT available_seats FROM events WHERE id=$1',[event.id])).rows[0].available_seats).toBe(7);
});
it('rolls back the deduction when a signed identity no longer exists and keeps the outer transaction usable',async()=>{
 const {app,event,post}=await fixture();
 await request(app).post('/api/events/'+event.id+'/book').set('Authorization',bearer('USER')).send({quantity:3,quotedUnitPricePaise:event.ticketPricePaise}).expect(401);
 expect((await db().query('SELECT available_seats FROM events WHERE id=$1',[event.id])).rows[0].available_seats).toBe(10);
 expect((await db().query('SELECT id FROM bookings WHERE event_id=$1',[event.id])).rowCount).toBe(0);
 await post('book',{quantity:1,quotedUnitPricePaise:event.ticketPricePaise}).expect(201);
});
it('adds capacity and inventory equally while retaining bookings',async()=>{
 const {event,post}=await fixture('ADMIN');
 await post('book',{quantity:2,quotedUnitPricePaise:event.ticketPricePaise}).expect(201);
 expect((await post('add-seats',{quantity:5}).expect(200)).body).toEqual({...event,totalSeats:15,availableSeats:13});
 expect((await db().query('SELECT quantity FROM bookings WHERE event_id=$1',[event.id])).rows).toEqual([{quantity:2}]);
});
it('limits seat additions to authenticated administrators',async()=>{
 const {event,post,app}=await fixture();
 await post('add-seats',{quantity:1}).expect(403);
 await request(app).post('/api/events/'+event.id+'/add-seats').send({quantity:1}).expect(401);
});
it('rejects invalid capacity changes and unavailable events',async()=>{
 const {event,post}=await fixture('ADMIN');
 for(const quantity of [0,-1,null,'1',0.5,2147483648])await post('add-seats',{quantity}).expect(400);
 await post('add-seats',{quantity:1,availableSeats:12}).expect(400);
 await post('add-seats',{quantity:1},'invalid').expect(400);
 await post('add-seats',{quantity:1},randomUUID()).expect(404);
 await db().query('UPDATE events SET starts_at=clock_timestamp() WHERE id=$1',[event.id]);
 await post('add-seats',{quantity:1}).expect(409);
 await db().query('UPDATE events SET deleted_at=clock_timestamp() WHERE id=$1',[event.id]);
 await post('add-seats',{quantity:1}).expect(404);
});
it('rejects capacity overflow under the lock without changing either seat count',async()=>{
 const {event,post}=await fixture('ADMIN');
 await post('add-seats',{quantity:2147483637}).expect(200);
 await post('book',{quantity:1,quotedUnitPricePaise:event.ticketPricePaise}).expect(201);
 await post('add-seats',{quantity:1}).expect(400);
 expect((await db().query('SELECT total_seats,available_seats FROM events WHERE id=$1',[event.id])).rows[0]).toEqual({total_seats:2147483647,available_seats:2147483646});
});

it.each(['149900','249900'])('rejects stale quote after a change to %s paise without inventory or booking writes',async actual=>{
 const {event,post}=await fixture();
 await db().query('UPDATE events SET ticket_price_paise=$2 WHERE id=$1',[event.id,actual]);
 const stale={quantity:2,quotedUnitPricePaise:'199900'};
 await post('book',stale).expect(409,{error:'Ticket price changed. Review the updated price and confirm again.'});
 expect((await db().query('SELECT available_seats FROM events WHERE id=$1',[event.id])).rows[0].available_seats).toBe(10);
 expect((await db().query('SELECT id FROM bookings WHERE event_id=$1',[event.id])).rowCount).toBe(0);
 await post('book',{...stale,quotedUnitPricePaise:actual}).expect(201);
});
it('requires an exact paise quote and rejects unsafe or malformed values',async()=>{
 const {event,post}=await fixture();
 await post('book',{quantity:1}).expect(400);
 for(const quotedUnitPricePaise of [null,1,'-1','1.5','1e3',' 1','9223372036854775808',{},[]]){
   await post('book',{quantity:1,quotedUnitPricePaise}).expect(400);
 }
 await post('book',{quantity:1,quotedUnitPricePaise:event.ticketPricePaise}).expect(201);
});
