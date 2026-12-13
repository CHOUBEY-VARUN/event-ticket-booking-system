import { useEffect, useRef, useState } from 'react'
import { maxEventSeats } from './api'
import type { TicketEvent } from './api'
import { AdminEventForm } from './AdminEventForm'
import { AdminSeatForm } from './AdminSeatForm'
import { AdminMutationForm } from './AdminMutationForm'
import { formatDate, formatMoney } from './format'
import { Empty, Feedback } from './ui'
import { useNow, useResource } from './useResource'
import { EventArtwork } from './EventArtwork'

type AdminAction = { kind: 'edit' | 'delete' | 'seats'; event: TicketEvent }

function EventRow({
  event,
  now,
  open,
}: {
  event: TicketEvent
  now: number
  open: (action: AdminAction, trigger: HTMLButtonElement) => void
}) {
  const seatRestriction =
    Date.parse(event.startsAt) <= now
      ? 'Event has started.'
      : event.totalSeats >= maxEventSeats
        ? 'Seat capacity limit reached.'
        : ''
  return (
    <li className="panel admin-event">
      <div className="admin-event-title">
        <EventArtwork category={event.category} thumbnail />
        <div>
          <h3>{event.name}</h3>
          <p className="event-code">{event.eventCode}</p>
          <p className="muted">{event.category}</p>
        </div>
      </div>
      <dl className="admin-event-details">
        <div>
          <dt>Venue</dt>
          <dd>{event.venue}</dd>
        </div>
        <div>
          <dt>Starts</dt>
          <dd>
            <time dateTime={event.startsAt}>{formatDate(event.startsAt)}</time>
          </dd>
        </div>
        <div>
          <dt>Ticket price</dt>
          <dd>{formatMoney(event.ticketPricePaise)}</dd>
        </div>
        <div>
          <dt>Available seats</dt>
          <dd className={event.availableSeats === 0 ? 'unavailable' : event.availableSeats <= 15 ? 'low' : undefined}>
            {event.availableSeats} of {event.totalSeats}
            {event.availableSeats === 0 ? ' · Sold out' : ''}
          </dd>
        </div>
      </dl>
      <div className="admin-actions">
        <button
          className="button"
          aria-label={`Edit ${event.name} (${event.eventCode})`}
          onClick={(e) => open({ kind: 'edit', event }, e.currentTarget)}
        >
          Edit
        </button>
        <button
          className="button"
          aria-label={`Add seats to ${event.name} (${event.eventCode})`}
          disabled={Boolean(seatRestriction)}
          onClick={(e) => open({ kind: 'seats', event }, e.currentTarget)}
        >
          Add seats
        </button>
        <button
          className="button danger"
          aria-label={`Delete ${event.name} (${event.eventCode})`}
          onClick={(e) => open({ kind: 'delete', event }, e.currentTarget)}
        >
          Delete
        </button>
        {seatRestriction && (
          <p className="field-help admin-seat-restriction">{seatRestriction}</p>
        )}
      </div>
    </li>
  )
}

export function AdminEventsPage() {
  const { data, loading, error, refresh } =
    useResource<TicketEvent[]>('/events/admin', true)
  const now = useNow()
  const [action, setAction] = useState<AdminAction | null>(null)
  const [dialogNotice, setDialogNotice] = useState('')
  const [creationNotice, setCreationNotice] = useState('')
  const [creation, setCreation] = useState(0)
  const heading = useRef<HTMLHeadingElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const activeDialog = useRef<AdminAction | null>(null)
  const restoreFocus = useRef<'trigger' | 'heading' | null>(null)

  useEffect(() => {
    if (!action && restoreFocus.current) {
      if (restoreFocus.current === 'heading') heading.current?.focus()
      else if (trigger.current?.isConnected) trigger.current.focus()
      else heading.current?.focus()
      restoreFocus.current = null
    }
  }, [action])

  function open(next: AdminAction, button: HTMLButtonElement) {
    trigger.current = button
    setDialogNotice('')
    activeDialog.current = next
    setAction(next)
  }

  function cancel() {
    restoreFocus.current = 'trigger'
    activeDialog.current = null
    setAction(null)
  }

  function finishDialog(owner: AdminAction, message: string) {
    if (activeDialog.current !== owner) return
    restoreFocus.current = 'heading'
    activeDialog.current = null
    setAction(null)
    trigger.current = null
    setDialogNotice(message)
    refresh()
  }

  function finishCreation(message: string) {
    if (!activeDialog.current) heading.current?.focus()
    setCreation((value) => value + 1)
    setCreationNotice(message)
    refresh()
  }

  return (
    <section className="admin-page">
      <header className="page-heading">
        <div>
          <h1 ref={heading} tabIndex={-1}>
            Manage events
          </h1>
          <p className="muted">Upcoming and past events in one list.</p>
        </div>
      </header>
      {creationNotice && <p className="notice" role="status">{creationNotice}</p>}
      {dialogNotice && <p className="notice" role="status">{dialogNotice}</p>}
      {action?.kind === 'edit' && (
        <AdminEventForm
          event={action.event}
          onCancel={cancel}
          onSuccess={(message) => finishDialog(action, message)}
        />
      )}
      {action?.kind === 'delete' && (
        <AdminMutationForm
          title="Delete event"
          destructive
          submitLabel="Confirm deletion"
          path={`/events/${action.event.id}`}
          prepare={() => ({ method: 'DELETE' })}
          onCancel={cancel}
          onSuccess={() => finishDialog(action, 'Event deleted.')}
        >
          <p>
            Delete{' '}
            <strong>
              {action.event.name} ({action.event.eventCode})
            </strong>
            ?
          </p>
          <p className="muted">
            This removes the event from discovery. Events with confirmed
            bookings cannot be deleted.
          </p>
        </AdminMutationForm>
      )}
      {action?.kind === 'seats' && (
        <AdminSeatForm
          event={action.event}
          onCancel={cancel}
          onSuccess={() => finishDialog(action, 'Seats added.')}
        />
      )}
      <div className="admin-workspace">
      <div>
        <Feedback
          loading={loading && !data}
          error={error}
          retry={refresh}
          loadingText="Loading events…"
        >
          {data?.length ? (
            <section aria-labelledby="managed-events">
              <h2 id="managed-events">
                All events <span className="result-count">{data.length} listed</span>
              </h2>
              <p className="muted admin-stats">
                {data.reduce((sum, event) => sum + event.availableSeats, 0).toLocaleString('en-IN')} available seats across all listed events
                {' · '}{data.filter((event) => event.availableSeats === 0).length} sold out
              </p>
              <ul className="admin-event-list" role="list">
                {data.map((event) => (
                  <EventRow
                    key={event.id}
                    event={event}
                    now={now}
                    open={open}
                  />
                ))}
              </ul>
            </section>
          ) : (
            <Empty title="No events yet">New events will appear here.</Empty>
          )}
        </Feedback>
      </div>
      <aside aria-label="Add an event">
        <AdminEventForm key={creation} onSuccess={finishCreation} />
      </aside>
      </div>
    </section>
  )
}
