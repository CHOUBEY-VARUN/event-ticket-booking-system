import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  booking,
  bookingRecord,
  event,
  json,
  mockApi,
  openApp,
} from './test/helpers'

beforeEach(() => localStorage.clear())
afterEach(() => vi.unstubAllGlobals())
describe('My bookings', () => {
  it('renders confirmed/cancelled history with historical totals, details and eligibility', async () => {
    mockApi(() =>
      json([
        booking,
        {
          ...booking,
          id: '44444444-4444-4444-8444-444444444444',
          eventId: '66666666-6666-4666-8666-666666666666',
          status: 'CANCELLED',
          cancelledAt: '2026-12-13T09:00:00.000Z',
          event: {
            ...booking.event,
            id: '66666666-6666-4666-8666-666666666666',
            name: 'Cancelled show',
          },
        },
        {
          ...booking,
          id: '55555555-5555-4555-8555-555555555555',
          eventId: '77777777-7777-4777-8777-777777777777',
          event: {
            ...booking.event,
            id: '77777777-7777-4777-8777-777777777777',
            name: 'Past show',
            startsAt: '2020-01-01T00:00:00.000Z',
          },
        },
      ]),
    )
    openApp('/bookings', true)
    expect(
      await screen.findByRole('heading', { name: event.name }),
    ).toBeVisible()
    const card = screen.getByRole('article', { name: event.name })
    expect(within(card).getByText('Confirmed')).toBeVisible()
    expect(within(card).getByText('₹180.00')).toBeVisible()
    expect(within(card).getByText('2 tickets')).toBeVisible()
    expect(within(card).getByText(booking.id)).toBeVisible()
    expect(within(card).getByText(event.venue)).toBeVisible()
    expect(screen.getByText('Cancelled', { selector: '.badge' })).toBeVisible()
    expect(
      screen.getAllByRole('button', { name: 'Cancel booking' }),
    ).toHaveLength(1)
    expect(screen.getByText('Cancellation closed')).toBeVisible()
    expect(screen.queryByText('₹200.20')).not.toBeInTheDocument()
  })
  it('shows loading then empty history with a discovery link', async () => {
    let finish!: (value: Response) => void
    mockApi(
      () =>
        new Promise((resolve) => {
          finish = resolve
        }),
    )
    openApp('/bookings', true)
    expect(screen.getByRole('status')).toHaveTextContent('Loading bookings')
    await act(async () => finish(json([])))
    expect(
      await screen.findByText('Your next experience is waiting'),
    ).toBeVisible()
    expect(
      screen.getByRole('link', { name: 'Explore events' }),
    ).toHaveAttribute('href', '/')
  })
  it('asks for confirmation, lets customers keep tickets, then cancels and refreshes', async () => {
    let cancelled = false
    const api = mockApi((url) => {
      if (url.endsWith('/cancel')) {
        cancelled = true
        return json({
          ...bookingRecord,
          status: 'CANCELLED',
          cancelledAt: '2026-12-13T09:00:00.000Z',
        })
      }
      if (url === '/api/events') return json([{ ...event, availableSeats: 10 }])
      return json([
        {
          ...booking,
          status: cancelled ? 'CANCELLED' : 'CONFIRMED',
          cancelledAt: cancelled ? '2026-12-13T09:00:00.000Z' : null,
        },
      ])
    })
    openApp('/bookings', true)
    await userEvent.click(
      await screen.findByRole('button', { name: 'Cancel booking' }),
    )
    expect(screen.getByText(/Cancel these 2 tickets/)).toBeVisible()
    expect(
      api.mock.calls.filter(([url]) => url.endsWith('/cancel')),
    ).toHaveLength(0)
    await userEvent.click(screen.getByRole('button', { name: 'Keep tickets' }))
    expect(
      screen.queryByRole('button', { name: 'Confirm cancellation' }),
    ).not.toBeInTheDocument()
    await userEvent.click(
      screen.getByRole('button', { name: 'Cancel booking' }),
    )
    await userEvent.click(
      screen.getByRole('button', { name: 'Confirm cancellation' }),
    )
    expect(await screen.findByText('Cancelled', { selector: '.badge' })).toBeVisible()
    expect(screen.getByRole('status')).toHaveTextContent('Booking cancelled')
    expect(api).toHaveBeenCalledWith(
      `/api/bookings/${booking.id}/cancel`,
      expect.objectContaining({ method: 'POST' }),
    )
    expect(
      api.mock.calls.filter(([url]) => url === '/api/bookings/me'),
    ).toHaveLength(2)
    await userEvent.click(screen.getByRole('link', { name: 'Discover' }))
    expect(await screen.findByText('10 seats left')).toBeVisible()
  })
  it.each([409, 404, 500])(
    'shows cancellation error %s and reconciles relevant conflicts',
    async (status) => {
      let attempted = false
      const api = mockApi((url) => {
        if (url.endsWith('/cancel')) {
          attempted = true
          return json({ error: 'Cancellation rejected' }, status)
        }
        return json([
          {
            ...booking,
            event: {
              ...booking.event,
              startsAt:
                attempted && status === 409
                  ? '2020-01-01T00:00:00.000Z'
                  : event.startsAt,
            },
          },
        ])
      })
      openApp('/bookings', true)
      await userEvent.click(
        await screen.findByRole('button', { name: 'Cancel booking' }),
      )
      await userEvent.click(
        screen.getByRole('button', { name: 'Confirm cancellation' }),
      )
      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Cancellation rejected',
      )
      if (status === 409)
        expect(await screen.findByText('Cancellation closed')).toBeVisible()
      await waitFor(() =>
        expect(
          api.mock.calls.filter(([url]) => url === '/api/bookings/me'),
        ).toHaveLength(status === 500 ? 1 : 2),
      )
    },
  )
  it('prevents duplicate cancellations', async () => {
    let finish!: (value: Response) => void
    const api = mockApi((url) =>
      url.endsWith('/cancel')
        ? new Promise((resolve) => {
            finish = resolve
          })
        : json([booking]),
    )
    openApp('/bookings', true)
    await userEvent.click(
      await screen.findByRole('button', { name: 'Cancel booking' }),
    )
    const button = screen.getByRole('button', { name: 'Confirm cancellation' })
    fireEvent.click(button)
    fireEvent.click(button)
    expect(screen.getByRole('button', { name: 'Cancelling…' })).toBeDisabled()
    expect(
      api.mock.calls.filter(([url]) => url.endsWith('/cancel')),
    ).toHaveLength(1)
    await act(async () =>
      finish(
        json({
          ...bookingRecord,
          status: 'CANCELLED',
          cancelledAt: '2026-12-13T09:00:00.000Z',
        }),
      ),
    )
    await screen.findByText(/Booking cancelled/)
  })
  it('handles history retrieval errors with retry', async () => {
    const api = mockApi(() => json({ error: 'History unavailable' }, 500))
    openApp('/bookings', true)
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'History unavailable',
    )
    api.mockImplementation(() => Promise.resolve(json([booking])))
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(
      await screen.findByRole('heading', { name: event.name }),
    ).toBeVisible()
  })
})
