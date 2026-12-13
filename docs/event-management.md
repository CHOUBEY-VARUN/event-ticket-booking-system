# Event management and search — Issue #4

## Access and responses

All `/api/events` endpoints require `Authorization: Bearer <token>` using the
existing authentication middleware. Missing/invalid authentication returns 401;
ADMIN manages event metadata, deletion and seat additions. Both roles can list
and search upcoming events and book tickets. See [booking and inventory](ticket-booking.md).

| Method and path | Contract |
| --- | --- |
| POST /api/events | ADMIN; create event, return 201 and event |
| GET /api/events | Return 200 and upcoming nondeleted event array |
| GET /api/events/search | Same array with optional combined filters |
| GET /api/events/admin | ADMIN; return 200 and all nondeleted events, including past events |
| PUT /api/events/:id | ADMIN; replace all editable metadata, return 200 and event |
| DELETE /api/events/:id | ADMIN; protected soft deletion, return 204 without body |

Create example:

```json
{
  "eventCode": " MUSIC-001 ",
  "name": "Evening concert",
  "venue": "City Hall",
  "category": "Music",
  "startsAt": "2030-06-15T19:00:00+05:30",
  "ticketPricePaise": "125000",
  "totalSeats": 200
}
```

Response fields are `id`, `eventCode`, `name`, `venue`, `category`, `startsAt`,
`ticketPricePaise`, `totalSeats`, `availableSeats`. Dates are UTC ISO strings;
money remains exact decimal strings. Creation initializes availableSeats to
totalSeats. Internal timestamps, deletion state and raw database errors are not
returned. Categories remain flexible strings.

PUT accepts the same full metadata **without totalSeats**. Capacity and available
inventory cannot be edited through PUT. It explicitly maintains updated_at and
does not alter historical booking unit prices/totals. Unknown body properties,
including id, availableSeats, deletedAt and totalSeats on PUT, are rejected.

## Validation

- Text must be a nonblank string. Trim surrounding whitespace; event codes are
  additionally uppercased. Limits in Unicode code points: event code 64 (also
  checked after uppercasing), name/venue 200, category 100.
- Reject raw C0, DEL and C1 controls before trimming. Reject unpaired UTF-16
  surrogates to prevent silent replacement during UTF-8 persistence. Valid
  Unicode, quotes and punctuation remain data, never SQL syntax.
- Timestamps use `YYYY-MM-DDTHH:mm:ss[.SSS]Z` or a signed `HH:mm` timezone offset;
  optional fractions have one to three digits. Years are 0001–9999, components
  and leap days are checked before Date conversion, and UTC output must remain
  within that year range. Offset hours/minutes are bounded to 23/59. No implicit
  local timezone, impossible calendar dates, leap seconds or 24:00 normalization.
- Past dates are valid stored metadata. Discovery filters, rather than creation,
  determine whether an event is upcoming.
- Prices must be strings of 1–19 decimal digits in the range 0 through
  9223372036854775807. Leading zeroes are canonicalized using bigint. No money
  passes through floating-point conversion; pg's BIGINT parser is unchanged.
- Seats must be JSON integer numbers from 0 through 2147483647.
- Route ids must have UUID syntax. Invalid inputs return 400 with the existing
  sanitized JSON error shape.

## Discovery and search

Listings and search require `starts_at > statement_timestamp()` and
`deleted_at IS NULL`. Sold-out events remain visible. Results sort by starts_at
ascending, then UUID ascending; no matches return `[]`. Statement time avoids
using an older transaction start time for discovery.

Search parameters: `name`, `venue`, `category`, `from`, `to`, `minPricePaise`,
`maxPricePaise`. Example:

```text
/api/events/search?name=concert&category=music&minPricePaise=10000&maxPricePaise=150000
```

Text filters are case-insensitive literal substrings. `%`, `_` and backslash are
escaped before ILIKE matching. All supplied filters combine with AND. Date and
price boundaries are inclusive in addition to the strict upcoming restriction.
Date and price filters use the same validators as creation. Reversed ranges,
empty text, repeated/array parameters and unknown keys return 400. Query values
are parameterized; dynamic SQL fragments come only from application constants.
The static search route does not conflict with PUT/DELETE identifier routes.
Pagination and specialized search indexes remain deferred.

### Administrator list

`GET /api/events/admin` uses the same event fields and start time/UUID ordering
as discovery. It requires an authenticated administrator and includes past and
sold-out events. Soft-deleted rows are excluded. The list has no search filters
or pagination. This read supports the [administrator dashboard](administrator-application.md)
while preserving the upcoming-only customer discovery contract.

## Uniqueness and error policy

The global database event-code constraint remains authoritative, including for
soft-deleted events. Creation uses ON CONFLICT; concurrent attempts yield one
201 and one 409. Updates translate only the event-code unique constraint error
after transaction rollback. Duplicate checks do not rely on a preliminary lookup.

Errors use `{ "error": "message" }`: 400 invalid event input; 401 authentication
required; 403 administrator required; 404 event missing/deleted; 409 duplicate
code or confirmed bookings; 500 unexpected failure. The existing JSON parser's
400/415 classification is preserved. SQL text, credentials and stack traces are
not exposed.

## Transactions, locking and inventory ownership

Update and delete lock the active event row with `SELECT ... FOR UPDATE` first.
Deletion checks confirmed bookings only after acquiring the lock, then sets
deleted_at and updated_at in the same transaction. Missing/already-deleted rows
return 404. Confirmed bookings return 409 without deletion. No bookings or only
cancelled bookings permit deletion. Booking rows remain intact and event codes
remain reserved.

The event transaction helper distinguishes ownership explicitly:

- A pg Pool supplies a checked-out connection owned by this operation. The helper
  begins, commits/rolls back and releases it in finally. If rollback fails, the
  owned connection is discarded.
- An injected PoolClient must already be in a caller-owned transaction. The
  helper uses a unique savepoint and releases/rolls back only that savepoint.
  It never commits, rolls back or releases the caller's transaction/connection.
  Callers must serialize operations on a shared client; concurrent HTTP tests
  use a Pool with separate connections.

Use PostgreSQL's existing READ COMMITTED isolation for these operations. Booking, seat additions and future
cancellation services must acquire the same event lock **before**
checking eligibility, reading the current price, or changing bookings/inventory.
After locking, recheck deletion/start time and all booking rules. Do not reverse
the order by locking bookings first. A direct SQL writer that bypasses this
protocol is outside the service guarantee; a foreign key alone is insufficient.

Issue #5 inventory operations use this lock. Its tests exercise booking and seat-addition requests alongside deletion and price updates.

## Limitations

No pagination, deployment, automatic deadlock retry or production connection-role
design is introduced. Authentication's stateless-token limitations still apply.
Future callers must honor transaction ownership and event-first locking. A broken
caller-owned connection must be cleaned up by its owner. Full AI-session
preservation and remote CI verification remain submission/review tasks.
