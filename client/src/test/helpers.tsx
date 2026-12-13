import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { vi } from 'vitest'
import App from '../App'
import type { Booking, BookingHistory, Session, TicketEvent } from '../api'

export const sessionKey = 'event-ticket-session'
export const loginResponse = {
  token: `eyJhbGciOiJIUzI1NiJ9.${btoa(JSON.stringify({ sub: '11111111-1111-4111-8111-111111111111', role: 'USER', exp: 4102444800 }))}.test-signature`,
  user: {
    id: '11111111-1111-4111-8111-111111111111',
    email: 'reader@example.com',
    role: 'USER',
  },
} satisfies Session
export const event = {
  id: '22222222-2222-4222-8222-222222222222',
  eventCode: 'MUSIC-1',
  name: 'Evening concert',
  venue: 'City Hall',
  category: 'Music',
  startsAt: '2099-06-15T13:30:00.000Z',
  ticketPricePaise: '10010',
  totalSeats: 40,
  availableSeats: 8,
} satisfies TicketEvent
export const bookingRecord = {
  id: '33333333-3333-4333-8333-333333333333',
  eventId: event.id,
  userId: loginResponse.user.id,
  quantity: 2,
  unitPricePaise: '9000',
  totalPricePaise: '18000',
  status: 'CONFIRMED',
  bookedAt: '2026-12-13T08:00:00.000Z',
  cancelledAt: null,
} satisfies Booking
export const purchase = {
  ...bookingRecord,
  unitPricePaise: event.ticketPricePaise,
  totalPricePaise: '20020',
} satisfies Booking
export const booking = {
  ...bookingRecord,
  event: {
    id: event.id,
    eventCode: event.eventCode,
    name: event.name,
    venue: event.venue,
    category: event.category,
    startsAt: event.startsAt,
    ticketPricePaise: event.ticketPricePaise,
  },
} satisfies BookingHistory
export function json(value: unknown, status = 200) {
  return new Response(JSON.stringify(value), { status })
}
export function mockApi(
  handler?: (url: string, init?: RequestInit) => Response | Promise<Response>,
) {
  const mock = vi.fn((url: string, init?: RequestInit) =>
    handler
      ? handler(url, init)
      : Promise.resolve(
          json(
            url.endsWith('/login')
              ? loginResponse
              : url.endsWith('/register')
                ? loginResponse.user
                : [],
            url.endsWith('/register') ? 201 : 200,
          ),
        ),
  )
  vi.stubGlobal('fetch', mock)
  return mock
}
export function openApp(path = '/', authenticated = false) {
  if (authenticated)
    localStorage.setItem(sessionKey, JSON.stringify(loginResponse))
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}
