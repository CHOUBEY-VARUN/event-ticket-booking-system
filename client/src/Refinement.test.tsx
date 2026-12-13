import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { booking, event, json, mockApi, openApp } from './test/helpers'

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
