import {Router} from 'express';
import type {Database} from '../auth/users';
import {authenticate,requireAdministrator} from '../auth/middleware';
import {tokenService} from '../auth/tokens';
import {createEvent} from './service';
import {upcoming} from './persistence';
export function eventRoutes(db: Database, secret?: string) {
  const router=Router();
  router.use(authenticate(tokenService(secret)));
  router.get('/',async(_req,res)=>{res.json(await upcoming(db));});
  router.post('/',requireAdministrator,async(req,res)=>{res.status(201).json(await createEvent(db,req.body));});
  return router;
}
