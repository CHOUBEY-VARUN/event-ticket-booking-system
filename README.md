# Event Ticket Booking System

An Incubyte Software Craftsperson Apprenticeship assessment project using Test-Driven Development. Issue #1 establishes the development environment. Issue #2 adds PostgreSQL persistence, versioned migrations, constraint tests and administrator provisioning. Issue #3 adds backend registration, login, JWT authentication and administrator authorization middleware. Issue #4 adds event management and search. Issue #5 adds ticket booking and administrator seat additions. Issue #6 adds personal booking history and cancellation. Issue #7 adds Gather, the responsive customer application. Issue #8 adds Gather's administrator dashboard for managing events and seats. See the [assessment requirements](docs/requirements.md).

## Technology Stack

- Frontend: React 19, TypeScript, Vite 8, Tailwind CSS v4.
- Backend: Express 5 and TypeScript, run locally with tsx.
- Testing: Vitest, Supertest, jsdom, React Testing Library, jest-dom, V8 coverage.
- Quality checks: ESLint, TypeScript compilation, GitHub Actions.
- Persistence: PostgreSQL 17.12, node-postgres (`pg`), parameterized SQL, node-pg-migrate, Docker Compose.

Each package has its own manifest and committed npm lockfile. Some dependencies for later features were installed during scaffolding; their presence does not mean those features are implemented.

## Repository Structure

```text
.github/workflows/ci.yml  Independent frontend and backend CI jobs
.nvmrc                   Node.js major version used by CI
compose.yml              Separate PostgreSQL 17 development and test instances
.env.example             Local Compose password placeholders
client/
  src/App.tsx            Customer routes, protected layout and navigation
  src/*.test.tsx        Customer workflow, keyboard and API behavior tests
  src/test/setup.ts      jest-dom matchers and DOM cleanup
  .env.example           Public frontend API base URL convention
  vite.config.ts         React, Tailwind, and local API proxy
  vitest.config.ts       Browser-like unit test environment
server/
  src/app.ts             Express application without a listening socket
  src/index.ts           Environment loading and server startup
  tests/health.test.ts   HTTP health endpoint test
  .env.example           Backend port template
  vitest.config.mts      Node test environment and coverage configuration
  src/db/                Guarded configuration, pool and migration runner
  src/admin/             Testable admin provisioning and hidden credential input
  src/cli/               Database and administrator commands
  migrations/            Versioned SQL with up/down sections
  tests/integration/     Real PostgreSQL constraints and persistence tests
  scripts/               Explicit migration/restart verification helpers
scripts/verify-database-restart.ps1  Local Compose restart verification
docs/database-design.md  ER diagram, schema, safety and deferred business rules
docs/issue-2-verification.md  Actual database verification and TDD evidence
docs/requirements.md     Assessment checklist
prompts/                 AI exports/share links; full assessment preservation pending
```

## Prerequisites and Installation

Install Git and [Node.js 24 LTS](https://nodejs.org/en/about/previous-releases), version 24.13.0 or newer within the 24.x release line, with npm 11. Use the latest patched Node 24 release. No global Vite, TypeScript, or Vitest installation is needed. `.nvmrc` selects Node 24 and both manifests declare the supported Node range.

For database work, install Docker Desktop with Linux containers (or Docker Engine) and Docker Compose v2.20+; Docker must be running. The health endpoint, frontend and backend unit tests can still run without PostgreSQL.

These PowerShell commands run from the repository root unless stated otherwise:

```powershell
git clone https://github.com/CHOUBEY-VARUN/event-ticket-booking-system.git
Set-Location event-ticket-booking-system
npm ci --prefix server
npm ci --prefix client
```

The packages install and run independently. There is no root npm package or workspace install. Use `npm ci` for reproducible installation; commit the corresponding lockfile whenever dependencies change.

## Environment Configuration

Copy templates only if local files do not already exist:

```powershell
if (-not (Test-Path .env)) {
    Copy-Item .env.example .env
}
if (-not (Test-Path server/.env)) {
    Copy-Item server/.env.example server/.env
}
if (-not (Test-Path client/.env)) {
    Copy-Item client/.env.example client/.env
}
```

Set distinct local passwords in root `.env` (`DB_DEV_PASSWORD`, `DB_TEST_PASSWORD`) and replace the corresponding URL password placeholders in `server/.env`. URL-encode special characters in connection-string passwords. If `server/.env` already exists from issue #1, add the new database variables from the template without discarding existing values. The development URL uses `event_dev`, database `event_booking_dev`, port 5433; the test URL uses `event_test`, database `event_booking_test`, port 5434. These guarded local identities are intentional.

`server/.env.example` also retains `PORT=3000`. The backend defaults to port 3000, but startup now requires DATABASE_URL and JWT_SECRET. Health/unit-test imports remain configuration-independent. `client/.env.example` configures `VITE_API_BASE_URL=/api` for the typed API client. Those calls should use `import.meta.env.VITE_API_BASE_URL ?? '/api'` as the base, without a trailing slash, then append endpoint paths such as `/health`. The customer application consumes this value; it requires a running backend for registration, login and authenticated customer workflows.

Vite proxies `/api` to `http://127.0.0.1:3000` during development, keeping browser requests on the frontend origin. If you change the backend port, update the proxy target in `client/vite.config.ts` too. This is a development convenience, not production routing. Restart Vite after changing environment values. `VITE_*` values are public and embedded at build time: never put secrets in them. JWT_SECRET is required by backend startup; generate and configure it using [authentication setup](docs/authentication.md). Never expose it to frontend code.

Actual `.env` files, dependencies, builds, coverage, and test reports are ignored by Git. All three `.env.example` files are tracked. Compose stores data in separate named volumes; ordinary restart/down preserves them. Do not use `docker compose down -v` unless intentionally deleting both local databases. Changing an environment password does not rotate an existing database role.

## Database Setup and Administration

After configuring the environment files:

```powershell
docker compose up -d --wait db db-test
npm run db:ready:dev --prefix server
npm run db:ready:test --prefix server
npm run db:migrate:dev --prefix server
npm run db:migrate:test --prefix server
npm run admin:create --prefix server
```

The administrator command prompts for email, a hidden password and confirmation. It rejects redirected input and command-line arguments. The local password policy is at least 12 Unicode code points, at most 72 UTF-8 bytes, and no NUL character. Passwords are bcrypt-hashed with cost 12. Existing accounts are never promoted or overwritten. Ctrl+C cancels safely. Do not put administrator passwords into shell commands or environment variables.

Migrations are explicit and safe to repeat. Health startup does not migrate or connect automatically. To roll back one migration on the disposable **test** database only:

```powershell
npm run db:rollback:test --prefix server
npm run db:migrate:test --prefix server
```

For an intentional full test-schema reset, rollback/reapplication verification, and a database restart check, stop test watchers first:

```powershell
npm run db:verify:migrations --prefix server -- --confirm-test-reset
./scripts/verify-database-restart.ps1
```

The reset command deletes test data. There is no development rollback command. Guards check local database/role names and live PostgreSQL 17 identity. The restart script checks a UUID-tagged record, restarts only `db-test`, verifies persistence and development isolation, then removes its own probe. See [database design](docs/database-design.md) for the complete schema, INR/paise representation, deletion policy and safety boundaries.

## Customer Application

Open `http://localhost:5173` after starting both packages. Register, log in, discover upcoming events, combine name, venue, category, date and price filters, select a ticket quantity and book. My Bookings shows historical totals and confirmed or cancelled status. Eligible cancellations require confirmation. An empty database produces an empty discovery state until an administrator creates an upcoming event.

Routes: `/login`, `/register`, protected `/` and protected `/bookings`. Authentication persists in localStorage until JWT expiration or logout. This makes the token readable by same-origin scripts; see the documented trade-offs in [customer application architecture](docs/customer-application.md). Production hosting needs SPA fallback and same-origin API routing. No backend contract or dependency was changed for Issue #7.

See [Issue #7 verification](docs/issue-7-verification.md) for actual TDD evidence, test coverage, browser checks and screenshots.

## Administrator Application

Apply the development migrations and run `npm run admin:create --prefix server` in an interactive terminal. After starting both packages, sign in at `/login` with the provisioned administrator account and select **Manage events**, or open `/admin/events` directly.

The dashboard lists past and upcoming events and shows pricing and inventory. Create an event with its initial capacity, edit metadata, add seats to an upcoming event, or confirm deletion. Confirmed bookings block deletion. The server enforces the administrator role independently of the browser.

See [administrator workflows](docs/administrator-application.md) and [Issue #8 verification](docs/issue-8-verification.md) for contracts, TDD evidence and browser screenshots.

## Event API

See [event management](docs/event-management.md) for contracts, validation, exact monetary values, search and event-first transaction locking. All event endpoints require authentication; event management requires ADMIN. Both roles can book tickets. PUT edits metadata only, and deletion is blocked by confirmed bookings. [Issue #4 verification](docs/issue-4-verification.md) records actual TDD evidence and checks.

## Development

Configure JWT_SECRET using [authentication setup](docs/authentication.md) and apply development migrations first. Start the backend in one terminal and the frontend in another:

```powershell
# Terminal 1
npm run dev --prefix server
```

```powershell
# Terminal 2
npm run dev --prefix client
```

Open `http://localhost:5173`. Vite fails clearly if that port is occupied. Each application starts without the other; requests through `/api` require the backend. Check the API directly or through the dev proxy:

```powershell
Invoke-RestMethod http://localhost:3000/api/health
Invoke-RestMethod http://localhost:5173/api/health
```

Both return an object with `status` set to `ok`. Stop servers with Ctrl+C.

## Production Builds and Local Preview

```powershell
npm run build --prefix server
npm start --prefix server
```

The backend compiles to `server/dist` and starts with Node. In another terminal:

```powershell
npm run build --prefix client
npm run preview --prefix client
```

The frontend build type-checks the application and configuration, then emits static files in `client/dist`. Preview serves that output locally, normally at `http://localhost:4173`; it is not a production server or deployment setup.

## Tests, Lint, and Reports

```powershell
npm test --prefix server
npm test --prefix client
npm run lint --prefix client
```

`npm test --prefix server` runs unit and real-database integration tests; a configured, ready test database is required and pending test migrations are applied automatically. To run only backend unit/health tests without PostgreSQL, use `npm run test:unit --prefix server`. For integration tests alone, use `npm run test:integration --prefix server`. Run `npm run typecheck --prefix server` to check source, tests and database scripts.

For interactive development, use `npm run test:watch --prefix server` or `npm run test:watch --prefix client`. Tests use explicit Vitest imports. Frontend tests run in jsdom with jest-dom matchers and DOM cleanup after every test. Vitest isolates test files, and both configurations clear and restore mocks.

Generate coverage or the complete CI test reports:

```powershell
npm run test:coverage --prefix server
npm run test:coverage --prefix client
npm run test:ci --prefix server
npm run test:ci --prefix client
```

Each package's `coverage/` contains `index.html`, `lcov.info`, and `coverage-summary.json`. `test:ci` also writes `test-results/junit.xml` and exits nonzero when tests fail. Reports are generated from the current run and are not committed. Open the HTML reports with:

```powershell
Start-Process server/coverage/index.html
Start-Process client/coverage/index.html
```

Coverage includes application source even when it is not imported by a test. It excludes tests, test setup, thin startup entry points (`client/src/main.tsx`, `server/src/index.ts`), and CLI wrappers. Interactive input and admin provisioning logic remain measured. SQL migrations are verified by real PostgreSQL integration tests rather than JavaScript coverage. No coverage threshold is imposed. These figures do not imply that future assessment features are implemented or tested.

See the [issue #1 verification record](docs/issue-1-verification.md) for observed local results, the shell RED/GREEN evidence, and outstanding manual actions.

See the [issue #2 verification record](docs/issue-2-verification.md) for database TDD commits, migration/restart checks and local-versus-remote limitations.

## GitHub Actions and TDD Evidence

[CI](.github/workflows/ci.yml) runs on pushes and pull requests with independent frontend and backend jobs. Each uses Node 24, `npm ci`, and an npm download cache keyed by its own lockfile. The backend provisions an isolated PostgreSQL 17.12 service, waits for readiness, applies migrations, verifies rollback/reapplication, runs unit/integration tests with coverage, type-checks source/tests/scripts and builds. The public CI password is an ephemeral fixture, not a real credential. Frontend checks run tests with coverage, ESLint, and the production build. Actions remain pinned to commit hashes. No deployment is configured.

JUnit and coverage artifacts are retained for 30 days, including failing test runs. Failing commands fail their jobs; failures are not suppressed. Previous runs are not cancelled when a new commit is pushed.

Preserve genuine RED and GREEN commits. To obtain a separate remote CI run for each phase in future work, push RED, allow its run to finish, then push GREEN. Pushing several commits together normally runs CI only for the tip of that push. Local RED/GREEN observations and Git history are evidence separate from GitHub Actions.
Issue #1 remote CI execution was verified successfully for both
frontend and backend jobs. The issue #2 workflow changes still require remote execution after review and an approved push.

[Successful CI run](https://github.com/CHOUBEY-VARUN/event-ticket-booking-system/actions/runs/48786575106)

## My AI Usage

### Tools Used and Contributions

- **ChatGPT:** guided initial frontend/backend package setup, dependency placement correction, backend TypeScript and startup configuration, the health endpoint RED/GREEN cycle, and the start of Tailwind Vite integration.
- **Codex:** inspected the repository and issue #1; completed the minimal Tailwind shell, frontend test infrastructure and shell RED/GREEN cycle; configured reports, CI, environment conventions, and setup documentation; ran local verification and audited existing attribution.

- **ChatGPT, issue #2 planning:** supplied the architecture and schema decisions reproduced in the implementation request, including soft deletion, historical pricing, money representation and administrator provisioning.
- **Codex, issue #2 implementation:** implemented the approved design through observed RED/GREEN cycles; added guarded database tooling, real PostgreSQL tests, secure admin input, CI and database documentation; performed local migration/restart verification. No personal reflection was written by Codex.

- **Codex, issue #3:** implemented registration/login, JWT validation, authorization middleware, shared credential policy and security tests through committed RED/GREEN cycles. Preserved the established ChatGPT planning attribution; no personal reflection or conversation export was fabricated.

See [authentication contracts](docs/authentication.md) and [issue #3 verification](docs/issue-3-verification.md). Complete issue #3 conversation preservation remains pending.

- **Codex, issue #4:** implemented the supplied event API plan through observed RED/GREEN cycles, tested PostgreSQL lock coordination and rollback, and documented actual verification. Existing ChatGPT planning attribution is retained. No conversation export or personal reflection was fabricated.

- **Codex, issue #5:** implemented the supplied booking and inventory design, verified PostgreSQL lock contention and recorded the TDD evidence. Complete conversation preservation remains pending. See [booking contracts](docs/ticket-booking.md) and [verification](docs/issue-5-verification.md).
- **Codex, issue #6:** implemented booking history, cancellation, PostgreSQL contention tests and documentation with AI assistance. The linked verification record distinguishes observed RED runs from tests that passed on introduction. Complete conversation preservation remains a submission action. See [booking contracts](docs/ticket-booking.md) and [verification](docs/issue-6-verification.md).

- **Codex, issue #7:** inspected the completed backend and GitHub scope, designed and implemented the customer application through six observed RED/GREEN cycles, added behavioral tests and typed API fixtures, ran real-backend browser verification, captured screenshots and documented results. Both required ChatGPT and Codex trailers are preserved in every new commit. No personal reflection, original assessment transcript or conversation export was fabricated. The complete session must still be preserved after this turn.
- **Codex, issue #8.** Inspected the existing contracts, implemented the administrator dashboard and protected listing through committed RED/GREEN cycles, verified behavior with component, PostgreSQL and Chromium runs, and drafted the documentation. The Issue #8 verification record lists actual results and the commit attribution check. Preserve the complete Codex conversation after this turn. Varun's personal reflection remains pending.

### Attribution Practices

Every AI-assisted commit must identify its contributing tools. Codex commits use `Co-authored-by: Codex <AI@users.noreply.github.com>`, with two empty lines before the trailer block. Commits incorporating material ChatGPT contributions also retain `Co-authored-by: ChatGPT <AI@users.noreply.github.com>`. Existing ChatGPT-attributed RED/GREEN history has not been rewritten.

The earlier scaffolding commit `59f67af` has no AI trailer despite the reported ChatGPT assistance. Initial documentation commit `94dd9c8`, README change `e0d7ee9`, and merge `cceb5ef` also have no AI trailer; whether those commits were AI-assisted needs the author's review. Existing ChatGPT trailers have one empty line before the trailer rather than the two requested for this work. No historical commits have been amended or rebased to resolve these concerns.

The author subsequently recorded review of these historical concerns in the issue #1 verification document's Final Verification section. Issue #2 preserves that record and both local/remote documentation histories. Its new commits credit both Codex implementation and the material ChatGPT planning contribution.

### Reflection on AI Usage

To be written by Varun after development. This personal reflection has not been authored by AI.

### AI Conversation History

Complete assessment conversation preservation is **pending**. A ChatGPT issue #1 share link is preserved in `prompts/ChatGPT/assessment-sessions.md`. Preserve the separate issue #2 planning session and this complete Codex session as well. The available Codex chat reader can truncate content and cannot provide a verified complete export of this session. No substitute transcript has been generated.

Before submission, preserve every ChatGPT and Codex assessment session in root `prompts/` as the tool's exact export/save or a public share link. If a tool cannot export or save history, preserve a complete verbatim copy of the conversation and identify the tool. Do not summarize, edit, or convert histories. Only credentials, personal information, and local file paths may be redacted. Capture this Codex session after the final response so the complete conversation is included. Review older sessions and attribution concerns before marking AI transparency requirements complete.
