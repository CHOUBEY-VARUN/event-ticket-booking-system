import { act, render, screen, fireEvent } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { AuthProvider } from './AuthProvider'
import { useAuth } from './auth-context'
import { json, loginResponse, mockApi, sessionKey } from './test/helpers'

function Probe() {
  const auth = useAuth()
  return <><span>{auth.session ? 'Authenticated' : 'Anonymous'}</span><button onClick={() => auth.login({ ...loginResponse })}>Login</button><button onClick={auth.logout}>Logout</button><button onClick={() => void auth.api('/pending').catch(() => {})}>Request</button></>
}
afterEach(() => { localStorage.clear(); vi.unstubAllGlobals() })
it.each([false, true])('isolates pending 401 across session generations (replace=%s)', async replace => {
  localStorage.clear()
  let resolve!: (response: Response) => void
  mockApi(() => new Promise<Response>(done => { resolve = done }))
  render(<AuthProvider><Probe /></AuthProvider>)
  fireEvent.click(screen.getByText('Login'))
  fireEvent.click(screen.getByText('Request'))
  if (replace) {
    fireEvent.click(screen.getByText('Logout'))
    expect(screen.getByText('Anonymous')).toBeVisible()
    fireEvent.click(screen.getByText('Login')) // Intentionally identical token, new session.
  }
  await act(async () => resolve(json({ error: 'Authentication required' }, 401)))
  expect(screen.getByText(replace ? 'Authenticated' : 'Anonymous')).toBeVisible()
  expect(localStorage.getItem(sessionKey)).toBe(replace ? JSON.stringify(loginResponse) : null)
})
