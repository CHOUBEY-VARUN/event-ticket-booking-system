import { expect,it } from 'vitest';
import express from 'express';
import request from 'supertest';
import {authenticate} from '../../src/auth/middleware';
import {tokenService} from '../../src/auth/tokens';
const tokens=tokenService('middleware-test-only-secret-32-bytes');
const user={id:'6b20ff3a-99fb-4a4a-9011-ea879134df01',email:'a@example.com',role:'USER' as const};
function app(){ const app=express(); app.get('/protected',authenticate(tokens),(req,res)=>{res.json(req.identity);}); return app; }
it('attaches the verified identity',async()=>{ const result=await request(app()).get('/protected').set('Authorization',`Bearer ${tokens.sign(user)}`).expect(200); expect(result.body).toEqual({id:user.id,role:'USER'}); });
it.each(['','Basic abc','Bearer','Bearer a b','Bearer invalid'])('rejects missing/malformed authorization %j',async value=>{const result=await request(app()).get('/protected').set('Authorization',value).expect(401); expect(result.body).toEqual({error:'Authentication required'});});
