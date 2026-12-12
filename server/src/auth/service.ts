import bcrypt from 'bcrypt';
import { AuthError } from './errors';
import { credentials } from './validation';
import { insertUser, type Database } from './users';
export async function register(db: Database, body: unknown) {
  const {email,password} = credentials(body);
  const user = await insertUser(db, email, await bcrypt.hash(password,12));
  if (!user) throw new AuthError(409, 'Account already exists');
  return user;
}
