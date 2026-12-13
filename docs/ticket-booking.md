# Ticket booking and inventory

Both endpoints require a bearer token and a UUID path identifier. Quantity must be a JSON integer from 1 to 2147483647. Booking requires exactly two fields, for example `{"quantity":3,"quotedUnitPricePaise":"149900"}`. Send the exact unit price accepted on confirmation as a decimal string of nonnegative integer paise up to `9223372036854775807`. Adding seats still accepts exactly `{"quantity":3}`.

| Endpoint | Access | Success |
| --- | --- | --- |
| POST /api/events/:id/book | USER or ADMIN | 201 with id, eventId, userId, quantity, unitPricePaise, totalPricePaise, status, bookedAt and cancelledAt |
| POST /api/events/:id/add-seats | ADMIN | 200 with the updated event in the existing event representation |

The authenticated subject owns the booking. Status starts as CONFIRMED, bookedAt is an ISO UTC timestamp and cancelledAt is null. Repeat purchases are independent. Money is returned as decimal strings of integer paise. Free tickets are valid.

Both operations use READ COMMITTED and lock the active event row with SELECT FOR UPDATE. A subsequent query checks PostgreSQL wall-clock time and reads the locked inventory and price. If the event has already started at that check, the operation fails. Booking compares the accepted quote with the locked current price before verifying inventory and checking the exact product against signed BIGINT maximum. Either direction of price change returns 409 with `{"error":"Ticket price changed. Review the updated price and confirm again."}`, leaving availability and booking rows unchanged. The client refreshes the current event and waits for another explicit confirmation. On success, PostgreSQL generates the total from the stored matching unit price and quantity. Adding seats increases total and available seats equally. Both operations update updated_at.

A pool-backed operation owns its transaction and releases its connection, discarding it on rollback failure. A caller supplying a connected client owns the enclosing transaction and must serialize operations on that client. The service uses a savepoint. A failed insert rolls back the preceding deduction.

| HTTP status | Condition |
| --- | --- |
| 400 | Invalid identifier, body or quantity, missing or invalid accepted quote, total price overflow, or capacity overflow |
| 401 | Invalid or missing authentication, or booking subject no longer exists |
| 403 | Authenticated non-administrator adding seats |
| 404 | Event missing or soft-deleted |
| 409 | Event has started, the accepted price changed, or inventory is insufficient |
| 500 | Unexpected failure with sanitized error |

The existing request parser also enforces body size and supported encoding. Application errors use the existing JSON error field.

## Booking history and cancellation

Both endpoints require `Authorization: Bearer <token>` for USER and ADMIN. Administrators can cancel only their own bookings.

| Endpoint | Success | Failure |
| --- | --- | --- |
| GET /api/bookings/me | 200 array of owned bookings, newest `bookedAt` first, then descending ID; empty array if none | 401 without valid authentication |
| POST /api/bookings/:id/cancel | 200 updated booking | 400 malformed UUID; 401 unauthenticated; 404 absent, soft-deleted, or foreign booking; 409 already cancelled or event started |

Each history item has the booking fields returned by purchase plus `event` containing `id`, `eventCode`, `name`, `venue`, `category`, `startsAt` and current `ticketPricePaise`. Historical `unitPricePaise` and `totalPricePaise` remain the purchase snapshot. Money is represented as decimal strings. History retains cancelled bookings and does not expose user emails or other users' bookings.

```http
GET /api/bookings/me
Authorization: Bearer <token>

HTTP/1.1 200 OK
[{"id":"<uuid>","userId":"<uuid>","eventId":"<uuid>","quantity":3,"unitPricePaise":"100","totalPricePaise":"300","status":"CONFIRMED","bookedAt":"<ISO time>","cancelledAt":null,"event":{"id":"<uuid>","eventCode":"SHOW-1","name":"Concert","venue":"Hall","category":"Music","startsAt":"<ISO time>","ticketPricePaise":"100"}}]
```

```http
POST /api/bookings/<uuid>/cancel
Authorization: Bearer <token>

HTTP/1.1 200 OK
{"id":"<uuid>","userId":"<uuid>","eventId":"<uuid>","quantity":3,"unitPricePaise":"100","totalPricePaise":"300","status":"CANCELLED","bookedAt":"<ISO time>","cancelledAt":"<ISO time>"}
```

Errors follow the existing `{"error":"message"}` shape. The service scopes its initial event-ID discovery to `(booking ID, authenticated user ID)`, so a foreign booking is indistinguishable from a missing booking. It then locks the active event row with `SELECT FOR UPDATE`, re-reads and ownership-checks the booking row under that event-first lock order, and only then evaluates cancellation eligibility. After both locks it rechecks wall-clock start time, status and capacity. It changes the status and restores exactly the booked quantity within one transaction; a failure rolls both changes back. This event-first order matches purchase, capacity additions, metadata updates and deletion, so competing operations serialize without an inverted lock order. The existing check constraint enforces status/timestamp consistency, and no migration is needed.
