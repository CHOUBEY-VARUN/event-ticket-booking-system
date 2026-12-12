import bcrypt from 'bcrypt';
export function normalizeEmail(email: string): string { return email.trim().toLowerCase(); }
export function validEmail(email: string): boolean { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email); }
export function validPassword(password: string): boolean {
  return Array.from(password).length >= 12 && Buffer.byteLength(password, 'utf8') <= 72 && !password.includes('\0');
}
export function hashPassword(password: string): Promise<string> { return bcrypt.hash(password,12); }
