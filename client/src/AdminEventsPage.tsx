import { useEffect, useRef, useState } from 'react'
import type { TicketEvent } from './api'
import { AdminEventForm } from './AdminEventForm'
import { formatDate, formatMoney } from './format'
import { Empty, Feedback } from './ui'
import { useResource } from './useResource'

function EventRow({ event }: { event: TicketEvent }) {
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
    </li>
  )
}

export function AdminEventsPage() {
  const { data, loading, error, refresh } = useResource<TicketEvent[]>('/events/admin')
  const [creating, setCreating] = useState(false)
  const [notice, setNotice] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const restoreFocus = useRef(false)

  useEffect(() => {
    if (!creating && restoreFocus.current) {
      restoreFocus.current = false
      trigger.current?.focus()
    }
  }, [creating])

  function finish(message: string) {
    setCreating(false)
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
        <button className="button primary" ref={trigger} disabled={creating} onClick={() => {
          setNotice('')
          setCreating(true)
        }}>Create event</button>
      </header>
      {notice && <p className="notice" role="status">{notice}</p>}
      {creating && <AdminEventForm onCancel={() => {
        restoreFocus.current = true
        setCreating(false)
      }} onSuccess={finish} />}
      <div inert={creating}>
        <Feedback loading={loading} error={error} retry={refresh} loadingText="Loading events…">
        {data?.length ? (
          <section aria-labelledby="managed-events">
            <h2 id="managed-events">All events <span className="result-count">{data.length}</span></h2>
            <ul className="admin-event-list" role="list">
              {data.map((event) => <EventRow key={event.id} event={event} />)}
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
