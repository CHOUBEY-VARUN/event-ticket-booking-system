import type { User } from './users';
import jwt from 'jsonwebtoken';
export function tokenService(secret?: string) {
  if (!secret || Buffer.byteLength(secret,'utf8') < 32) throw new Error('JWT_SECRET must contain at least 32 bytes');
  return {
    sign(user: User): string { return jwt.sign({role:user.role},secret,{algorithm:'HS256',subject:user.id,expiresIn:3600}); },
    verify(token: string): Pick<User, 'id' | 'role'> {
      const claims=jwt.verify(token,secret,{algorithms:['HS256']});
      if (typeof claims === 'string' || typeof claims.sub !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(claims.sub) || !['USER','ADMIN'].includes(claims.role) || !Number.isSafeInteger(claims.exp) || claims.exp! <= Date.now()/1000) throw new Error('Invalid token claims');
      return {id:claims.sub,role:claims.role};
    },
  };
}
