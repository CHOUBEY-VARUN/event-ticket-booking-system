import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { booking, event, json, mockApi, openApp } from './test/helpers'
import { EventArtwork } from './EventArtwork'

beforeEach(() => localStorage.clear())
afterEach(() => vi.unstubAllGlobals())

it('opens advanced filters and restores focus on Escape', async () => {
  mockApi(() => json([]))
  openApp('/', true)
  const trigger = screen.getByRole('button', {name: 'Filters'})
  expect(screen.queryByLabelText('Venue')).not.toBeInTheDocument()
  await userEvent.click(trigger)
  expect(screen.getByLabelText('Venue')).toHaveFocus()
  await userEvent.keyboard('{Escape}')
  expect(trigger).toHaveFocus()
  expect(screen.queryByLabelText('Venue')).not.toBeInTheDocument()
})

it('loads event details directly and updates the exact total with the stepper', async () => {
  mockApi(() => json([event]))
  openApp('/events/' + event.id, true)
  expect(await screen.findByRole('heading', {name: event.name})).toBeVisible()
  expect(screen.getByRole('button', {name: 'Remove one ticket'})).toBeDisabled()
  await userEvent.click(screen.getByRole('button', {name: 'Add one ticket'}))
  expect(screen.getByLabelText('Ticket quantity')).toHaveValue(2)
  expect(screen.getByText('₹200.20')).toBeVisible()
  await userEvent.click(screen.getByRole('button', { name: 'Remove one ticket' }))
  expect(screen.getByLabelText('Ticket quantity')).toHaveValue(1)
})

it('offers an empty state when no tickets match a booking status', async () => {
  mockApi(() => json([booking]))
  openApp('/bookings', true)
  await screen.findByRole('heading', {name: booking.event.name})
  await userEvent.click(screen.getByRole('button', {name: 'Cancelled'}))
  expect(screen.getByRole('heading', {name: 'No cancelled bookings'})).toBeVisible()
  await userEvent.click(screen.getByRole('button', {name: 'Confirmed'}))
  expect(screen.getByRole('heading', {name: booking.event.name})).toBeVisible()
})

it('preserves a filter draft across dismissal and clears it on reset', async () => {
  mockApi(() => json([event]))
  openApp('/', true)
  const filters = screen.getByRole('button', { name: 'Filters' })
  await userEvent.click(filters)
  await userEvent.type(screen.getByLabelText('Venue'), 'City Hall')
  await userEvent.keyboard('{Escape}')
  await userEvent.click(filters)
  expect(screen.getByLabelText('Venue')).toHaveValue('City Hall')
  await userEvent.click(screen.getByRole('button', { name: 'Reset filters' }))
  expect(screen.getByLabelText('Venue')).toHaveValue('')
})

it('uses the API category spelling and synchronizes the free-text filter', async () => {
  const api = mockApi(() => json([{ ...event, category: 'Community Dance' }]))
  openApp('/', true)
  await userEvent.click(await screen.findByRole('button', { name: 'Community Dance' }))
  expect(api.mock.calls.at(-1)?.[0]).toBe('/api/events/search?category=Community+Dance')
  expect(screen.getByRole('button', { name: 'Community Dance' })).toHaveAttribute('aria-pressed', 'true')
  await userEvent.click(screen.getByRole('button', { name: 'Filters' }))
  expect(screen.getByLabelText('Category')).toHaveValue('Community Dance')
})

it('uses stable decorative fallback art and recognizes illustrated aliases', () => {
  const { container, rerender } = render(<EventArtwork category="Community" />)
  const palette = container.firstElementChild?.getAttribute('data-palette')
  expect(palette).toMatch(/^[0-3]$/)
  expect(container.querySelector('img')).toBeNull()
  rerender(<EventArtwork category=" COMMUNITY " />)
  expect(container.firstElementChild).toHaveAttribute('data-palette', palette)
  rerender(<EventArtwork category=" Theater " />)
  const image = container.querySelector('img')!
  expect(image).toHaveAttribute('alt', '')
  fireEvent.error(image)
  expect(image).not.toBeVisible()
  expect(container.firstElementChild).toHaveAttribute('data-palette')
})

it('opens the account disclosure from navigation and restores focus on Escape', async () => {
  mockApi(() => json([]))
  openApp('/', true)
  const account = screen.getByRole('button', { name: 'Account' })
  await userEvent.click(account)
  await userEvent.tab()
  expect(screen.getByRole('button', { name: 'Log out' })).toHaveFocus()
  await userEvent.keyboard('{Escape}')
  expect(account).toHaveFocus()
  expect(account).toHaveAttribute('aria-expanded', 'false')
  await userEvent.click(account)
  await userEvent.tab()
  await userEvent.tab()
  expect(account).toHaveAttribute('aria-expanded', 'false')
})

it('drops invalid link filters and supports removing an active chip and clearing the remaining filters', async () => {
  const api = mockApi(() => json([event]))
  openApp('/?minPrice=2.999&category=Sports', true)
  expect(await screen.findByRole('heading', { name: event.name })).toBeVisible()
  expect(api.mock.calls.map(([url]) => url)).toEqual(['/api/events'])
  expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true')
  await userEvent.click(screen.getByRole('button', { name: 'Reset filters' }))
  expect(screen.queryByText(/Some filters in this link/)).not.toBeInTheDocument()
  await userEvent.type(screen.getByRole('searchbox'), 'Evening')
  await userEvent.click(screen.getByRole('button', { name: 'Search' }))
  await userEvent.click(screen.getByRole('button', { name: 'Music' }))
  await userEvent.click(screen.getByRole('button', { name: /Remove Category/ }))
  expect(screen.queryByRole('button', { name: /Remove Category/ })).not.toBeInTheDocument()
  expect(api.mock.calls.at(-1)?.[0]).toBe('/api/events/search?name=Evening')
  await userEvent.click(screen.getByRole('button', { name: 'Reset filters' }))
  expect(screen.getByRole('searchbox')).toHaveValue('')
  expect(api.mock.calls.at(-1)?.[0]).toBe('/api/events')
})
