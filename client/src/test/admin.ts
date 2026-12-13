import { loginResponse, sessionKey } from './helpers'

export const adminSession = {
  ...loginResponse,
  token: `eyJhbGciOiJIUzI1NiJ9.${btoa(JSON.stringify({ sub: loginResponse.user.id, role: 'ADMIN', exp: 4102444800 }))}.test-signature`,
  user: { ...loginResponse.user, email: 'admin@example.com', role: 'ADMIN' },
} as const

export function storeAdmin() {
  localStorage.setItem(sessionKey, JSON.stringify(adminSession))
}
