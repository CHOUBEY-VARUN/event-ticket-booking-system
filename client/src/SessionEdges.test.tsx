import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  event,
  json,
  loginResponse,
  mockApi,
  openApp,
  sessionKey,
} from './test/helpers'

beforeEach(() => localStorage.clear())
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})
describe('Authentication route transitions', () => {
  it('offers a usable login form after successful registration', async () => {
    mockApi()
    openApp('/register')
    await userEvent.type(screen.getByLabelText('Email'), 'new@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'correct-password')
    await userEvent.click(
      screen.getByRole('button', { name: 'Create account' }),
    )
    await userEvent.click(
      await screen.findByRole('link', { name: 'Log in to continue' }),
    )
    expect(screen.getByLabelText('Email')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Log in' })).toBeVisible()
    expect(screen.queryByText(/Account created/)).not.toBeInTheDocument()
  })
  it('clears login errors and passwords when moving to registration', async () => {
    mockApi(() => json({ error: 'Invalid email or password' }, 401))
    openApp('/login')
    await userEvent.type(screen.getByLabelText('Email'), 'new@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'wrong-password')
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
    await screen.findByRole('alert')
    await userEvent.click(
      screen.getByRole('link', { name: 'Create an account' }),
    )
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Password')).toHaveValue('')
  })
})
describe('Additional clock and network verification', () => {
  it('expires a session while the application is open', async () => {
    vi.useFakeTimers()
    const claims = {
      sub: loginResponse.user.id,
      role: 'USER',
      exp: Math.floor(Date.now() / 1000) + 3,
    }
    localStorage.setItem(
      sessionKey,
      JSON.stringify({
        ...loginResponse,
        token: `x.${btoa(JSON.stringify(claims))}.y`,
      }),
    )
    mockApi(() => json([]))
    openApp('/')
    await act(async () => {
      await vi.advanceTimersByTimeAsync(4000)
    })
    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeVisible()
    expect(localStorage.getItem(sessionKey)).toBeNull()
  })
  it('closes purchasing as an event starts on an open page', async () => {
    vi.useFakeTimers()
    mockApi(() =>
      json([{ ...event, startsAt: new Date(Date.now() + 2000).toISOString() }]),
    )
    openApp('/', true)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1)
    })
    expect(screen.getByRole('button', { name: 'Book tickets' })).toBeEnabled()
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000)
    })
    expect(screen.getByText('Event started')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Book tickets' })).toBeDisabled()
  })
  it('presents network failures without leaking underlying transport details', async () => {
    mockApi(() => Promise.reject(new Error('Internal network stack details')))
    openApp('/', true)
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Unable to connect',
    )
    expect(
      screen.queryByText('Internal network stack details'),
    ).not.toBeInTheDocument()
  })
  it('handles an unreadable server response', async () => {
    mockApi(() => new Response('<html>Bad gateway</html>', { status: 502 }))
    openApp('/', true)
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'unreadable response',
    )
  })
})
