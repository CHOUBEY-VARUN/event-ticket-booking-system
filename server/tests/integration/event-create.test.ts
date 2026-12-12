import {expect,it} from 'vitest';
import request from 'supertest';
import {createApp} from '../../src/app';
import {databaseFixture} from '../helpers/database';
import {bearer,eventInput,eventSecret} from '../helpers/events';
const db=databaseFixture();
it('creates normalized events with exact money and initial inventory',async()=>{
  const input={...eventInput(),eventCode:' event-one ',startsAt:'2020-02-29T14:00:00+05:30'};
  const response=await request(createApp(db(),eventSecret)).post('/api/events').set('Authorization',bearer()).send(input).expect(201);
  expect(response.body).toEqual({...input,id:expect.any(String),eventCode:'EVENT-ONE',startsAt:'2020-02-29T08:30:00.000Z',availableSeats:10});
  expect((await db().query('SELECT ticket_price_paise FROM events WHERE id=$1',[response.body.id])).rows[0].ticket_price_paise).toBe(input.ticketPricePaise);
});
it.each([undefined,'USER'] as const)('requires ADMIN for creation: %s',async role=>{
  const req=request(createApp(db(),eventSecret)).post('/api/events');if(role)req.set('Authorization',bearer(role));
  await req.send(eventInput()).expect(role?403:401);
});
it.each([
  {},{name:' '},{venue:'bad\0venue'},{eventCode:'\tCODE'},{category:7},
  {startsAt:'2025-02-29T00:00:00Z'},{startsAt:'2026-04-31T00:00:00Z'},{startsAt:'2026-01-01T00:00:00'},
  {ticketPricePaise:12},{ticketPricePaise:'-1'},{ticketPricePaise:'9223372036854775808'},
  {totalSeats:1.5},{totalSeats:-1},{totalSeats:2147483648},{availableSeats:1},{deletedAt:null},
])('rejects invalid event fields %j',async patch=>{
  const input=Object.keys(patch).length?{...eventInput(),...patch}:{};
  await request(createApp(db(),eventSecret)).post('/api/events').set('Authorization',bearer()).send(input).expect(400);
});
