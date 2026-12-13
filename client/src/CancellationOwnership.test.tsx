import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { booking, json, loginResponse, mockApi, openApp, sessionKey } from './test/helpers'

beforeEach(() => localStorage.clear())
afterEach(() => vi.unstubAllGlobals())

it('retains each cancellation guard across Confirmed → Cancelled → Confirmed and permits a retry after failure', async () => {
  const other = { ...booking, id: '44444444-4444-4444-8444-444444444444', event: { ...booking.event, name: 'Second event' } }
  const requests: { url: string; finish: (response: Response) => void }[] = []
  const cancelled = new Set<string>()
  mockApi((url) => url.endsWith('/cancel')
    ? new Promise((finish) => requests.push({ url, finish }))
    : json([booking, other].map((item) => cancelled.has(item.id)
      ? { ...item, status: 'CANCELLED', cancelledAt: '2026-12-13T09:00:00.000Z' }
      : item)))
  const user = userEvent.setup()
  const select = (name: string) => user.click(screen.getByRole('button', { name }))
  const card = (name: string) => within(screen.getByRole('article', { name }))
  async function cancel(name: string) {
    await user.click(card(name).getByRole('button', { name: 'Cancel booking' }))
    await user.click(card(name).getByRole('button', { name: 'Confirm cancellation' }))
  }

  openApp('/bookings', true)
  await screen.findByRole('heading', { name: booking.event.name })
  await select('Confirmed')
  await cancel(booking.event.name)
  await select('Cancelled')
  expect(screen.getByRole('heading', { name: 'No cancelled bookings' })).toBeVisible()
  await select('Confirmed')
  // Repeat the original action when the unsafe remounted control is offered.
  if (card(booking.event.name).queryByRole('button', { name: 'Cancel booking' }))
    await cancel(booking.event.name)
  expect(requests.map(({ url }) => url)).toEqual([`/api/bookings/${booking.id}/cancel`])
  expect(card(booking.event.name).getByRole('button', { name: 'Cancelling…' })).toBeDisabled()

  await cancel(other.event.name)
  expect(requests[1].url).toBe(`/api/bookings/${other.id}/cancel`)
  await act(async () => requests[0].finish(json({ error: 'Cancellation failed' }, 500)))
  expect(screen.getByRole('alert')).toHaveTextContent('Cancellation failed')
  expect(card(other.event.name).getByRole('button', { name: 'Cancelling…' })).toBeDisabled()
  await cancel(booking.event.name)
  expect(requests[2].url).toBe(requests[0].url)
  await act(async () => {
    cancelled.add(booking.id)
    requests[2].finish(json({}, 200))
  })
  expect(screen.queryByRole('article', { name: booking.event.name })).not.toBeInTheDocument()
  expect(card(other.event.name).getByRole('button', { name: 'Cancelling…' })).toBeDisabled()
  await act(async () => {
    cancelled.add(other.id)
    requests[1].finish(json({}, 200))
  })
  await select('Cancelled')
  expect(screen.getAllByRole('article')).toHaveLength(2)
})

it('ignores cancellation completion after another tab replaces the customer', async () => {
  const newId = '99999999-9999-4999-8999-999999999999'
  const replacement = {
    token: `x.${btoa(JSON.stringify({ sub: newId, role: 'USER', exp: 4102444800 }))}.y`,
    user: { ...loginResponse.user, id: newId, email: 'replacement@example.com' },
  }
  let finish!: (response: Response) => void
  const api = mockApi((url, init) => {
    if (url.endsWith('/cancel')) return new Promise((resolve) => { finish = resolve })
    return json((init?.headers as Record<string, string>).Authorization?.endsWith(replacement.token) ? [] : [booking])
  })
  const user = userEvent.setup()
  openApp('/bookings', true)
  await user.click(await screen.findByRole('button', { name: 'Cancel booking' }))
  await user.click(screen.getByRole('button', { name: 'Confirm cancellation' }))
  await act(async () => {
    localStorage.setItem(sessionKey, JSON.stringify(replacement))
    window.dispatchEvent(new StorageEvent('storage', { key: sessionKey }))
  })
  expect(await screen.findByRole('heading', { name: 'Your next experience is waiting' })).toBeVisible()
  await act(async () => finish(json({}, 200)))
  expect(screen.queryByText(/Booking cancelled/)).not.toBeInTheDocument()
  expect(api.mock.calls.filter(([url]) => url.endsWith('/me'))).toHaveLength(2)
})
