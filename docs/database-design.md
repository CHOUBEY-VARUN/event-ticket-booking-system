# Database design — issue #2

This implements the approved ChatGPT planning decisions supplied by Varun.
The database is PostgreSQL 17.12; the local and CI image is
`postgres:17.12-bookworm`. Connections use `pg`, parameterized SQL, and
`node-pg-migrate` 9.0.1. No ORM, HTTP feature endpoints, or deployment were added.

## Relationships

```mermaid
erDiagram
    USERS ||--o{ BOOKINGS : makes
    EVENTS ||--o{ BOOKINGS : receives
    USERS {
        uuid id PK
        text email UK
        text password_hash
        text role
        timestamptz created_at
    }
    EVENTS {
        uuid id PK
        text event_code UK
        text name
        text venue
        text category
        timestamptz starts_at
        bigint ticket_price_paise
        integer total_seats
        integer available_seats
        timestamptz created_at
        timestamptz updated_at
        timestamptz deleted_at
    }
    BOOKINGS {
        uuid id PK
        uuid user_id FK
        uuid event_id FK
        integer quantity
        bigint unit_price_paise
        bigint total_price_paise
        text status
        timestamptz booked_at
        timestamptz cancelled_at
    }
```

Every column below is NOT NULL except `events.deleted_at` and
`bookings.cancelled_at`. Primary keys imply NOT NULL. PostgreSQL's built-in
`gen_random_uuid()` generates UUIDs; no extension is required.

## Complete table definitions

### users

| Column | Type | Default / constraints |
| --- | --- | --- |
| id | UUID | Primary key; `gen_random_uuid()` |
| email | TEXT | Unique, nonempty, lowercase, no whitespace |
| password_hash | TEXT | Must contain a non-whitespace character |
| role | TEXT | `USER`; only `USER` or `ADMIN` |
| created_at | TIMESTAMPTZ | `NOW()` |

The database rejects non-normalized emails rather than silently transforming
them. The admin command trims and lowercases email before insertion and performs
a basic address-format check. Normalization plus uniqueness prevents case
variants from representing separate accounts. The database intentionally does
not attempt full RFC email validation.

### events

| Column | Type | Default / constraints |
| --- | --- | --- |
| id | UUID | Primary key; `gen_random_uuid()` |
| event_code | TEXT | Globally unique; nonblank; equals `upper(btrim(event_code))` |
| name | TEXT | Nonblank |
| venue | TEXT | Nonblank |
| category | TEXT | Nonblank; no enum or fixed category list |
| starts_at | TIMESTAMPTZ | Required; no current-time CHECK |
| ticket_price_paise | BIGINT | At least zero |
| total_seats | INTEGER | At least zero |
| available_seats | INTEGER | At least zero and at most total_seats |
| created_at | TIMESTAMPTZ | `NOW()` |
| updated_at | TIMESTAMPTZ | `NOW()` |
| deleted_at | TIMESTAMPTZ | NULL |

Future event update operations must explicitly maintain `updated_at`; the
schema does not install an update trigger. Past dates remain valid stored
history. Future booking services must check whether an event has started.

### bookings

| Column | Type | Default / constraints |
| --- | --- | --- |
| id | UUID | Primary key; `gen_random_uuid()` |
| user_id | UUID | References users.id, ON DELETE RESTRICT |
| event_id | UUID | References events.id, ON DELETE RESTRICT |
| quantity | INTEGER | Strictly greater than zero |
| unit_price_paise | BIGINT | At least zero; historical snapshot |
| total_price_paise | BIGINT | Stored generated value; NOT NULL |
| status | TEXT | `CONFIRMED`; only `CONFIRMED` or `CANCELLED` |
| booked_at | TIMESTAMPTZ | `NOW()` |
| cancelled_at | TIMESTAMPTZ | NULL |

```sql
total_price_paise BIGINT
  GENERATED ALWAYS AS (unit_price_paise * quantity) STORED NOT NULL

CHECK (
  (status = 'CONFIRMED' AND cancelled_at IS NULL)
  OR (status = 'CANCELLED' AND cancelled_at IS NOT NULL)
)
```

There is deliberately no unique constraint on (user_id, event_id). Multiple
bookings by the same user for one event are valid. Physical deletion of a
referenced user or event is rejected even if a booking is cancelled.

## Money and historical prices

- INR is an application assumption, not an assessment requirement.
- PostgreSQL stores integer paise in BIGINT. Never calculate money with floats.
- `pg` returns BIGINT as decimal strings by default. Do not globally override
  its parser to return JavaScript numbers.
- Convert validated monetary strings to JavaScript `bigint` for arithmetic.
  Future JSON APIs must serialize monetary values as decimal strings in minor
  units (for example, `"12345"` means INR 123.45), including generated totals.
  JavaScript `bigint` itself cannot be passed to `JSON.stringify`.
- The future booking transaction must copy the current event price into
  `unit_price_paise`. Updating an event price does not change this snapshot or
  the generated total. Ordinary application operations should not update a
  historical unit price; the schema does not impose a general immutable-row
  trigger.
- BIGINT spans -9223372036854775808 through 9223372036854775807. Nonnegative
  monetary checks apply within that range. PostgreSQL raises SQLSTATE 22003
  when multiplication exceeds BIGINT; it does not wrap or round the result.
  Future services must validate price, positive integer quantity (also bounded
  by INTEGER), and their product before insertion. Tests cover exact values
  above JavaScript's safe-integer limit and overflow rejection.

## Inventory model

`total_seats` records capacity and `available_seats` records remaining stock.
Checks prevent negative values and availability greater than capacity. The
database does not automatically deduct seats when a booking row is inserted.
Future booking, cancellation and capacity-change services must coordinate
changes transactionally to prevent overselling, restore seats exactly once,
and preserve inventory on invalid requests. Those services are out of scope.

## Event deletion policy

The assessment leaves deletion with existing bookings unspecified. The approved
choice is soft deletion with booking protection:

1. Events with no bookings or only cancelled bookings may be soft deleted.
2. A confirmed booking blocks deletion; the future endpoint returns HTTP 409.
3. Public listing/search excludes `deleted_at IS NOT NULL`.
4. Deleted events cannot be booked or updated.
5. Historical bookings remain accessible.
6. The unconditional unique event-code constraint prevents reuse after deletion.
7. Eligibility checking and deletion must coordinate transactionally with booking
   operations, using a consistent locking strategy on the event.

Issue #2 provides the nullable timestamp, restrictive foreign keys and retained
code uniqueness. It does not implement the deletion service, its locks, or HTTP
409 response. The rationale is to preserve historical bookings while preventing
active bookings from losing their event.

## Index decisions

- `users(email)`: supplied by the unique constraint.
- `events(event_code)`: supplied by the unique constraint, including deleted rows.
- `events(starts_at)`: upcoming-event ordering/filtering.
- `bookings(user_id, booked_at DESC)`: personal booking history.
- `bookings(event_id)`: event booking checks and foreign-key access.

Primary keys supply their own indexes. There are no duplicate email/code
indexes, speculative full-text indexes, or user/event unique index.

## Connections and migrations

`createPool()` creates a reusable bounded `pg.Pool`. Callers own it and must
call `pool.end()` in a finally block. Checked-out clients must be released.
The Express app still has no import-time database connection, so health/unit
tests run with no PostgreSQL configuration. No API service has been wired yet.

Connection strings come from `DATABASE_URL` and `TEST_DATABASE_URL`. Invalid
URLs and missing values produce safe errors. Query-string connection options
are intentionally rejected in this local setup to prevent hidden connection
overrides. No passwords or raw driver details are printed by CLI error paths.

SQL migrations in `server/migrations/` contain explicit up/down sections:
users, then events, then bookings. The runner tracks versions in
`public.pgmigrations`, checks order, uses its advisory lock, and applies each
command transactionally. Do not edit a migration after it has been shared;
add a new version instead. Down migrations drop tables and their data.

Commands explicitly select development or test. Development only permits
forward migrations. Test rollback requires the named `db:rollback:test`
script, and full round-trip verification requires `--confirm-test-reset`.
Rollback removes the latest migration per call, so dependent tables are removed
in reverse order. No automatic reset runs in ordinary test startup.

## Test isolation and safety

Compose provisions two PostgreSQL instances, separate roles/databases, separate
ports and separate named volumes:

| Purpose | Database | Role | Host port | Volume |
| --- | --- | --- | --- | --- |
| Development | event_booking_dev | event_dev | 5433 | postgres_dev |
| Test | event_booking_test | event_test | 5434 | postgres_test |

Both listen only on loopback. Passwords are supplied from an ignored root
`.env`. Compose's initialized role is the owner of its isolated local cluster;
these roles are not a production least-privilege design. Do not use these
commands or identities for production. Changing a password in an environment
file does not rotate an already-initialized PostgreSQL role.

Before migrations, helpers and verification operations, guards require a local
host, exact expected database/role names, PostgreSQL major 17, and the matching
live server identity. Test and configured development connection identities
cannot alias each other. There is no fallback from TEST_DATABASE_URL to
DATABASE_URL. These guards prevent common misconfiguration; a deliberately
mislabelled production database or tunnel is outside this local-only contract.

Each constraint test uses its own connection and BEGIN/ROLLBACK fixture.
There is no TRUNCATE cleanup and no test ordering dependency. Reconnect tests
commit a UUID-tagged record and delete only that record in finally. Tests run
against PostgreSQL, not mocked query responses.

`db:verify:migrations -- --confirm-test-reset` is an explicit destructive
verification of the disposable test database only; do not run it concurrently
with tests. It rolls all migrations down, verifies no domain tables remain,
applies three migrations and repeats safely. The restart probe checks durable
data and absence from development; the PowerShell script restarts only
Compose's db-test service and removes only its UUID marker.

CI uses one isolated PostgreSQL service and a disposable, public fixture
password. It waits for readiness, migrates, verifies the rollback round trip,
runs all tests, type-checks source/tests/scripts, builds, and uploads reports.
It does not need the local development instance.

## Administrator provisioning

Run `npm run admin:create --prefix server` in an interactive terminal after
development migrations. Email, password and confirmation are prompted.
Passwords are hidden, never accepted as arguments or environment variables,
and readline history is disabled. Redirected input and arguments are rejected;
Ctrl+C/EOF abort. Connections close on success, input failure or database error.

The command trims/lowercases and performs basic email validation, hashes with
bcrypt cost 12, and inserts ADMIN with parameterized SQL.
`ON CONFLICT (email) DO NOTHING` makes duplicate handling safe under races.
Existing accounts are neither promoted nor assigned a new password/hash.

The local provisioning password policy is at least 12 Unicode code points,
at most 72 UTF-8 bytes (bcrypt's input limit), and no NUL character. This is an
explicit implementation policy, not an assessment requirement. There is no
password-reset or promotion command in this issue.

## Deferred business rules

Registration/login, JWT, authorization, event CRUD/search, deletion protection,
past-event booking checks, concurrency/overselling, cancellation ownership/time
checks, seat restoration and all frontend features remain for later issues.
