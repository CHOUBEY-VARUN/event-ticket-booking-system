# Assessment Requirements

## Development Environment — Issue #1

- [x] Independent React/TypeScript and Express/TypeScript packages and lockfiles
- [x] Tailwind CSS v4 integration and minimal application shell
- [x] Frontend Vitest, jsdom, React Testing Library, and jest-dom setup
- [x] Backend Vitest and Supertest health endpoint test
- [x] Development, test, coverage, lint, and build commands
- [x] Environment templates and generated-file exclusions
- [x] GitHub Actions configuration with independent jobs and test artifacts
- [x] Repository structure and local setup documentation
- [x] Independent local startup and production build verification
- [x] Successful issue #1 remote GitHub Actions execution
- [x] Issue #1 AI preservation practices and historical attribution reviewed (full assessment histories tracked below)

The environment checklist does not imply completion of application features below.
The API implements GET /api/health and POST /api/auth/register and /api/auth/login. The protected event creation/list/search/update/delete API, ticket booking, administrator seat additions, personal booking history and cancellation are implemented.

## Database Schema and Persistence — Issue #2

- [x] PostgreSQL 17 schema for users, events and bookings
- [x] UUID keys, TIMESTAMPTZ values, constraints and approved indexes
- [x] Exact BIGINT paise and stored generated booking totals
- [x] Historical unit-price storage and soft-deletion schema support
- [x] Guarded configuration, reusable pool and explicit cleanup
- [x] Versioned migrations, repeat execution and test rollback/reapplication
- [x] Isolated real-PostgreSQL tests and durable restart verification
- [x] Secure administrator CLI without account promotion
- [x] Docker Compose configuration and persistent development/test volumes
- [x] PostgreSQL service configuration in CI with reports and type checks
- [x] Database design and local verification documentation
- [ ] Docker container startup/restart execution (local engine unavailable)
- [ ] Issue #2 remote GitHub Actions execution (pending approved push)

Issue #2 schema support is separate from the authentication implementation below; event services are implemented in Issue #4; booking and seat additions are implemented in Issue #5.

## Backend

- [x] User registration
- [x] User login
- [x] Token-based authentication
- [x] Admin authorization
- [x] Create event
- [x] List upcoming events
- [x] List past and upcoming nondeleted events for administrators
- [x] Search and filter events
- [x] Update event
- [x] Delete event
- [x] Book tickets
- [x] Add seats
- [x] View personal bookings
- [x] Cancel booking
- [x] Persistent database

## Business Rules

- [x] Unique event codes (database constraint, including soft-deleted events)
- [x] Positive whole-number ticket quantities (database constraint)
- [x] Reject bookings exceeding available seats
- [x] Preserve seat count on invalid requests
- [x] Prevent booking past events
- [x] Persist complete booking records
- [x] Preserve ticket price at time of booking
- [x] Restrict cancellation to booking owner
- [x] Prevent cancellation after event starts
- [x] Restore seats upon cancellation
- [x] Prevent repeated cancellation

## Frontend

- [x] FrontRow product branding and decorative admission-stub bars
- [x] Exact accepted-price precondition enforced under the booking lock
- [x] Independent inline creation and admin dialog mutation completion
- [x] Per-booking cancellation guards survive history status filtering

- [x] Responsive dark shell and role-based navigation with account disclosure
- [x] Compact name search, category shortcuts and keyboard-accessible advanced filters
- [x] Direct-loadable upcoming-event details, bounded quantity stepper and exact booking totals
- [x] Ticket-style booking history with status filters and retained cancellation rules
- [x] Responsive administrator workspace and modal edit, seat and delete workflows
- [x] Local category illustrations, deterministic fallback, and updated browser screenshots

See the [UI refinement record](ui-ux-refinement.md) for branch verification and known limits.

- [x] Registration and login
- [x] Upcoming events dashboard
- [x] Search and filtering
- [x] Ticket quantity selection
- [x] Disabled booking for unavailable events
- [x] My Bookings page
- [x] Booking cancellation
- [x] Admin event management
- [x] Admin seat management
- [x] Responsive design

## Deliverables

- [x] Fresh Git repository
- [x] Red-Green-Refactor commit history ([repository-wide evidence](final-verification.md#tdd-history))
- [ ] Full AI attribution confirmation. The [local correction](attribution-addendum.md) repaired established discrepancies. Five cases remain unresolved.
- [ ] Complete AI conversation histories
- [x] Local setup instructions
- [x] Customer and administrator application screenshots (Issues #7 and #8)
- [x] My AI Usage section (personal reflection remains for Varun)
- [x] Release test reports and coverage summaries ([Issue #9 verification](final-verification.md))
- [ ] Repository or Git bundle submission
- [x] Live deployment (optional) — user-reported Vercel, Render and Neon deployment recorded in [release verification](release-verification.md)

## Customer Application — Issue #7

- [x] Client routing, protected shared layout and responsive navigation
- [x] Typed API client, reload persistence, logout and expired/invalid session handling
- [x] All seven supported combined filters, reset and stale-response protection
- [x] Exact paise totals, quantity/availability guards and mutation submission protection
- [x] Historical booking prices, confirmation and cancellation reconciliation
- [x] Keyboard focus, labels and loading/empty/success/error states
- [x] Six observed committed RED/GREEN cycles plus additional verification
- [x] Real Express/PostgreSQL browser smoke and responsive screenshots
- [x] Local test, coverage, lint, typecheck and build verification
- [x] Issue #7 commit attribution verified for both tools

See [architecture](customer-application.md) and [actual verification](issue-7-verification.md).

## Administrator Application — Issue #8

- [x] Dedicated event management route and administrator navigation
- [x] Shared authentication with logout and account replacement handling
- [x] Past and upcoming event listing with price and availability
- [x] Create and edit forms with exact paise and local datetime handling
- [x] Confirmed deletion and dedicated positive seat additions
- [x] API error feedback, duplicate submission prevention and post-mutation refresh
- [x] Committed RED/GREEN cycles and authorization regression tests
- [x] Chromium smoke and responsive checks against Express and guarded PostgreSQL
- [x] Both required co-author trailers verified on Issue #8 commits

See [administrator workflows](administrator-application.md) and [actual verification](issue-8-verification.md). Full AI histories, five unresolved attribution cases, personal reflection and final submission remain outstanding.

## Issue #9 release status

See the [final verification and official assessment traceability matrix](final-verification.md).

- [x] Original assessment packet and FAQ mapped to release evidence
- [x] Correct every established historical AI credit and trailer defect locally
- [ ] Resolve AI involvement in five historical commits if supporting evidence becomes available
- [ ] Preserve all required AI records
- [ ] Add Varun's personal reflection
- [x] Verify final branch remote CI after authorized push
- [ ] Deliver a public release repository or verified Git bundle and submit the official form
