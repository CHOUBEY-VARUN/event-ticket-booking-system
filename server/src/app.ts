import express, { type ErrorRequestHandler } from 'express';
import { type Database } from './auth/users';
import { authenticationRoutes } from './auth/routes';
import { AuthError } from './auth/errors';
export function createApp(db?: Database, secret?: string) {
  const app = express();
  app.get('/api/health', (_req, res) => { res.json({status:'ok'}); });
  app.use(express.json({limit:'16kb'}));
  if (db) app.use('/api/auth',authenticationRoutes(db,secret));
  const errors: ErrorRequestHandler = (error, _req, res, _next) => {
    if (['entity.parse.failed','entity.too.large'].includes(error?.type)) { res.status(400).json({error:'Invalid request body'}); return; }
    res.status(error instanceof AuthError ? error.status : 500).json({error: error instanceof AuthError ? error.message : 'Internal server error'});
  };
  app.use(errors);
  return app;
}
export default createApp();
