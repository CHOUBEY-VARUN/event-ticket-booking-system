import type { Pool, PoolClient } from 'pg';

export type Administrator = { id: string; email: string; role: 'ADMIN' };

export async function provisionAdministrator(
  _db: Pool | PoolClient,
  _email: string,
  _password: string,
): Promise<Administrator> {
  throw new Error('Administrator provisioning is not implemented');
}

