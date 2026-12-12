import { AuthError } from './errors';
import { normalizeEmail, validEmail, validPassword } from './password-policy';
export function credentials(body: unknown): { email: string; password: string } {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new AuthError(400, 'Invalid credentials input');
  const value = body as Record<string, unknown>;
  if ('role' in value || typeof value.email !== 'string' || typeof value.password !== 'string') throw new AuthError(400, 'Invalid credentials input');
  const email = normalizeEmail(value.email);
  const password = value.password;
  if (!validEmail(email) || !validPassword(password)) throw new AuthError(400, 'Invalid credentials input');
  return { email, password };
}
