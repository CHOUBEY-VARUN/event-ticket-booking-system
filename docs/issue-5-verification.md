# Issue #5 verification

Commit references in this historical record use the corrected local hashes. The original executions and any linked remote CI ran before the rewrite. [Original-to-corrected map](attribution-commit-map.csv)

On December 13, the existing feature/issue-5-ticket-booking branch, local main and remote main all pointed to 218a6d0. This is the reviewed Issue #4 implementation. There was no subsequent remediation commit on main. The GitHub Issue #5 body and repository requirements agreed on both endpoints and the inventory rules. No standalone original specification was found in the checkout.

## Observed TDD sequence

Each targeted run used `npm run test:integration --prefix server -- ticket-booking`. The initial setup attempt tried port 5434 and ran zero tests. The native test cluster used port 55434. Only runs against the guarded database count below.

| Increment | RED | Observed failure | GREEN | Targeted suite passed |
| --- | --- | --- | --- | ---: |
| Authenticated purchase | c0d0594 | Both roles received 404 for missing route | 2a5973e | 3 |
| Input and eligibility | 00e6258 | Invalid body and missing event returned 500 | 0f6e74b | 5 |
| Inventory | b250230 | Excess demand returned 500 instead of 409 | f4f3439 | 6 |
| Historical money and overflow | 36590e4 | BIGINT overflow returned 500 instead of 400 | 2ab7d55 | 7 |
| Contention and rollback | f596a93 | Stale user foreign key returned 500 instead of 401 | 6142447 | 13 |
| Administrator seat additions | a5a9a41 | Missing route returned 404 for success, authorization and validation cases | c79b3ff | 16 |
| Concurrent additions and capacity | 3bafedd | Capacity overflow returned 500 instead of 400 | 651bab8 | 19 |

The concurrency cases passed on introduction against the existing event-first transaction implementation. The RED observations for those groups came from the stale-identity and capacity-overflow contracts. No historical execution was reconstructed.

## Local execution

Node 24.13.0 and PostgreSQL 17.12 on loopback. Each integration run applies the guarded migrations. A final SQL count as event_test in event_booking_test found zero users, events and bookings. The test cluster was returned to its stopped state.

```powershell
npm ci --prefix server
npm run test:ci --prefix server
npm run test:unit --prefix server
npm run test:integration --prefix server
npm run typecheck --prefix server
npm run build --prefix server
npm ci --prefix client
npm run test:ci --prefix client
npm run lint --prefix client
npm run build --prefix client
git diff --check main..HEAD
git status --short --branch
```

Both clean installs passed. The full backend suite passed 238 tests across 28 files. The separate runs passed 39 unit/health and 199 integration tests. Backend coverage was 98.19% statements, 95.80% branches, 96.05% functions and 99.23% lines. Type-check and production compilation passed. The frontend shell test passed with 100% measured coverage and both ESLint and the Vite production build passed.

Seven scenarios observed blocking with pg_blocking_pids before releasing the event holder. Separate PostgreSQL connections exercised competing purchases with and without sufficient stock, deletion, price updates, event start during a wait, simultaneous seat additions and booking against newly added seats. Assertions checked final inventory, booking counts, quantities and generated totals. A failed booking insert also verified rollback of a prior deduction within a caller-owned transaction.

## Files and outstanding verification

New implementation files are server/src/bookings/service.ts and server/src/events/inventory.ts. Routes are in server/src/events/routes.ts. The two new integration files are ticket-booking.test.ts and ticket-booking-locks.test.ts. README.md, requirements.md and event-management.md describe the new scope. See [booking contracts](ticket-booking.md) for transaction ownership and the cancellation lock order.

The existing CI workflow discovers both files and provisions PostgreSQL 17.12. Remote execution requires an approved push. Full AI conversation preservation remains a submission action. The local verification used native PostgreSQL. No schema, dependency, workflow or frontend code changes were required.
