import {Router} from 'express';
import type {Database} from './users';
import {login,register} from './service';
import {tokenService} from './tokens';
export function authenticationRoutes(db: Database, secret?: string) {
  const tokens=tokenService(secret);
  const router=Router();
  router.post('/register',async(req,res)=>{res.status(201).json(await register(db,req.body));});
  router.post('/login',async(req,res)=>{res.json(await login(db,req.body,tokens));});
  return router;
}
