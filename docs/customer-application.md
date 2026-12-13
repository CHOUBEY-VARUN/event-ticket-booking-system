# Customer application — Issue #7

Gather is the customer-facing React SPA. It uses the existing React 19, React Router 7, TypeScript, Vite 8 and Tailwind v4 installation. No dependencies, API contracts, database schema or backend behavior changed. Issue #8 administrator management remains separate; an ADMIN can use the same customer journeys with the existing backend permissions.

## Routes and navigation

| Route | Access | Behavior |
| --- | --- | --- |
| `/` | Authenticated | Upcoming events, combined filters and ticket purchase |
| `/bookings` | Authenticated | Personal history and eligible cancellation |
| `/register` | Public | Email/password registration, followed by explicit login |
| `/login` | Public | Login and recovery of the intended protected destination |
| Other paths | Public | Not-found state with a discovery link |

Protected routes retain the intended pathname/query in router state. Login and registration share that destination. Already authenticated visitors are redirected to discovery or their intended route. Logout removes the stored session. Route transitions update the document title and move focus to main content. The skip link, active navigation state and visible focus outlines support keyboard navigation. Production hosting must serve `index.html` for SPA routes and route `/api` to Express on the same origin. Vite's development proxy is already configured; it is not a deployment solution.

## Components and data flow

- `main.tsx`: BrowserRouter and React StrictMode.
- `App.tsx`: shared header/footer/layout, route table, protected outlet and not-found page.
- `AuthProvider.tsx` / `auth-context.ts`: session lifecycle, storage, expiration, logout and authenticated API calls. The context stays small; there is no global state library.
- `api.ts`: exact backend DTOs, configured API base, JSON requests and consistent HTTP/network errors.
- `AuthPage.tsx`: validated login/registration, pending guards and server feedback. Distinct route keys discard credentials and form feedback when switching pages.
- `EventsPage.tsx`: filter validation/serialization, discovery feedback and responsive event cards.
- `BookingForm.tsx`: integer quantities, exact total preview, inventory/start/overflow checks and purchase feedback.
- `BookingsPage.tsx`: historical details, eligibility and inline cancellation confirmation. Confirmation focuses **Keep tickets** and restores the cancel trigger when dismissed.
- `useResource.ts`: abortable resource requests with request identity and stale-result guards; explicit refresh and a one-second UI clock.
- `format.ts` / `ui.tsx`: exact money/date formatting, shared event details and loading/error/empty components.
- `index.css`: Tailwind import/theme tokens and reusable styles. System fonts, restrained green/cream colors, flexible grids, 44px primary controls and navigation, no remote assets, gradients or motion dependencies.

Filters apply on explicit submission rather than issuing a request on every keystroke. Reset restores the unfiltered endpoint. Request identity immediately hides outdated results while a replacement is pending. AbortController cancels obsolete requests, and a separate aborted check prevents stale responses even if a transport ignores cancellation. Mutations are never automatically retried. A ref guards repeat submissions before React state can update; disabled controls also show pending state.

## Backend integration

All event and booking endpoints require a bearer token. Request bodies/response arrays follow the existing [authentication](authentication.md), [event](event-management.md) and [booking](ticket-booking.md) contracts.

| Workflow | Request |
| --- | --- |
| Register | `POST /api/auth/register` with `{email,password}`; 201 user, no token |
| Login | `POST /api/auth/login` with `{email,password}`; 200 `{token,user}` |
| Discover | `GET /api/events`; an event array |
| Search | `GET /api/events/search` with combined optional filters |
| Buy | `POST /api/events/:id/book` with `{quantity}`; 201 booking |
| History | `GET /api/bookings/me`; history array with current event metadata |
| Cancel | `POST /api/bookings/:id/cancel`; 200 booking |

Search supports exactly `name`, `venue`, `category`, `from`, `to`, `minPricePaise`, `maxPricePaise`. Text fields accept literal case-insensitive substrings through the backend; category is a free-text input because there is no category-list API. Date/time inputs use the browser timezone and serialize to UTC ISO strings. Reversed date/price ranges and invalid prices are rejected before requesting. Empty filters are omitted. Price inputs are INR rupees; all arithmetic/conversion uses BigInt and decimal strings. The UI handles zero prices and signed-BIGINT boundaries without converting money to Number. Ticket quantities remain bounded JSON integers.

Cards show the actual event name, event code, category, venue, start time, unit price and inventory. The API has no description or image field, so neither is invented. Dates display with an explicit timezone abbreviation; the browser's IANA timezone is also shown near controls/history. Event and cancellation eligibility update while a page remains open, with a synchronous clock recheck at submission. The server remains authoritative for clock skew, current price, deletions and concurrent inventory changes.

A successful purchase displays the **returned** quantity and total, links to My Bookings, and refreshes the current discovery query. A 404/409 purchase failure also refreshes it. History displays stored `unitPricePaise` and `totalPricePaise`, never the current event price multiplied by quantity. Successful cancellations and 404/409 conflicts refetch history; cancelled bookings remain visible. Discovery has no persistent cache and always refetches on navigation back, including after cancellation, so restored inventory is observed. Failed refreshes show a retry action rather than retaining actionable stale cards. Other errors are displayed without automatic mutation retries.

## Authentication persistence and trade-offs

The single localStorage key `event-ticket-session` stores only `{token,user}`. Passwords are never persisted. Reload validates stored structure, subject/role consistency and JWT expiration for UI purposes; malformed/expired storage is discarded. The browser does **not** verify JWT signatures or use decoded claims as server authorization. Express independently authenticates every protected request.

The provider attaches `Authorization: Bearer <token>`, clears the session on protected API 401, and schedules logout at token expiration. The backend currently issues one-hour stateless tokens, with no refresh/revocation endpoint. Login errors use the public request client so incorrect credentials can be corrected without a session-expired redirect. Logout is local token removal, not server revocation; storage events propagate logout between tabs. Browser storage must be available for persistent login, with a clear error otherwise.

LocalStorage supports the existing bearer API without a backend change, but a script executing on this origin could read the token. Production hardening should include HTTPS and a restrictive CSP; moving to secure HttpOnly cookies would require an intentional backend/session/CSRF design. No token or JWT secret is embedded in frontend configuration, URLs, logs or screenshots. `VITE_API_BASE_URL` is public build-time configuration and defaults to `/api` (a trailing slash is removed). Only the backend owns `JWT_SECRET`.

Registration follows the existing policy: at least 12 Unicode code points, at most 72 UTF-8 bytes, no NUL, with valid email syntax and no raw email controls. Login permits shorter nonempty passwords so backend credential errors remain usable. Server validation messages are rendered as text. Role selection and administrator account creation are not exposed.

## Verification and limits

See [Issue #7 verification](issue-7-verification.md) for actual RED/GREEN commits, results and browser smoke evidence. Component tests use Vitest, React Testing Library, user-event and typed contract fixtures. They are not full end-to-end tests. A separate browser smoke used the real Express API and guarded PostgreSQL test database with temporary test fixtures; those fixtures were cleaned up and are not part of normal operation.

Screenshots show that test workflow, not production event data:

- [Discovery desktop](screenshots/issue-7-discovery-desktop.jpg)
- [Discovery mobile](screenshots/issue-7-discovery-mobile.jpg)
- [Bookings desktop](screenshots/issue-7-bookings-desktop.jpg)
- [Bookings mobile](screenshots/issue-7-bookings-mobile.jpg)
- [Login mobile](screenshots/issue-7-login-mobile.jpg)

No pagination, live inventory push, payment/refund processing, administrator dashboard, password reset, refresh token flow or deployment was added. Cancellation controls cannot infer soft-deletion from history because the response has no deletion flag; the server's 404 is authoritative. A network interruption during a mutation can leave its result uncertain: check history before retrying a purchase. Browser checks cover one browser engine and simulated viewport sizes, not physical devices or a full assistive-technology/WCAG audit. The original assessment is represented by the repository checklist and GitHub issues; a complete verbatim original assessment and complete AI conversation export were not present in the checkout. Existing submission/reflection limitations remain tracked separately.

## Independent review correction: session ownership

An authenticated request previously captured its token but expired authentication unconditionally on a late 401. A response from an earlier login could therefore remove a replacement login, including persisted credentials. The provider now assigns a monotonic in-memory generation to authentication lifecycle transitions: successful login and every clear/logout advance it synchronously. Each request captures its owning generation before awaiting transport, and only a matching-generation 401 may expire authentication. Expiration timers also check their owning generation. Identity does not depend on token equality; a replacement login with the identical token is protected. Explicit logout, active-session 401 expiration and resource abort/stale-response guards remain unchanged in purpose. No dependency or persistence format changed.
