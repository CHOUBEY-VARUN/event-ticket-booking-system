import { createContext, useContext } from 'react'
import type { Session } from './api'
export interface Authentication {
  session: Session | null
  sessionGeneration: number
  notice: string
  login: (session: Session) => void
  logout: () => void
  api: <T>(path: string, init?: RequestInit) => Promise<T>
}
export const AuthContext = createContext<Authentication | null>(null)
export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('Authentication provider missing')
  return value
}
export const sessionKey = 'event-ticket-session'
export function expiration(session: Session): number {
  const parts = session.token.split('.')
  if (parts.length !== 3) throw new Error('Invalid token')
  const claims = JSON.parse(
    atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')),
  )
  if (
    !Number.isFinite(claims.exp) ||
    claims.sub !== session.user.id ||
    claims.role !== session.user.role
  )
    throw new Error('Invalid token claims')
  return claims.exp * 1000
}
export function storedSession(): Session | null {
  try {
    const value = JSON.parse(
      localStorage.getItem(sessionKey) ?? 'null',
    ) as Session | null
    if (
      value &&
      typeof value.user?.id === 'string' &&
      typeof value.user.email === 'string' &&
      ['USER', 'ADMIN'].includes(value.user.role) &&
      expiration(value) > Date.now()
    )
      return value
  } catch {
    /* Invalid or unavailable storage must not prevent login. */
  }
  try {
    localStorage.removeItem(sessionKey)
  } catch {
    /* Storage can be unavailable. */
  }
  return null
}
