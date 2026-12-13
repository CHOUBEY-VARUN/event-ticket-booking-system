import { act, fireEvent, screen } from '@testing-library/react'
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
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'new@example.com' },
    })
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'correct-password' },
    })
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Create account' }))
    })
    fireEvent.click(screen.getByRole('link', { name: 'Log in to continue' }))
    expect(screen.getByLabelText('Email')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Log in' })).toBeVisible()
    expect(screen.queryByText(/Account created/)).not.toBeInTheDocument()
  })
  it('clears login errors and passwords when moving to registration', async () => {
    mockApi(() => json({ error: 'Invalid email or password' }, 401))
    openApp('/login')
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'new@example.com' },
    })
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'wrong-password' },
    })
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Log in' }))
    })
    expect(screen.getByRole('alert')).toHaveTextContent('Invalid email or password')
    fireEvent.click(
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
    openApp('/events/' + event.id, true)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1)
    })
    expect(screen.getByRole('button', { name: 'Confirm booking' })).toBeEnabled()
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000)
    })
    expect(screen.getByText('Booking has closed for this event.')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Confirm booking' })).toBeDisabled()
  })
  it('presents network failures without leaking underlying transport details', async () => {
    mockApi(() => Promise.reject(new Error('Internal network stack details')))
    openApp('/events/' + event.id, true)
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Unable to connect',
    )
    expect(
      screen.queryByText('Internal network stack details'),
    ).not.toBeInTheDocument()
  })
  it('handles an unreadable server response', async () => {
    mockApi(() => new Response('<html>Bad gateway</html>', { status: 502 }))
    openApp('/events/' + event.id, true)
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'unreadable response',
    )
  })
})
