import express, { type ErrorRequestHandler } from 'express';
import { type Database } from './auth/users';
import { register } from './auth/service';
import { AuthError } from './auth/errors';
export function createApp(db?: Database, _secret?: string) {
  const app = express();
  app.get('/api/health', (_req, res) => { res.json({status:'ok'}); });
  app.use(express.json({limit:'16kb'}));
  if (db) app.post('/api/auth/register', async (req,res) => { res.status(201).json(await register(db,req.body)); });
  const errors: ErrorRequestHandler = (error, _req, res, _next) => {
    res.status(error instanceof AuthError ? error.status : 500).json({error: error instanceof AuthError ? error.message : 'Internal server error'});
  };
  app.use(errors);
  return app;
}
export default createApp();
