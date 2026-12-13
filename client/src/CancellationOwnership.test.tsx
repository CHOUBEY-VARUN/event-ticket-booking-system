import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { booking, json, mockApi, openApp } from './test/helpers'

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
  const select = (name: string) => user.click(screen.getByRole('button', { name, exact: true }))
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
