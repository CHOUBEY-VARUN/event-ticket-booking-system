import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { loginResponse, mockApi, openApp, sessionKey } from './test/helpers'

beforeEach(() => {
  localStorage.clear()
  mockApi()
})
afterEach(() => {
  vi.unstubAllGlobals()
})

describe('Customer authentication', () => {
  it('protects intended navigation and restores it after login', async () => {
    openApp('/bookings')
    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeVisible()
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'reader@example.com' },
    })
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'correct-password' },
    })
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Log in' }))
    })
    expect(
      screen.getByRole('heading', { name: 'My bookings' }),
    ).toBeVisible()
    expect(JSON.parse(localStorage.getItem(sessionKey)!).token).toBe(
      loginResponse.token,
    )
  })
  it('registers using only backend credentials then offers login', async () => {
    const api = mockApi()
    openApp('/register')
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'new@example.com' },
    })
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'correct-password' },
    })
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Create account' }))
    })
    expect(screen.getByText(/Account created/)).toBeVisible()
    expect(api).toHaveBeenCalledWith(
      '/api/auth/register',
      expect.objectContaining({
        body: JSON.stringify({
          email: 'new@example.com',
          password: 'correct-password',
        }),
      }),
    )
    expect(localStorage.getItem(sessionKey)).toBeNull()
  })
  it('validates registration password policy before requesting', async () => {
    const api = mockApi()
    openApp('/register')
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'new@example.com' },
    })
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'short' },
    })
    fireEvent.submit(
      screen.getByRole('button', { name: 'Create account' }).closest('form')!,
    )
    expect(await screen.findByRole('alert')).toHaveTextContent(/12 characters/)
    expect(api).not.toHaveBeenCalled()
  })
  it.each(['/login', '/register'])(
    'displays API errors on %s',
    async (path) => {
      mockApi(
        () =>
          new Response(JSON.stringify({ error: 'Account request rejected' }), {
            status: 409,
          }),
      )
      openApp(path)
      await userEvent.type(screen.getByLabelText('Email'), 'new@example.com')
      await userEvent.type(
        screen.getByLabelText('Password'),
        'correct-password',
      )
      await userEvent.click(
        screen.getByRole('button', {
          name: path === '/login' ? 'Log in' : 'Create account',
        }),
      )
      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Account request rejected',
      )
    },
  )
  it('persists across reloads, authorizes requests and logs out', async () => {
    localStorage.setItem(sessionKey, JSON.stringify(loginResponse))
    const api = mockApi()
    const view = openApp('/')
    expect(
      await screen.findByRole('heading', { name: 'Find your next night out' }),
    ).toBeVisible()
    await waitFor(() =>
      expect(api).toHaveBeenCalledWith(
        '/api/events',
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: `Bearer ${loginResponse.token}`,
          }),
        }),
      ),
    )
    view.unmount()
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Account' }))
    expect(screen.getByRole('button', { name: 'Log out' })).toBeVisible()
    await userEvent.click(screen.getByRole('button', { name: 'Log out' }))
    expect(
      await screen.findByRole('heading', { name: 'Welcome back' }),
    ).toBeVisible()
    expect(localStorage.getItem(sessionKey)).toBeNull()
  })
  it.each([
    'broken',
    JSON.stringify({ ...loginResponse, token: 'bad.token.value' }),
    JSON.stringify({
      ...loginResponse,
      token: `x.${btoa(JSON.stringify({ exp: 1 }))}.y`,
    }),
  ])('discards malformed or expired stored authentication (%s)', (value) => {
    localStorage.setItem(sessionKey, value)
    openApp('/')
    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeVisible()
    expect(localStorage.getItem(sessionKey)).toBeNull()
  })
  it('expires invalid authentication on a protected API 401', async () => {
    localStorage.setItem(sessionKey, JSON.stringify(loginResponse))
    mockApi(
      () =>
        new Response(JSON.stringify({ error: 'Authentication required' }), {
          status: 401,
        }),
    )
    openApp('/')
    expect(
      await screen.findByRole('heading', { name: 'Welcome back' }),
    ).toBeVisible()
    expect(screen.getByRole('status')).toHaveTextContent(/session has expired/)
    expect(localStorage.getItem(sessionKey)).toBeNull()
  })
  it('prevents duplicate login submissions', async () => {
    let finish!: (response: Response) => void
    const api = mockApi(
      () =>
        new Promise((resolve) => {
          finish = resolve
        }),
    )
    openApp('/login')
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'reader@example.com' },
    })
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'correct-password' },
    })
    const form = screen.getByRole('button', { name: 'Log in' }).closest('form')!
    fireEvent.submit(form)
    fireEvent.submit(form)
    expect(api).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Logging in…' })).toBeDisabled()
    await act(async () =>
      finish(
        new Response(JSON.stringify({ error: 'Try again' }), { status: 500 }),
      ),
    )
  })
})
