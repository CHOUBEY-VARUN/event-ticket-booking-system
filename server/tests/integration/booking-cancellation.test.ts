import {randomUUID} from 'node:crypto';
import {expect,it} from 'vitest';
import request from 'supertest';
import {createApp} from '../../src/app';
import {tokenService} from '../../src/auth/tokens';
import {databaseFixture} from '../helpers/database';
import {eventInput,eventSecret,bearer} from '../helpers/events';

const db=databaseFixture();
async function fixture(role: 'USER'|'ADMIN'='USER') {
  const client=db(),app=createApp(client,eventSecret);
  const user=(await client.query("INSERT INTO users(email,password_hash,role) VALUES($1,'fixture',$2) RETURNING id,email,role",[randomUUID()+'@example.com',role])).rows[0];
  const auth='Bearer '+tokenService(eventSecret).sign(user);
  const event=(await request(app).post('/api/events').set('Authorization',bearer()).send(eventInput()).expect(201)).body;
  const booking=(await request(app).post('/api/events/'+event.id+'/book').set('Authorization',auth).send({quantity:3,quotedUnitPricePaise:event.ticketPricePaise}).expect(201)).body;
  return {app,user,event,booking,auth};
}
it('requires authentication for history and cancellation',async()=>{
  const {app,booking}=await fixture();
  await request(app).get('/api/bookings/me').expect(401);
  await request(app).post('/api/bookings/'+booking.id+'/cancel').expect(401);
});
it('returns owned history with event details, including cancelled bookings',async()=>{
  const {app,event,booking,auth}=await fixture();
  const other=(await db().query("INSERT INTO users(email,password_hash) VALUES($1,'fixture') RETURNING id,email,role",[randomUUID()+'@example.com'])).rows[0];
  const otherAuth='Bearer '+tokenService(eventSecret).sign(other);
  expect((await request(app).get('/api/bookings/me').set('Authorization',otherAuth).expect(200)).body).toEqual([]);
  const initial=(await request(app).get('/api/bookings/me').set('Authorization',auth).expect(200)).body;
  expect(initial).toEqual([{...booking,event:expect.objectContaining({id:event.id,name:event.name,venue:event.venue,startsAt:event.startsAt})}]);
  const cancelled=(await request(app).post('/api/bookings/'+booking.id+'/cancel').set('Authorization',auth).expect(200)).body;
  expect(cancelled).toMatchObject({id:booking.id,status:'CANCELLED',quantity:3,cancelledAt:expect.any(String)});
  expect((await request(app).get('/api/bookings/me').set('Authorization',auth).expect(200)).body[0]).toMatchObject({id:booking.id,status:'CANCELLED'});
  expect((await db().query('SELECT available_seats FROM events WHERE id=$1',[event.id])).rows[0].available_seats).toBe(10);
  const othersBooking=(await request(app).post('/api/events/'+event.id+'/book').set('Authorization',otherAuth).send({quantity:1,quotedUnitPricePaise:event.ticketPricePaise}).expect(201)).body;
  expect((await request(app).get('/api/bookings/me').set('Authorization',otherAuth).expect(200)).body.map((item:{id:string})=>item.id)).toEqual([othersBooking.id]);
  expect((await request(app).get('/api/bookings/me').set('Authorization',auth).expect(200)).body.map((item:{id:string})=>item.id)).toEqual([booking.id]);
});
it('rejects invalid, absent, foreign, repeated and late cancellations without restoring seats',async()=>{
  const {app,event,booking,auth}=await fixture();
  const other=(await db().query("INSERT INTO users(email,password_hash,role) VALUES($1,'fixture','ADMIN') RETURNING id,email,role",[randomUUID()+'@example.com'])).rows[0];
  const otherAuth='Bearer '+tokenService(eventSecret).sign(other);
  await request(app).post('/api/bookings/invalid/cancel').set('Authorization',auth).expect(400);
  await request(app).post('/api/bookings/'+randomUUID()+'/cancel').set('Authorization',auth).expect(404);
  await request(app).post('/api/bookings/'+booking.id+'/cancel').set('Authorization',otherAuth).expect(404);
  const admin=(await db().query("INSERT INTO users(email,password_hash,role) VALUES($1,'fixture','ADMIN') RETURNING id,email,role",[randomUUID()+'@example.com'])).rows[0];
  await request(app).post('/api/bookings/'+booking.id+'/cancel').set('Authorization','Bearer '+tokenService(eventSecret).sign(admin)).expect(404);
  expect((await db().query('SELECT available_seats FROM events WHERE id=$1',[event.id])).rows[0].available_seats).toBe(7);
  await request(app).post('/api/bookings/'+booking.id+'/cancel').set('Authorization',auth).expect(200);
  await request(app).post('/api/bookings/'+booking.id+'/cancel').set('Authorization',auth).expect(409);
  expect((await db().query('SELECT available_seats FROM events WHERE id=$1',[event.id])).rows[0].available_seats).toBe(10);
  const later=(await request(app).post('/api/events/'+event.id+'/book').set('Authorization',auth).send({quantity:2,quotedUnitPricePaise:event.ticketPricePaise}).expect(201)).body;
  await db().query('UPDATE events SET starts_at=clock_timestamp() WHERE id=$1',[event.id]);
  await request(app).post('/api/bookings/'+later.id+'/cancel').set('Authorization',otherAuth).expect(404);
  await request(app).post('/api/bookings/'+later.id+'/cancel').set('Authorization',auth).expect(409);
  expect((await db().query('SELECT available_seats FROM events WHERE id=$1',[event.id])).rows[0].available_seats).toBe(8);
});
it('orders a user history deterministically and includes mixed statuses',async()=>{
  const {app,event,auth,user}=await fixture();
  const second=(await request(app).post('/api/events/'+event.id+'/book').set('Authorization',auth).send({quantity:1,quotedUnitPricePaise:event.ticketPricePaise}).expect(201)).body;
  const third=(await request(app).post('/api/events/'+event.id+'/book').set('Authorization',auth).send({quantity:1,quotedUnitPricePaise:event.ticketPricePaise}).expect(201)).body;
  const same='2040-01-01T00:00:00Z';
  await db().query('UPDATE bookings SET booked_at=$1 WHERE id IN ($2,$3)',[same,second.id,third.id]);
  await db().query('UPDATE bookings SET booked_at=$1 WHERE id=$2',["2039-01-01T00:00:00Z",(await db().query('SELECT id FROM bookings WHERE user_id=$1 AND id NOT IN ($2,$3)',[user.id,second.id,third.id])).rows[0].id]);
  await request(app).post('/api/bookings/'+second.id+'/cancel').set('Authorization',auth).expect(200);
  const history=(await request(app).get('/api/bookings/me').set('Authorization',auth).expect(200)).body;
  const tied=[second.id,third.id].sort((a,b)=>b.localeCompare(a));
  expect(history.map((item:{id:string})=>item.id)).toEqual([...tied,history[2].id]);
  expect(history.map((item:{status:string})=>item.status)).toEqual(expect.arrayContaining(['CONFIRMED','CANCELLED']));
  const other=(await db().query("INSERT INTO users(email,password_hash) VALUES($1,'fixture') RETURNING id,email,role",[randomUUID()+'@example.com'])).rows[0];
  expect((await request(app).get('/api/bookings/me').set('Authorization','Bearer '+tokenService(eventSecret).sign(other)).expect(200)).body).toEqual([]);
});
