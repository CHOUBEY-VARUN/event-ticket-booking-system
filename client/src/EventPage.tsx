import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import type { Booking, TicketEvent } from './api'
import { useAuth } from './auth-context'
import { BookingForm } from './BookingForm'
import { EventArtwork } from './EventArtwork'
import { formatMoney } from './format'
import { useNow, useResource } from './useResource'
import { Empty, EventMeta, Feedback } from './ui'

export function EventPage() {
  const { id } = useParams()
  const { sessionGeneration } = useAuth()
  return <EventDetails key={`${id}:${sessionGeneration}`} id={id} />
}

function EventDetails({ id }: { id?: string }) {
  const { data, loading, error, refresh } = useResource<TicketEvent[]>('/events')
  const { state } = useLocation()
  const back = typeof state?.discoverQuery === 'string' && state.discoverQuery
    ? '/?' + state.discoverQuery
    : '/'
  const [result, setResult] = useState<{ booking?: Booking; error?: string }>({})
  const [quantity, setQuantity] = useState('1')
  const now = useNow()
  const event = data?.find((item) => item.id === id)
  const availability = event && (
    event.availableSeats === 0 ? 'Sold out' : `${event.availableSeats} seats left`
  )
  return (
    <>
      <Link className="back-link" to={back}>← All events</Link>
      {result.booking && (
        <p className="notice" role="status">
          Booking confirmed: {result.booking.quantity}{' '}
          {result.booking.quantity === 1 ? 'ticket' : 'tickets'} ·{' '}
          {formatMoney(result.booking.totalPricePaise)}.{' '}
          <Link to="/bookings">View my bookings</Link>
        </p>
      )}
      {result.error && <p className="error" role="alert">{result.error}</p>}
      <Feedback loading={loading} error={error} retry={refresh} loadingText="Loading event…">
        {event ? (
          <div className="event-detail">
            <section>
              <div className="card-art detail-art">
                <EventArtwork category={event.category} eager />
                <span className="category">{event.category}</span>
              </div>
              <h1>{event.name}</h1>
              <EventMeta event={event} />
              <span className="event-code">Event code {event.eventCode}</span>
            </section>
            <section className="panel booking-panel" aria-labelledby="booking-title">
              <h2 id="booking-title">Book tickets</h2>
              <div className="inventory">
                {event.totalSeats > 0 && <meter min={0} max={event.totalSeats}
                  value={event.availableSeats} aria-label="Available seats" />}
                <p className={event.availableSeats === 0 ? 'unavailable' : 'muted'}>{availability}</p>
                {event.totalSeats > 0 && <p className="field-help">Total capacity {event.totalSeats}</p>}
              </div>
              <BookingForm
                event={event}
                now={now}
                quantity={quantity}
                setQuantity={setQuantity}
                onResult={(value) => {
                  setResult(value)
                  if (value.booking) setQuantity('1')
                  if (value.refresh) refresh()
                }}
              />
              <p className="policy muted">You can cancel until the event starts.</p>
            </section>
          </div>
        ) : (
          <Empty title="Event unavailable"><p>This event is no longer in the upcoming listing.</p></Empty>
        )}
      </Feedback>
    </>
  )
}
