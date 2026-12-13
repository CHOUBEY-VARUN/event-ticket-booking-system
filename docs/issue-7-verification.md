# Issue #7 verification

Commit references in this historical record use the corrected local hashes. The original executions and any linked remote CI ran before the rewrite. [Original-to-corrected map](attribution-commit-map.csv)

Implemented locally on 13 December 2026. No push, merge, history rewrite, issue closure or administrator UI work was performed.

## Inspection and baseline

The initial working tree was clean on `feature/issue-6-booking-cancellation` at `492e113dbb2b66f0b1b0be13475b24f54c0e2a79`. Created `feature/issue-7-customer-application` directly from that completed Issue #6 baseline. A fetch confirmed `origin/main` at `f0e0b4e` (Issue #5); the fetched remote Issue #6 branch also still pointed to that older commit. Local completed Issue #6 history is retained. Review `492e113..HEAD` for Issue #7 alone; `origin/main..HEAD` also includes completed Issue #6.

Inspected the existing React/Vite/TypeScript/Tailwind/testing configurations, API route/service/validation code, JWT lifetime/errors, exact BIGINT money and UTC timestamp conventions, documentation and commit trailers. Read [Issue #7](https://github.com/CHOUBEY-VARUN/event-ticket-booking-system/issues/7), remaining [Issue #8](https://github.com/CHOUBEY-VARUN/event-ticket-booking-system/issues/8) and [Issue #9](https://github.com/CHOUBEY-VARUN/event-ticket-booking-system/issues/9), and the repository's assessment checklist. No complete verbatim original assessment was in the checkout. Existing backend contracts remained the source of truth; no unsupported descriptions, image fields, filters or response envelopes were invented.

## Observed RED/GREEN evidence

Commands were run locally; these observations are not claims about remote CI. RED commits intentionally preserve failing behavioral tests. Every new commit has both required co-author trailers with the established formatting.

| Behavior | RED commit and actual observation | GREEN commit and actual observation |
| --- | --- | --- |
| Authentication | `0a2b177`: `npm test --prefix client`; 11 failures against the shell: no forms, protected navigation, persistence, logout, expiry or duplicate-submit handling. | `44689ec`: 11 passed after routed layout, typed API client, forms and session handling. |
| Discovery | `8fce09d`: targeted `EventsPage` run; all 7 failed because discovery/filter/loading/availability behavior was absent. | `e5bb16d`: complete suite 18 passed, including combined filters, reset, date/price conversion and stale-response isolation. |
| Purchase | `93b1242`: targeted `BookingForm` run; 11 failed with missing quantity/form/mutation behavior and disabled purchase actions. | `da31ba5`: complete suite 29 passed with exact totals, overflow/quantity checks, success/conflict refresh and duplicate guards. |
| History/cancellation | `1c3698e`: targeted `BookingsPage` run; all 8 failed against the heading-only history route. | `3377934`: complete suite 37 passed with historical totals, eligibility, confirmation, state reconciliation and errors. |
| Authentication route state | `6d3a67e`: targeted `SessionEdges` run; 2 failed because registration success/login errors and credentials survived route changes; 4 clock/network checks passed on introduction. | `1da9827`: complete suite 43 passed after keying the auth forms by route. |
| Keyboard/guidance | `f1193b7`: targeted `Accessibility` run; all 3 failed for route focus, safe confirmation/return focus and sold-out guidance. | `3081be2`: complete suite 46 passed after focus management and corrected guidance; also removed a body minimum width found during browser testing. |

Intermediate results are not hidden: the purchase implementation first produced 28 passes/1 failure because the large-number expectation used incorrect Indian digit grouping; the test expectation was corrected against the exact BigInt value before GREEN. The history implementation first produced 35 passes/2 failures because `Cancelled` matched both status and timestamp text; the timestamp label became `Cancelled on` before GREEN. Early lint reported a control-character regex and synchronous effect state update; `cee1e1c` refactored those with all 37 then-current tests passing. `8bd615a` formatted source/tests after a 43-test coverage pass.

`aba714b` adds **additional verification**, not a RED cycle: 13 money-boundary tests and 8 credential/date/free-ticket/storage/server/not-found checks passed on introduction, for 67 total. Fixtures use TypeScript `satisfies` for actual backend DTOs; mutation fixtures omit the history-only nested event. Small accessibility/text polish announced price totals, sized navigation targets and avoided implying payment processing. The final complete run below includes these changes.

## Automated verification

- Frontend `npm run test:ci --prefix client`: **67 tests, 8 files passed**, with V8 coverage and JUnit output. This runs the complete suite and coverage together. Separate earlier `npm test` and `npm run test:coverage` runs also passed at their recorded increments.
- Frontend coverage: **96.29% statements, 90.47% branches, 98.27% functions, 98.37% lines**. Generated HTML/LCOV/JSON reports live in ignored `client/coverage/`; JUnit is in ignored `client/test-results/junit.xml`. No threshold was lowered or exclusion added.
- Frontend `npm run lint --prefix client`: passed.
- Frontend `npm run build --prefix client`: passed, including `tsc -b` application/configuration TypeScript checks and the Vite production build.
- Complete backend `npm test --prefix server`: **247 tests, 30 files passed** against real guarded PostgreSQL 17. The complete suite was repeated after smoke-fixture cleanup.
- Backend `npm run typecheck --prefix server` and `npm run build --prefix server`: passed.
- `git diff --check origin/main..HEAD`: passed.
- Every new commit from the Issue #6 baseline was checked for both exact AI co-author trailers and their spacing. No history was amended.
- Final working tree was checked clean after documentation/screenshots were committed.

The initial backend test attempt ran **zero tests** and failed with `ECONNREFUSED` on stale test port 5434. It is not counted as a passing suite or RED evidence. The existing temporary `connections.json` supplied guarded local identities; overriding only the test URI port to **55434** reached the already-running test cluster. Database name/role/live-identity guards remained enabled, and development/test targets remained separate. Connection strings were loaded privately into process environment variables and were never printed, copied into documentation, committed or changed in tracked configuration. No PostgreSQL password/role/security setting was changed. The verification setup still needs this configuration on other machines; the checked-in Compose/template setup is documented in README.

## Actual browser smoke and responsive checks

Used the in-app browser against Vite on `127.0.0.1:5173`, its existing proxy, the real Express app on port 3000, and the guarded PostgreSQL test database. This was separate from mocked jsdom component tests. A temporary local harness verified the test database identity, generated a per-run JWT secret, inserted three UUID-tagged test events and exposed only a loopback test server. Public registration created the test customer. The harness was removed afterward; it is not application code, a backend change, a test-data seed requirement or a deployed endpoint.

Observed through actual UI interactions:

1. Protected discovery redirected to login; registration returned confirmation and a usable login form.
2. Login retrieved the three real database fixtures, including an available event and a sold-out event.
3. Combined name, venue, category, From, To, minimum and maximum price filters returned one matching event through the real search API.
4. Quantity zero disabled purchase. Quantity two showed **₹2,501.00** for **₹1,250.50** tickets.
5. Purchase confirmed through the real API and refreshed inventory **20 → 18**.
6. My Bookings showed the returned historical total/reference. Reload retained login and retrieved the same booking from PostgreSQL.
7. Cancellation offered Keep tickets before the explicit confirm action. Confirmed cancellation retained the cancelled record and refreshed discovery to **20 seats**.
8. Logout and direct navigation to `/bookings` returned to login. Login restored the intended `/bookings` route.
9. A subsequent one-ticket purchase demonstrated confirmed and cancelled records together. Final keyboard checks focused **Keep tickets**, Enter kept the booking and returned focus to **Cancel booking**, and explicit cancellation succeeded afterward.
10. Final logout cleared browser authentication. Cleanup removed only the run's fixture bookings/events/customer, reported `cleaned: true`, closed the loopback backend and removed the temporary harness. The existing PostgreSQL cluster was left running.

Actual CSS viewport widths **320, 390, 768 and 1440** were checked. The browser's viewport control is affected by its zoom, so recorded dimensions were verified using rendered DOM metrics rather than assuming the requested override matched CSS pixels. The desktop grid used three columns, tablet two, mobile one. A 320px test initially exposed the body's 320px minimum width interacting with a 19px scrollbar; after correction, `scrollWidth` and `clientWidth` both measured **301**, with a 320px window. At 390px they both measured **371**; at 768px they both measured **749**; at desktop they both measured **1421**. Temporary viewport overrides were reset.

Checked labeled inputs, native email/password/quantity/date controls, heading/main/nav structure, unavailable controls, focus outlines (rendered solid, approximately 3 CSS px), route focus and cancellation keyboard flow. Screenshots were captured from the real running app: [desktop discovery](screenshots/issue-7-discovery-desktop.jpg), [mobile discovery](screenshots/issue-7-discovery-mobile.jpg), [desktop bookings](screenshots/issue-7-bookings-desktop.jpg), [mobile bookings](screenshots/issue-7-bookings-mobile.jpg), [mobile login](screenshots/issue-7-login-mobile.jpg). Browser capture may include its cursor/focus overlay. The screenshot fixture events are not bundled into the app. No screenshots or browser outcomes were generated from mocked component renders.

This is a smoke test in one browser engine, not a committed automated E2E runner, physical-device certification, cross-browser matrix or full screen-reader/WCAG audit. Network/error/expired-token/race/duplicate paths were tested primarily with controlled component mocks; the record does not claim those were all reproduced end-to-end.

## Exact Issue #7 files

Modified:

- `README.md`
- `docs/requirements.md`
- `prompts/ChatGPT/assessment-sessions.md`
- `client/src/App.tsx`
- `client/src/App.test.tsx`
- `client/src/main.tsx`
- `client/src/index.css`

Created:

- `client/src/api.ts`
- `client/src/auth-context.ts`
- `client/src/AuthProvider.tsx`
- `client/src/AuthPage.tsx`
- `client/src/EventsPage.tsx`
- `client/src/BookingForm.tsx`
- `client/src/BookingsPage.tsx`
- `client/src/useResource.ts`
- `client/src/format.ts`
- `client/src/ui.tsx`
- `client/src/test/helpers.tsx`
- `client/src/EventsPage.test.tsx`
- `client/src/BookingForm.test.tsx`
- `client/src/BookingsPage.test.tsx`
- `client/src/SessionEdges.test.tsx`
- `client/src/Accessibility.test.tsx`
- `client/src/Validation.test.tsx`
- `client/src/format.test.ts`
- `docs/customer-application.md`
- `docs/issue-7-verification.md`
- `docs/screenshots/issue-7-discovery-desktop.jpg`
- `docs/screenshots/issue-7-discovery-mobile.jpg`
- `docs/screenshots/issue-7-bookings-desktop.jpg`
- `docs/screenshots/issue-7-bookings-mobile.jpg`
- `docs/screenshots/issue-7-login-mobile.jpg`

No package, lockfile, CI, backend source or schema changed relative to the completed Issue #6 baseline.

## Remaining scope and review

All mandatory Issue #7 customer workflows are implemented. [Architecture and trade-offs](customer-application.md) documents localStorage/XSS exposure, stateless JWT logout, mutation uncertainty, timezone behavior, cache/refetch decisions and unsupported API fields. Administrator UI remains Issue #8. Remote CI, full AI-history preservation, the author's own reflection, original-assessment preservation and final submission remain independent outstanding actions. There is no local implementation blocker after configuring the guarded database; credentials are intentionally not included in a fresh checkout.

Review and push commands, from the repository root (push is provided for the reviewer and **was not run**):

```powershell
git fetch origin
git switch feature/issue-7-customer-application
git status --short
git rev-parse HEAD
git log --reverse --oneline 492e113..HEAD
git diff --stat 492e113..HEAD
git diff 492e113..HEAD -- client/src README.md docs prompts
git diff --check origin/main..HEAD
git log --format=full 492e113..HEAD
# After independent review:
git push -u origin feature/issue-7-customer-application
```

The exact final documentation commit is obtained with `git rev-parse HEAD` and reported in the completion message, avoiding a self-referential commit hash inside this file. AI helped author the application, tests and this evidence record. No personal reflection or conversation transcript was fabricated.

## Independent review follow-up

Reviewed baseline: `bbed02a54b58812b3125532f357bfd2240fbe705`. Root cause: a late protected-request 401 unconditionally called expire, clearing a subsequent session and its localStorage entry. The focused correction uses an in-memory monotonic generation advanced on successful login and clear/logout. Requests and expiry timers expire only their owning generation, independently of token equality.

- RED `4af80b1`: deterministic controlled-promise provider regression authenticated, started a pending request, logged out, authenticated again with an intentionally identical token, then delivered the old 401. The replacement-session test failed (became Anonymous); the active-session 401 control passed. No delays were used.
- GREEN `ad88313`: both targeted tests passed; replacement authentication and its exact persisted credentials survived, while the active-session 401 still cleared authentication/storage. The passing control is verification, not an additional RED cycle.
- Complete frontend suite/coverage: 69 tests across 9 files passed; statements 96.38%, branches 90.21%, functions 98.30%, lines 98.41%.
- Full guarded backend regression remained readily available on test port 55434: 247 tests across 30 files passed. No database troubleshooting or guard changes were needed.
- Requested lint, TypeScript/build and backend unit/typecheck/build results were checked separately. No new browser smoke was needed for this provider-only race; prior browser evidence above belongs to the original implementation.
- Modified files: `client/src/AuthProvider.tsx`, new `client/src/AuthRace.test.tsx`, `docs/requirements.md`, `docs/customer-application.md`, and this verification record.
- The attribution checklist now explicitly separates verified Issue #7 trailers from outstanding repository-wide historical verification. Earlier history was preserved. New commits retain both trailers.
- Remaining limitations: existing localStorage/XSS and stateless-token trade-offs remain; this change does not add revocation, cross-tab session replacement synchronization or a new persistence mechanism. No push, merge, issue closure or Issue #8 work occurred.

Follow-up verification completed: frontend lint passed; frontend `tsc -b` and Vite production build passed; backend unit suite passed 39 tests in 8 files; backend typecheck and build passed. Whitespace was checked against the reviewed baseline and origin/main; attribution was checked for the new commits without rewriting historical commits.
