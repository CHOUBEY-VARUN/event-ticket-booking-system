import type { Pool, PoolClient } from 'pg';
export type Database = Pool | PoolClient;
export type User = { id: string; email: string; role: 'USER' | 'ADMIN' };
export async function findUser(db: Database, email: string) {
  return (await db.query<User & {password_hash:string}>('SELECT id,email,role,password_hash FROM users WHERE email=$1',[email])).rows[0];
}
export async function insertUser(db: Database, email: string, hash: string): Promise<User | undefined> {
  return (await db.query<User>("INSERT INTO users (email,password_hash,role) VALUES ($1,$2,'USER') ON CONFLICT(email) DO NOTHING RETURNING id,email,role", [email,hash])).rows[0];
}
