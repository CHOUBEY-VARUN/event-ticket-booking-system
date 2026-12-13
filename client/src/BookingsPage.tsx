import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ApiError, errorMessage } from './api'
import type { BookingHistory } from './api'
import { useAuth } from './auth-context'
import { formatDate, formatMoney, timeZone } from './format'
import { useNow, useResource } from './useResource'
import { Empty, EventMeta, Feedback } from './ui'
import { EventArtwork } from './EventArtwork'

function BookingCard({
  booking,
  now,
  pending,
  onCancel,
}: {
  booking: BookingHistory
  now: number
  pending: boolean
  onCancel: (requestedAt: number) => Promise<void>
}) {
  const [confirm, setConfirm] = useState(false)
  const cancelButton = useRef<HTMLButtonElement>(null)
  const keepButton = useRef<HTMLButtonElement>(null)
  const wasConfirming = useRef(false)
  useEffect(() => {
    if (confirm) keepButton.current?.focus()
    else if (wasConfirming.current) cancelButton.current?.focus()
    wasConfirming.current = confirm
  }, [confirm])
  const eligible =
    booking.status === 'CONFIRMED' && Date.parse(booking.event.startsAt) > now
  return (
    <article
      className={`panel booking-card ${booking.status === 'CANCELLED' ? 'cancelled' : ''}`}
      aria-labelledby={`booking-${booking.id}`}
    >
      <div className="booking-info">
        <div className="ticket-brand">
          <EventArtwork category={booking.event.category} thumbnail />
          <span>FrontRow.</span>
        </div>
        <div className="card-topline">
          <span className="category">{booking.event.category}</span>
          <span
            className={`badge ${booking.status === 'CANCELLED' ? 'unavailable' : ''}`}
          >
            {booking.status === 'CONFIRMED' ? 'Confirmed' : 'Cancelled'}
          </span>
        </div>
        <span className="event-code">{booking.event.eventCode}</span>
        <h2 id={`booking-${booking.id}`}>{booking.event.name}</h2>
        <EventMeta event={booking.event} />
      </div>
      <div className="booking-summary">
        <span className="ticket-count">
          {booking.quantity} {booking.quantity === 1 ? 'ticket' : 'tickets'}
        </span>
        <p className="price">
          <strong>{formatMoney(booking.totalPricePaise)}</strong>
          <span>
            booking total · {formatMoney(booking.unitPricePaise)} per ticket
          </span>
        </p>
        <div className="ticket-mark">
          <svg className="ticket-bars" viewBox="0 0 120 32" aria-hidden="true" focusable="false">
            <path fill="currentColor" d="M2 1h2v29H2zM7 1h4v29H7zM14 5h1v25h-1zM18 1h3v29h-3zM25 1h1v29h-1zM30 1h4v29h-4zM37 1h2v25h-2zM42 1h1v29h-1zM46 1h5v29h-5zM55 1h2v29h-2zM60 5h3v25h-3zM66 1h1v29h-1zM71 1h4v29h-4zM78 1h1v29h-1zM82 1h3v25h-3zM90 1h2v29h-2zM95 1h4v29h-4zM102 1h1v29h-1zM107 5h3v25h-3zM113 1h1v29h-1zM117 1h2v29h-2z" />
          </svg>
          <p className="booking-date">Decorative only · not scannable</p>
          <p className="booking-reference">
            Booking reference <span>{booking.id}</span>
          </p>
        </div>
        <p className="booking-date">
          Booked{' '}
          <time dateTime={booking.bookedAt}>
            {formatDate(booking.bookedAt)}
          </time>
        </p>
        {booking.cancelledAt && (
          <p className="booking-date">
            Cancelled on{' '}
            <time dateTime={booking.cancelledAt}>
              {formatDate(booking.cancelledAt)}
            </time>
          </p>
        )}
        {pending && !confirm ? (
          <button className="button danger" disabled>Cancelling…</button>
        ) : eligible || pending ? (
          confirm ? (
            <div
              className="cancel-confirm"
              role="group"
              aria-label={`Confirm cancellation of ${booking.event.name}`}
            >
              <p>
                Cancel these {booking.quantity}{' '}
                {booking.quantity === 1 ? 'ticket' : 'tickets'}? Your seats will
                be released.
              </p>
              <button
                className="button danger full"
                disabled={pending}
                onClick={() => void onCancel(Date.now()).then(() => setConfirm(false))}
              >
                {pending ? 'Cancelling…' : 'Confirm cancellation'}
              </button>
              <button
                className="button subtle full"
                ref={keepButton}
                disabled={pending}
                onClick={() => {
                  setConfirm(false)
                  cancelButton.current?.focus()
                }}
              >
                Keep tickets
              </button>
            </div>
          ) : (
            <button
              className="button danger"
              ref={cancelButton}
              onClick={() => setConfirm(true)}
            >
              Cancel booking
            </button>
          )
        ) : booking.status === 'CONFIRMED' ? (
          <p className="field-help">Cancellation closed</p>
        ) : null}
      </div>
    </article>
  )
}
export function BookingsPage() {
  const { api } = useAuth()
  const { data, loading, error, refresh } =
    useResource<BookingHistory[]>('/bookings/me')
  const [result, setResult] = useState<{ error?: string; success?: string }>({})
  const inFlight = useRef(new Set<string>())
  const [pendingIds, setPendingIds] = useState<ReadonlySet<string>>(new Set())
  const now = useNow()
  const [filter, setFilter] = useState('All')
  const visible = data?.filter((item) => filter === 'All' || item.status === filter.toUpperCase())
  async function cancel(booking: BookingHistory, requestedAt: number) {
    const { id, status, event } = booking
    if (inFlight.current.has(id) || status !== 'CONFIRMED' || Date.parse(event.startsAt) <= requestedAt) return
    inFlight.current.add(id)
    setPendingIds(new Set(inFlight.current))
    try {
      await api(`/bookings/${id}/cancel`, { method: 'POST' })
      setResult({ success: 'Booking cancelled. Your seats have been released.' })
      refresh()
    } catch (error) {
      setResult({ error: errorMessage(error) })
      if (error instanceof ApiError && [404, 409].includes(error.status)) refresh()
    } finally {
      inFlight.current.delete(id)
      setPendingIds(new Set(inFlight.current))
    }
  }
  return (
    <>
      <section className="page-heading">
        <div>
          <h1>My bookings</h1>
          <p className="field-help">
            Times shown in {timeZone}. Totals reflect the price when you booked.
          </p>
        </div>
        <Link className="button" to="/">
          Explore events <span aria-hidden="true">↗</span>
        </Link>
      </section>
      <div className="pills booking-filters" role="group" aria-label="Booking status">
        {['All', 'Confirmed', 'Cancelled'].map((status) => (
          <button className="pill" key={status} aria-pressed={filter === status}
            onClick={() => setFilter(status)}>{status}</button>
        ))}
      </div>
      {result.success && (
        <p className="notice" role="status">
          {result.success}
        </p>
      )}
      {result.error && (
        <p className="error" role="alert">
          {result.error}
        </p>
      )}
      <Feedback
        loading={loading}
        error={error}
        retry={refresh}
        loadingText="Loading bookings…"
      >
        {!data?.length ? (
          <Empty title="Your next experience is waiting">
            <p>
              You haven’t booked any tickets yet. Find something to look forward
              to.
            </p>
          </Empty>
        ) : !visible?.length ? (
          <Empty title={`No ${filter.toLowerCase()} bookings`}>
            <p>Choose another status to see more bookings.</p>
          </Empty>
        ) : (
          <div className="booking-list">
            {visible.map((booking) => (
              <BookingCard
                key={booking.id}
                booking={booking}
                now={now}
                pending={pendingIds.has(booking.id)}
                onCancel={(requestedAt) => cancel(booking, requestedAt)}
              />
            ))}
          </div>
        )}
      </Feedback>
    </>
  )
}
