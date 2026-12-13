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
  const result=await post('book',{quantity:2}).expect(201);
  expect(result.body).toEqual({id:expect.any(String),eventId:event.id,userId:user.id,quantity:2,unitPricePaise:event.ticketPricePaise,totalPricePaise:'18014398509481986',status:'CONFIRMED',bookedAt:expect.stringMatching(/Z$/),cancelledAt:null});
  expect((await db().query('SELECT available_seats FROM events WHERE id=$1',[event.id])).rows[0].available_seats).toBe(8);
  expect((await db().query('SELECT quantity FROM bookings WHERE id=$1',[result.body.id])).rows[0].quantity).toBe(2);
});
it('requires valid booking authentication',async()=>{
  const {app,event}=await fixture();
  for(const token of ['','Bearer invalid'])await request(app).post('/api/events/'+event.id+'/book').set('Authorization',token).send({quantity:1}).expect(401);
});
