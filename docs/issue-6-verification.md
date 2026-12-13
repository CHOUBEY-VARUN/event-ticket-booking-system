# Issue #6 verification

The empty configured workspace was cloned from GitHub. `feature/issue-6-booking-cancellation` began at `d87c680`, the pushed Issue #5 commit. The working tree was clean. No schema, dependency, frontend or CI change was needed. The existing booking, seat addition, event update and deletion paths all lock the event first; cancellation follows that order.

## Observed TDD sequence

Targeted runs used `npm run test:integration -- booking-cancellation` in `server` against the guarded local PostgreSQL 17 test database on port 55434. The first attempt used the stale port 5434 connection setting and ran zero tests; it is not counted as RED evidence.

| Commit | Observation |
| --- | --- |
| `96c0fa3` RED | 2 tests failed because both new routes returned 404. |
| `7ea2ffd` GREEN | 2 tests passed after routes, history and cancellation were added. An intermediate run had 1 assertion failure because PostgreSQL `json_build_object` represented timestamp and BIGINT differently; mapping the selected values through the pg driver resolved it before the GREEN commit. |
| `102740a` RED | 1 of 3 tests failed: a nonowner cancelling after event start received 409 instead of 403. |
| `64e0023` GREEN | All 3 tests passed after ownership was checked under locks before event eligibility. |
| `ce2a9e4` verification | 4 lock and rollback tests passed on introduction. They are not claimed as RED tests. The first run had a fixture setup failure from a lowercase event code; the corrected fixture passed. |

## Final checks

`npm run test:coverage` in `server` passed 245 tests across 30 files. Coverage: 97.56% statements, 95.36% branches, 96.38% functions, 99.3% lines. `server/src/bookings/service.ts` had 93.02% statements, 86.95% branches, 100% functions and 100% lines. Backend `npm run typecheck` and `npm run build` passed. `npm run db:verify:migrations -- --confirm-test-reset` verified 3 rollbacks, an empty schema, 3 reapplied migrations and a no-op repeat. The first migration check omitted the required explicit flag and failed without resetting data.

`npm run test:ci` in `client` passed its 1 test; reported coverage was 100% of its measured shell file. Frontend `npm run lint` and `npm run build` passed. The contention tests used separate PostgreSQL connections and `pg_blocking_pids` to observe blocking before release. They covered duplicate cancellation, purchase versus cancellation, and event start during a lock wait. A fault injected after the booking status mutation demonstrated transaction rollback. No timing claim relies solely on an arbitrary delay.

The existing frontend remains a shell and does not expose the new endpoints. Remote CI and code review require a later push. AI assisted with implementation, tests and documentation; the test outcomes above were observed locally.
