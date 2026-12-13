# Issue #2 implementation and verification — 2026-12-12

Commit references in this historical record use the corrected local hashes. The original executions and any linked remote CI ran before the rewrite. [Original-to-corrected map](attribution-commit-map.csv)

## Outcome and scope

Implemented the approved PostgreSQL schema, connectivity, migrations, isolated
tests, administrator provisioning, local Compose configuration, and backend CI
extension. No registration/login, JWT, feature endpoints, frontend changes or
deployment were implemented. The health app and its original test are unchanged.

Work is on `feature/issue-2-database`. The working tree was clean before work.
After fetching, local main (`b82b465`) and origin/main (`ccd5219`) each had one
documentation commit absent from the other. The feature branch was created
from origin/main and merged the existing local main document commit in
`b3c1e77`. Both histories were preserved; main itself was not changed, rebased
or reset. The issue #1 verification additions in this branch are the author's
existing work, not a newly invented verification record.

GitHub issue #2 was read. It matches the supplied specification. The repository
requirements checklist was available, but no separate original assessment
document was found. Architecture follows the detailed approved design in the
implementation request; see [database design](database-design.md).

## Local verification results

Host: Windows, Node v24.13.0, npm 11.8.0. Actual database: PostgreSQL 17.12 from
the official EDB Windows binary archive, verified against its published SHA-256
checksum. Disposable clusters used separate directories, roles, databases and
loopback ports 5433/5434. The pre-existing PostgreSQL 18 installation was not
used or changed.

| Check | Observed result |
| --- | --- |
| Independent final backend/frontend `npm ci` | Passed; both reported zero vulnerabilities at verification time |
| Backend full suite | 107 tests passed across 10 files; zero failures/errors |
| Backend unit/health subset without database | 18 tests passed |
| Backend integration suite after recreating a fresh database | 89 tests passed across 6 files |
| Frontend suite | 1 test passed |
| Backend source/test/script type-check | Passed |
| Backend production TypeScript build | Passed |
| Frontend lint and TypeScript/Vite production build | Passed |
| Fresh database initialization | Recreated only the verified disposable test database; 3 migrations applied |
| Repeated migration execution | 0 migrations applied; no error |
| Rollback and reapplication | 3 down migrations; only migration metadata remained; 3 up migrations; repeated up was a no-op |
| Reconnect persistence | Committed UUID-tagged user remained accessible through a new pool |
| Database restart persistence | Probe remained after a real PostgreSQL stop/start; probe cleanup succeeded |
| Development/test isolation | The test probe was absent from development |
| Interactive admin CLI | Entered email, hidden password and confirmation in a real terminal; ADMIN created; bcrypt hash verified; fixture account removed |
| CLI safeguards | Redirected input rejected; cancellation, mismatch and safe configuration diagnostics tested |
| Compose configuration | Docker Compose v5.8.1 `config --quiet` passed |
| GitHub Actions configuration | actionlint 1.7.12 passed |
| Final diff and attribution audit | Diff whitespace check passed; all new commits have both required AI trailers with the requested spacing |
| Tracked-file audit | No actual environment files, generated outputs, private-key/token patterns, or disposable database credentials found |
| Docker container startup/restart | Not executed: no Docker engine/Desktop installed |
| Issue #2 remote GitHub Actions execution | Not executed: no push authorized |

Backend JavaScript coverage:

| Metric | Result |
| --- | --- |
| Statements | 98.76% (80/81) |
| Branches | 92.53% (62/67) |
| Functions | 81.25% (13/16) |
| Lines | 98.68% (75/76) |

Administrator provisioning and credential-input logic each have 100% coverage
in these reports. Remaining gaps include the idle-pool error log, muted
migration logger callbacks and some configuration branches. Thin CLI wrappers
and server startup are excluded; interactive execution supplements the tests.
SQL migrations are tested against PostgreSQL, not measured by V8 coverage.

Frontend coverage is 100% of its measured shell (one statement/line/function;
zero branches). This is not coverage of unimplemented application features.
JUnit, HTML/LCOV/JSON coverage reports were generated in each package's ignored
`test-results/` and `coverage/` directories.

## Genuine TDD evidence

Every RED below was executed and committed before its corresponding production
implementation. Configuration/connectivity prerequisites were established
first. The schema failures were missing tables on a working PostgreSQL
connection, not unavailable services or import errors. Admin/input RED commits
contain only unimplemented function contracts plus tests.

| Increment | RED commit and observation | GREEN commit and observation |
| --- | --- | --- |
| Users | `4c6d749`: 17 failures; users relation absent, `to_regclass` returned NULL | `d56b961`: all 17 user tests passed |
| Events | `ca627b2`: 27 failures; events relation absent | `b7c1e30`: 45 integration tests passed |
| Bookings | `ca6f207`: 27 failures; bookings absent while user/event fixtures worked | `28cb61a`: 85 backend tests passed |
| Admin provisioning | `bd394b9`: 12 failures against unimplemented contract | `5421974`: 97 backend tests passed |
| Hidden CLI input | `e83122f`: 3 failures against unimplemented input contract | `fb1445b`: hidden input, confirmation and cancellation passed |
| Safe CLI diagnostics | `5447e80`: 2 failures because errors were too generic | `c3db568`: all 18 unit tests passed |

Other commits:

- `b3c1e77`: preserve the two existing documentation histories on the feature branch.
- `1a58e2c`: infrastructure prerequisites; verified connectivity and 13 initial unit tests.
- `44bf20c`: verification of migration lifecycle/reconnect/restart infrastructure; 105 tests passed.
- `b956f03`: meaningful refactor to scope admin assertions to their own email fixtures and clear released clients; 105 tests and type checks passed.
- `c50b4bc`: PostgreSQL CI integration, preserving existing independent jobs, pins, cache and reports.
- `1d706cd`: formatting-only trailing-newline cleanup found during the full-branch diff review; no semantic changes.
- The documentation commit containing this record can be found with `git log`.

New commits credit both Codex implementation and the material ChatGPT planning
contribution with the established email and two blank lines before the trailer
block. No RED/GREEN commits were squashed. These are local executions; pushing
the completed branch will not retroactively create remote runs for each RED.

## Commands actually executed

From the server directory, with temporary connection environment variables
pointing only to the task's disposable PostgreSQL 17 clusters:

```powershell
npm install --save-exact node-pg-migrate@9.0.1
npm ci
npm run db:ready:dev
npm run db:ready:test
npm run db:migrate:dev
npm run db:migrate:test
npm run test:unit
npm run test:integration -- tests/integration/users.test.ts
npm run test:integration -- tests/integration/events.test.ts
npm run test:integration -- tests/integration/bookings.test.ts
npm run test:integration -- tests/integration/admin.test.ts
npm run test:unit -- tests/unit/admin-credentials.test.ts
npm run test:unit -- tests/unit/database-cli.test.ts
npm run db:verify:migrations -- --confirm-test-reset
npm test
npm run test:integration
npm run test:ci
npm run typecheck
npm run build
npm run admin:create
```

The relevant test commands ran once in RED and again after implementation.
The admin command was checked both without a TTY (expected rejection) and with
a TTY (successful hidden-input provisioning).

Restart verification used `npm run db:probe -- write <uuid>`, native
`pg_ctl -D <disposable-test-data> -m fast -w restart`,
`npm run db:ready:test`, `npm run db:probe -- verify <uuid>`, and cleanup.
Before the fresh-database check, a one-off script verified the live role and
data-directory path belonged to this task's disposable test cluster, then
recreated only `event_booking_test`. Applying migrations to that truly fresh
database applied 3 versions; repeating applied 0; all 89 integration tests passed.

From the client directory: `npm ci`, `npm run test:ci`, `npm run lint`,
`npm run build`. Static checks included Compose `config --quiet`,
`actionlint .github/workflows/ci.yml`, and `git diff --check`.

## Reproduce with Docker Compose (PowerShell)

Prerequisite: install/start Docker with Linux containers and Compose v2.20+.
From the repository root:

```powershell
Set-Location 'D:\AntiG_Workspace\event-ticket-booking-system'
git switch feature/issue-2-database
npm ci --prefix server
npm ci --prefix client
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
if (-not (Test-Path server/.env)) { Copy-Item server/.env.example server/.env }
```

Edit root `.env` with distinct local passwords. In `server/.env`, replace the
corresponding URL-encoded password placeholders in DATABASE_URL and
TEST_DATABASE_URL. If the file already exists, merge the new database variables
without discarding prior values. Then:

```powershell
docker compose config --quiet
docker compose up -d --wait db db-test
npm run db:ready:dev --prefix server
npm run db:ready:test --prefix server
npm run db:migrate:dev --prefix server
npm run db:migrate:test --prefix server
npm run db:migrate:test --prefix server
npm run db:verify:migrations --prefix server -- --confirm-test-reset
./scripts/verify-database-restart.ps1
npm run test:ci --prefix server
npm run typecheck --prefix server
npm run build --prefix server
npm run test:ci --prefix client
npm run lint --prefix client
npm run build --prefix client
git diff --check
git status --short --branch
```

Do not run the explicit test-reset command concurrently with tests/watchers.
It deletes disposable test data. Start the admin prompt separately if desired:

```powershell
npm run admin:create --prefix server
```

The Compose startup/restart commands above are supplied for reproduction and
remaining verification; they were not executed against a Docker engine here.

## Deviations, limitations and remaining work

- No schema/technology redesign. PostgreSQL 17.12 native binaries were used for
  real local tests because Docker was absent and installed PostgreSQL was 18.
  Compose syntax is validated, but container execution remains unverified.
- Issue #2 remote CI awaits independent review and an approved push. Successful
  issue #1 CI does not establish success for the new service workflow.
- Local admin password rules (12 code points, 72 UTF-8 bytes, no NUL), bcrypt
  cost 12, fixed local database identities and test-only rollback are explicit
  implementation/safety choices. They do not claim to be assessment mandates.
- Full AI history preservation is still a submission task. Preserve the separate
  ChatGPT issue #2 planning session and this complete Codex session in root
  `prompts/`, using exact exports/saves, public share links, or complete verbatim
  copies identified by tool. No verified complete Codex export was available;
  no substitute conversation was produced. Personal reflection remains Varun's.
- No production SSL/role/deployment design is supplied. Local commands reject
  remote targets and connection-string query options intentionally.
- Future services still implement event deletion protection/HTTP 409, inventory
  transactions, copying historical prices, monetary bounds and all endpoints.

## Files added and modified

Added:

```text
.env.example
compose.yml
docs/database-design.md
docs/issue-2-verification.md
scripts/verify-database-restart.ps1
server/migrations/.gitkeep
server/migrations/1797030000001_users.sql
server/migrations/1797030000002_events.sql
server/migrations/1797030000003_bookings.sql
server/scripts/persistence-probe.ts
server/scripts/verify-migrations.ts
server/src/admin/credentials.ts
server/src/admin/provision.ts
server/src/cli/create-admin.ts
server/src/cli/database.ts
server/src/db/config.ts
server/src/db/migrate.ts
server/src/db/pool.ts
server/tests/helpers/database.ts
server/tests/integration/admin.test.ts
server/tests/integration/bookings.test.ts
server/tests/integration/connection.test.ts
server/tests/integration/events.test.ts
server/tests/integration/persistence.test.ts
server/tests/integration/setup.ts
server/tests/integration/users.test.ts
server/tests/unit/admin-credentials.test.ts
server/tests/unit/database-cli.test.ts
server/tests/unit/database-config.test.ts
server/tsconfig.tests.json
server/vitest.all.config.mts
server/vitest.integration.config.mts
```

Modified: `.github/workflows/ci.yml`, `README.md`, `docs/requirements.md`,
`server/.env.example`, `server/package.json`, `server/package-lock.json`,
`server/vitest.config.mts`. The author's already-committed
`docs/issue-1-verification.md` additions were preserved through the initial
merge. No frontend files or original health source/test were changed.

## Review and integration

After independent review, push only the feature branch:

```powershell
git switch feature/issue-2-database
git status --short --branch
git log --reverse origin/main..HEAD --oneline
git push -u origin feature/issue-2-database
```

Inspect both remote CI jobs and test artifacts. Do not squash the TDD commits.
If origin/main advances, integrate it on the feature branch and repeat review
and verification before integration. With the reviewed feature branch containing
the current main history, the explicitly approved local integration is:

```powershell
git switch main
git merge --ff-only feature/issue-2-database
git push origin main
```

The feature branch already preserves the initial local/remote main divergence.
These push/integration commands were not executed by Codex. Issue #2 was not
closed.

Verification fixture records were removed and both disposable native PostgreSQL
17 clusters were stopped after verification, leaving the Compose ports free.
