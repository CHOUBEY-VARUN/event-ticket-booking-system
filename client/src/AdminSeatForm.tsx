import { useId } from 'react'
import { maxEventSeats } from './api'
import type { TicketEvent } from './api'
import { AdminMutationForm } from './AdminMutationForm'

export function AdminSeatForm({
  event,
  onCancel,
  onSuccess,
}: {
  event: TicketEvent
  onCancel: () => void
  onSuccess: () => void
}) {
  const helpId = useId()
  const maximum = maxEventSeats - event.totalSeats

  function prepare(form: FormData) {
    const value = String(form.get('quantity') ?? '')
    const quantity = Number(value)
    if (!/^\d+$/.test(value) || quantity < 1 || quantity > maximum)
      throw new Error(`Enter a whole number from 1 to ${maximum}.`)
    return { method: 'POST', body: JSON.stringify({ quantity }) }
  }

  return (
    <AdminMutationForm
      title="Add seats"
      submitLabel="Add seats"
      prepare={prepare}
      path={`/events/${event.id}/add-seats`}
      onCancel={onCancel}
      onSuccess={onSuccess}
    >
      <p>
        <strong>
          {event.name} ({event.eventCode})
        </strong>
      </p>
      <p className="muted">
        {event.availableSeats} of {event.totalSeats} seats available.
      </p>
      <div className="admin-quantity">
        <label>
          Seats to add
          <input
            name="quantity"
            type="number"
            min={1}
            max={maximum}
            step={1}
            required
            aria-describedby={helpId}
          />
        </label>
        <p id={helpId} className="field-help">
          Add between 1 and {maximum.toLocaleString('en-IN')} seats.
        </p>
      </div>
    </AdminMutationForm>
  )
}
