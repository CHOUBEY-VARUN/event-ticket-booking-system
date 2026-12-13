# Issue #9 release verification

The original engineering baseline was `fd03a6d9650e5a42b9b038d6bb3f48664b865112` (corrected equivalent `99e039bf802f6fbddf2b8237bcba3fac7d2d7811`). It included Issue #8 at `71919c16b30d959247d0c236eaddfc492abafd6f` (corrected equivalent `7b7414c7b9c53774e21bd524d9c35f765845c2bd`). GitHub reported successful [baseline CI](https://github.com/CHOUBEY-VARUN/event-ticket-booking-system/actions/runs/49095094178) and [Issue #8 CI](https://github.com/CHOUBEY-VARUN/event-ticket-booking-system/actions/runs/49094991949) on the original hashes. The corrected local branch is `feature/issue-9-final-submission`. Its remote CI remains pending. See the [history correction record](attribution-addendum.md) and [current local verification](#post-rewrite-verification).
FrontRow's corrective candidate has a separate [verification record](frontrow-verification.md). Its booking request requires the accepted unit price, so release verification must use matching frontend and backend artifacts.
The local UI refinement extends this baseline. Its [verification record](ui-ux-refinement.md) documents the new regression counts, coverage, browser checks and screenshots.

## Official assessment traceability

Source documents are *TDD Kata: Event Ticket Booking System* (four pages) and *Incubyte pre-placement talk FAQ* (two pages). The FAQ confirms the deadline and treats live deployment and CI/CD as ways to strengthen the submission. The assessment explicitly makes live deployment optional.

| Mandatory requirement | Implementation or deliverable | Tests, documentation and evidence | Status |
| --- | --- | --- | --- |
| Supported backend stack and persistent database | Node.js, TypeScript, Express, PostgreSQL and versioned SQL in `server/migrations/` | PostgreSQL constraints, persistence and migration checks. [Database design](database-design.md) | Met |
| Registration, login and token protection | POST /api/auth/register and POST /api/auth/login. JWT authentication and administrator middleware in `server/src/auth/` | Registration, login, token, auth-security and authorization suites. [Authentication](authentication.md) | Met |
| Administrator event creation, editing and deletion | POST /api/events, PUT and DELETE /api/events/:id in `server/src/events/routes.ts` | Event CRUD, authorization, locking and duplicate-code suites. [Event API](event-management.md) | Met |
| Protected discovery and search by name, venue, category, date and price | GET /api/events and GET /api/events/search | Event list and search integration suites and frontend EventsPage suite. [Event API](event-management.md) | Met |
| Protected ticket booking and administrator seat addition | POST /api/events/:id/book and POST /api/events/:id/add-seats | Ticket booking and locking integration suites. [Booking API](ticket-booking.md) documents the request fields. The packet illustrates ticket count with `tickets` and seat addition with `seats`. These are examples. The repository uses `quantity` for both counts. | Met |
| Personal history and owner-only cancellation | GET /api/bookings/me and POST /api/bookings/:id/cancel | Booking history, ownership and cancellation integration suites. [Booking API](ticket-booking.md) | Met |
| Required event fields and unique event codes on creation and update | Event SQL migration, metadata validators and event service | Event constraints, duplicate-code and update suites. [Event API](event-management.md) | Met |
| Positive whole ticket counts within available inventory. Clear rejection with unchanged seats. No booking past events. | Booking service and transactional inventory update | Ticket booking and lock suites exercise invalid counts, sold-out cases and start boundaries. [Booking API](ticket-booking.md) | Met |
| Persist user, event, ticket count, historical total, booking timestamp and confirmed/cancelled status | Bookings SQL migration and service | Booking persistence, purchase and price snapshot tests. [Database design](database-design.md) | Met |
| Only the owner may cancel before start. Mark cancelled, return seats and reject duplicate cancellation. | Booking service and transactional event lock | Cancellation and cancellation-lock suites verify time, ownership, serialization and restoration. [Booking API](ticket-booking.md) | Met |
| HTML5, CSS3, Tailwind and React SPA. Registration, login, upcoming dashboard and filters. | `client/src/`, Vite and Tailwind configuration | App, SessionEdges and EventsPage suites. [Customer application](customer-application.md) | Met |
| Ticket quantity, disabled booking after start or sell-out, personal bookings and eligible cancellation | Customer discovery and booking pages | BookingForm, BookingsPage, SessionEdges and Accessibility suites. [Browser evidence](#browser-execution) | Met |
| Administrator create, update, delete and add-seat forms | Admin dashboard and forms | AdminRoute, AdminEventsPage and AdminEventActions suites. [Administrator application](administrator-application.md) | Met |
| Appealing responsive design and usable workflows | Customer and administrator UI | Responsive layouts, keyboard checks and final screenshots. [Browser evidence](#browser-execution) | Met for checked workflows |
| Test-first Red-Green-Refactor, meaningful coverage, maintainable code and frequent descriptive Git commits | Application and test separation, Git history | [TDD audit](#tdd-history), issue verification records and [test evidence](#automated-execution) | Supported |
| Fresh repository with first commit after assessment receipt. Original work without copying. | Root commit `94dd9c8`, 11 December 2026 at 12:16 IST. Incremental Git history. | Varun must confirm receipt predates the first commit and attest provenance. | Partially verified |
| Comprehensive README with project explanation, frontend and backend setup, screenshots, and actual test report | [README](../README.md) and release evidence | [Local setup](local-setup.md), [test reports](reports/issue-9/) and [screenshots](#browser-execution) | Met |
| My AI Usage names tools and their use. Author reflects on workflow impact and can discuss it in the interview. | [My AI Usage](../README.md#my-ai-usage) | Varun must finish the personal reflection and confirm all tools used. Packet specifies no length or fixed structure. | Partial |
| Preserve every AI session in root prompts/ as the exact tool save/export or public link, or a complete copy naming the tool if it cannot export/store history. | [Conversation index](../prompts/ChatGPT/assessment-sessions.md) | Exports or links still needed for planning, implementation, reviews and this correction. Packet allows redacting credentials, personal information and local paths. | Pending |
| Credit every AI-assisted commit, using specified address and two blank lines before the trailer block | Corrected Git messages and audit | [Raw and parsed audit](attribution-addendum.md) | Established discrepancies corrected. Five commits remain unresolved. |
| Deliver a public GitHub repository or verified full-history Git bundle | Public baseline and local release candidate | Publish the final revision or run `git bundle create <your-full-name>.bundle --all` and `git bundle verify <your-full-name>.bundle`. Use the official channel from the assessment email. | Pending |
| Optional live deployment and CI/CD enhancement | Existing CI workflow. [Deployment plan](deployment.md). | Baseline CI passed. No deployment or final-branch remote CI execution. | Optional |

## Git history and attribution

The [history correction record](attribution-addendum.md) documents the original discrepancies, corrected history, and unresolved cases. The [complete mapping](attribution-commit-map.csv) records original and corrected hashes and tree IDs.

## TDD history

The baseline has 40 explicitly RED-labeled and 40 explicitly GREEN-labeled subjects, with additional documented pairs using ordinary subjects. Representative pairs span the health endpoint (`48879b6` → `3302d35`), user persistence (`4c6d749` → `d56b961`), registration (`0b1cd20` → `ebad236`), event creation (`d318546` → `b12ff56`), purchasing (`c0d0594` → `2a5973e`), cancellation (`9058071` → `71258ad`), discovery (`8fce09d` → `e5bb16d`), and admin listing (`ee85162` → `18b352f`). Refactors include event persistence consolidation (`531966e`), customer request state (`cee1e1c`), and admin layout and fixtures (`3568748`). Historical failure observations are in the issue verification logs. Issue #9 did not replay the historical RED runs.

## Submission blockers

Varun needs to complete the AI records and personal workflow reflection, confirm the first commit follows assessment receipt, and determine the AI involvement in the five unresolved commits if further evidence becomes available. The available Issue #1 share link returned HTTP 503 in prior checks. Missing records still include ChatGPT planning for Issues #2–6 and Codex work for Issues #1–9, independent reviews and follow-ups, and this correction session. Confirm exact session boundaries and tools before submission. Deliver the final revision through the official channel by 13 December 2026 at 10 PM IST.

## Security and hygiene

The baseline scan traversed all 142 reachable commits and 401 unique Git blobs. The local pattern scan checked text for common token and private key formats, credential-bearing PostgreSQL URLs, and literal password or JWT assignments. It reported environment templates, guarded unit-test fixtures and the public CI PostgreSQL fixture. No live credential was identified. The only matched environment or key-file paths were the three tracked templates. Local configuration, builds, coverage and transient reports are ignored. Production source logging inspected here reports startup or generic database status. The scan is pattern-based and excludes image contents, entropy analysis, unreachable Git objects and external conversation records.

## Release readiness

The local engineering evidence supports independent review of the existing implementation. Final submission readiness remains blocked by incomplete AI records, Varun's reflection, the unresolved attribution cases and delivery. Production builds are available for a hosting setup with SPA fallback, same-origin API routing, database configuration and secrets. Deployment was outside Issue #9 execution.

## Automated execution

Executed 13 December 2026 (IST) on Windows 11 Pro with Node 24.13.0, npm 11.8.0, Vitest 5.1.2, Vite 8.4.2 and PostgreSQL 17.12. The checkout was a fresh local Git clone made with `git clone --no-local --branch feature/issue-9-final-submission . <temporary-directory>` at the release baseline. The original candidate changed only release documents and evidence. The correction changes frontend tests and evidence. Application source, migrations, package configuration, lockfiles and CI workflow still match the baseline.

| Command | Result | Evidence |
| --- | --- | --- |
| `npm run test:ci --prefix client -- --maxWorkers=2` | 92 passed in 12 files, 0 failed, 0 skipped | [JUnit](reports/issue-9/client-junit.xml) · [Coverage summary](reports/issue-9/client-coverage.json) |
| `npm run test:ci --prefix server -- --maxWorkers=2` | 249 passed in 31 files, 0 failed, 0 skipped. 39 unit/health and 210 integration tests. | [JUnit](reports/issue-9/server-junit.xml) · [Coverage summary](reports/issue-9/server-coverage.json) |
| `npm run lint --prefix client` | Passed | ESLint exit 0 |
| `npm run build --prefix client` | Passed | TypeScript project build and Vite production build |
| `npm run typecheck --prefix server` and `npm run build --prefix server` | Passed | TypeScript exit 0 for both commands |
| `git diff --check` | Passed | Release diff checked locally |

Coverage in statements / branches / functions / lines was 96.56% / 89.83% / 100% / 98.38% for the frontend and 97.31% / 95.03% / 96.47% / 99.31% for the backend. Git includes the generated JUnit and complete per-file JSON coverage summaries. Machine-specific JUnit hostname fields were removed from the committed copies. HTML and LCOV are generated locally by the same command.

### Frontend instability and correction

| Original failing case | Original default run | Independent default run 1 |
| --- | --- | --- |
| App restores intended navigation after login | Five-second timeout | Five-second timeout |
| App registers with exact credentials | Received synthetic email `rndew@example.com` instead of `new@example.com` | Passed |
| BookingForm purchases and refreshes inventory | Event heading missing while the page still showed loading | Five-second timeout |
| SessionEdges switches from successful registration to login | Five-second timeout | Five-second timeout |

The original default run passed 88/92 while dependency installation and database initialization were active. The saved original JUnit was incomplete. The independent default runs passed 89/92, 92/92 and 92/92. The independent first run also overlapped other checks. The [failed independent JUnit](reports/issue-9/client-review-failed-junit.xml) preserves its three timeout cases. Both earlier two-worker runs passed 92/92.

The affected interaction checks used per-keystroke or pointer scheduling from `userEvent`, or timed DOM polling for mocked network responses. Timeouts can leave in-flight interaction work. The fixture mutation immediately after a timeout is consistent with that possibility, but the logs cannot establish that events crossed the test boundary. The shared cleanup unmounts React trees and the files restore mocks and local state. No application race or sole resource-contention cause was proven.

The updated cases drive actual form changes and button clicks directly, and flush the mocked response and React effects with awaited `act` before asserting exact requests, confirmation, navigation and inventory. The booking fixture flushes its initial list response the same way. The existing keyboard tests still exercise realistic user interaction. The suite configuration, assertions on results, worker defaults and timeouts are preserved. No deterministic historical RED was claimed.

| Correction run | Command | Result |
| --- | --- | --- |
| Default 1 | `npm run test:ci --prefix client` | 92/92, 12 suites, 40.13 s |
| Default 2 | `npm run test:ci --prefix client` | 92/92, 12 suites, 41.92 s |
| Default 3 | `npm run test:ci --prefix client` | 92/92, 12 suites, 28.23 s |
| Two workers | `npm run test:ci --prefix client -- --maxWorkers=2` | 92/92, 12 suites, 51.99 s |

All four ran sequentially without concurrent test, build, dependency installation or database initialization jobs. The committed frontend report is from default run 3. The original backend report is retained and the coverage entries in both reports use repository-relative paths. All published JUnit files parse and reconcile with test case counts and failures. Both coverage summaries reconcile with their per-file totals. Report metadata omits hostnames.

The correction also passed frontend lint, the standalone `client/node_modules/.bin/tsc.cmd -b client` check, both production builds, and backend typecheck. `npm run db:ready:test --prefix server` confirmed the disposable PostgreSQL 17.12 identity on port 56624 before the full backend regression. `npm run test:ci --prefix server -- --maxWorkers=2` passed all 249 tests across 31 files, with coverage matching the preserved backend report. The test cluster was stopped after verification.

## Fresh-clone setup

Both documented `npm ci` installs passed. Docker Engine was unavailable. Docker Compose 5.8.1 passed `config --quiet`. Live verification used two fresh native PostgreSQL 17.12 clusters on loopback ports 56433 and 56434 with distinct roles and database names. Guarded `db:ready:dev` and `db:ready:test` passed, `db:migrate:dev` and `db:migrate:test` each applied three migrations, and `npm run db:verify:migrations --prefix server -- --confirm-test-reset` verified three rollbacks, an empty schema, three reapplied migrations and a no-op repeat. The backend suite ran against the guarded test cluster. The browser used the isolated development cluster. Source and compiled backend entry points each returned an OK health response on a dedicated port. In a separate pseudoterminal check, the documented `npm run admin:create --prefix server` provisioned a synthetic administrator and kept password input hidden. Docker Compose container startup remains unverified. No remote clone of the Issue #9 commit or Issue #9 Actions run was possible before publication.

## Browser execution

Playwright 1.66.0 drove Chrome 159.0.8154.58 against Vite production preview, the Express application and the isolated PostgreSQL development database. Temporary loopback ports avoided collisions. Synthetic accounts and events were used.

- Customer registration and login, direct administrator-route denial, discovery, exact purchase total, booking history, cancellation, and removal from discovery after deletion passed.
- Administrator login, historical event listing, creation, duplicate-code feedback, editing, seat additions, deletion blocked by a confirmed booking, restored inventory after cancellation, successful deletion, cross-tab account replacement and logout passed.
- Labeled form fields were used in both journeys. Keyboard checks verified a visible 3 px focus outline, Enter and Tab through deletion confirmation, safe initial focus and focus restoration. Component tests cover deterministic loading feedback. The browser checks covered observed validation and conflict feedback.
- The dashboard and edit form had no horizontal overflow at 320, 390, 768 and 1440 CSS pixels wide by 950 high. The mobile screenshot used 390 × 1100. This was a single Chromium engine and simulated viewport check.

[Registration](screenshots/issue-9-register.jpg) · [Discovery](screenshots/issue-9-discover.jpg) · [Booking](screenshots/issue-9-book.jpg) · [My Bookings](screenshots/issue-9-bookings.jpg) · [Administrator dashboard](screenshots/issue-9-admin.jpg) · [Mobile editing](screenshots/issue-9-edit-mobile.jpg)

## Post-rewrite verification

The checks below ran in the isolated corrected checkout on 13 December 2026 (IST), using Windows 11, Node 24.13.0, npm 11.8.0, Vitest 5.1.2 and PostgreSQL 17.12. Both clean `npm ci` installs passed. The four frontend runs were sequential, before other test, build or database jobs.

| Check | Result |
| --- | --- |
| `npm run test:ci --prefix client`, default runs 1–3 | 92/92 each in 12 files, in 30.18 s, 28.20 s and 27.00 s |
| `npm run test:ci --prefix client -- --maxWorkers=2` | 92/92 in 12 files, in 48.92 s |
| `npm run lint --prefix client` and `client/node_modules/.bin/tsc.cmd -b client` | Passed |
| `npm run build --prefix client`, `npm run typecheck --prefix server` and `npm run build --prefix server` | Passed |
| `npm run db:ready:test --prefix server` and `npm run test:ci --prefix server -- --maxWorkers=2` | Guard verified PostgreSQL 17.12 on a fresh loopback test cluster. All 249 tests passed across 31 files, including 210 integration cases. The cluster was stopped. |
| Test evidence and Git checks | JUnit case names and results matched historical successful reports. Coverage summaries matched after path normalization. Historical failed JUnit still records 3 failures. Review links and Git whitespace passed. |

The historical browser and CI evidence above retains its original execution scope. The correction did not change application source, tests, migrations, CI configuration, package manifests, or lockfiles from the verified pre-rewrite release. [Local PowerShell setup](local-setup.md) and the [optional deployment plan](deployment.md) remain applicable.
