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
  onResult,
}: {
  booking: BookingHistory
  now: number
  onResult: (result: {
    error?: string
    success?: string
    refresh: boolean
  }) => void
}) {
  const { api } = useAuth()
  const [confirm, setConfirm] = useState(false)
  const [pending, setPending] = useState(false)
  const submitting = useRef(false)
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
  async function cancel() {
    if (
      !eligible ||
      submitting.current ||
      Date.parse(booking.event.startsAt) <= Date.now()
    )
      return
    submitting.current = true
    setPending(true)
    try {
      await api(`/bookings/${booking.id}/cancel`, { method: 'POST' })
      onResult({
        success: 'Booking cancelled. Your seats have been released.',
        refresh: true,
      })
    } catch (error) {
      onResult({
        error: errorMessage(error),
        refresh: error instanceof ApiError && [404, 409].includes(error.status),
      })
    } finally {
      submitting.current = false
      setPending(false)
      setConfirm(false)
    }
  }
  return (
    <article
      className={`panel booking-card ${booking.status === 'CANCELLED' ? 'cancelled' : ''}`}
      aria-labelledby={`booking-${booking.id}`}
    >
      <div className="booking-info">
        <div className="ticket-brand">
          <EventArtwork category={booking.event.category} thumbnail />
          <span>Gather</span>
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
        <p className="booking-reference">
          Booking reference
          <br />
          <span>{booking.id}</span>
        </p>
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
        {eligible ? (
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
                onClick={() => void cancel()}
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
  const { data, loading, error, refresh } =
    useResource<BookingHistory[]>('/bookings/me')
  const [result, setResult] = useState<{ error?: string; success?: string }>({})
  const now = useNow()
  const [filter, setFilter] = useState('All')
  const visible = data?.filter((item) => filter === 'All' || item.status === filter.toUpperCase())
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
                onResult={(value) => {
                  setResult(value)
                  if (value.refresh) refresh()
                }}
              />
            ))}
          </div>
        )}
      </Feedback>
    </>
  )
}
