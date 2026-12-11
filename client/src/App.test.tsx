import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('Application shell', () => {
  it('identifies the application with a visible primary heading', () => {
    render(<App />)

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Event Ticket Booking System',
      }),
    ).toBeVisible()
  })
})
