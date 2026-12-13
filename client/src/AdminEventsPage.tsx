import type { TicketEvent } from './api'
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
  return (
    <section className="admin-page">
      <header className="page-heading">
        <div>
          <h1>Manage events</h1>
          <p className="muted">Manage your event details and ticket inventory.</p>
        </div>
      </header>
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
    </section>
  )
}
