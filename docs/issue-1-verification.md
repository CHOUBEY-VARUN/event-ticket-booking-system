# Issue #1 verification — 2026-12-11

Commit references in this historical record use the corrected local hashes. The original executions and any linked remote CI ran before the rewrite. [Original-to-corrected map](attribution-commit-map.csv)

The development environment is locally green. Issue #1 should remain open until
the author reviews the changes, preserves the complete AI histories, resolves
historical attribution concerns, and verifies CI after an approved push.
No remote changes, history rewrites, database implementation, or deployment
were performed.

## Local results

Verified on Windows with Node v24.13.0 and npm 11.8.0. CI targets the Node 24
release line on Ubuntu; that remote platform has not yet been exercised.

| Check | Observed result |
| --- | --- |
| Independent `npm ci` in `client` and `server` | Both succeeded against the final lockfiles; npm reported zero vulnerabilities |
| Backend `npm run test:ci` | 1 test passed, 0 failures/errors; JUnit and coverage generated |
| Frontend `npm run test:ci` | 1 test passed, 0 failures/errors; JUnit and coverage generated |
| Backend `npm run build` | TypeScript compilation passed |
| Frontend `npm run lint` | Passed |
| Frontend `npm run build` | TypeScript and Vite production build passed |
| Backend `npm start` | Started; port 3000 health endpoint returned HTTP 200 and `{"status":"ok"}` |
| Backend `npm run dev` | Started with `PORT=3001`; health endpoint returned HTTP 200 and `{"status":"ok"}` |
| Frontend `npm run dev` | Started on port 5173; correct title and primary heading rendered |
| Development `/api/health` proxy | Returned HTTP 200 and `{"status":"ok"}` through port 5173 |
| Frontend `npm run preview -- --port 4173 --strictPort` | Started; built shell rendered after both backend processes were stopped |
| Tailwind in a real browser | Heading 30px/700; page padding 32px; expected slate colors and viewport minimum height |
| Browser console | No warnings or errors observed in development or production preview |
| Workflow validation | `actionlint` 1.7.12 passed; pinned action tags resolved against their official repositories |
| Git exclusions | Actual env files, dependencies, builds, coverage, and JUnit reports ignored; both templates tracked |
| Sensitive configuration | No actual env/key files tracked; no private-key or common credential-token patterns found in tracked text |
| Diff hygiene | `git diff --check` passed |

Both suites reported 100% statements, lines, and functions. There are no
branches in the measured source (the reporter displays 100% for 0/0 branches).
Backend coverage measures `src/app.ts`: 3 statements/lines and 1 function.
Frontend coverage measures `src/App.tsx`: 1 statement/line and 1 function.
Startup entry points, tests, and test setup are excluded. These figures say
nothing about the unimplemented assessment features.

Generated reports are under each package's `coverage/` and `test-results/`.
Verified files include `coverage/index.html`, `coverage/lcov.info`,
`coverage/coverage-summary.json`, and `test-results/junit.xml`. They are local
generated evidence, not a substitute for remote Actions results.

## TDD evidence and commits

- Existing health RED `48879b6` and GREEN `3302d35` commits were inspected and
  preserved. Their original executions were reported by Varun; Codex did not
  claim to have observed those historical runs.
- `d475acd` — `test: specify application shell with Vitest (RED)`.
  Before changing `App.tsx`, `npm test` failed because no accessible level-one
  heading named “Event Ticket Booking System” existed. The rendered heading
  was “Get started”. This was an assertion failure, not a setup failure.
- `50000fb` — `feat: establish minimal Tailwind application shell (GREEN)`.
  The same test passed after implementing the shell. Lint and build passed.
  This commit preserves the pre-existing Tailwind Vite edit and credits both
  ChatGPT and Codex.
- `3213aa1` — `ci: verify frontend and backend independently`.
  Adds CI, backend reporting, and the backend Node engine declaration.
- A subsequent documentation commit records setup, requirements, AI usage,
  and these results; inspect `git log` for its hash.

All new commits include Codex co-authorship with two empty lines before the
trailer block. No old commits were squashed or rewritten. This shell RED/GREEN
cycle was observed locally; the CI workflow was added afterward. Future
separate RED and GREEN pushes can create separate remote evidence. Pushing all
commits together does not create a separate Actions run for every commit.

## Engineering decisions

- Keep independent npm packages instead of introducing workspace tooling.
- Use the installed test stack; the only added test dependency is the matching
  frontend V8 coverage provider. Explicit cleanup avoids relying on global
  test hooks. Strict frontend TypeScript checks are enabled.
- Keep the Vitest frontend configuration separate from Vite's development
  tooling. Use an `.mts` backend test config to express ESM without changing
  the existing CommonJS application.
- Keep `/api` as a documented, same-origin convention and use Vite's local
  proxy. The environment value is reserved for future calls, not unused
  application infrastructure pretending to implement an API client.
- Pin CI actions to commit hashes, cache by each lockfile, retain failing test
  artifacts, and allow job failures to remain visible. No database service is
  needed for the current tests.
- Remove scaffold content and keep the shell limited to a heading. No later
  issue's features or personal reflection were implemented.

## Issue acceptance criteria

Verified against [GitHub issue #1](https://github.com/CHOUBEY-VARUN/event-ticket-booking-system/issues/1), including its task list; it had no comments.

- [x] Frontend and backend can be started independently.
- [x] Dependency manifests and lockfiles are committed.
- [x] Sensitive configuration is excluded from version control.
- [x] Development and testing commands are available.
- [x] Repository structure is documented.

The issue's repository, scaffolding, Tailwind, TypeScript/testing, environment,
documentation, and local-startup tasks are implemented. Its AI preservation
task remains incomplete until the following manual work is done.

## Outstanding manual work

1. Preserve every assessment ChatGPT and Codex session in root `prompts/`,
   including this session after the final response. Use exact exports/saves,
   public share links, or complete verbatim conversations identified by tool.
   Do not summarize or convert histories. Only credentials, personal
   information, and local paths may be redacted. No complete export was
   available to Codex; no substitute transcript was created.
2. Review missing attribution in `f235be3` (scaffolding reported as
   ChatGPT-assisted). Also determine whether `94dd9c8`, `1664dc8`, or `fde3151`
   involved AI assistance. A missing trailer alone does not establish AI use.
   Older ChatGPT trailers have one blank line rather than two. Any historical
   rewrite requires separate explicit approval; none was performed.
3. Review the changes and update the README/checklist when the history and
   attribution work is actually complete. Write the personal AI reflection
   yourself before assessment submission.
4. Push only after approval, then inspect both CI jobs and download the test
   artifacts. The local Ubuntu-equivalent commands passed on Windows, but
   remote execution remains pending.

## Changed files

Created:

```text
.github/workflows/ci.yml
.nvmrc
client/.env.example
client/src/App.test.tsx
client/src/test/setup.ts
client/vitest.config.ts
server/vitest.config.mts
docs/issue-1-verification.md
```

Modified:

```text
.gitignore
README.md
client/eslint.config.js
client/index.html
client/package.json
client/package-lock.json
client/src/App.tsx
client/src/index.css
client/tsconfig.app.json
client/tsconfig.node.json
client/vite.config.ts
server/package.json
server/package-lock.json
docs/requirements.md
```

Deleted (redundant scaffold documentation, styles, and assets):

```text
client/README.md
client/src/App.css
client/src/assets/hero.png
client/src/assets/react.svg
client/src/assets/vite.svg
client/public/favicon.svg
client/public/icons.svg
```

The original backend source, health test, TypeScript configuration, environment
template, and existing conversation placeholder were retained.

## Final Verification

- Independent code review completed by the author.
- Changes pushed successfully to main.
- Backend and frontend GitHub Actions jobs passed.
- Test evidence artifacts uploaded successfully.
- Historical attribution concerns reviewed with the author.
- ChatGPT conversation link preserved in prompts/ChatGPT/.

CI evidence:
https://github.com/CHOUBEY-VARUN/event-ticket-booking-system/actions/runs/48786575106

Remaining submission-level tasks:
- Verify complete AI conversation preservation.
- Complete the author's personal AI usage reflection.
- Perform final assessment compliance verification under issue #9.