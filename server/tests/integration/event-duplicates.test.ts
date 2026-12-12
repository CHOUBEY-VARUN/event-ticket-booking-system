import {expect,it} from 'vitest';
import request from 'supertest';
import {createApp} from '../../src/app';
import {databaseFixture} from '../helpers/database';
import {bearer,eventInput,eventSecret} from '../helpers/events';
import {createPool,assertDatabaseIdentity} from '../../src/db/pool';
import {localDatabaseUrl} from '../../src/db/config';
const db=databaseFixture();
it.each([false,true])('rejects duplicate normalized code including deleted=%s',async deleted=>{
  const input=eventInput(),app=createApp(db(),eventSecret);
  const created=await request(app).post('/api/events').set('Authorization',bearer()).send(input).expect(201);
  if(deleted)await db().query('UPDATE events SET deleted_at=NOW() WHERE id=$1',[created.body.id]);
  await request(app).post('/api/events').set('Authorization',bearer()).send({...input,eventCode:` ${input.eventCode.toLowerCase()} `}).expect(409,{error:'Event code already exists'});
});
it('arbitrates concurrent event creation through the unique constraint',async()=>{
  const pool=createPool(localDatabaseUrl('test')),input=eventInput();
  try{
    const client=await pool.connect();try{await assertDatabaseIdentity(client,'test');}finally{client.release();}
    const app=createApp(pool,eventSecret);
    const results=await Promise.all([1,2].map(()=>request(app).post('/api/events').set('Authorization',bearer()).send(input)));
    expect(results.map(r=>r.status).sort()).toEqual([201,409]);
    expect((await pool.query('SELECT count(*)::int AS n FROM events WHERE event_code=$1',[input.eventCode])).rows[0].n).toBe(1);
  }finally{try{await pool.query('DELETE FROM events WHERE event_code=$1',[input.eventCode]);}finally{await pool.end();}}
});
