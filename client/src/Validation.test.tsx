import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  event,
  json,
  loginResponse,
  mockApi,
  openApp,
  purchase,
} from './test/helpers'

beforeEach(() => localStorage.clear())
afterEach(() => vi.unstubAllGlobals())
describe('Additional validation and server verification', () => {
  it.each([
    ['not-an-email', 'correct-password', 'valid email'],
    ['new@example.com', '😀'.repeat(19), '72 UTF-8 bytes'],
    ['new@example.com', 'correct\0password', 'NUL characters'],
  ])(
    'rejects invalid credentials before registration (%s)',
    (email, password, message) => {
      const api = mockApi()
      openApp('/register')
      fireEvent.change(screen.getByLabelText('Email'), {
        target: { value: email },
      })
      fireEvent.change(screen.getByLabelText('Password'), {
        target: { value: password },
      })
      fireEvent.submit(
        screen.getByRole('button', { name: 'Create account' }).closest('form')!,
      )
      expect(screen.getByRole('alert')).toHaveTextContent(message)
      expect(api).not.toHaveBeenCalled()
    },
  )
  it('rejects a reversed event date range', async () => {
    const api = mockApi(() => json([]))
    openApp('/', true)
    await screen.findByText('No events found')
    await userEvent.click(screen.getByRole('button', { name: 'Filters' }))
    fireEvent.change(screen.getByLabelText('From'), {
      target: { value: '2099-12-30T10:00' },
    })
    fireEvent.change(screen.getByLabelText('To'), {
      target: { value: '2099-12-01T10:00' },
    })
    await userEvent.click(screen.getByRole('button', { name: 'Apply filters' }))
    expect(screen.getByRole('alert')).toHaveTextContent(
      'From date must be before',
    )
    expect(api).toHaveBeenCalledTimes(1)
  })
  it('removes an event after a server start-time conflict', async () => {
    let started = false
    mockApi((url) => {
      if (url.endsWith('/book')) {
        started = true
        return json({ error: 'Event has started' }, 409)
      }
      return json(started ? [] : [event])
    })
    openApp('/events/' + event.id, true)
    await userEvent.click(
      await screen.findByRole('button', { name: 'Confirm booking' }),
    )
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Event has started',
    )
    expect(await screen.findByText('Event unavailable')).toBeVisible()
  })
  it('accepts free tickets and displays the server confirmation total', async () => {
    mockApi((url) =>
      url.endsWith('/book')
        ? json(
            {
              ...purchase,
              unitPricePaise: '0',
              totalPricePaise: '0',
              quantity: 1,
            },
            201,
          )
        : json([{ ...event, ticketPricePaise: '0' }]),
    )
    openApp('/events/' + event.id, true)
    await userEvent.click(
      await screen.findByRole('button', { name: 'Confirm booking' }),
    )
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Booking confirmed: 1 ticket · ₹0.00',
    )
  })
  it('handles unavailable storage during login without losing the form', async () => {
    mockApi((url) => json(url.endsWith('/login') ? loginResponse : []))
    openApp('/login')
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Storage blocked')
    })
    await userEvent.type(screen.getByLabelText('Email'), 'reader@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'correct-password')
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Browser storage is unavailable',
    )
    expect(screen.getByRole('button', { name: 'Log in' })).toBeEnabled()
  })
  it('provides a recovery path for an unknown route', () => {
    mockApi()
    openApp('/does-not-exist')
    expect(
      screen.getByRole('heading', { name: 'Page not found' }),
    ).toBeVisible()
    expect(
      screen.getByRole('link', { name: 'Back to discover' }),
    ).toHaveAttribute('href', '/')
  })
})
