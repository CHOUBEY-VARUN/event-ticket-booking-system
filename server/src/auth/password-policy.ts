import bcrypt from 'bcrypt';
export function normalizeEmail(email: string): string { return email.trim().toLowerCase(); }
export function validEmail(email: string): boolean {
  // Validate the original input so trimming cannot hide control characters.
  return !/[\u0000-\u001f\u007f-\u009f]/u.test(email) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}
export function validPassword(password: string): boolean {
  return Array.from(password).length >= 12 && Buffer.byteLength(password, 'utf8') <= 72 && !password.includes('\0');
}
export function hashPassword(password: string): Promise<string> { return bcrypt.hash(password,12); }
