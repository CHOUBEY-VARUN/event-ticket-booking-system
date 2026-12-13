import { useEffect, useRef, useState } from 'react'
import type { TicketEvent } from './api'
import { AdminEventForm } from './AdminEventForm'
import { AdminMutationForm } from './AdminMutationForm'
import { formatDate, formatMoney } from './format'
import { Empty, Feedback } from './ui'
import { useResource } from './useResource'

type AdminAction = { kind: 'create' } | { kind: 'edit' | 'delete'; event: TicketEvent }

function EventRow({ event, open }: {
  event: TicketEvent
  open: (action: AdminAction, trigger: HTMLButtonElement) => void
}) {
  return (
    <li className="panel admin-event">
      <div>
        <p className="event-code">{event.eventCode}</p>
        <h3>{event.name}</h3>
        <p className="muted">{event.category}</p>
      </div>
      <dl className="admin-event-details">
        <div><dt>Venue</dt><dd>{event.venue}</dd></div>
        <div><dt>Starts</dt><dd><time dateTime={event.startsAt}>{formatDate(event.startsAt)}</time></dd></div>
        <div><dt>Ticket price</dt><dd>{formatMoney(event.ticketPricePaise)}</dd></div>
        <div><dt>Available seats</dt><dd>{event.availableSeats} of {event.totalSeats}</dd></div>
      </dl>
      <div className="admin-actions">
        <button className="button" aria-label={`Edit ${event.name} (${event.eventCode})`}
          onClick={(e) => open({ kind: 'edit', event }, e.currentTarget)}>Edit</button>
        <button className="button danger" aria-label={`Delete ${event.name} (${event.eventCode})`}
          onClick={(e) => open({ kind: 'delete', event }, e.currentTarget)}>Delete</button>
      </div>
    </li>
  )
}

export function AdminEventsPage() {
  const { data, loading, error, refresh } = useResource<TicketEvent[]>('/events/admin')
  const [action, setAction] = useState<AdminAction | null>(null)
  const [notice, setNotice] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const restoreFocus = useRef(false)

  useEffect(() => {
    if (!action && restoreFocus.current) {
      restoreFocus.current = false
      trigger.current?.focus()
    }
  }, [action])

  function open(next: AdminAction, button: HTMLButtonElement) {
    trigger.current = button
    setNotice('')
    setAction(next)
  }

  function cancel() {
    restoreFocus.current = true
    setAction(null)
  }

  function finish(message: string) {
    setAction(null)
    trigger.current = null
    setNotice(message)
    heading.current?.focus()
    refresh()
  }

  return (
    <section className="admin-page">
      <header className="page-heading">
        <div>
          <h1 ref={heading} tabIndex={-1}>Manage events</h1>
          <p className="muted">Manage your event details and ticket inventory.</p>
        </div>
        <button className="button primary" disabled={Boolean(action)}
          onClick={(e) => open({ kind: 'create' }, e.currentTarget)}>Create event</button>
      </header>
      {notice && <p className="notice" role="status">{notice}</p>}
      {(action?.kind === 'create' || action?.kind === 'edit') && (
        <AdminEventForm event={action.kind === 'edit' ? action.event : undefined}
          onCancel={cancel} onSuccess={finish} />
      )}
      {action?.kind === 'delete' && (
        <AdminMutationForm title="Delete event" destructive submitLabel="Confirm deletion"
          path={`/events/${action.event.id}`} prepare={() => ({ method: 'DELETE' })}
          onCancel={cancel} onSuccess={() => finish('Event deleted.')}>
          <p>Delete <strong>{action.event.name} ({action.event.eventCode})</strong>?</p>
          <p className="muted">This removes the event from discovery. Events with confirmed bookings cannot be deleted.</p>
        </AdminMutationForm>
      )}
      <div inert={Boolean(action)}>
        <Feedback loading={loading} error={error} retry={refresh} loadingText="Loading events…">
        {data?.length ? (
          <section aria-labelledby="managed-events">
            <h2 id="managed-events">All events <span className="result-count">{data.length}</span></h2>
            <ul className="admin-event-list" role="list">
              {data.map((event) => <EventRow key={event.id} event={event} open={open} />)}
            </ul>
          </section>
        ) : (
          <Empty title="No events yet">New events will appear here.</Empty>
        )}
        </Feedback>
      </div>
    </section>
  )
}
