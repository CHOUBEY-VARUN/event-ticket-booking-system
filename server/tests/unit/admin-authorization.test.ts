import {expect,it} from 'vitest';
import express from 'express';
import request from 'supertest';
import {authenticate,requireAdministrator} from '../../src/auth/middleware';
import {tokenService} from '../../src/auth/tokens';
const tokens=tokenService('authorization-test-only-secret-32-bytes');
it.each(['USER','ADMIN'] as const)('authorizes %s appropriately',async role=>{
  const app=express(); app.get('/admin',authenticate(tokens),requireAdministrator,(_req,res)=>{res.json({allowed:true});});
  const token=tokens.sign({id:'6b20ff3a-99fb-4a4a-9011-ea879134df01',email:'a@example.com',role});
  const response=await request(app).get('/admin').set('Authorization',`Bearer ${token}`).expect(role==='ADMIN'?200:403);
  expect(response.body).toEqual(role==='ADMIN'?{allowed:true}:{error:'Administrator access required'});
});
it('rejects missing identity even when used alone',async()=>{
  const app=express();app.get('/admin',requireAdministrator);
  await request(app).get('/admin').expect(401,{error:'Authentication required'});
});
