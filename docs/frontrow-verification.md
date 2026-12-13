# FrontRow release candidate verification

The local branch `feature/ui-ux-refinement` starts this corrective phase at `9c3f60ca0ef7d18b35af4b193b2073f6e7597155`. The original UI baseline is `03ab39cab05b9755101fc55630a1ef53dc0977b8`. The checkout is `C:/Users/Varun/OneDrive/Documents/ChatGPT/event-ticket-booking-system`. FrontRow is the final name of the same application that the original [Gather UI record](ui-ux-refinement.md) documents.

## Independent findings and corrections

| Finding | Correction and deterministic evidence |
| --- | --- |
| Booking could charge a unit price the customer had never accepted | `POST /api/events/:id/book` requires `{"quantity":2,"quotedUnitPricePaise":"149900"}`. The quote is a decimal string of integer paise and is validated before the transaction. The purchase service locks the active event row, checks the clock and reads pricing and availability under that lock, then compares the quote before either inventory deduction or booking insertion. A change in either direction returns 409 and leaves both tables unchanged. Price conflicts refresh the event, preserve quantity and require a new confirmation. The integration lock test holds a price update open and releases it after a booking waits on that row. |
| A create response dismissed an unrelated pending admin dialog | Creation and modal operations own their completion state and messages. The same-session list can refresh without unmounting the active dialog or its trigger. Controlled tests release create and edit in both orders, include failures for either request and exercise Escape during a pending edit. |
| Status filters allowed a second cancellation for the same booking | The bookings page tracks in-flight cancellation by booking ID. Pending controls survive remounts, distinct IDs can proceed independently and a failed request releases its guard. A session replacement remounts the page and isolates obsolete responses. The regression test switches Confirmed → Cancelled → Confirmed, confirms exactly one request for the pending ID, and checks a distinct ID and retry. |
| Missing ChatGPT attribution | The README and conversation index document both tools' contributions. Both trailers are included in the new commits. The original four UI commits retain their original hashes and need the missing trailer when replayed. |
| Baseline branch coverage discrepancy | The first UI implementation used the default-worker V8 result of 370/413 branches (89.58%). The independent review replayed the same baseline with two workers and measured 371/413 (89.83%). The historical table identifies both runs. |

The existing booking route, response DTO, authentication, cancellation API and seat-addition API are retained. The quote field is required for **every** purchase, including free tickets and administrator purchases. Both applications must be released together because an older client omits the required field. There is no schema or migration change. See the [booking API contract](ticket-booking.md).

FrontRow appears in the navigation, authentication experience, document metadata and tickets. The ticket stub uses a fixed monochrome SVG pattern inspired by the supplied stub. Its geometry contains no booking data, it is hidden from assistive technology, and the visible adjacent text labels it decorative. The actual booking reference is separate HTML text.

## Test evidence

| Slice | RED commit and observed result | GREEN commit and observed result |
| --- | --- | --- |
| Accepted price | `11d5014`. Four integration failures, including a 201 after waiting for a committed price change, and one frontend failure | `2f65a11`. 31 targeted PostgreSQL tests and 12 frontend tests passed |
| Administrator mutation completion | `ef514d6`. Three of four controlled cases failed, including creation dismissing the pending edit and dismissing a newer dialog | `25d4115`. All 24 targeted administrator tests passed |
| Cancellation across filters | `6df3229`. The regression observed two POSTs for the same ID | `ed732c1`. All nine targeted booking-history tests passed |

The follow-up `8bbf22b` restores the event-card category assertion and exercises pending admin dismissal, decrement, artwork fallback, account blur, invalid URL recovery and filter chips. It also associates the affected filter and event-code errors with their inputs. An intermediate full-suite run surfaced a missing separator in the accessible chip name and a test timing out while typing setup data under default workers. The implementation now gives the chip an explicit name. The regression sets fixture fields directly and retains user-event interactions for dialog and mutation controls.

| Final verification | Result |
| --- | --- |
| `npm run test:ci --prefix client` | 107 passed in 16 files |
| `npm run test:ci --prefix client -- --maxWorkers=2` | 107 passed in 16 files |
| `npm run test:ci --prefix server -- --maxWorkers=2` | 252 passed in 31 files, with confirmed guarded PostgreSQL 17.12 |
| Frontend ESLint, standalone `tsc -b client`, production build | Passed |
| Backend test TypeScript and production build | Passed |
| Git whitespace check | Passed |

| V8 coverage | Statements | Branches | Functions | Lines |
| --- | ---: | ---: | ---: | ---: |
| Frontend | 96.62% (544/563) | 91.80% (549/598) | 97.79% (133/136) | 98.22% (498/507) |
| Backend | 97.36% (369/379) | 95.16% (295/310) | 96.47% (82/85) | 99.32% (295/297) |

### Browser and screenshots

Playwright drove installed Chrome against the production Vite preview, Express and a disposable PostgreSQL 17.12 development database. The regression suite used a distinct guarded database. Two price edits changed ₹1,499.00 to ₹1,999.00 and then ₹1,799.00. Both stale submissions returned 409. The inventory remained at 48, and the customer's history stayed empty. Explicit confirmation of the third quote booked two tickets for ₹3,598.00. Cancellation restored inventory to 48 and the historical total stayed ₹3,598.00 after the event price changed again.

The browser held two real, already-applied admin responses and delivered them in both orders. A pending edit survived the create response, and a newer dialog survived an older creation response. Holding a real cancellation response through a status-filter round trip produced exactly one cancellation POST. The walkthrough also covered registration, login, cross-tab logout, Discover and combined filters, direct-route refresh, unchanged-price booking, sold-out and started-event restrictions, admin create/edit/add seats/delete, deletion protection, role denial and the decorative ticket stub.

Discover, event details, bookings and Admin fit at 320, 390, 768, 1024 and 1440 CSS pixels. A separate real fixture exercised 200-character names and venues, an unknown 100-character category and the largest supported unit price. The quantity control rejected total overflow, and the historical ticket and stub remained legible. These checks used emulated widths in one Chromium engine. Physical devices, other engines, screen-reader output and deployed hosting were outside this verification.

| Screen | FrontRow capture |
| --- | --- |
| Discover | [Desktop](screenshots/frontrow-discover-desktop.png) · [Mobile](screenshots/frontrow-discover-mobile.png) |
| Filters | [Advanced filters](screenshots/frontrow-filters.png) |
| Booking | [Event details](screenshots/frontrow-event-booking.png) · [Price reconfirmation](screenshots/frontrow-price-conflict.png) |
| Ticket stub | [Desktop bookings](screenshots/frontrow-bookings-desktop.png) · [Mobile bookings](screenshots/frontrow-bookings-mobile.png) |
| Administrator | [Event management](screenshots/frontrow-admin.png) |
| Authentication | [Login](screenshots/frontrow-login.png) |

## Ordered replay onto corrected history

The independently verified corrected tip is `2a1387e11984ac27ecdbdac28adccd2f3587f60f` in `C:/Users/Varun/OneDrive/Documents/ChatGPT/event-ticket-attribution-2026-12-13/corrected`. It was inspected read-only. The local corrective branch remains separate.

Create a new integration branch from the verified corrected tip. Make the source commits available from the local UI branch, then cherry-pick these commits in order. For entries 1–4, amend only each newly replayed commit message to add the ChatGPT trailer immediately after Codex. Keep exactly two empty lines before the contiguous trailer block. Use the corrected target as the source of truth when resolving README, attribution, deployment, requirements or verification conflicts. Keep all RED and GREEN boundaries.

1. `91bb2eb9d7dd2c3ba7cf10b4ed74e535fe87c4f3` — original UI behavior RED
2. `f6cc88e4d626d86224b8d24b6b802ef63400d537` — original UI implementation GREEN
3. `c32dd1f33ae2532e63e265b866f731cedbb59618` — original admin layout alignment
4. `9c3f60ca0ef7d18b35af4b193b2073f6e7597155` — original UI verification and screenshots
5. `11d50146ecfc1ec00d83e5534bda78c1a57f7ba8` — accepted-price RED
6. `2f65a1174479b621056ef846e18bb93ef1d9fa9a` — accepted-price GREEN
7. `ef514d6ce702b672bd1d075f65d51e4c9963bbfd` — admin mutation RED
8. `25d41150484d31f6a862b19bc689b530aa36964b` — admin mutation GREEN
9. `6df3229a0fb5437d790ffff34008df65222a587a` — cancellation guard RED
10. `ed732c15eba52a36c223920c789d62f9783ddb43` — cancellation guard GREEN
11. `551f2766a0581860e945113b60eb763b91dcdea4` — FrontRow branding
12. `090775e1b9e2588f52a50bf0d974536ec5c6688d` — decorative ticket bars
13. `8bbf22ba7f03b5f50f9b5c78702baa544c87aa62` — review edge cases and form errors
14. The source commit introducing this record, identified by `git log -1 --format=%H feature/ui-ux-refinement -- docs/frontrow-verification.md` — final verification and screenshots

Verify that the corrected tip is an ancestor of the result and that `03ab39c` is absent from the resulting ancestry. Inspect raw commit messages and parsed trailers. Reconcile the deployment work separately. Rerun release verification on the integrated revision, including direct `/events/:id` hosting with an upcoming event, the same-origin API proxy and the quote contract in matching artifacts. Preserve the requested conversation records and author reflection for the assessment.

## Changed files in this corrective phase

- **Frontend application** — `client/index.html`, `client/src/AdminEventForm.tsx`, `client/src/AdminEventsPage.tsx`, `client/src/AdminMutationForm.tsx`, `client/src/App.tsx`, `client/src/AuthPage.tsx`, `client/src/BookingForm.tsx`, `client/src/BookingsPage.tsx`, `client/src/EventPage.tsx`, `client/src/EventsPage.tsx`, `client/src/index.css`, `client/src/useResource.ts`.
- **Frontend tests** — `client/src/AcceptedQuote.test.tsx`, `client/src/Accessibility.test.tsx`, `client/src/AdminMutationOwnership.test.tsx`, `client/src/BookingForm.test.tsx`, `client/src/CancellationOwnership.test.tsx`, `client/src/EventsPage.test.tsx`, `client/src/Refinement.test.tsx`.
- **Backend** — `server/src/bookings/service.ts`, `server/tests/integration/booking-cancellation-locks.test.ts`, `server/tests/integration/booking-cancellation.test.ts`, `server/tests/integration/ticket-booking-locks.test.ts`, `server/tests/integration/ticket-booking.test.ts`.
- **Documentation** — `README.md`, `docs/administrator-application.md`, `docs/customer-application.md`, `docs/deployment.md`, `docs/final-verification.md`, `docs/frontrow-verification.md`, `docs/requirements.md`, `docs/ticket-booking.md`, `docs/ui-ux-refinement.md`, `prompts/ChatGPT/assessment-sessions.md`, and the nine FrontRow screenshots above.

The local branch is ready for focused independent review. Integration and hosted release verification remain separate.
