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
The API implements GET /api/health and POST /api/auth/register and /api/auth/login. The protected event creation/list/search/update/delete API is implemented. Booking/cancellation and dedicated seat management remain pending.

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

Issue #2 schema support is separate from the authentication implementation below; event services are implemented in Issue #4; booking services remain pending.

## Backend

- [x] User registration
- [x] User login
- [x] Token-based authentication
- [x] Admin authorization
- [x] Create event
- [x] List upcoming events
- [x] Search and filter events
- [x] Update event
- [x] Delete event
- [ ] Book tickets
- [ ] Add seats
- [ ] View personal bookings
- [ ] Cancel booking
- [x] Persistent database

## Business Rules

- [x] Unique event codes (database constraint, including soft-deleted events)
- [x] Positive whole-number ticket quantities (database constraint)
- [ ] Reject bookings exceeding available seats
- [ ] Preserve seat count on invalid requests
- [ ] Prevent booking past events
- [ ] Persist complete booking records (schema ready; booking service pending)
- [ ] Preserve ticket price at time of booking (historical-price column tested; service must copy the price)
- [ ] Restrict cancellation to booking owner
- [ ] Prevent cancellation after event starts
- [ ] Restore seats upon cancellation
- [ ] Prevent repeated cancellation

## Frontend

- [ ] Registration and login
- [ ] Upcoming events dashboard
- [ ] Search and filtering
- [ ] Ticket quantity selection
- [ ] Disabled booking for unavailable events
- [ ] My Bookings page
- [ ] Booking cancellation
- [ ] Admin event management
- [ ] Admin seat management
- [ ] Responsive design

## Deliverables

- [x] Fresh Git repository
- [x] Red-Green-Refactor commit history (health endpoint, shell and issue #2 persistence increments)
- [ ] AI co-author trailers
- [ ] Complete AI conversation histories
- [x] Local setup instructions
- [ ] Application screenshots
- [x] My AI Usage section (personal reflection remains for Varun)
- [x] Test reports (issue #1 and issue #2 verification; issue #2 remote CI pending)
- [ ] Repository or Git bundle submission
- [ ] Live deployment (optional)
