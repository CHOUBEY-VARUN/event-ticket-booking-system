import {expect,it} from 'vitest';
import request from 'supertest';
import {createApp} from '../../src/app';
import {databaseFixture} from '../helpers/database';
import {bearer,eventInput,eventSecret} from '../helpers/events';
const db=databaseFixture();
it('applies individual filters and excludes past events',async()=>{
 const app=createApp(db(),eventSecret),input=eventInput();
 input.name=input.eventCode;input.venue=input.eventCode;input.category=input.eventCode;
 const created=(await request(app).post('/api/events').set('Authorization',bearer()).send(input)).body;
 for(const key of ['name','venue','category']){
   const result=await request(app).get('/api/events/search').query({[key]:input.eventCode.toLowerCase()}).set('Authorization',bearer()).expect(200);
   expect(result.body.map((r:{id:string})=>r.id)).toEqual([created.id]);
 }
 for(const query of [{from:input.startsAt},{to:input.startsAt},{minPricePaise:input.ticketPricePaise},{maxPricePaise:input.ticketPricePaise}]){
   const result=await request(app).get('/api/events/search').query({...query,name:input.name}).set('Authorization',bearer()).expect(200);
   expect(result.body.map((r:{id:string})=>r.id)).toEqual([created.id]);
 }
 await db().query("UPDATE events SET starts_at=statement_timestamp()-interval '1 second' WHERE id=$1",[created.id]);
 await request(app).get('/api/events/search').query({name:input.name}).set('Authorization',bearer()).expect(200,[]);
});
it('combines inclusive filters and treats wildcard characters literally',async()=>{
  const app=createApp(db(),eventSecret),input={...eventInput(),name:'Unique %_\\ Concert',venue:'Test Venue',category:'Experimental',ticketPricePaise:'9007199254740993'};
  const event=await request(app).post('/api/events').set('Authorization',bearer()).send(input).expect(201);
  for(const query of [{name:'%_\\'},{name:'unique %_\\',venue:'test venue',category:'EXPERIMENT',from:input.startsAt,to:input.startsAt,minPricePaise:input.ticketPricePaise,maxPricePaise:input.ticketPricePaise}]){
    const result=await request(app).get('/api/events/search').query(query).set('Authorization',bearer('USER')).expect(200);
    expect(result.body.map((r:{id:string})=>r.id)).toEqual([event.body.id]);
  }
  for(const query of [{name:"' OR 1=1 --"},{name:'no-match-unique-fixture'},{name:input.name,maxPricePaise:'1'}]){
    await request(app).get('/api/events/search').query(query).set('Authorization',bearer()).expect(200,[]);
  }
  await db().query('UPDATE events SET deleted_at=NOW() WHERE id=$1',[event.body.id]);
  await request(app).get('/api/events/search').query({name:input.name}).set('Authorization',bearer()).expect(200,[]);
});
it.each(['name=a&name=b','category[]=a','from=2025-02-29T00:00:00Z','from=2026-01-02T00:00:00Z&to=2026-01-01T00:00:00Z','minPricePaise=5&maxPricePaise=4','minPricePaise=-1','maxPricePaise=9223372036854775808','name=','unknown=x'])('rejects invalid query %s',async query=>{
  await request(createApp(db(),eventSecret)).get(`/api/events/search?${query}`).set('Authorization',bearer()).expect(400);
});
