# FrontRow — Event Ticket Booking

FrontRow is a local event ticketing application built for the Incubyte Software Craftsperson Apprenticeship assessment. Customers can register, find upcoming events, book tickets at an explicitly confirmed price and cancel eligible bookings. Administrators can manage events and inventory, including viewing past events. Earlier assessment records use the application's former name, Gather.

**Live application:** [frontrow-phi-eight.vercel.app](https://frontrow-phi-eight.vercel.app) · **API:** [frontrow-api-v78q.onrender.com](https://frontrow-api-v78q.onrender.com) · [Health check](https://frontrow-api-v78q.onrender.com/api/health)

The deployed release uses Vercel for the React frontend, Render for Express, and Neon PostgreSQL 17 in Singapore. It was deployed from `release/frontrow-final` at application commit `66f3a2d6591c81d94a8b89b358968cf30140ea4b`. The hosted service uses free-tier resources, so an initial request can be delayed by cold starts.

The listed events and venues are fictional demonstration data. Bookings do not process real payments. The barcode pattern on ticket cards is decorative and is not an admission credential or scanning mechanism.

React 19, TypeScript, Vite and Tailwind CSS provide the browser application. Express 5 exposes the API. PostgreSQL 17 stores users, events and bookings using versioned SQL migrations. Vitest, React Testing Library and Supertest cover the application and its database behavior. [GitHub Actions](.github/workflows/ci.yml) verifies frontend and backend independently.

## Run locally

Install Git, Node.js 24.13.0 or newer within Node 24 with npm 11, and Docker with Linux containers and Docker Compose v2.20 or newer. Start Docker before setting up the database. Run these PowerShell commands from the repository root.

```powershell
git clone https://github.com/CHOUBEY-VARUN/event-ticket-booking-system.git
Set-Location event-ticket-booking-system
npm ci --prefix server
npm ci --prefix client
foreach ($file in '.env', 'server/.env', 'client/.env') {
    if (!(Test-Path $file)) { Copy-Item "$file.example" $file }
}
```

Set different local database passwords in the root `.env`, then update the matching connection URLs in `server/.env`. URL-encode special characters in the URL passwords. Development uses `event_dev` / `event_booking_dev` on port 5433. Tests use `event_test` / `event_booking_test` on port 5434. Set `JWT_SECRET` as described in the [authentication guide](docs/authentication.md). Keep `VITE_API_BASE_URL=/api` in `client/.env`. Local environment files hold secrets and are ignored by Git.

```powershell
docker compose up -d --wait db db-test
npm run db:ready:dev --prefix server
npm run db:ready:test --prefix server
npm run db:migrate:dev --prefix server
npm run db:migrate:test --prefix server
npm run admin:create --prefix server
```

Provide the administrator email and password at the interactive prompts. The password must contain at least 12 Unicode code points and fit within 72 UTF-8 bytes. The command refuses to promote or overwrite an existing user.

Run these in separate terminals.

```powershell
npm run dev --prefix server
npm run dev --prefix client
```

Open `http://localhost:5173`. Sign in as the administrator and create an upcoming event, then register a customer account to try search and booking. Vite forwards `/api` to the backend on port 3000. If that port changes, update the target in `client/vite.config.ts`. The frontend and backend health URLs are `http://localhost:5173/api/health` and `http://localhost:3000/api/health`.

## Tests and builds

```powershell
npm run test:ci --prefix client -- --maxWorkers=2
npm run test:ci --prefix server -- --maxWorkers=2
npm run lint --prefix client
npm run build --prefix client
npm run typecheck --prefix server
npm run build --prefix server
```

The frontend build includes TypeScript checking. The backend suite checks the live test database identity and applies pending test migrations automatically. Use `npm run test:unit --prefix server` for backend tests without PostgreSQL. Each report command generates `test-results/junit.xml`, `coverage/index.html`, `coverage/lcov.info` and `coverage/coverage-summary.json` under its package. Local generated output is ignored. See the [release verification record](docs/final-verification.md) for assessment evidence and results.

## Architecture and application guides

- The backend validates JWT bearer tokens and enforces administrator permissions at the API. The browser uses localStorage for session continuity, so same-origin scripts can read the token. [Authentication](docs/authentication.md) · [Customer application](docs/customer-application.md)
- PostgreSQL stores prices in integer paise and snapshots the unit price on purchase. Event-row locks serialize inventory changes with booking and cancellation. Soft deletion preserves booking history, and confirmed bookings block event deletion. [Database design](docs/database-design.md) · [Events API](docs/event-management.md) · [Booking API](docs/ticket-booking.md)
- The dashboard manages event metadata and adds seats through a dedicated inventory operation. [Administrator guide](docs/administrator-application.md)

The customer workflow ends at reservation confirmation. Payment processing is outside the current application. Production hosting uses SPA fallback, API routing and managed secrets. The supported local environment uses separate development and test databases. [Release verification](docs/final-verification.md) · [Requirements checklist](docs/requirements.md)
## Application screenshots

![FrontRow Discover on desktop](docs/screenshots/frontrow-discover-desktop.png)

[Discover on mobile](docs/screenshots/frontrow-discover-mobile.png) · [Advanced filters](docs/screenshots/frontrow-filters.png) · [Event details and booking](docs/screenshots/frontrow-event-booking.png) · [Price reconfirmation](docs/screenshots/frontrow-price-conflict.png) · [My Bookings on desktop](docs/screenshots/frontrow-bookings-desktop.png) · [My Bookings on mobile](docs/screenshots/frontrow-bookings-mobile.png) · [Admin](docs/screenshots/frontrow-admin.png) · [Login](docs/screenshots/frontrow-login.png)

See the [FrontRow verification record](docs/frontrow-verification.md) for the corrective changes, verification and ordered integration instructions. The [historical UI refinement record](docs/ui-ux-refinement.md) describes the original Gather design and artwork.

The integrated local release candidate is recorded in [release verification](docs/release-verification.md). Hosted deployment is optional. It requires matching frontend and backend artifacts because booking sends `quotedUnitPricePaise`.

### Issue #9 screenshots

[Registration](docs/screenshots/issue-9-register.jpg) · [Event discovery](docs/screenshots/issue-9-discover.jpg) · [Ticket booking](docs/screenshots/issue-9-book.jpg) · [My Bookings](docs/screenshots/issue-9-bookings.jpg) · [Administrator dashboard](docs/screenshots/issue-9-admin.jpg) · [Mobile editing](docs/screenshots/issue-9-edit-mobile.jpg)

## My AI Usage

- **ChatGPT and Codex, Gather UI refinement and FrontRow corrections.** ChatGPT contributed the design specification, behavioral requirements, implementation prompt and corrective guidance. Codex implemented and tested the interface and transactional corrections, authored the category SVGs, and captured the verification and screenshots. Preserve the ChatGPT design and guidance, the Codex implementation sessions, and the independent review conversation. [Conversation index](prompts/ChatGPT/assessment-sessions.md#frontrow-corrective-implementation-and-independent-review)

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

- **Codex, Issue #9.** Ran release verification and authored the release record, test evidence and documentation. The [conversation inventory](prompts/ChatGPT/assessment-sessions.md) tracks outstanding records and independent reviews. Varun owns the personal reflection and submission decisions.
- **ChatGPT and Codex, release integration and deployment preparation.** ChatGPT supplied the release and deployment requests. Codex performed the corrected-history integration, production-configuration review, test stabilization, documentation audit and local verification. The hosted deployment outcomes are recorded as user-reported evidence in [release verification](docs/release-verification.md). Preserve the exact deployment and review conversations where required.

### Attribution Practices

Credits use `Co-authored-by: AI Tool Name <AI@users.noreply.github.com>` after two empty lines. The controlled local correction added the confirmed historical classifications and repaired trailer formatting while preserving original trees, author metadata, parent order and TDD history. The [correction record](docs/attribution-addendum.md) records the five classifications confirmed by Varun. Codex also performed the Issue #9 reliability corrections, attribution rewrite and local verification.

### Reflection on AI Usage

Throughout the development of FrontRow, I used ChatGPT and Codex extensively as engineering collaborators rather than simply as code-generation tools. ChatGPT primarily assisted with planning, architectural decisions, breaking requirements into actionable tasks and evaluating implementation approaches, while Codex contributed significantly to implementation, testing, refactoring, debugging and documentation.

One of the most valuable aspects of using AI was its ability to help me identify edge cases that could easily be overlooked. This was particularly useful when dealing with concurrent ticket bookings, inventory consistency, transaction management, historical pricing and authentication. It encouraged me to think beyond the happy path and consider how the application would behave under real-world conditions.

I also used AI within a structured Test-Driven Development workflow, emphasizing RED–GREEN–REFACTOR cycles, incremental commits, automated testing and separate review stages. Rather than treating generated code or successful test results as sufficient evidence of correctness, the development process included integration testing, browser verification and GitHub Actions checks.

However, this experience also highlighted the limitations of AI. Generated implementations can introduce unnecessary complexity, make incorrect assumptions or overlook requirements. AI-assisted code reviews are useful, but they are not a substitute for independent human judgement. The quality of the output depends heavily on the clarity of the instructions, the context provided and the rigor of the verification process.

If I were to undertake this project again, I would spend more time independently reasoning through critical business logic before delegating implementation, and maintain a more consistent record of AI interactions from the beginning. I would also place greater emphasis on balancing development speed with my own understanding of every architectural decision.

My biggest takeaway from this project is that effective AI-assisted software engineering is not simply about generating code faster. It is about defining problems clearly, making informed decisions, establishing reliable feedback mechanisms and taking responsibility for the resulting software. AI can accelerate development, but accountability for correctness, maintainability and security ultimately remains with the developer.


### AI Conversation History

Complete preservation is pending. See the [conversation inventory](prompts/ChatGPT/assessment-sessions.md) for the available link, known sessions and records Varun still needs to provide. Confirm accepted formats and redaction rules from the original assessment packet before submission.
