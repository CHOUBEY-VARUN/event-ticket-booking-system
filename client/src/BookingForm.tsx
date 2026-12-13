import { useId, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { ApiError, errorMessage } from './api'
import type { Booking, TicketEvent } from './api'
import { useAuth } from './auth-context'
import { formatMoney, maxMoney } from './format'

export function BookingForm({
  event,
  now,
  quantity,
  setQuantity,
  onResult,
}: {
  event: TicketEvent
  now: number
  quantity: string
  setQuantity: (quantity: string) => void
  onResult: (result: {
    booking?: Booking
    error?: string
    refresh: boolean
  }) => void
}) {
  const { api } = useAuth()
  const id = useId()
  const [pending, setPending] = useState(false)
  const submitting = useRef(false)
  const count = Number(quantity)
  const validQuantity =
    /^\d+$/.test(quantity) &&
    Number.isInteger(count) &&
    count >= 1 &&
    count <= event.availableSeats &&
    count <= 2147483647
  const total = validQuantity
    ? BigInt(event.ticketPricePaise) * BigInt(count)
    : null
  const overflow = total !== null && total > maxMoney
  const unavailable =
    Date.parse(event.startsAt) <= now || event.availableSeats === 0
  const disabled = !validQuantity || overflow || unavailable || pending
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (
      submitting.current ||
      disabled ||
      Date.parse(event.startsAt) <= Date.now()
    )
      return
    submitting.current = true
    setPending(true)
    try {
      const booking = await api<Booking>(`/events/${event.id}/book`, {
        method: 'POST',
        body: JSON.stringify({ quantity: count, quotedUnitPricePaise: event.ticketPricePaise }),
      })
      onResult({ booking, refresh: true })
    } catch (error) {
      onResult({
        error: errorMessage(error),
        refresh: error instanceof ApiError && [404, 409].includes(error.status),
      })
    } finally {
      submitting.current = false
      setPending(false)
    }
  }
  return (
    <form
      className="booking-form"
      onSubmit={submit}
      noValidate
      aria-label={`Book ${event.name}`}
    >
      <div className="booking-controls">
        <label htmlFor={id}>Ticket quantity</label>
        <div className="quantity-stepper">
          <button type="button" className="button" aria-label="Remove one ticket"
            disabled={pending || unavailable || !Number.isInteger(count) || count <= 1}
            onClick={() => setQuantity(String(Math.min(count - 1, event.availableSeats)))}>−</button>
          <input
            id={id}
            type="number"
            inputMode="numeric"
            min="1"
            max={event.availableSeats}
            step="1"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            disabled={pending || unavailable}
            aria-describedby={`${id}-help`}
            aria-invalid={!unavailable && (!validQuantity || overflow) || undefined}
          />
          <button type="button" className="button" aria-label="Add one ticket"
            disabled={pending || unavailable || count >= event.availableSeats || count >= 2147483647}
            onClick={() => setQuantity(String(Number.isInteger(count) && count >= 1 ? count + 1 : 1))}>+</button>
        </div>
      </div>
      <dl className="booking-prices">
        <div><dt>Price per ticket</dt><dd>{formatMoney(event.ticketPricePaise)}</dd></div>
        <div><dt>Quantity</dt><dd>{validQuantity ? `× ${count}` : '—'}</dd></div>
        <div className="booking-total">
          <dt>Total</dt>
          <dd><strong aria-live="polite">
            {total !== null && !overflow ? formatMoney(total) : '—'}
          </strong></dd>
        </div>
      </dl>
      <p className="field-help quantity-help" id={`${id}-help`}>
        {unavailable
          ? Date.parse(event.startsAt) <= now
            ? 'Booking has closed for this event.'
            : 'No tickets are currently available.'
          : overflow
            ? 'Total exceeds the supported limit.'
            : !validQuantity
              ? `Choose a whole number from 1 to ${event.availableSeats}.`
              : ''}
      </p>
      <button className="button primary full" disabled={disabled}>
        {pending ? 'Booking…' : 'Confirm booking'}
      </button>
    </form>
  )
}
