import { act, fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { storeAdmin } from './test/admin'
import { event, json, mockApi, openApp } from './test/helpers'

async function openCreate() {
  const user = userEvent.setup()
  storeAdmin()
  openApp('/admin/events')
  await user.click(screen.getByRole('button', { name: 'Create event' }))
  const form = screen.getByRole('form', { name: 'Create event' })
  const view = within(form)
  return { user, form, view, submit: view.getByRole('button', { name: 'Create event' }) }
}

function fillCreation(view: ReturnType<typeof within>, price = '92233720368547758.07', seats = '0') {
  const values = {
    'Event code': 'music-1',
    'Event name': event.name,
    Venue: event.venue,
    Category: event.category,
    'Starts at': '2099-06-15T13:30:00.123',
    'Ticket price (₹)': price,
    'Initial seats': seats,
  }
  for (const [label, value] of Object.entries(values))
    fireEvent.change(view.getByLabelText(label), { target: { value } })
}

it('creates an event with exact money, local time and zero inventory, submits once and refreshes', async () => {
  let complete!: (response: Response) => void
  let events: unknown[] = []
  const fetch = mockApi((_url, init) => {
    if (init?.method === 'POST') return new Promise((resolve) => { complete = resolve })
    return json(events)
  })
  const { user, form, view, submit } = await openCreate()
  fillCreation(view)
  await user.click(submit)
  fireEvent.submit(form)
  const mutations = fetch.mock.calls.filter(([, init]) => init?.method === 'POST')
  expect(mutations).toHaveLength(1)
  expect(mutations[0][0]).toBe('/api/events')
  expect(JSON.parse(String(mutations[0][1]?.body))).toEqual({
    eventCode: 'MUSIC-1',
    name: event.name,
    venue: event.venue,
    category: event.category,
    startsAt: new Date('2099-06-15T13:30:00.123').toISOString(),
    ticketPricePaise: '9223372036854775807',
    totalSeats: 0,
  })
  expect(submit).toBeDisabled()
  events = [{ ...event, totalSeats: 0, availableSeats: 0 }]
  await act(async () => complete(json(events[0], 201)))
  expect(await screen.findByText('Event created.')).toBeVisible()
  expect(await screen.findByRole('heading', { name: event.name })).toBeVisible()
  expect(fetch.mock.calls.filter(([url]) => url === '/api/events/admin')).toHaveLength(2)
})

it('validates required metadata, price precision and integer initial capacity before sending', async () => {
  const fetch = mockApi()
  const { user, view, submit } = await openCreate()
  await user.click(submit)
  expect(view.getByRole('alert')).toHaveTextContent('Event code')
  fillCreation(view, '12.345', '1.5')
  await user.click(submit)
  expect(view.getByRole('alert')).toHaveTextContent('at most two decimal places')
  fireEvent.change(view.getByLabelText('Ticket price (₹)'), { target: { value: '19.99' } })
  await user.click(submit)
  expect(view.getByRole('alert')).toHaveTextContent('whole number')
  expect(fetch.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(false)
})

it('keeps entered values and reports duplicate codes and server validation errors', async () => {
  let posts = 0
  mockApi((_url, init) => {
    if (init?.method !== 'POST') return json([])
    return ++posts === 1 ? json({ error: 'Event code already exists' }, 409) : json({ error: 'Invalid event input' }, 400)
  })
  const { user, view, submit } = await openCreate()
  fillCreation(view)
  await user.click(submit)
  expect(await view.findByRole('alert')).toHaveTextContent('Event code already exists')
  expect(view.getByLabelText('Event name')).toHaveValue(event.name)
  await user.click(submit)
  expect(await view.findByRole('alert')).toHaveTextContent('Invalid event input')
  expect(screen.queryByText('Event created.')).not.toBeInTheDocument()
})
