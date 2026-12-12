import { AuthError } from './errors';
export function credentials(body: unknown): { email: string; password: string } {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new AuthError(400, 'Invalid credentials input');
  const value = body as Record<string, unknown>;
  if ('role' in value || typeof value.email !== 'string' || typeof value.password !== 'string') throw new AuthError(400, 'Invalid credentials input');
  const email = value.email.trim().toLowerCase();
  const password = value.password;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || Array.from(password).length < 12 || Buffer.byteLength(password, 'utf8') > 72 || password.includes('\0')) throw new AuthError(400, 'Invalid credentials input');
  return { email, password };
}
