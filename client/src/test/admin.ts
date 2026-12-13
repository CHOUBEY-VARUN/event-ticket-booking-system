import { loginResponse, sessionKey } from './helpers'

const adminId = '11111111-1111-4111-8111-111111111112'

export const adminSession = {
  ...loginResponse,
  token: `eyJhbGciOiJIUzI1NiJ9.${btoa(JSON.stringify({ sub: adminId, role: 'ADMIN', exp: 4102444800 }))}.test-signature`,
  user: { id: adminId, email: 'admin@example.com', role: 'ADMIN' },
} as const

export function storeAdmin() {
  localStorage.setItem(sessionKey, JSON.stringify(adminSession))
}
