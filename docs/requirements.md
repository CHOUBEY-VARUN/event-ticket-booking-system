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
- [ ] Successful remote GitHub Actions execution (pending approved push)
- [ ] Complete AI history preservation and historical attribution review

The environment checklist does not imply completion of application features below.
The current API only implements `GET /api/health`.

## Backend

- [ ] User registration
- [ ] User login
- [ ] Token-based authentication
- [ ] Admin authorization
- [ ] Create event
- [ ] List upcoming events
- [ ] Search and filter events
- [ ] Update event
- [ ] Delete event
- [ ] Book tickets
- [ ] Add seats
- [ ] View personal bookings
- [ ] Cancel booking
- [ ] Persistent database

## Business Rules

- [ ] Unique event codes
- [ ] Positive whole-number ticket quantities
- [ ] Reject bookings exceeding available seats
- [ ] Preserve seat count on invalid requests
- [ ] Prevent booking past events
- [ ] Persist complete booking records
- [ ] Preserve ticket price at time of booking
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
- [x] Red-Green-Refactor commit history (health endpoint and application shell so far)
- [ ] AI co-author trailers
- [ ] Complete AI conversation histories
- [x] Local setup instructions
- [ ] Application screenshots
- [x] My AI Usage section (personal reflection remains for Varun)
- [x] Test report (issue #1 local verification; remote CI pending)
- [ ] Repository or Git bundle submission
- [ ] Live deployment (optional)
