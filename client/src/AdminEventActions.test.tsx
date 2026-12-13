import { act, fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { adminSession, storeAdmin } from './test/admin'
import { event, json, mockApi, openApp } from './test/helpers'

async function openCreate() {
  const user = userEvent.setup()
  storeAdmin()
  openApp('/admin/events')
  const form = screen.getByRole('form', { name: 'Create event' })
  const view = within(form)
  return {
    user,
    form,
    view,
    submit: view.getByRole('button', { name: 'Create event' }),
  }
}

function fillCreation(
  view: ReturnType<typeof within>,
  price = '92233720368547758.07',
  seats = '0',
) {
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
    if (init?.method === 'POST')
      return new Promise((resolve) => {
        complete = resolve
      })
    return json(events)
  })
  const { user, form, view, submit } = await openCreate()
  fillCreation(view)
  await user.click(submit)
  fireEvent.submit(form)
  const mutations = fetch.mock.calls.filter(
    ([, init]) => init?.method === 'POST',
  )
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
  events = [
    {
      id: event.id,
      ...JSON.parse(String(mutations[0][1]?.body)),
      availableSeats: 0,
    },
  ]
  await act(async () => complete(json(events[0], 201)))
  expect(await screen.findByText('Event created.')).toBeVisible()
  expect(await screen.findByRole('heading', { name: event.name })).toBeVisible()
  expect(
    fetch.mock.calls.filter(([url]) => url === '/api/events/admin'),
  ).toHaveLength(2)
})

it('validates required metadata, price precision and integer initial capacity before sending', async () => {
  const fetch = mockApi()
  const { user, view, submit } = await openCreate()
  await user.click(submit)
  expect(view.getByRole('alert')).toHaveTextContent('Event code')
  fillCreation(view, '12.345', '1.5')
  await user.click(submit)
  expect(view.getByRole('alert')).toHaveTextContent(
    'at most two decimal places',
  )
  fireEvent.change(view.getByLabelText('Ticket price (₹)'), {
    target: { value: '19.99' },
  })
  await user.click(submit)
  expect(view.getByRole('alert')).toHaveTextContent('whole number')
  expect(fetch.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(
    false,
  )
})

it('keeps entered values and reports duplicate codes and server validation errors', async () => {
  let posts = 0
  mockApi((_url, init) => {
    if (init?.method !== 'POST') return json([])
    return ++posts === 1
      ? json({ error: 'Event code already exists' }, 409)
      : json({ error: 'Invalid event input' }, 400)
  })
  const { user, view, submit } = await openCreate()
  fillCreation(view)
  await user.click(submit)
  expect(await view.findByRole('alert')).toHaveTextContent(
    'Event code already exists',
  )
  expect(view.getByLabelText('Event name')).toHaveValue(event.name)
  await user.click(submit)
  expect(await view.findByRole('alert')).toHaveTextContent(
    'Invalid event input',
  )
  expect(screen.queryByText('Event created.')).not.toBeInTheDocument()
})

async function openEventAction(action: string) {
  const user = userEvent.setup()
  storeAdmin()
  openApp('/admin/events')
  const trigger = await screen.findByRole('button', {
    name: `${action} ${event.name} (${event.eventCode})`,
  })
  await user.click(trigger)
  return { user, trigger }
}

it('preloads metadata and updates only mutable fields with exact price and timestamp round trips', async () => {
  const original = {
    ...event,
    startsAt: '2099-06-15T13:30:25.432Z',
    ticketPricePaise: '9223372036854775807',
  }
  let current = original
  const fetch = mockApi((_url, init) => {
    if (init?.method !== 'PUT') return json([current])
    current = { ...original, ...JSON.parse(String(init.body)) }
    return json(current)
  })
  const { user } = await openEventAction('Edit')
  const edit = within(screen.getByRole('form', { name: 'Edit event' }))
  expect(edit.getByLabelText('Event code')).toHaveValue(event.eventCode)
  expect(edit.getByLabelText('Event name')).toHaveValue(event.name)
  expect(edit.getByLabelText('Category')).toHaveValue(event.category)
  expect(edit.getByLabelText('Venue')).toHaveValue(event.venue)
  expect(edit.getByLabelText('Ticket price (₹)')).toHaveValue(
    '92233720368547758.07',
  )
  expect(
    new Date(
      (edit.getByLabelText('Starts at') as HTMLInputElement).value,
    ).toISOString(),
  ).toBe(original.startsAt)
  expect(edit.queryByLabelText('Initial seats')).not.toBeInTheDocument()
  fireEvent.change(edit.getByLabelText('Event name'), {
    target: { value: 'Updated concert' },
  })
  fireEvent.change(edit.getByLabelText('Event code'), {
    target: { value: 'MUSIC-2' },
  })
  await user.click(edit.getByRole('button', { name: 'Save changes' }))
  expect(await screen.findByText('Event updated.')).toBeVisible()
  expect(
    await screen.findByRole('heading', { name: 'Updated concert' }),
  ).toBeVisible()
  const update = fetch.mock.calls.find(([, init]) => init?.method === 'PUT')!
  expect(update[0]).toBe(`/api/events/${event.id}`)
  expect(JSON.parse(String(update[1]?.body))).toEqual({
    eventCode: 'MUSIC-2',
    name: 'Updated concert',
    venue: event.venue,
    category: event.category,
    startsAt: original.startsAt,
    ticketPricePaise: original.ticketPricePaise,
  })
})

it('reports update conflicts and a network failure while retaining unsaved changes', async () => {
  let attempts = 0
  const fetch = mockApi((_url, init) => {
    if (init?.method !== 'PUT') return json([event])
    if (++attempts === 1)
      return json({ error: 'Event code already exists' }, 409)
    return Promise.reject(new TypeError('Network error'))
  })
  const { user } = await openEventAction('Edit')
  const edit = within(screen.getByRole('form', { name: 'Edit event' }))
  fireEvent.change(edit.getByLabelText('Event code'), {
    target: { value: 'MUSIC-2' },
  })
  const save = edit.getByRole('button', { name: 'Save changes' })
  await user.click(save)
  expect(await edit.findByRole('alert')).toHaveTextContent(
    'Event code already exists',
  )
  await user.click(save)
  expect(await edit.findByRole('alert')).toHaveTextContent('Unable to connect')
  expect(edit.getByLabelText('Event code')).toHaveValue('MUSIC-2')
  expect(screen.queryByText('Event updated.')).not.toBeInTheDocument()
  expect(
    fetch.mock.calls.filter(([url]) => url === '/api/events/admin'),
  ).toHaveLength(1)
})

it('requires confirmation before deletion and restores focus on dismissal', async () => {
  const fetch = mockApi(() => json([event]))
  const { user, trigger } = await openEventAction('Delete')
  const confirmation = within(
    screen.getByRole('form', { name: 'Delete event' }),
  )
  expect(confirmation.getByText(new RegExp(event.name))).toHaveTextContent(
    event.eventCode,
  )
  expect(confirmation.getByRole('button', { name: 'Cancel' })).toHaveFocus()
  expect(fetch.mock.calls.some(([, init]) => init?.method === 'DELETE')).toBe(
    false,
  )
  await user.keyboard('{Enter}')
  expect(
    screen.queryByRole('form', { name: 'Delete event' }),
  ).not.toBeInTheDocument()
  expect(trigger).toHaveFocus()
  expect(fetch.mock.calls.some(([, init]) => init?.method === 'DELETE')).toBe(
    false,
  )
})

it('handles empty deletion responses, prevents duplicates and refreshes the list', async () => {
  let complete!: (response: Response) => void
  let deleted = false
  const fetch = mockApi((_url, init) => {
    if (init?.method === 'DELETE')
      return new Promise((resolve) => {
        complete = resolve
      })
    return json(deleted ? [] : [event])
  })
  const { user } = await openEventAction('Delete')
  const form = screen.getByRole('form', { name: 'Delete event' })
  await user.click(
    within(form).getByRole('button', { name: 'Confirm deletion' }),
  )
  fireEvent.submit(form)
  const deletions = fetch.mock.calls.filter(
    ([, init]) => init?.method === 'DELETE',
  )
  expect(deletions).toHaveLength(1)
  expect(deletions[0][0]).toBe(`/api/events/${event.id}`)
  deleted = true
  await act(async () => complete(new Response(null, { status: 204 })))
  expect(await screen.findByText('Event deleted.')).toBeVisible()
  expect(
    await screen.findByRole('heading', { name: 'No events yet' }),
  ).toBeVisible()
})

it('reports a deletion conflict and leaves the event in the list', async () => {
  mockApi((_url, init) =>
    init?.method === 'DELETE'
      ? json({ error: 'Event has confirmed bookings' }, 409)
      : json([event]),
  )
  const { user } = await openEventAction('Delete')
  const confirmation = within(
    screen.getByRole('form', { name: 'Delete event' }),
  )
  await user.click(
    confirmation.getByRole('button', { name: 'Confirm deletion' }),
  )
  expect(await confirmation.findByRole('alert')).toHaveTextContent(
    'Event has confirmed bookings',
  )
  expect(screen.queryByText('Event deleted.')).not.toBeInTheDocument()
  await user.click(confirmation.getByRole('button', { name: 'Cancel' }))
  expect(screen.getByRole('heading', { name: event.name })).toBeVisible()
})

it('adds seats through the inventory endpoint once and displays server inventory after refresh', async () => {
  let complete!: (response: Response) => void
  let current = event
  const fetch = mockApi((_url, init) =>
    init?.method === 'POST'
      ? new Promise((resolve) => {
          complete = resolve
        })
      : json([current]),
  )
  const { user } = await openEventAction('Add seats to')
  const form = screen.getByRole('form', { name: 'Add seats' })
  const inventory = within(form)
  expect(inventory.getByText('8 of 40 seats available.')).toBeVisible()
  await user.type(inventory.getByLabelText('Seats to add'), '2')
  await user.click(inventory.getByRole('button', { name: 'Add seats' }))
  fireEvent.submit(form)
  const additions = fetch.mock.calls.filter(
    ([, init]) => init?.method === 'POST',
  )
  expect(additions).toHaveLength(1)
  expect(additions[0][0]).toBe(`/api/events/${event.id}/add-seats`)
  expect(JSON.parse(String(additions[0][1]?.body))).toEqual({ quantity: 2 })
  // The refreshed inventory also includes a concurrent customer booking.
  current = { ...event, availableSeats: 9, totalSeats: 42 }
  await act(async () => complete(json(current)))
  expect(await screen.findByText('Seats added.')).toBeVisible()
  expect(await screen.findByText('9 of 42')).toBeVisible()
})

it('rejects zero, fractional and overflowing additions and displays server eligibility and capacity errors', async () => {
  let attempts = 0
  const fetch = mockApi((_url, init) => {
    if (init?.method !== 'POST')
      return json([{ ...event, totalSeats: 2147483646 }])
    return ++attempts === 1
      ? json({ error: 'Capacity exceeds the supported limit' }, 400)
      : json({ error: 'Event has started' }, 409)
  })
  const { user } = await openEventAction('Add seats to')
  const inventory = within(screen.getByRole('form', { name: 'Add seats' }))
  const input = inventory.getByLabelText('Seats to add')
  const submit = inventory.getByRole('button', { name: 'Add seats' })
  for (const value of ['0', '0.5', '2']) {
    fireEvent.change(input, { target: { value } })
    await user.click(submit)
    expect(inventory.getByRole('alert')).toHaveTextContent(
      'Enter a whole number from 1 to 1',
    )
  }
  expect(fetch.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(
    false,
  )
  fireEvent.change(input, { target: { value: '1' } })
  await user.click(submit)
  expect(await inventory.findByRole('alert')).toHaveTextContent(
    'Capacity exceeds the supported limit',
  )
  await user.click(submit)
  expect(await inventory.findByRole('alert')).toHaveTextContent(
    'Event has started',
  )
  expect(screen.queryByText('Seats added.')).not.toBeInTheDocument()
})

it('keeps past events editable and prevents opening seat addition for events that have started', async () => {
  mockApi(() => json([{ ...event, startsAt: '2020-01-01T12:00:00.000Z' }]))
  storeAdmin()
  openApp('/admin/events')
  expect(
    await screen.findByRole('button', { name: /add seats to/i }),
  ).toBeDisabled()
  expect(screen.getByRole('button', { name: /^edit/i })).toBeEnabled()
  expect(screen.getByRole('button', { name: /^delete/i })).toBeEnabled()
  expect(screen.getByText('Event has started.')).toBeVisible()
})

it.each([201, 401])(
  'ignores a pending mutation response (%s) after a new sign-in with the same token',
  async (status) => {
    let complete!: (response: Response) => void
    let reads = 0
    mockApi((url, init) => {
      if (url.endsWith('/login')) return json(adminSession)
      if (init?.method === 'POST')
        return new Promise((resolve) => {
          complete = resolve
        })
      return json(
        ++reads === 1 ? [] : [{ ...event, name: 'Current session event' }],
      )
    })
    const { user, view, submit } = await openCreate()
    fillCreation(view)
    await user.click(submit)
    await user.click(screen.getByRole('button', { name: 'Account' }))
    await user.click(screen.getByRole('button', { name: 'Log out' }))
    await user.type(screen.getByLabelText('Email'), adminSession.user.email)
    await user.type(screen.getByLabelText('Password'), 'long-test-password')
    await user.click(screen.getByRole('button', { name: 'Log in' }))
    expect(
      await screen.findByRole('heading', { name: 'Current session event' }),
    ).toBeVisible()
    await act(async () =>
      complete(
        json(
          status === 201 ? event : { error: 'Authentication required' },
          status,
        ),
      ),
    )
    expect(
      screen.getByRole('heading', { name: 'Current session event' }),
    ).toBeVisible()
    expect(screen.queryByText('Event created.')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Account' }))
    expect(screen.getByRole('button', { name: 'Log out' })).toBeVisible()
    expect(reads).toBe(2)
  },
)

it.each(['0001-01-01T00:00:00.123Z', '9999-12-31T23:59:59.123Z'])(
  'can edit an event at the supported UTC boundary (%s)',
  async (startsAt) => {
    const fetch = mockApi((_url, init) =>
      init?.method === 'PUT'
        ? json({ ...event, startsAt })
        : json([{ ...event, startsAt }]),
    )
    const { user } = await openEventAction('Edit')
    const edit = within(screen.getByRole('form', { name: 'Edit event' }))
    expect(edit.getByLabelText('Starts at')).not.toHaveValue('')
    await user.click(edit.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByText('Event updated.')).toBeVisible()
    const update = fetch.mock.calls.find(([, init]) => init?.method === 'PUT')!
    expect(JSON.parse(String(update[1]?.body)).startsAt).toBe(startsAt)
  },
)
