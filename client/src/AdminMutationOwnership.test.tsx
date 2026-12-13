import { act, fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { storeAdmin } from './test/admin'
import { event, json, mockApi, openApp } from './test/helpers'

afterEach(() => vi.unstubAllGlobals())

it.each(['creation first', 'edit first', 'edit fails', 'creation fails'] as const)(
  'keeps concurrent administrator mutation feedback separate when %s', async (order) => {
    let finishCreate!: (response: Response) => void
    let finishEdit!: (response: Response) => void
    let editSignal: AbortSignal | null | undefined
    let editName = event.name
    mockApi((_url, init) => {
      if (init?.method === 'POST') return new Promise((resolve) => { finishCreate = resolve })
      if (init?.method === 'PUT') {
        editSignal = init.signal
        return new Promise((resolve) => { finishEdit = resolve })
      }
      return json([{ ...event, name: editName }])
    })
    storeAdmin()
    const user = userEvent.setup()
    openApp('/admin/events')
    const create = within(screen.getByRole('form', { name: 'Create event' }))
    const fields = [
      ['Event code', 'NEW-EVENT'], ['Event name', 'New event'],
      ['Venue', 'Hall'], ['Category', 'Music'], ['Starts at', '2099-06-15T13:30'],
      ['Ticket price (₹)', '5.00'], ['Initial seats', '5'],
    ]
    for (const [label, value] of fields)
      fireEvent.change(create.getByLabelText(label), { target: { value } })
    await user.click(create.getByRole('button', { name: 'Create event' }))
    expect(create.getByRole('button', { name: 'Saving…' })).toBeDisabled()
    await user.click(await screen.findByRole('button', { name: /^Edit Evening concert/ }))
    const dialog = screen.getByRole('dialog', { name: 'Edit event' })
    const edit = within(dialog)
    fireEvent.change(edit.getByLabelText('Event name'), { target: { value: 'Updated concert' } })
    await user.click(edit.getByRole('button', { name: 'Save changes' }))
    fireEvent(dialog, new Event('cancel', { cancelable: true }))
    expect(dialog).toBeVisible()

    if (order === 'edit first') {
      editName = 'Updated concert'
      await act(async () => finishEdit(json({}, 200)))
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(create.getByRole('button', { name: 'Saving…' })).toBeDisabled()
      await user.click(await screen.findByRole('button', { name: /^Edit Updated concert/ }))
      const newer = screen.getByRole('dialog', { name: 'Edit event' })
      await act(async () => finishCreate(json({}, 201)))
      expect(newer).toBeVisible()
      expect(within(newer).getByLabelText('Event name')).toHaveValue('Updated concert')
      return
    }

    await act(async () => finishCreate(order === 'creation fails'
      ? json({ error: 'Event code already exists' }, 409)
      : json({}, 201)))
    expect(dialog).toBeVisible()
    expect(edit.getByRole('button', { name: 'Saving…' })).toBeDisabled()
    expect(editSignal?.aborted).toBe(false)
    if (order === 'edit fails') {
      await act(async () => finishEdit(json({ error: 'Edit rejected' }, 409)))
      expect(edit.getByRole('alert')).toHaveTextContent('Edit rejected')
      expect(edit.getByLabelText('Event name')).toHaveValue('Updated concert')
      expect(screen.getByText('Event created.')).toBeVisible()
    } else {
      editName = 'Updated concert'
      await act(async () => finishEdit(json({}, 200)))
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(screen.getByRole('heading', { name: 'Updated concert' })).toBeVisible()
      expect(screen.getByText('Event updated.')).toBeVisible()
      expect(order === 'creation fails'
        ? create.getByRole('alert')
        : screen.getByText('Event created.')).toBeVisible()
      if (order === 'creation fails')
        expect(create.getByLabelText('Event code')).toHaveAccessibleDescription(/Event code already exists/)
    }
  },
)
