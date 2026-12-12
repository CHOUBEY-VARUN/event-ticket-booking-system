import type { RequestHandler } from 'express';
import type { tokenService } from './tokens';
import type { User } from './users';
declare global { namespace Express { interface Request { identity?: Pick<User,'id'|'role'> } } }
export const requireAdministrator: RequestHandler = (req,res,next)=>{
  if (!req.identity) { res.status(401).json({error:'Authentication required'}); return; }
  if (req.identity.role !== 'ADMIN') { res.status(403).json({error:'Administrator access required'}); return; }
  next();
};
export function authenticate(tokens: ReturnType<typeof tokenService>): RequestHandler {
  return (req,res,next)=>{
    const match=/^Bearer ([^\s]+)$/i.exec(req.get('Authorization') ?? '');
    try {
      if (!match?.[1]) throw new Error('Missing bearer');
      req.identity=tokens.verify(match[1]);
    } catch { res.status(401).json({error:'Authentication required'}); return; }
    next();
  };
}
