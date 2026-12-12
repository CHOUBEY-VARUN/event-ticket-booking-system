import { normalizeEmail, validEmail, validPassword, hashPassword } from '../auth/password-policy';
import type { Pool, PoolClient } from 'pg';

export type Administrator = { id: string; email: string; role: 'ADMIN' };
export class ProvisioningError extends Error {}

export async function provisionAdministrator(
  db: Pool | PoolClient,
  email: string,
  password: string,
): Promise<Administrator> {
  const normalized = normalizeEmail(email);
  if (!validEmail(normalized)) {
    throw new ProvisioningError('Provide a valid email address');
  }
  if (!validPassword(password)) {
    throw new ProvisioningError('Password must have at least 12 characters, at most 72 UTF-8 bytes and no NUL characters');
  }
  const hash = await hashPassword(password);
  const { rows } = await db.query<Administrator>(
    `INSERT INTO users (email,password_hash,role) VALUES ($1,$2,'ADMIN')
     ON CONFLICT (email) DO NOTHING RETURNING id,email,role`,
    [normalized, hash],
  );
  const administrator = rows[0];
  if (!administrator) {
    throw new ProvisioningError('An account with this email already exists; no account was changed');
  }
  return administrator;
}
