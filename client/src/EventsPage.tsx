import { useId, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import type { TicketEvent } from './api'
import { errorMessage } from './api'
import { EventArtwork } from './EventArtwork'
import { formatDate, formatMoney, parseRupees, timeZone } from './format'
import { useNow, useResource } from './useResource'
import { Empty, EventMeta, Feedback } from './ui'

class FilterInputError extends Error {
  readonly fields: Field[]

  constructor(message: string, fields: Field[]) {
    super(message)
    this.fields = fields
  }
}

function searchPath(data: URLSearchParams) {
  const params = new URLSearchParams()
  for (const field of ['name', 'venue', 'category']) {
    const value = String(data.get(field) ?? '').trim()
    if (value) params.set(field, value)
  }
  for (const field of ['from', 'to'] as const) {
    const value = String(data.get(field) ?? '')
    if (value) {
      const date = new Date(value)
      if (
        !Number.isFinite(date.getTime()) ||
        date.getUTCFullYear() < 1 ||
        date.getUTCFullYear() > 9999
      )
        throw new FilterInputError('Enter a valid date and time.', [field])
      params.set(field, date.toISOString())
    }
  }
  for (const field of ['minPrice', 'maxPrice'] as const) {
    const value = String(data.get(field) ?? '').trim()
    if (value) {
      try {
        params.set(`${field}Paise`, parseRupees(value))
      } catch (error) {
        throw new FilterInputError(errorMessage(error), [field])
      }
    }
  }
  if (
    params.has('from') &&
    params.has('to') &&
    params.get('from')! > params.get('to')!
  )
    throw new FilterInputError('From date must be before the To date.', ['from', 'to'])
  if (
    params.has('minPricePaise') &&
    params.has('maxPricePaise') &&
    BigInt(params.get('minPricePaise')!) > BigInt(params.get('maxPricePaise')!)
  )
    throw new FilterInputError('Minimum price must not exceed maximum price.', ['minPrice', 'maxPrice'])
  return params.size ? `/events/search?${params}` : '/events'
}
const fields = {
  name: 'Event name',
  venue: 'Venue',
  category: 'Category',
  from: 'From',
  to: 'To',
  minPrice: 'Min price (₹)',
  maxPrice: 'Max price (₹)',
}
type Field = keyof typeof fields

function EventCard({ event, now, discoverQuery }: {
  event: TicketEvent
  now: number
  discoverQuery: string
}) {
  const started = Date.parse(event.startsAt) <= now
  const soldOut = event.availableSeats === 0
  const low = event.availableSeats > 0 && event.availableSeats <= 15
  const href = '/events/' + event.id
  return (
    <article className="event-card" aria-labelledby={`event-${event.id}`}>
      <div className="card-art">
        <EventArtwork category={event.category} />
        <span className="category">{event.category}</span>
      </div>
      <div className="event-card-body">
        <h3 id={`event-${event.id}`}>
          <Link to={href} state={{ discoverQuery }}>{event.name}</Link>
        </h3>
        <EventMeta event={event} />
        <p className={started || soldOut ? 'availability unavailable' : low ? 'availability low' : 'availability'}>
          {started ? 'Event started' : soldOut ? 'Sold out' : <><span>{event.availableSeats} seats left</span>{low && <span className="sr-only"> · Low availability</span>}</>}
        </p>
        <div className="card-bottom">
          <p className="price">{formatMoney(event.ticketPricePaise)}</p>
          {started || soldOut
            ? <button className="button" disabled aria-label="Book tickets">Unavailable</button>
            : <Link className="button primary" to={href} state={{ discoverQuery }} aria-label={`Book ${event.name}`}>Book</Link>}
        </div>
      </div>
    </article>
  )
}

export function EventsPage() {
  const [query, setQuery] = useSearchParams()
  return <Discovery query={query} setQuery={setQuery} />
}

function Discovery({ query, setQuery }: {
  query: URLSearchParams
  setQuery: (query: URLSearchParams) => void
}) {
  const queryKey = query.toString()
  const [{ source, values }, setDraft] = useState({ source: queryKey, values: query })
  const draft = source === queryKey ? values : query
  const [expanded, setExpanded] = useState(false)
  const [filterError, setFilterError] = useState<{ message: string; fields: Field[] } | null>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const focusVenue = useRef(false)
  const filterId = useId()
  const catalog = useResource<TicketEvent[]>('/events')
  // A manually edited URL can contain invalid filters. Leave the catalog usable.
  let path = '/events'
  let invalidQuery = false
  try {
    path = searchPath(query)
  } catch {
    invalidQuery = true
  }
  const applied = invalidQuery ? new URLSearchParams() : query
  const search = useResource<TicketEvent[]>(path === '/events' ? null : path)
  const { data, loading, error, refresh } = path === '/events' ? catalog : search
  const categories = Array.from(new Map((catalog.data ?? []).map(
    ({ category }) => [category.toLowerCase(), category],
  )).values()).sort((a, b) => a.localeCompare(b))
  const now = useNow()

  function apply(next: URLSearchParams, close = false) {
    try {
      searchPath(next)
      const clean = new URLSearchParams()
      for (const field of Object.keys(fields)) {
        const value = next.get(field)?.trim()
        if (value) clean.set(field, value)
      }
      setFilterError(null)
      setDraft({ source: clean.toString(), values: clean })
      if (clean.toString() === queryKey) refresh()
      else {
        if (!clean.size) catalog.refresh()
        setQuery(clean)
      }
      if (close) closeFilters()
    } catch (err) {
      setFilterError({ message: errorMessage(err), fields: err instanceof FilterInputError ? err.fields : [] })
    }
  }

  function closeFilters() {
    setExpanded(false)
    trigger.current?.focus()
  }

  function fieldProps(field: Field) {
    const invalid = filterError?.fields.includes(field)
    return {
      name: field,
      value: draft.get(field) ?? '',
      'aria-invalid': invalid || undefined,
      'aria-describedby': invalid ? `${filterId}-error` : undefined,
      onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
        const next = new URLSearchParams(draft)
        next.set(field, event.target.value)
        setDraft({ source: queryKey, values: next })
      },
    }
  }

  function shortcut(field: Field, value?: string) {
    const next = new URLSearchParams(applied)
    if (value) next.set(field, value)
    else next.delete(field)
    apply(next)
  }

  const active = path === '/events' ? [] : (Object.keys(fields) as Field[]).filter((field) => query.get(field))
  return (
    <>
      <header className="discovery-hero">
        <h1>Find your next night out</h1>
        <p className="muted">Upcoming events, sorted by date</p>
      </header>
      <form className="discovery-search" noValidate
        onSubmit={(event) => {
          event.preventDefault()
          if (expanded) apply(draft, true)
          else {
            const next = new URLSearchParams(applied)
            next.set('name', draft.get('name') ?? '')
            apply(next)
          }
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && expanded) {
            event.preventDefault()
            closeFilters()
          }
        }}
      >
        <div className="search-bar">
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
            <path d="m16 16 5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
          <input {...fieldProps('name')} aria-label="Event name" type="search"
            placeholder="Search events by name" maxLength={200} />
          <button type="submit" className="button search-submit">Search</button>
          <button ref={trigger} type="button" className="button"
            aria-expanded={expanded} aria-controls={expanded ? filterId : undefined}
            onClick={() => {
              if (expanded) closeFilters()
              else {
                focusVenue.current = true
                setExpanded(true)
              }
            }}>Filters</button>
        </div>
        {expanded && (
          <section id={filterId} className="panel filter-panel" aria-labelledby={`${filterId}-title`}>
            <h2 id={`${filterId}-title`}>Advanced filters</h2>
            <div className="filter-grid">
              <label>Venue<input {...fieldProps('venue')} maxLength={200}
                ref={(input) => {
                  if (input && focusVenue.current) {
                    input.focus()
                    focusVenue.current = false
                  }
                }} /></label>
              <label>Category<input {...fieldProps('category')} maxLength={100} /></label>
              <label>From<input {...fieldProps('from')} type="datetime-local" /></label>
              <label>To<input {...fieldProps('to')} type="datetime-local" /></label>
              <label>Min price (₹)<input {...fieldProps('minPrice')} inputMode="decimal" /></label>
              <label>Max price (₹)<input {...fieldProps('maxPrice')} inputMode="decimal" /></label>
            </div>
            <div className="filter-actions">
              <button type="button" className="button" onClick={() => apply(new URLSearchParams())}>Reset filters</button>
              <button type="submit" className="button primary">Apply filters</button>
            </div>
          </section>
        )}
        {filterError && <p id={`${filterId}-error`} className="error" role="alert">{filterError.message}</p>}
      </form>
      {invalidQuery && (
        <div className="notice">
          <p role="status">Some filters in this link are invalid. Showing all events.</p>
          {!expanded && <button type="button" className="button" onClick={() => {
            apply(new URLSearchParams())
            trigger.current?.focus()
          }}>Reset filters</button>}
        </div>
      )}
      <div className="pills" role="group" aria-label="Event categories">
        <button className="pill" aria-pressed={!applied.get('category')} onClick={() => shortcut('category')}>All</button>
        {categories.map((category) => (
          <button key={category} className="pill"
            aria-pressed={applied.get('category')?.toLowerCase() === category.toLowerCase()}
            onClick={() => shortcut('category', category)}>{category}</button>
        ))}
      </div>
      {active.length > 0 && (
        <div className="pills applied-filters" role="group" aria-label="Active filters">
          {active.map((field) => {
            const raw = query.get(field)!
            const value = field === 'from' || field === 'to' ? formatDate(raw) : raw
            return (
              <button className="pill" key={field} aria-label={`Remove ${fields[field]} filter: ${value}`} onClick={() => {
                shortcut(field)
                trigger.current?.focus()
              }}>
                {fields[field]} · {value} <span aria-hidden="true">×</span>
              </button>
            )
          })}
          {!expanded && <button type="button" className="button" onClick={() => {
            apply(new URLSearchParams())
            trigger.current?.focus()
          }}>Reset filters</button>}
        </div>
      )}
      <section className="event-results" aria-labelledby="events-title">
        <div className="section-heading">
          <h2 id="events-title">Upcoming events</h2>
          {!loading && !error && <span className="result-count">{data?.length ?? 0} {data?.length === 1 ? 'event' : 'events'}</span>}
        </div>
        <p className="catalog-time muted">Times shown in {timeZone}.</p>
        <Feedback loading={loading} error={error} retry={refresh} loadingText="Loading events…">
          {!data?.length ? (
            <Empty title="No events found"><p>Try a different search or check back for upcoming events.</p></Empty>
          ) : (
            <div className="event-grid">
              {data.map((event) => <EventCard key={event.id} event={event} now={now} discoverQuery={queryKey} />)}
            </div>
          )}
        </Feedback>
      </section>
    </>
  )
}
