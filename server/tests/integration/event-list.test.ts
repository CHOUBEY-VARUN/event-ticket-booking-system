import {expect,it} from 'vitest';
import request from 'supertest';
import {createApp} from '../../src/app';
import {databaseFixture} from '../helpers/database';
import {bearer,eventInput,eventSecret} from '../helpers/events';
const db=databaseFixture();
it('lists strictly upcoming nondeleted events including sold-out, ordered by time and id',async()=>{
  const app=createApp(db(),eventSecret), ids:string[]=[];
  for(const offset of [-86400000,86400000,86400000,172800000]){
    const input={...eventInput(),startsAt:new Date(Date.now()+offset).toISOString(),totalSeats:0};
    const result=await request(app).post('/api/events').set('Authorization',bearer()).send(input).expect(201);ids.push(result.body.id);
  }
  await db().query('UPDATE events SET deleted_at=NOW() WHERE id=$1',[ids[3]]);
  await db().query('UPDATE events SET starts_at=(SELECT starts_at FROM events WHERE id=$1) WHERE id=$2',[ids[1],ids[2]]);
  const response=await request(app).get('/api/events').set('Authorization',bearer('USER')).expect(200);
  const own=response.body.filter((row:{id:string})=>ids.includes(row.id));
  expect(own.map((row:{id:string})=>row.id)).toEqual([ids[1],ids[2]].sort());
  expect(own.every((row:{availableSeats:number})=>row.availableSeats===0)).toBe(true);
  expect(response.body.every((row:{startsAt:string})=>Date.parse(row.startsAt)>Date.now())).toBe(true);
});
it('requires authentication for listing',async()=>{await request(createApp(db(),eventSecret)).get('/api/events').expect(401);});
