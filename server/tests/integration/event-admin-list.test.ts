import {expect,it} from 'vitest';
import request from 'supertest';
import {createApp} from '../../src/app';
import {databaseFixture} from '../helpers/database';
import {bearer,eventInput,eventSecret} from '../helpers/events';

const db=databaseFixture();

it('requires administrator authorization to list managed events',async()=>{
  const app=createApp(db(),eventSecret);
  await request(app).get('/api/events/admin').expect(401);
  await request(app).get('/api/events/admin').set('Authorization',bearer('USER')).expect(403);
});

it('lists past and upcoming events in date order and excludes deleted events',async()=>{
  const app=createApp(db(),eventSecret);
  const ids:string[]=[];
  for(const offset of [-86400000,86400000,172800000]){
    const response=await request(app).post('/api/events').set('Authorization',bearer())
      .send({...eventInput(),startsAt:new Date(Date.now()+offset).toISOString()}).expect(201);
    ids.push(response.body.id);
  }
  await request(app).delete(`/api/events/${ids[2]}`).set('Authorization',bearer()).expect(204);
  const managed=await request(app).get('/api/events/admin').set('Authorization',bearer()).expect(200);
  const discovery=await request(app).get('/api/events').set('Authorization',bearer()).expect(200);
  const fixtureIds=(rows:{id:string}[])=>rows.map(({id})=>id).filter(id=>ids.includes(id));
  expect(fixtureIds(managed.body)).toEqual(ids.slice(0,2));
  expect(fixtureIds(discovery.body)).toEqual([ids[1]]);
});
