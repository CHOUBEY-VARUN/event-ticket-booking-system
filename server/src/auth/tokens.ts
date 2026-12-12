import type { User } from './users';
export function tokenService(_secret?: string) {
  return {
    sign(_user: User): string { throw new Error('Token signing not implemented'); },
    verify(_token: string): Pick<User, 'id' | 'role'> { throw new Error('Token verification not implemented'); },
  };
}
