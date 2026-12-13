# Ticket booking and inventory

Both endpoints require a bearer token, a UUID path identifier and a JSON object with exactly one field, for example `{"quantity":3}`. Quantity must be a JSON integer from 1 to 2147483647.

| Endpoint | Access | Success |
| --- | --- | --- |
| POST /api/events/:id/book | USER or ADMIN | 201 with id, eventId, userId, quantity, unitPricePaise, totalPricePaise, status, bookedAt and cancelledAt |
| POST /api/events/:id/add-seats | ADMIN | 200 with the updated event in the existing event representation |

The authenticated subject owns the booking. Status starts as CONFIRMED, bookedAt is an ISO UTC timestamp and cancelledAt is null. Repeat purchases are independent. Money is returned as decimal strings of integer paise. Free tickets are valid.

Both operations use READ COMMITTED and lock the active event row with SELECT FOR UPDATE. A subsequent query checks PostgreSQL wall-clock time and reads the locked inventory and price. If the event has already started at that check, the operation fails. Booking verifies availability and checks the exact bigint product against signed BIGINT maximum before deducting seats and inserting the booking. PostgreSQL generates the total from the stored unit price and quantity. Later price edits affect subsequent bookings. Adding seats increases total and available seats equally. Both operations update updated_at.

A pool-backed operation owns its transaction and releases its connection, discarding it on rollback failure. A caller supplying a connected client owns the enclosing transaction and must serialize operations on that client. The service uses a savepoint. A failed insert rolls back the preceding deduction.

| HTTP status | Condition |
| --- | --- |
| 400 | Invalid identifier, body or quantity, total price overflow, or capacity overflow |
| 401 | Invalid or missing authentication, or booking subject no longer exists |
| 403 | Authenticated non-administrator adding seats |
| 404 | Event missing or soft-deleted |
| 409 | Event has started or inventory is insufficient |
| 500 | Unexpected failure with sanitized error |

The existing request parser also enforces body size and supported encoding. Application errors use the existing JSON error field.

## Contract for cancellation

Identify the event, lock its row first, then re-read and validate the booking within the transaction. Check ownership, start time and confirmed status under lock before restoring inventory exactly once. Commit the status change and inventory restoration together. Deletion, price edits, purchases, seat additions and future cancellations must follow the same lock order.
