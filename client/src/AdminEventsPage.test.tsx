import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { adminSession, storeAdmin } from './test/admin'
import {
  event,
  json,
  loginResponse,
  mockApi,
  openApp,
  sessionKey,
} from './test/helpers'

it('loads upcoming and past events with metadata and inventory', async () => {
  const past = {
    ...event,
    id: '22222222-2222-4222-8222-222222222223',
    eventCode: 'PAST-MUSIC',
    name: 'Past concert',
    startsAt: '2020-06-15T13:30:00.000Z',
  }
  let finish!: (response: Response) => void
  const fetch = mockApi(
    () =>
      new Promise((resolve) => {
        finish = resolve
      }),
  )
  storeAdmin()
  openApp('/admin/events')
  expect(screen.getByRole('status')).toHaveTextContent('Loading events')
  await act(async () => finish(json([past, event])))
  expect(screen.getByRole('heading', { name: event.name })).toBeVisible()
  expect(screen.getByRole('heading', { name: past.name })).toBeVisible()
  expect(screen.getByText(event.eventCode)).toBeVisible()
  expect(screen.getByText(past.eventCode)).toBeVisible()
  expect(screen.getAllByText('₹100.10')).toHaveLength(2)
  expect(screen.getAllByText('8 of 40')).toHaveLength(2)
  expect(screen.getAllByText(event.venue)).toHaveLength(2)
  expect(fetch).toHaveBeenCalledWith(
    '/api/events/admin',
    expect.objectContaining({
      headers: expect.objectContaining({
        Authorization: `Bearer ${adminSession.token}`,
      }),
    }),
  )
})

it('shows server authorization errors and retries into the empty state', async () => {
  let calls = 0
  mockApi(() =>
    ++calls === 1
      ? json({ error: 'Administrator access required' }, 403)
      : json([]),
  )
  storeAdmin()
  openApp('/admin/events')
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Administrator access required',
  )
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
  expect(
    await screen.findByRole('heading', { name: 'No events yet' }),
  ).toBeVisible()
})

it('discards an old administrator list response after signing in as a customer', async () => {
  let finish!: (response: Response) => void
  mockApi((url) =>
    url.endsWith('/login')
      ? json(loginResponse)
      : new Promise((resolve) => {
          finish = resolve
        }),
  )
  const user = userEvent.setup()
  storeAdmin()
  openApp('/admin/events')
  expect(screen.getByRole('status')).toHaveTextContent('Loading events')
  await user.click(screen.getByRole('button', { name: 'Account' }))
  await user.click(screen.getByRole('button', { name: 'Log out' }))
  await user.type(screen.getByLabelText('Email'), loginResponse.user.email)
  await user.type(screen.getByLabelText('Password'), 'long-test-password')
  await user.click(screen.getByRole('button', { name: 'Log in' }))
  expect(
    await screen.findByRole('heading', { name: 'Access denied' }),
  ).toBeVisible()
  await act(async () => finish(json([event])))
  expect(screen.queryByText(event.name)).not.toBeInTheDocument()
  expect(
    screen.queryByRole('link', { name: 'Manage events' }),
  ).not.toBeInTheDocument()
})

it('closes the administrator dashboard when the browser session is replaced in another tab', async () => {
  mockApi(() => json([event]))
  storeAdmin()
  openApp('/admin/events')
  expect(await screen.findByRole('heading', { name: event.name })).toBeVisible()

  const replacement = JSON.stringify(loginResponse)
  await act(async () => {
    localStorage.setItem(sessionKey, replacement)
    window.dispatchEvent(
      new StorageEvent('storage', {
        key: sessionKey,
        newValue: replacement,
        storageArea: localStorage,
      }),
    )
  })
  expect(screen.getByRole('alert')).toHaveTextContent(
    'Administrator access required',
  )
  expect(
    screen.queryByRole('heading', { name: event.name }),
  ).not.toBeInTheDocument()
  expect(
    screen.queryByRole('link', { name: 'Manage events' }),
  ).not.toBeInTheDocument()
  expect(localStorage.getItem(sessionKey)).toBe(replacement)
})

it('keeps a replacement stored by another tab when an old 401 arrives before the storage event', async () => {
  let finish!: (response: Response) => void
  mockApi(
    () =>
      new Promise((resolve) => {
        finish = resolve
      }),
  )
  storeAdmin()
  openApp('/admin/events')
  expect(screen.getByRole('status')).toHaveTextContent('Loading events')
  const replacement = JSON.stringify(loginResponse)
  localStorage.setItem(sessionKey, replacement)
  await act(async () => finish(json({ error: 'Authentication required' }, 401)))
  expect(localStorage.getItem(sessionKey)).toBe(replacement)
  expect(screen.getByRole('alert')).toHaveTextContent(
    'Administrator access required',
  )
})
