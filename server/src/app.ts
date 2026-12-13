import express, { type ErrorRequestHandler } from 'express';
import cors from 'cors';
import { type Database } from './auth/users';
import { authenticationRoutes } from './auth/routes';
import { AuthError } from './auth/errors';
import { eventRoutes } from './events/routes';
import { bookingRoutes } from './bookings/routes';
export function createApp(db?: Database, secret?: string, corsOrigin?: string) {
  const app = express();
  if (corsOrigin) app.use(cors({ origin: corsOrigin, methods: ['GET', 'POST', 'PUT', 'DELETE'], allowedHeaders: ['Content-Type', 'Authorization'] }));
  app.get('/api/health', (_req, res) => { res.json({status:'ok'}); });
  const parseJson = express.json({limit:'16kb'});
  app.use((req, res, next) => {
    parseJson(req, res, (error: unknown) => {
      // Classify only errors originating from this parser, never arbitrary
      // status/type properties on errors thrown by application or database code.
      const type = error && typeof error === 'object' && 'type' in error ? error.type : undefined;
      if (type === 'charset.unsupported' || type === 'encoding.unsupported') {
        next(new AuthError(415, 'Unsupported request encoding'));
      } else if (typeof type === 'string' && ['entity.parse.failed', 'entity.too.large', 'request.aborted', 'request.size.invalid'].includes(type)) {
        next(new AuthError(400, 'Invalid request body'));
      } else {
        next(error);
      }
    });
  });
  if (db) app.use('/api/auth',authenticationRoutes(db,secret));
  if (db) app.use('/api/events',eventRoutes(db,secret));
  if (db) app.use('/api/bookings',bookingRoutes(db,secret));
  const errors: ErrorRequestHandler = (error, _req, res, _next) => {
    res.status(error instanceof AuthError ? error.status : 500).json({error: error instanceof AuthError ? error.message : 'Internal server error'});
  };
  app.use(errors);
  return app;
}
export default createApp();
