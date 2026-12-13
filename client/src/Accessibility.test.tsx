import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { booking, event, json, mockApi, openApp } from './test/helpers'

beforeEach(() => localStorage.clear())
afterEach(() => vi.unstubAllGlobals())
describe('Accessible navigation and guidance', () => {
  it('moves focus to the main content when customer routes change', async () => {
    mockApi(() => json([]))
    openApp('/', true)
    await userEvent.click(screen.getByRole('link', { name: 'My bookings' }))
    expect(screen.getByRole('main')).toHaveFocus()
    expect(document.title).toBe('My bookings · FrontRow')
  })
  it('focuses the safe cancellation choice then restores focus when keeping tickets', async () => {
    mockApi(() => json([booking]))
    openApp('/bookings', true)
    await userEvent.click(
      await screen.findByRole('button', { name: 'Cancel booking' }),
    )
    expect(screen.getByRole('button', { name: 'Keep tickets' })).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    expect(screen.getByRole('button', { name: 'Cancel booking' })).toHaveFocus()
    expect(
      screen.queryByRole('button', { name: 'Confirm cancellation' }),
    ).not.toBeInTheDocument()
  })
  it('explains unavailable inventory without suggesting an impossible quantity', async () => {
    mockApi(() => json([{ ...event, availableSeats: 0 }]))
    openApp('/events/' + event.id, true)
    expect(
      await screen.findByText('No tickets are currently available.'),
    ).toBeVisible()
    expect(
      screen.queryByText('Choose a whole number from 1 to 0.'),
    ).not.toBeInTheDocument()
  })
})
