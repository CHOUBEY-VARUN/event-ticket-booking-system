import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { mockApi, openApp } from './test/helpers'
import { storeAdmin } from './test/admin'

it('sends unauthenticated visitors to login', async () => {
  const fetch = mockApi()
  openApp('/admin/events')
  expect(
    await screen.findByRole('heading', { name: 'Welcome back' }),
  ).toBeVisible()
  expect(fetch).not.toHaveBeenCalled()
})

it('denies a regular user direct access and hides the admin link', async () => {
  const fetch = mockApi()
  openApp('/admin/events', true)
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Administrator access required',
  )
  expect(
    screen.queryByRole('link', { name: 'Manage events' }),
  ).not.toBeInTheDocument()
  expect(fetch).not.toHaveBeenCalled()
})

it('exposes admin navigation only while the administrator is signed in', async () => {
  mockApi()
  storeAdmin()
  openApp('/admin/events')
  expect(
    await screen.findByRole('heading', { name: 'Manage events' }),
  ).toBeVisible()
  expect(screen.getByRole('link', { name: 'Manage events' })).toHaveAttribute(
    'aria-current',
    'page',
  )
  await userEvent.click(screen.getByRole('button', { name: 'Account' }))
  await userEvent.click(screen.getByRole('button', { name: 'Log out' }))
  expect(
    await screen.findByRole('heading', { name: 'Welcome back' }),
  ).toBeVisible()
  expect(
    screen.queryByRole('link', { name: 'Manage events' }),
  ).not.toBeInTheDocument()
})
