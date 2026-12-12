import { expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app';
import { provisionAdministrator } from '../../src/admin/provision';
import { tokenService } from '../../src/auth/tokens';
import { databaseFixture } from '../helpers/database';
const db=databaseFixture();
const secret='login-test-only-secret-material-32-bytes';
const password='Fixture-Login-Password!';
it('treats a short incorrect password as invalid credentials rather than a registration-policy error',async()=>{
  const app=createApp(db(),secret);
  await request(app).post('/api/auth/register').send({email:'short-wrong@example.com',password}).expect(201);
  for (const email of ['short-wrong@example.com','short-unknown@example.com']) {
    await request(app).post('/api/auth/login').send({email,password:'wrong'}).expect(401,{error:'Invalid email or password'});
  }
});
it('logs in a registered USER with normalized email and safe details', async()=>{
  const app=createApp(db(),secret);
  const registered=await request(app).post('/api/auth/register').send({email:'login@example.com',password}).expect(201);
  const result=await request(app).post('/api/auth/login').send({email:' LOGIN@example.com ',password}).expect(200);
  expect(result.body).toEqual({token:expect.any(String),user:registered.body});
  expect(tokenService(secret).verify(result.body.token)).toEqual({id:registered.body.id,role:'USER'});
});
it('logs in an administrator created by the existing provisioning function',async()=>{
  const admin=await provisionAdministrator(db(),'admin-login@example.com',password);
  const result=await request(createApp(db(),secret)).post('/api/auth/login').send({email:admin.email,password}).expect(200);
  expect(result.body.user).toEqual(admin);
  expect(tokenService(secret).verify(result.body.token).role).toBe('ADMIN');
});
it('returns identical 401 errors for unknown accounts and incorrect passwords',async()=>{
  const app=createApp(db(),secret);
  await request(app).post('/api/auth/register').send({email:'wrong@example.com',password}).expect(201);
  const wrong=await request(app).post('/api/auth/login').send({email:'wrong@example.com',password:'Wrong-Password-123!'}).expect(401);
  const unknown=await request(app).post('/api/auth/login').send({email:'unknown@example.com',password}).expect(401);
  expect(wrong.body).toEqual({error:'Invalid email or password'});
  expect(unknown.body).toEqual(wrong.body);
});
