# Issue #3 verification — 2026-12-12

Commit references in this historical record use the corrected local hashes. The original executions and any linked remote CI ran before the rewrite. [Original-to-corrected map](attribution-commit-map.csv)

## Baseline and scope

Fetched origin and verified clean main and origin/main at f3c2b61, containing
integrated Issue #2. Created feature/issue-3-authentication from that commit.
GitHub Issue #3 was read and matches the supplied implementation plan. The
repository requirements were available; no separate original assessment file
was found. No reset, rebase, push, merge or issue closure was performed.

Implemented registration/login, JWT signing/verification, reusable bearer and
administrator middleware, safe errors, shared credential policy and configured
startup. No schema, package/lockfile, frontend or deployment changes.

## Observed TDD sequence

| Increment | RED | Observation | GREEN |
| --- | --- | --- | --- |
| Registration | 0b1cd20 | 16 assertions fail with missing-route 404 on reachable PostgreSQL | ebad236: 123 total tests pass |
| JWT | 2bcf2ec | 6 fail for unimplemented signing/secret checks; 4 rejection tests already pass | ae98413: 133 pass |
| Login | 2b5df8b | 3 fail with 404 after real USER/ADMIN fixtures succeed | 075e474: 136 pass |
| Authentication | 8908e0c | 6 fail against explicit 501 middleware contract | fde4abc: 142 pass |
| Administrator authorization | 5978c0b | 3 fail against explicit 501 contract | c3e57bc: 145 pass |
| HTTP security boundaries | f21580d | 4 fail: parser/size errors map to 500 and missing secret accepted; 8 already pass | fc8e945: 157 pass |

Final login edge-case cycle: c6fa81b introduced a test showing short incorrect
passwords returned 400; 03acc1c makes them return uniform 401 for existing and
unknown accounts. Final regression count is 158.

Refactor eb9a662 shares credential policy with administrator provisioning and
separates routing; all 157 tests and type checks remained green. JWT was done
before login because login depends on real signing. Infrastructure/startup
wiring was checked directly, without claiming a fabricated RED cycle.

## Actual execution

Used the guarded event_booking_test database as event_test on a disposable
native PostgreSQL 17.12 cluster, loopback port 55434. Development data was not
used. Transaction fixtures roll back; the concurrent-registration test commits
one UUID-tagged email and removes only its own record in finally. No schema
reset was needed. Docker execution and remote CI were not performed.

Commands executed from server (connection environment supplied privately):

```powershell
npm run test:integration -- tests/integration/registration.test.ts
npm run test:unit -- tests/unit/tokens.test.ts
npm run test:integration -- tests/integration/login.test.ts
npm run test:unit -- tests/unit/auth-middleware.test.ts
npm run test:unit -- tests/unit/admin-authorization.test.ts
npm run test:integration -- tests/integration/auth-security.test.ts
npm test
npm run test:ci
npm run test:unit
npm run test:integration
npm run typecheck
npm run build
```

Focused tests were observed in RED; the full regression suite ran after each
GREEN and meaningful refactor. Final backend: 158 tests across 16 files;
unit/health subset 37; integration subset 121. Type-check and production build
passed. Coverage: statements 99.35% (154/155), branches 94.30% (116/123),
functions 91.89% (34/37), lines 99.23% (129/130). Existing exclusions for startup
and CLI wrappers remain; no test/coverage exclusions were added.

A temporary Node child-process probe ran the compiled server with a random
test-only JWT secret and DATABASE_URL pointing exclusively to TEST_DATABASE_URL.
GET /api/health returned 200 and the real login route returned the expected 401
for an unknown fixture account. Missing JWT_SECRET caused safe exit 1. The
child server was terminated. This verifies entry-point wiring in addition to
factory-based Supertest tests; it does not claim deployment verification.

Frontend commands: npm run test:ci, npm run lint, npm run build.
All passed: one frontend test, measured-shell coverage 100%, lint and production build. Final diff whitespace check passed; manifests, lockfiles, migrations and frontend files are unchanged. Temporary database credentials were checked against tracked files and were not found. No actual environment files or generated reports were staged.

## Independent reproduction

From the repository root after configuring the existing Compose database
environment and generating JWT_SECRET as described in authentication.md:

```powershell
git switch feature/issue-3-authentication
npm ci --prefix server
npm ci --prefix client
docker compose up -d --wait db db-test
npm run db:ready:test --prefix server
npm run db:migrate:test --prefix server
npm run test:ci --prefix server
npm run test:unit --prefix server
npm run test:integration --prefix server
npm run typecheck --prefix server
npm run build --prefix server
npm run test:ci --prefix client
npm run lint --prefix client
npm run build --prefix client
git diff --check main..HEAD
git status --short --branch
```

The CI workflow already executes the required backend tests/build and frontend
checks. Dedicated JWT fixture secrets are injected explicitly in tests; no CI
production secret or workflow change is necessary. Remote CI is pending push.

## Submission limitations

Preserve the complete planning, implementation and review sessions in root
prompts/ as exact exports/saves, share links or tool-identified complete copies.
No verified complete export was available here and none was fabricated.
Personal reflection remains for Varun. All new commits carry both requested
AI trailers, separated from the body by two blank lines.

Known security limitations and API contracts are in authentication.md. No
original assessment conflicts were identified in available source material.
Independent review and successful remote CI are still required before acceptance.

The temporary PostgreSQL test cluster was stopped after verification.

## Review remediation — 2026-12-12

Continued from clean feature/issue-3-authentication at d810c42 without rewriting
history. Addressed both P2 findings in separate observed regression cycles:

| Finding | RED | Observed failure | GREEN |
| --- | --- | --- | --- |
| Email controls | 3c2ecbd | Ten registration/login cases fail: NUL returns 500; other controls are persisted or reach login lookup | eeace59: all 42 relevant integration tests and type checks pass |
| Unsupported charset/encoding | 443bca1 | Both real parser requests return 500 instead of 415 | ed4e213: all 171 backend tests, type checks and build pass |

Email regressions cover NUL, C0, DEL, C1 and a leading tab. Spies call through
to the actual test client and bcrypt and assert no SQL/hash calls on invalid
input; they are restored before fixture rollback. Raw email is validated so
normalization cannot conceal controls. Existing ordinary email normalization
and administrator provisioning tests remain green.

Parser classification is confined to its callback. Unsupported charset and
content encoding return 415 with `Unsupported request encoding`. Malformed JSON,
oversized bodies, aborted requests and invalid body sizes map to sanitized 400.
Other errors retain safe 500 responses; arbitrary status properties are never
trusted. A fault-injection test verifies that a database error carrying parser-like
type/status properties still returns 500. No schema/dependency changes were made.

Actual remediation commands included the focused regression files, the four
email/admin/login/registration integration files, and final:

```powershell
npm run test:ci --prefix server
npm run typecheck --prefix server
npm run build --prefix server
npm ci --prefix client
npm run test:ci --prefix client
npm run lint --prefix client
npm run build --prefix client
git diff --check
```

Final backend result: **171 tests passed across 18 files** against guarded native
PostgreSQL 17.12 test database on port 55434. Coverage: statements 99.37% (159/160),
branches 94.85% (129/136), functions 92.30% (36/39), lines 99.27% (136/137).
Type-check and production compilation passed. Existing coverage exclusions were
unchanged. Test database was stopped afterward; development data was untouched.

The frontend EPERM lock was identified through Windows process/module inspection:
PID 16568 was this repository's Vite server and had loaded the Lightning CSS
native binary. Only that related frontend process was stopped. The backend
watcher and unrelated processes were left running. `npm ci` then succeeded
(305 packages added, zero reported vulnerabilities), followed by one passing
frontend test, 100% measured-shell coverage, lint and production build. Vite was
restarted after verification. No frontend tracked files or lockfiles changed.

Remote CI and full AI conversation preservation remain pending. No push, merge,
issue closure, fabricated export or personal reflection was performed.
