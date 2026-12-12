import { expect, it } from 'vitest';
import jwt from 'jsonwebtoken';
import { tokenService } from '../../src/auth/tokens';
const secret = 'issue3-test-only-secret-material-32-bytes';
const user = {id:'6b20ff3a-99fb-4a4a-9011-ea879134df01',email:'a@example.com',role:'USER' as const};
it('signs HS256 subject/role with exactly one hour expiry and safe claims', () => {
  const service = tokenService(secret);
  const token = service.sign(user);
  const decoded = jwt.decode(token, {complete:true})!;
  expect(decoded.header.alg).toBe('HS256');
  const claims = decoded.payload as jwt.JwtPayload;
  expect(claims.exp! - claims.iat!).toBe(3600);
  expect(Object.keys(claims).sort()).toEqual(['exp','iat','role','sub']);
  expect(service.verify(token)).toEqual({id:user.id,role:'USER'});
});
it.each([undefined,'','short','é'.repeat(15)])('rejects missing/short secret', value => { expect(() => tokenService(value)).toThrow(); });
it.each([
  {sub:'invalid',role:'USER',exp:2000000000},
  {sub:user.id,role:'ROOT',exp:2000000000},
  {sub:user.id,role:'USER'},
  {sub:user.id,role:'USER',exp:1},
])('rejects invalid claims %j', claims => { expect(() => tokenService(secret).verify(jwt.sign(claims,secret))).toThrow(); });
it('rejects malformed, incorrectly signed, tampered and unsupported tokens', () => {
  const service=tokenService(secret);
  const token=service.sign(user);
  for(const value of ['bad', token.slice(0,-8)+'tampered', jwt.sign({sub:user.id,role:'USER'},'another-secret',{expiresIn:3600}),jwt.sign({sub:user.id,role:'USER'},secret,{algorithm:'HS384',expiresIn:3600})]) expect(()=>service.verify(value)).toThrow();
});
