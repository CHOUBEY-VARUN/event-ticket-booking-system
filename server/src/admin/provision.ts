import bcrypt from 'bcrypt';
import type { Pool, PoolClient } from 'pg';

export type Administrator = { id: string; email: string; role: 'ADMIN' };
export class ProvisioningError extends Error {}

export async function provisionAdministrator(
  db: Pool | PoolClient,
  email: string,
  password: string,
): Promise<Administrator> {
  const normalized = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    throw new ProvisioningError('Provide a valid email address');
  }
  if (Array.from(password).length < 12 || Buffer.byteLength(password, 'utf8') > 72 || password.includes('\0')) {
    throw new ProvisioningError('Password must have at least 12 characters, at most 72 UTF-8 bytes and no NUL characters');
  }
  const hash = await bcrypt.hash(password, 12);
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

