import {expect,it,vi} from 'vitest';
import request from 'supertest';
import {createApp} from '../../src/app';
import {databaseFixture} from '../helpers/database';
import {bearer,eventInput,eventSecret} from '../helpers/events';
const db=databaseFixture();
it.each(['bad\ud800','bad\udfff'])('rejects malformed Unicode before database encoding changes the input',async name=>{
 await request(createApp(db(),eventSecret)).post('/api/events').set('Authorization',bearer()).send({...eventInput(),name}).expect(400);
});
it('preserves valid Unicode and SQL quote text as data',async()=>{
 const input={...eventInput(),name:"🎵 O'Connor; DROP TABLE events; --"};
 const result=await request(createApp(db(),eventSecret)).post('/api/events').set('Authorization',bearer()).send(input).expect(201);
 expect(result.body.name).toBe(input.name);
 expect((await db().query('SELECT name FROM events WHERE id=$1',[result.body.id])).rows[0].name).toBe(input.name);
});
it('sanitizes unexpected event persistence errors',async()=>{
 const query=vi.spyOn(db(),'query').mockRejectedValueOnce(new Error('SQL credentials private detail'));
 try{await request(createApp(db(),eventSecret)).get('/api/events').set('Authorization',bearer()).expect(500,{error:'Internal server error'});}finally{query.mockRestore();}
});
