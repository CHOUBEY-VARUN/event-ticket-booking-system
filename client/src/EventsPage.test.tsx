import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { event, json, mockApi, openApp } from './test/helpers'

beforeEach(() => localStorage.clear())
afterEach(() => vi.unstubAllGlobals())
describe('Event discovery', () => {
  it('loads real events and displays supported metadata and exact prices', async () => {
    mockApi(() => json([event]))
    openApp('/', true)
    expect(
      await screen.findByRole('heading', { name: event.name }),
    ).toBeVisible()
    expect(screen.getByText('City Hall')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Music' })).toBeVisible()
    expect(within(screen.getByRole('article', { name: event.name })).getByText('Music')).toBeVisible()
    expect(screen.getByText('8 seats left')).toBeVisible()
    expect(screen.getAllByText('₹100.10').length).toBeGreaterThan(0)
    expect(screen.getByText(/Times shown in/)).toBeVisible()
    expect(document.querySelector('time')).toHaveAttribute(
      'datetime',
      event.startsAt,
    )
  })
  it('shows loading followed by an empty result', async () => {
    let finish!: (value: Response) => void
    mockApi(
      () =>
        new Promise((resolve) => {
          finish = resolve
        }),
    )
    openApp('/', true)
    expect(screen.getByRole('status')).toHaveTextContent('Loading events')
    await act(async () => finish(json([])))
    expect(await screen.findByText('No events found')).toBeVisible()
  })
  it('displays a failure and retries the request', async () => {
    const api = mockApi(() => json({ error: 'Events unavailable' }, 500))
    openApp('/', true)
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Events unavailable',
    )
    api.mockImplementation(() => Promise.resolve(json([event])))
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(
      await screen.findByRole('heading', { name: event.name }),
    ).toBeVisible()
  })
  it('combines every supported filter, converts price/date exactly and resets', async () => {
    const api = mockApi(() => json([]))
    openApp('/', true)
    await screen.findByText('No events found')
    fireEvent.change(screen.getByLabelText('Event name'), {
      target: { value: 'concert' },
    })
    await userEvent.click(screen.getByRole('button', { name: 'Filters' }))
    fireEvent.change(screen.getByLabelText('Venue'), {
      target: { value: 'Hall' },
    })
    fireEvent.change(screen.getByLabelText('Category'), {
      target: { value: 'Music' },
    })
    fireEvent.change(screen.getByLabelText('From'), {
      target: { value: '2099-06-01T10:00' },
    })
    fireEvent.change(screen.getByLabelText('To'), {
      target: { value: '2099-06-30T22:00' },
    })
    fireEvent.change(screen.getByLabelText('Min price (₹)'), {
      target: { value: '0.01' },
    })
    fireEvent.change(screen.getByLabelText('Max price (₹)'), {
      target: { value: '100.10' },
    })
    await userEvent.click(screen.getByRole('button', { name: 'Apply filters' }))
    await waitFor(() =>
      expect(
        api.mock.calls.some(([url]) => {
          const query = new URL(url, 'http://localhost').searchParams
          return (
            url.startsWith('/api/events/search?') &&
            query.get('name') === 'concert' &&
            query.get('venue') === 'Hall' &&
            query.get('category') === 'Music' &&
            query.get('minPricePaise') === '1' &&
            query.get('maxPricePaise') === '10010' &&
            query.get('from') === new Date('2099-06-01T10:00').toISOString() &&
            query.get('to') === new Date('2099-06-30T22:00').toISOString()
          )
        }),
      ).toBe(true),
    )
    await userEvent.click(screen.getByRole('button', { name: 'Reset filters' }))
    await waitFor(() => expect(api.mock.calls.at(-1)?.[0]).toBe('/api/events'))
    expect(screen.getByLabelText('Event name')).toHaveValue('')
  })
  it('rejects invalid and reversed filter ranges without an API request', async () => {
    const api = mockApi(() => json([]))
    openApp('/', true)
    await screen.findByText('No events found')
    await userEvent.click(screen.getByRole('button', { name: 'Filters' }))
    fireEvent.change(screen.getByLabelText('Min price (₹)'), {
      target: { value: '1.001' },
    })
    await userEvent.click(screen.getByRole('button', { name: 'Apply filters' }))
    expect(screen.getByRole('alert')).toHaveTextContent(/two decimal places/)
    expect(screen.getByLabelText('Min price (₹)')).toHaveAccessibleDescription(/two decimal places/)
    fireEvent.change(screen.getByLabelText('Min price (₹)'), {
      target: { value: '100' },
    })
    fireEvent.change(screen.getByLabelText('Max price (₹)'), {
      target: { value: '10' },
    })
    await userEvent.click(screen.getByRole('button', { name: 'Apply filters' }))
    expect(screen.getByRole('alert')).toHaveTextContent(/Minimum price/)
    expect(api).toHaveBeenCalledTimes(1)
  })
  it('prevents stale responses from replacing a newer search result', async () => {
    let finishOld!: (value: Response) => void
    mockApi((url) =>
      url.includes('name=old')
        ? new Promise((resolve) => {
            finishOld = resolve
          })
        : json(
            url.includes('name=new') ? [{ ...event, name: 'New result' }] : [],
          ),
    )
    openApp('/', true)
    await screen.findByText('No events found')
    fireEvent.change(screen.getByLabelText('Event name'), {
      target: { value: 'old' },
    })
    await userEvent.click(screen.getByRole('button', { name: 'Search' }))
    fireEvent.change(screen.getByLabelText('Event name'), {
      target: { value: 'new' },
    })
    await userEvent.click(screen.getByRole('button', { name: 'Search' }))
    expect(
      await screen.findByRole('heading', { name: 'New result' }),
    ).toBeVisible()
    await act(async () => finishOld(json([{ ...event, name: 'Old result' }])))
    expect(
      screen.queryByRole('heading', { name: 'Old result' }),
    ).not.toBeInTheDocument()
  })
  it('identifies sold-out and started events and disables purchases', async () => {
    mockApi(() =>
      json([
        { ...event, availableSeats: 0 },
        {
          ...event,
          id: '44444444-4444-4444-8444-444444444444',
          name: 'Past event',
          startsAt: '2020-01-01T00:00:00.000Z',
        },
      ]),
    )
    openApp('/', true)
    expect(await screen.findByText('Sold out')).toBeVisible()
    expect(screen.getByText('Event started')).toBeVisible()
    expect(
      screen
        .getAllByRole('button', { name: 'Book tickets' })
        .every((button) => button.hasAttribute('disabled')),
    ).toBe(true)
  })
})
