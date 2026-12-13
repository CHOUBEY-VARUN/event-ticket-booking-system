import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { purchase, event, json, mockApi, openApp } from './test/helpers'

beforeEach(() => localStorage.clear())
afterEach(() => vi.unstubAllGlobals())
async function load() {
  await act(async () => {
    openApp('/events/' + event.id, true)
  })
  expect(screen.getByRole('heading', { name: event.name })).toBeVisible()
}
describe('Ticket purchase', () => {
  it('selects integer quantity, shows the exact total, purchases and refreshes inventory', async () => {
    let bought = false
    const api = mockApi((url) => {
      if (url.endsWith('/book')) {
        bought = true
        return json({ ...purchase, totalPricePaise: '30030', quantity: 3 }, 201)
      }
      return json([{ ...event, availableSeats: bought ? 5 : 8 }])
    })
    await load()
    fireEvent.change(screen.getByLabelText('Ticket quantity'), {
      target: { value: '3' },
    })
    expect(screen.getByText('₹300.30')).toBeVisible()
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Confirm booking' }))
    })
    expect(screen.getByRole('status')).toHaveTextContent(
      /Booking confirmed/,
    )
    expect(screen.getByRole('status')).toHaveTextContent('₹300.30')
    expect(screen.getByText('5 seats left')).toBeVisible()
    expect(api).toHaveBeenCalledWith(
      `/api/events/${event.id}/book`,
      expect.objectContaining({ method: 'POST', body: JSON.stringify({ quantity: 3, quotedUnitPricePaise: event.ticketPricePaise }) }),
    )
    expect(
      screen.getByRole('link', { name: 'View my bookings' }),
    ).toHaveAttribute('href', '/bookings')
  })
  it.each(['0', '-1', '1.5', '9', '', '2147483648'])(
    'prevents invalid quantity %s',
    async (quantity) => {
      const api = mockApi(() => json([event]))
      await load()
      fireEvent.change(screen.getByLabelText('Ticket quantity'), {
        target: { value: quantity },
      })
      expect(
        screen.getByRole('button', { name: 'Confirm booking' }),
      ).toBeDisabled()
      fireEvent.submit(
        screen.getByRole('button', { name: 'Confirm booking' }).closest('form')!,
      )
      expect(
        api.mock.calls.filter(([url]) => url.endsWith('/book')),
      ).toHaveLength(0)
    },
  )
  it('prevents totals beyond backend BIGINT limits', async () => {
    mockApi(() => json([{ ...event, ticketPricePaise: '9223372036854775807' }]))
    await load()
    expect(
      screen.getAllByText('₹92,23,37,20,36,85,47,758.07').length,
    ).toBeGreaterThan(0)
    fireEvent.change(screen.getByLabelText('Ticket quantity'), {
      target: { value: '2' },
    })
    expect(screen.getByRole('button', { name: 'Confirm booking' })).toBeDisabled()
    expect(screen.getByText(/Total exceeds/)).toBeVisible()
  })
  it.each([409, 404])(
    'reports server conflict %s and refreshes inventory',
    async (status) => {
      let attempted = false
      const api = mockApi((url) => {
        if (url.endsWith('/book')) {
          attempted = true
          return json({ error: 'Insufficient available seats' }, status)
        }
        return json([{ ...event, availableSeats: attempted ? 0 : 8 }])
      })
      await load()
      await userEvent.click(
        screen.getByRole('button', { name: 'Confirm booking' }),
      )
      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Insufficient available seats',
      )
      expect(await screen.findByText('Sold out')).toBeVisible()
      expect(
        api.mock.calls.filter(([url]) => url === '/api/events'),
      ).toHaveLength(2)
    },
  )
  it('prevents duplicate purchases while a request is pending', async () => {
    let finish!: (value: Response) => void
    const api = mockApi((url) =>
      url.endsWith('/book')
        ? new Promise((resolve) => {
            finish = resolve
          })
        : json([event]),
    )
    await load()
    const form = screen
      .getByRole('button', { name: 'Confirm booking' })
      .closest('form')!
    fireEvent.submit(form)
    fireEvent.submit(form)
    expect(screen.getByRole('button', { name: 'Booking…' })).toBeDisabled()
    expect(screen.getByLabelText('Ticket quantity')).toBeDisabled()
    expect(
      api.mock.calls.filter(([url]) => url.endsWith('/book')),
    ).toHaveLength(1)
    await act(async () => finish(json(purchase, 201)))
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent('Booking confirmed'),
    )
  })
})
