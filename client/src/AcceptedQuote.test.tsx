import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { event, json, mockApi, openApp, purchase } from './test/helpers'

beforeEach(() => localStorage.clear())
afterEach(() => vi.unstubAllGlobals())

it('keeps the quantity and requires explicit confirmation after each price change', async () => {
  const prices = ['149900', '199900', '179900']
  const attempted: unknown[] = []
  const message = 'Ticket price changed. Review the updated price and confirm again.'
  const api = mockApi((url, init) => {
    const price = prices[Math.min(attempted.length, 2)]
    if (url.endsWith('/book')) {
      attempted.push(JSON.parse(String(init?.body)))
      return attempted.length <= 2
        ? json({ error: message }, 409)
        : json({ ...purchase, quantity: 2, unitPricePaise: price, totalPricePaise: '359800' }, 201)
    }
    return json([{ ...event, ticketPricePaise: price }])
  })
  const user = userEvent.setup()
  openApp('/events/' + event.id, true)
  await user.click(await screen.findByRole('button', { name: 'Add one ticket' }))
  expect(screen.getByText('₹2,998.00')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Confirm booking' }))
  expect(await screen.findByRole('alert')).toHaveTextContent(message)
  expect(await screen.findByText('₹3,998.00')).toBeVisible()
  expect(screen.getByText('₹1,999.00')).toBeVisible()
  expect(attempted).toEqual([{ quantity: 2, quotedUnitPricePaise: '149900' }])
  await user.click(screen.getByRole('button', { name: 'Confirm booking' }))
  expect(await screen.findByText('₹3,598.00')).toBeVisible()
  expect(attempted).toHaveLength(2)
  await user.click(screen.getByRole('button', { name: 'Confirm booking' }))
  expect(await screen.findByText(/Booking confirmed: 2 tickets/)).toBeVisible()
  expect(attempted).toEqual(prices.map((quotedUnitPricePaise) => ({ quantity: 2, quotedUnitPricePaise })))
  expect(api.mock.calls.filter(([url]) => url.endsWith('/book'))).toHaveLength(3)
})
