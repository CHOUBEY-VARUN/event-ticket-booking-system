import type { RequestHandler } from 'express';
import type { tokenService } from './tokens';
import type { User } from './users';
declare global { namespace Express { interface Request { identity?: Pick<User,'id'|'role'> } } }
export function authenticate(_tokens: ReturnType<typeof tokenService>): RequestHandler { return (_req,res)=>{res.sendStatus(501);}; }
