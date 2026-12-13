# Issue #8 verification

Commit references in this historical record use the corrected local hashes. The original executions and any linked remote CI ran before the rewrite. [Original-to-corrected map](attribution-commit-map.csv)

Implemented locally on 13 December 2026 in `C:/Users/Varun/OneDrive/Documents/ChatGPT/event-ticket-booking-system`. The working tree started clean at Issue #7's completed commit, `cbdd6f14301b037af66ad5d859164998403ac20b`. The alternate checkout at `D:/AntiG_Workspace/event-ticket-booking-system` pointed to the same commit and was left untouched. Created `feature/issue-8-admin-dashboard` from the completed baseline. The live remote and local `origin/main` both pointed to `f0e0b4e8562116fda4f4870ff89ddd75c786a0fa` (Issue #5), so the Issue #8-specific review starts at `cbdd6f1`.

Read the [GitHub issue](https://github.com/CHOUBEY-VARUN/event-ticket-booking-system/issues/8), the repository's [assessment checklist](requirements.md), the existing customer architecture and event contracts. The original verbatim assessment was unavailable in the checkout. The linked Issue #1 shared conversation was inaccessible during this verification.

The only backend feature change is `GET /api/events/admin`. The customer list excludes past events, while the backend permits administrators to edit and delete them. The new route applies existing JWT and administrator middleware and returns past and upcoming nondeleted events through the existing event DTO. Regression tests cover 401, 403, date ordering, historical visibility, soft-deletion exclusion and the upcoming-only customer list. The mutation code, schema and transaction ordering are preserved.

## Observed TDD evidence

Each RED below was executed before its implementation and committed locally. Some commits intentionally fail until paired with their GREEN commit.

| Behavior | RED observation | GREEN observation |
| --- | --- | --- |
| Route authorization | `4a39a92`: all 3 authorization tests failed against the missing route. | `2dee3ea`: all 3 passed, alongside the 2 existing authentication race controls. |
| Dashboard and listing | `ee85162`: all 3 dashboard tests failed against the heading-only page. Both PostgreSQL tests failed with 404 for the missing endpoint. | `18b352f`: 6 frontend authorization/dashboard tests and 4 PostgreSQL admin/customer listing tests passed. |
| Creation | `b1c21e3`: all 3 tests failed at the missing Create event action. | `b6ae406`: 3 passed for exact money, validation, server errors, guarded submission and refresh. |
| Editing | `72c8875`: 2 new tests failed at the missing Edit action. The 3 creation cases passed. | `75f9cfc`: all 5 passed with `TZ=America/New_York`, including timestamp milliseconds, maximum paise and duplicate/network errors. |
| Deletion | `2df6883`: 3 new tests failed at the missing Delete action. The 5 prior cases passed. | `1c999ee`: all 8 passed, including keyboard dismissal, focus restoration, 204 handling, duplicate prevention and confirmed-booking conflict. |
| Seat addition | `5090923`: 3 new tests failed at the missing Add seats action. The 8 prior cases passed. | `d58d923`: all 11 passed, including exact capacity bounds, server errors and refreshed inventory. |
| Date boundary regression | `2466fca`: running the two boundary cases in New York exposed an empty datetime field for a valid UTC year-one event. The upper boundary passed in that timezone. | `a2b953d`: all 15 action tests passed in both America/New_York and Asia/Kolkata. |
| Replacement across browser tabs | `d28a755`: 1 new test failed because the old admin view survived an account replacement. The prior 3 list tests passed. | `36f09d3`: all 27 targeted dashboard, mutation and authentication tests passed. |
| Old 401 before storage event | `42f062e`: the old request erased a replacement identity already in storage. | `3cb5469`: all 13 targeted dashboard and authentication tests passed. |

The first authorization RED included an administrator fixture with a mismatched JWT role. Its fixture was corrected in `2dee3ea`; an independent rerun of the corrected tests against a temporary archive of the Issue #7 baseline confirmed three missing-route failures. During the creation implementation the first targeted run also exposed help copy being included in the accessible input names. The labels and descriptions were separated before GREEN. The two late-mutation tests in `65eab5a` passed on introduction and are additional verification. `3568748` tightened the wide layout and brought the mocked identities and event codes in line with backend uniqueness rules.

## Automated verification

| Check | Result |
| --- | --- |
| `npm run test:ci --prefix client` | 92 tests across 12 files passed, including all 69 baseline cases. JUnit and V8 reports generated locally. |
| Frontend coverage | 96.56% statements, 89.83% branches, 100% functions, 98.38% lines. |
| `npm run lint --prefix client` | Passed. |
| `npm run build --prefix client` | Passed. This command runs the `tsc -b` TypeScript check and Vite production build. |
| `npm test --prefix server` | 249 tests across 31 files passed, including the two new administrator list cases. |
| `npm run typecheck --prefix server` and `npm run build --prefix server` | Both passed. |
| `git diff --check origin/main..HEAD` | Passed. |
| Issue commit attribution | Both established ChatGPT and Codex trailers verified on every commit after `cbdd6f1`. Historical repository-wide attribution work remains pending. |

The backend regression used the existing guarded PostgreSQL 17 test cluster on port 55434. The connection string was loaded privately, with the URL target and live database/role/version checks active. No development database was used.

## Browser verification

Ran Chrome 159 through Playwright against Vite's production preview, the real Express app and the guarded PostgreSQL test database. A temporary loopback harness used the same administrator provisioning service as the documented CLI, with a generated throwaway password and a fresh test JWT secret. The CLI itself targets development, so the harness invoked the service after verifying the test database identity. The customer used the public registration UI. The harness removed its own records and shut down its servers after verification. No secrets or fixture accounts were committed.

Observed in the browser:

1. Opening `/admin/events` redirected to login and returned to the dashboard after administrator sign-in. Past and upcoming events appeared, with seat additions unavailable for a past event.
2. Created an event at 13:30 local time in Asia/Kolkata and confirmed its UTC timestamp and 20 seats. A repeated code showed the API duplicate message.
3. Edited the name and price, verified the prefilled timezone and price, and observed the refreshed row at ₹1,325.75.
4. Added four seats and observed **24 of 24** available. A regular account was denied direct administration access, saw the updated event in discovery and booked two tickets at **₹2,651.50**. The administrator saw **22 of 24** available after reload.
5. Delete focused Cancel first. Enter dismissed confirmation and returned focus to Delete. Reopening confirmation, Tab and Enter activated Confirm deletion. The backend reported the confirmed-booking conflict and retained the event. The initiating control had a visible, solid **3px** outline while keyboard-focused.
6. The customer cancelled the booking. A reload showed all **24** seats restored. Administrator deletion then succeeded and the customer no longer saw that event in discovery.
7. A customer sign-in in a second tab of the administrator's browser switched the open admin tab to **Access denied**. Logging out in the second tab redirected the first tab to login.

The dashboard and edit form were each checked at **320, 390, 768 and 1440 CSS pixels**. In all eight checks, document `scrollWidth` equaled `clientWidth`. Event details used two columns at 320 and 390, and four columns at 768 and 1440. The edit form used one column at 320 and 390, and two at 768 and 1440. Screenshots from the production preview show the [desktop dashboard](screenshots/issue-8-admin-desktop.jpg) and [mobile edit form](screenshots/issue-8-admin-mobile.jpg).

The initial dev-server smoke also passed. The first production-preview attempt stopped at Playwright's sibling-page restriction, before workflow verification. It cleaned its fixtures. The successful preview run created an explicit browser context for the two tabs and repeated the workflows. This is one browser engine with simulated widths. Mutation transport races and selected failure paths use deterministic component tests. A physical-device matrix and screen-reader audit were outside the run.

## Exact file manifest

| Area | Added | Modified |
| --- | --- | --- |
| Frontend | `client/src/AdminEventActions.test.tsx`, `client/src/AdminEventForm.tsx`, `client/src/AdminEventsPage.test.tsx`, `client/src/AdminEventsPage.tsx`, `client/src/AdminMutationForm.tsx`, `client/src/AdminRoute.test.tsx`, `client/src/AdminSeatForm.tsx`, `client/src/test/admin.ts` | `client/src/App.tsx`, `client/src/AuthProvider.tsx`, `client/src/api.ts`, `client/src/auth-context.ts`, `client/src/index.css` |
| Backend | `server/tests/integration/event-admin-list.test.ts` | `server/src/events/persistence.ts`, `server/src/events/routes.ts` |
| Documentation | `docs/administrator-application.md`, `docs/issue-8-verification.md`, `docs/screenshots/issue-8-admin-desktop.jpg`, `docs/screenshots/issue-8-admin-mobile.jpg` | `README.md`, `docs/customer-application.md`, `docs/event-management.md`, `docs/requirements.md`, `prompts/ChatGPT/assessment-sessions.md` |

## Review and submission

The list is unpaginated and concurrent metadata updates use the existing last-write-wins API. See the [administrator documentation](administrator-application.md) for the workflow and limitations. Remote CI, complete conversation preservation, historical repository-wide attribution, personal reflection and final submission remain pending. The branch is local; no push, merge, history rewrite or issue closure occurred.

```powershell
Set-Location -LiteralPath 'C:/Users/Varun/OneDrive/Documents/ChatGPT/event-ticket-booking-system'
git fetch origin
git switch feature/issue-8-admin-dashboard
git status --short --branch
git rev-parse HEAD
git log --reverse --oneline cbdd6f1..HEAD
git log --format=full cbdd6f1..HEAD
git diff --name-status cbdd6f1..HEAD
git diff cbdd6f1..HEAD
git diff --check origin/main..HEAD

# After independent review:
git push -u origin feature/issue-8-admin-dashboard
```
