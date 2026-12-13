# Administrator application

FrontRow's **Manage events** page is at `/admin/events`. It lists active records for upcoming and past events in start-time order, with event code, name, category, venue, start time, ticket price, available seats and total capacity.

## Provision and sign in

Configure `DATABASE_URL` and `JWT_SECRET` using the [local setup](../README.md).
Apply the development migrations and provision an administrator in an interactive terminal.

```powershell
npm run db:migrate:dev --prefix server
npm run admin:create --prefix server
```

The command checks the development database and prompts for email, a hidden password and confirmation. It creates a new account with the `ADMIN` role. If the email is already registered, use a separate address. Public registration creates regular customer accounts.

Start the server and client as described in the README. Sign in at `/login` and choose **Admin**, or start from `/admin/events` to return there after login.

## Manage events

| Action | Behavior |
| --- | --- |
| **Create event** | Supply a unique code, name, venue, category, start time, ticket price in rupees and initial seat capacity. Zero is valid for free tickets and initial seats. The initial capacity becomes available inventory. |
| **Edit** | Change event metadata, including the event code and start time. The form preloads current values. Inventory has its own control and existing bookings keep their historical unit price. |
| **Add seats** | Review available and total seats, then enter a positive whole-number increase. Additions raise both counts. The server checks start time and capacity under the event lock. |
| **Delete** | Open the confirmation naming the event and code. Focus starts on Cancel, which returns it to the initiating control when available. Confirmed bookings prevent deletion. Successful soft deletion preserves booking history and reserves the event code. |

The list refreshes from the server after each successful operation. A failed mutation keeps the form and displays the API message. A failed list refresh offers **Try again**. A dropped connection can leave a mutation's outcome uncertain. Reload the list to check its current state before resubmitting an uncertain change.

Inline creation and modal operations complete independently. An inline creation response can refresh the managed list while an unrelated dialog remains open. A customer holding an older ticket quote receives a conflict after a price edit and must confirm the updated price.

## Design and contracts

- The existing React Router layout redirects unauthenticated visitors to `/login` and keeps the intended destination. Authenticated regular users see **Access denied** and the server returns 403 for direct calls to administrator endpoints.
- The shared authenticated client uses the backend's `ADMIN` role and bearer token. The Express route still validates the token and enforces administrator permissions. Generation checks isolate old 401s and expiry timers, including when an active tab receives a replacement stored session. A generation change remounts the dashboard. Closing it aborts stale reads and ignores completion from obsolete mutation views.
- `GET /api/events/admin` was added because the customer list excludes past events, which remain eligible for editing and deletion. It reuses the existing event representation, filters soft-deleted events, and leaves customer discovery and mutation contracts intact. See the [event API](event-management.md).
- Forms mirror backend bounds. Prices convert to exact decimal paise strings through BigInt. Date inputs identify the browser timezone and convert to UTC on submission. Unchanged edit values preserve their original UTC timestamp through repeated local times and milliseconds. If a boundary timestamp falls outside the local input's year range, that edit uses a labeled UTC input.
- The creation form sits alongside the event list on desktop and below it on narrower screens. Editing, seat allocation and deletion open native modal dialogs. Escape dismisses an idle dialog and restores focus to the originating control. The pending fieldset and submission guard prevent duplicate requests. Success returns focus to the page heading. The server's validation and transactional checks decide the outcome under concurrency.

## Limitations

The administrator list is unpaginated and the API uses the existing full-metadata PUT without a version precondition, so simultaneous valid edits can overwrite one another. The server remains authoritative for inventory and booking conflicts. Customer discovery lists only upcoming active events. Existing localStorage and stateless JWT trade-offs apply. The [verification record](issue-8-verification.md) covers browser scope and outstanding submission work.
