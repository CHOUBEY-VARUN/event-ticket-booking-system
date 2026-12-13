import { useId } from 'react'
import type { TicketEvent } from './api'
import { parseRupees, timeZone } from './format'
import { AdminMutationForm } from './AdminMutationForm'
import { maxEventSeats } from './api'

function textField(form: FormData, key: string, label: string, max: number) {
  const raw = String(form.get(key) ?? '')
  const value = key === 'eventCode' ? raw.trim().toUpperCase() : raw.trim()
  if (
    !value ||
    [...value].length > max ||
    [...raw].some((character) => {
      const point = character.codePointAt(0)!
      return (
        point < 32 ||
        (point >= 127 && point <= 159) ||
        (point >= 0xd800 && point <= 0xdfff)
      )
    })
  )
    throw new Error(
      `${label} must contain 1 to ${max} characters without control characters.`,
    )
  return value
}

function localDateTime(date: Date) {
  const year = String(date.getFullYear()).padStart(4, '0')
  const [month, day, hour, minute, second] = [
    date.getMonth() + 1,
    date.getDate(),
    date.getHours(),
    date.getMinutes(),
    date.getSeconds(),
  ].map((part) => String(part).padStart(2, '0'))
  const milliseconds = String(date.getMilliseconds()).padStart(3, '0')
  return `${year}-${month}-${day}T${hour}:${minute}:${second}.${milliseconds}`
}

function startsAt(
  form: FormData,
  original?: { timestamp: string; clock: string; utc: boolean },
) {
  const value = String(form.get('startsAt') ?? '')
  const clock = new Date(`${value}Z`)
  if (
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value) ||
    !Number.isFinite(clock.getTime())
  )
    throw new Error('Enter a valid event start date and time.')
  const normalized = clock.toISOString().slice(0, -1)
  if (!normalized.startsWith(value))
    throw new Error('Enter a valid event start date and time.')
  // An unchanged repeated clock time must keep its original UTC offset.
  if (original?.clock === normalized) return original.timestamp
  if (original?.utc && clock.getUTCFullYear() >= 1) return clock.toISOString()
  const instant = new Date(value)
  if (
    !Number.isFinite(instant.getTime()) ||
    instant.getUTCFullYear() < 1 ||
    instant.getUTCFullYear() > 9999 ||
    normalized !== localDateTime(instant)
  )
    throw new Error('Enter a valid event start time in your local timezone.')
  return instant.toISOString()
}

function initialSeats(form: FormData) {
  const value = String(form.get('totalSeats') ?? '')
  if (!/^\d+$/.test(value) || Number(value) > maxEventSeats)
    throw new Error(
      `Initial seats must be a whole number from 0 to ${maxEventSeats}.`,
    )
  return Number(value)
}

export function AdminEventForm({
  event,
  onCancel,
  onSuccess,
}: {
  event?: TicketEvent
  onCancel?: () => void
  onSuccess: (message: string) => void
}) {
  const helpId = useId()
  const price = BigInt(event?.ticketPricePaise ?? '0')
  const title = event ? 'Edit event' : 'Create event'
  const instant = event ? new Date(event.startsAt) : null
  // A valid API instant at a year boundary can fall outside the local input range.
  const utc =
    instant !== null &&
    (instant.getFullYear() < 1 || instant.getFullYear() > 9999)
  const original =
    event && instant
      ? {
          timestamp: event.startsAt,
          clock: utc
            ? instant.toISOString().slice(0, -1)
            : localDateTime(instant),
          utc,
        }
      : undefined

  function prepare(form: FormData) {
    const metadata = {
      eventCode: textField(form, 'eventCode', 'Event code', 64),
      name: textField(form, 'name', 'Event name', 200),
      venue: textField(form, 'venue', 'Venue', 200),
      category: textField(form, 'category', 'Category', 100),
      startsAt: startsAt(form, original),
      ticketPricePaise: parseRupees(
        String(form.get('ticketPrice') ?? '').trim(),
      ),
    }
    return {
      method: event ? 'PUT' : 'POST',
      body: JSON.stringify(
        event ? metadata : { ...metadata, totalSeats: initialSeats(form) },
      ),
    }
  }

  return (
    <AdminMutationForm
      title={title}
      submitLabel={event ? 'Save changes' : 'Create event'}
      path={event ? `/events/${event.id}` : '/events'}
      prepare={prepare}
      onCancel={onCancel}
      onSuccess={() => onSuccess(event ? 'Event updated.' : 'Event created.')}
    >
      {({ message, id }) => {
        const codeInvalid = message === 'Event code already exists' || message.startsWith('Event code must ')
        return (
          <div className="admin-form-grid">
            <div>
              <label>
                Event code
                <input
                  name="eventCode"
                  defaultValue={event?.eventCode}
                  required
                  aria-invalid={codeInvalid || undefined}
                  aria-describedby={codeInvalid ? `${helpId}-code ${id}` : `${helpId}-code`}
                />
              </label>
              <p id={`${helpId}-code`} className="field-help">
                Unique, up to 64 characters. Stored in uppercase.
              </p>
            </div>
            <label>
              Event name
              <input name="name" defaultValue={event?.name} required />
            </label>
            <label>
              Venue
              <input name="venue" defaultValue={event?.venue} required />
            </label>
            <label>
              Category
              <input name="category" defaultValue={event?.category} required />
            </label>
            <div>
              <label>
                Starts at
                <input
                  name="startsAt"
                  type="datetime-local"
                  step="any"
                  required
                  defaultValue={original?.clock}
                  aria-describedby={`${helpId}-time`}
                />
              </label>
              <p id={`${helpId}-time`} className="field-help">
                {utc ? 'Time in UTC.' : `Local time (${timeZone}).`}
              </p>
            </div>
            <div>
              <label>
                Ticket price (₹)
                <input
                  name="ticketPrice"
                  inputMode="decimal"
                  required
                  aria-describedby={`${helpId}-price`}
                  defaultValue={
                    event
                      ? `${price / 100n}.${String(price % 100n).padStart(2, '0')}`
                      : undefined
                  }
                />
              </label>
              <p id={`${helpId}-price`} className="field-help">
                Use up to two decimal places. Enter 0 for free tickets.
              </p>
            </div>
            {!event && (
              <label>
                Initial seats
                <input
                  name="totalSeats"
                  type="number"
                  min={0}
                  max={maxEventSeats}
                  step={1}
                  required
                />
              </label>
            )}
          </div>
        )
      }}
    </AdminMutationForm>
  )
}
