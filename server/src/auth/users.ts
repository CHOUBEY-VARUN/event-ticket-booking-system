import type { Pool, PoolClient } from 'pg';
export type Database = Pool | PoolClient;
export type User = { id: string; email: string; role: 'USER' | 'ADMIN' };
export async function insertUser(db: Database, email: string, hash: string): Promise<User | undefined> {
  return (await db.query<User>("INSERT INTO users (email,password_hash,role) VALUES ($1,$2,'USER') ON CONFLICT(email) DO NOTHING RETURNING id,email,role", [email,hash])).rows[0];
}
