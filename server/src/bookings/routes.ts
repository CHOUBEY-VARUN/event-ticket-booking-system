import {Router} from 'express';
import type {Database} from '../auth/users';
import {authenticate} from '../auth/middleware';
import {tokenService} from '../auth/tokens';
import {cancel,history} from './service';

export function bookingRoutes(db: Database,secret?: string) {
  const router=Router();
  router.use(authenticate(tokenService(secret)));
  router.get('/me',async(req,res)=>{res.json(await history(db,req.identity!.id));});
  router.post('/:id/cancel',async(req,res)=>{res.json(await cancel(db,req.params.id,req.identity!.id));});
  return router;
}
