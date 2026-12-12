import bcrypt from 'bcrypt';
import { hashPassword } from './password-policy';
import { AuthError } from './errors';
import { credentials } from './validation';
import { findUser, insertUser, type Database } from './users';
import { tokenService } from './tokens';
// Public dummy hash, cost 12: unknown accounts still perform a bcrypt comparison.
const dummyHash = '$2b$12$TduzQZgXqMgJuAKJwGpOSejx9/xhn04B7f.NQG3BELCB0VNVden2G';
export async function login(db: Database, body: unknown, tokens: ReturnType<typeof tokenService>) {
  const {email,password}=credentials(body,false);
  const row=await findUser(db,email);
  const matches=await bcrypt.compare(password,row?.password_hash ?? dummyHash);
  if (!row || !matches) throw new AuthError(401,'Invalid email or password');
  const user={id:row.id,email:row.email,role:row.role};
  return {token:tokens.sign(user),user};
}
export async function register(db: Database, body: unknown) {
  const {email,password} = credentials(body);
  const user = await insertUser(db, email, await hashPassword(password));
  if (!user) throw new AuthError(409, 'Account already exists');
  return user;
}
