import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { BookingForm } from './BookingForm'
import type { Booking, TicketEvent } from './api'
import { errorMessage } from './api'
import { formatMoney, parseRupees, timeZone } from './format'
import { useNow, useResource } from './useResource'
import { Empty, EventMeta, Feedback } from './ui'

function searchPath(form: HTMLFormElement) {
  const data = new FormData(form)
  const params = new URLSearchParams()
  for (const field of ['name', 'venue', 'category']) {
    const value = String(data.get(field) ?? '').trim()
    if (value) params.set(field, value)
  }
  for (const field of ['from', 'to']) {
    const value = String(data.get(field) ?? '')
    if (value) {
      const date = new Date(value)
      if (
        !Number.isFinite(date.getTime()) ||
        date.getUTCFullYear() < 1 ||
        date.getUTCFullYear() > 9999
      )
        throw new Error('Enter a valid date and time.')
      params.set(field, date.toISOString())
    }
  }
  for (const field of ['minPrice', 'maxPrice']) {
    const value = String(data.get(field) ?? '').trim()
    if (value) params.set(`${field}Paise`, parseRupees(value))
  }
  if (
    params.has('from') &&
    params.has('to') &&
    params.get('from')! > params.get('to')!
  )
    throw new Error('From date must be before the To date.')
  if (
    params.has('minPricePaise') &&
    params.has('maxPricePaise') &&
    BigInt(params.get('minPricePaise')!) > BigInt(params.get('maxPricePaise')!)
  )
    throw new Error('Minimum price must not exceed maximum price.')
  return params.size ? `/events/search?${params}` : '/events'
}
export function EventsPage() {
  const [result, setResult] = useState<{ booking?: Booking; error?: string }>(
    {},
  )
  const [path, setPath] = useState('/events')
  const [filterError, setFilterError] = useState('')
  const { data, loading, error, refresh } = useResource<TicketEvent[]>(path)
  const now = useNow()
  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    try {
      const next = searchPath(event.currentTarget)
      setFilterError('')
      if (next === path) refresh()
      else setPath(next)
    } catch (err) {
      setFilterError(errorMessage(err))
    }
  }
  return (
    <>
      <section className="discovery-hero">
        <div>
          <span className="eyebrow">GET OUT THERE. BE PART OF SOMETHING.</span>
          <h1>Find your next experience</h1>
          <p className="muted">
            Great plans begin with a ticket. Explore what’s coming up.
          </p>
        </div>
        <div className="hero-stamp" aria-hidden="true">
          <span>LESS ORDINARY</span>
          <strong>
            More
            <br />
            memorable.
          </strong>
          <span>MAKE TIME FOR GOOD TIMES ↗</span>
        </div>
      </section>
      <section className="panel filter-panel" aria-labelledby="filter-title">
        <div className="section-heading">
          <h2 id="filter-title">Find your kind of event</h2>
          <span className="muted">All filters combine</span>
        </div>
        <form onSubmit={apply} noValidate>
          <div className="filter-grid">
            <label className="search-field">
              Event name
              <input
                name="name"
                type="search"
                placeholder="What are you looking for?"
                maxLength={200}
              />
            </label>
            <label>
              Venue
              <input name="venue" placeholder="City or venue" maxLength={200} />
            </label>
            <label>
              Category
              <input name="category" placeholder="e.g. Music" maxLength={100} />
            </label>
          </div>
          <details className="more-filters" open>
            <summary>Date & price filters</summary>
            <div className="filter-grid advanced">
              <label>
                From
                <input name="from" type="datetime-local" />
              </label>
              <label>
                To
                <input name="to" type="datetime-local" />
              </label>
              <label>
                Min price (₹)
                <input name="minPrice" inputMode="decimal" placeholder="0.00" />
              </label>
              <label>
                Max price (₹)
                <input
                  name="maxPrice"
                  inputMode="decimal"
                  placeholder="Any price"
                />
              </label>
            </div>
          </details>
          {filterError && (
            <p role="alert" className="error">
              {filterError}
            </p>
          )}
          <div className="filter-actions">
            <p className="field-help">
              Times shown in {timeZone}. Prices in INR.
            </p>
            <button
              className="button subtle"
              type="button"
              onClick={(e) => {
                e.currentTarget.form?.reset()
                setFilterError('')
                if (path === '/events') refresh()
                else setPath('/events')
              }}
            >
              Reset filters
            </button>
            <button className="button primary">Apply filters</button>
          </div>
        </form>
      </section>
      {result.booking && (
        <div className="notice" role="status">
          Booking confirmed: {result.booking.quantity}{' '}
          {result.booking.quantity === 1 ? 'ticket' : 'tickets'} ·{' '}
          {formatMoney(result.booking.totalPricePaise)}.{' '}
          <Link to="/bookings">View my bookings</Link>
        </div>
      )}
      {result.error && (
        <p className="error" role="alert">
          {result.error}
        </p>
      )}
      <section className="event-results" aria-labelledby="events-title">
        <div className="section-heading">
          <div>
            <span className="eyebrow">YOUR NEXT GREAT PLAN</span>
            <h2 id="events-title">Upcoming events</h2>
          </div>
          {!loading && !error && (
            <span className="result-count">
              {data?.length ?? 0}{' '}
              {(data?.length ?? 0) === 1 ? 'event' : 'events'}
            </span>
          )}
        </div>
        <Feedback
          loading={loading}
          error={error}
          retry={refresh}
          loadingText="Loading events…"
        >
          {!data?.length ? (
            <Empty title="No events found">
              <p>
                Try a different search or check back for upcoming experiences.
              </p>
            </Empty>
          ) : (
            <div className="event-grid">
              {data.map((event) => (
                <article
                  className="event-card"
                  key={event.id}
                  aria-labelledby={`event-${event.id}`}
                >
                  <div className="card-topline">
                    <span className="category">{event.category}</span>
                    <span
                      className={`badge ${Date.parse(event.startsAt) <= now || event.availableSeats === 0 ? 'unavailable' : ''}`}
                    >
                      {Date.parse(event.startsAt) <= now
                        ? 'Event started'
                        : event.availableSeats === 0
                          ? 'Sold out'
                          : `${event.availableSeats} seats left`}
                    </span>
                  </div>
                  <span className="event-code">{event.eventCode}</span>
                  <h3 id={`event-${event.id}`}>{event.name}</h3>
                  <EventMeta event={event} />
                  <div className="card-bottom">
                    <p className="price">
                      {formatMoney(event.ticketPricePaise)}
                      <span>per ticket</span>
                    </p>
                  </div>
                  <BookingForm
                    event={event}
                    now={now}
                    onResult={(value) => {
                      setResult(value)
                      if (value.refresh) refresh()
                    }}
                  />
                </article>
              ))}
            </div>
          )}
        </Feedback>
      </section>
    </>
  )
}
