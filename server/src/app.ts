import express, { type ErrorRequestHandler } from 'express';
import { type Database } from './auth/users';
import { login, register } from './auth/service';
import { tokenService } from './auth/tokens';
import { AuthError } from './auth/errors';
export function createApp(db?: Database, secret?: string) {
  const app = express();
  app.get('/api/health', (_req, res) => { res.json({status:'ok'}); });
  app.use(express.json({limit:'16kb'}));
  if (db) app.post('/api/auth/register', async (req,res) => { res.status(201).json(await register(db,req.body)); });
  if (db) {
    const tokens=tokenService(secret);
    app.post('/api/auth/login',async(req,res)=>{res.json(await login(db,req.body,tokens));});
  }
  const errors: ErrorRequestHandler = (error, _req, res, _next) => {
    if (['entity.parse.failed','entity.too.large'].includes(error?.type)) { res.status(400).json({error:'Invalid request body'}); return; }
    res.status(error instanceof AuthError ? error.status : 500).json({error: error instanceof AuthError ? error.message : 'Internal server error'});
  };
  app.use(errors);
  return app;
}
export default createApp();
