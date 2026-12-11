# Event Ticket Booking System

An Incubyte Software Craftsperson Apprenticeship assessment project using Test-Driven Development. Issue #1 establishes the development environment. The current implementation consists of a minimal React application shell and `GET /api/health`, returning HTTP 200 with `{"status":"ok"}`. Booking, authentication, event management, and database integration are not implemented. See [requirements](docs/requirements.md) for the remaining scope.

## Technology Stack

- Frontend: React 19, TypeScript, Vite 8, Tailwind CSS v4.
- Backend: Express 5 and TypeScript, run locally with tsx.
- Testing: Vitest, Supertest, jsdom, React Testing Library, jest-dom, V8 coverage.
- Quality checks: ESLint, TypeScript compilation, GitHub Actions.
- Planned persistence: PostgreSQL; no database is required for issue #1.

Each package has its own manifest and committed npm lockfile. Some dependencies for later features were installed during scaffolding; their presence does not mean those features are implemented.

## Repository Structure

```text
.github/workflows/ci.yml  Independent frontend and backend CI jobs
.nvmrc                   Node.js major version used by CI
client/
  src/App.tsx            Minimal application shell
  src/App.test.tsx       Shell smoke test
  src/test/setup.ts      jest-dom matchers and DOM cleanup
  .env.example           Public frontend API base URL convention
  vite.config.ts         React, Tailwind, and local API proxy
  vitest.config.ts       Browser-like unit test environment
server/
  src/app.ts             Express application without a listening socket
  src/index.ts           Environment loading and server startup
  tests/health.test.ts   HTTP health endpoint test
  .env.example           Backend port template
  vitest.config.mts      Node test environment and coverage configuration
docs/requirements.md     Assessment checklist
prompts/                 Exact AI exports or public share links (pending)
```

## Prerequisites and Installation

Install Git and [Node.js 24 LTS](https://nodejs.org/en/about/previous-releases), version 24.13.0 or newer within the 24.x release line, with npm 11. Use the latest patched Node 24 release. No global Vite, TypeScript, or Vitest installation is needed. `.nvmrc` selects Node 24 and both manifests declare the supported Node range.

These PowerShell commands run from the repository root unless stated otherwise:

```powershell
git clone https://github.com/CHOUBEY-VARUN/event-ticket-booking-system.git
Set-Location event-ticket-booking-system
npm ci --prefix server
npm ci --prefix client
```

The packages install and run independently. There is no root npm package or workspace install. Use `npm ci` for reproducible installation; commit the corresponding lockfile whenever dependencies change.

## Environment Configuration

Copy templates only if local files do not already exist:

```powershell
if (-not (Test-Path server/.env)) {
    Copy-Item server/.env.example server/.env
}
if (-not (Test-Path client/.env)) {
    Copy-Item client/.env.example client/.env
}
```

`server/.env.example` contains only `PORT=3000`. The backend also defaults to port 3000 without an environment file. `client/.env.example` reserves `VITE_API_BASE_URL=/api` for future API calls. Those calls should use `import.meta.env.VITE_API_BASE_URL ?? '/api'` as the base, without a trailing slash, then append endpoint paths such as `/health`. The current shell makes no API calls and does not yet consume this value.

Vite proxies `/api` to `http://127.0.0.1:3000` during development, keeping browser requests on the frontend origin. If you change the backend port, update the proxy target in `client/vite.config.ts` too. This is a development convenience, not production routing. Restart Vite after changing environment values. `VITE_*` values are public and embedded at build time: never put secrets in them. Database and JWT configuration are deferred.

Actual `.env` files, dependencies, builds, coverage, and test reports are ignored by Git. Both `.env.example` files are tracked.

## Development

Start the backend in one terminal and the frontend in another:

```powershell
# Terminal 1
npm run dev --prefix server
```

```powershell
# Terminal 2
npm run dev --prefix client
```

Open `http://localhost:5173`. Vite fails clearly if that port is occupied. Each application starts without the other; requests through `/api` require the backend. Check the API directly or through the dev proxy:

```powershell
Invoke-RestMethod http://localhost:3000/api/health
Invoke-RestMethod http://localhost:5173/api/health
```

Both return an object with `status` set to `ok`. Stop servers with Ctrl+C.

## Production Builds and Local Preview

```powershell
npm run build --prefix server
npm start --prefix server
```

The backend compiles to `server/dist` and starts with Node. In another terminal:

```powershell
npm run build --prefix client
npm run preview --prefix client
```

The frontend build type-checks the application and configuration, then emits static files in `client/dist`. Preview serves that output locally, normally at `http://localhost:4173`; it is not a production server or deployment setup.

## Tests, Lint, and Reports

```powershell
npm test --prefix server
npm test --prefix client
npm run lint --prefix client
```

For interactive development, use `npm run test:watch --prefix server` or `npm run test:watch --prefix client`. Tests use explicit Vitest imports. Frontend tests run in jsdom with jest-dom matchers and DOM cleanup after every test. Vitest isolates test files, and both configurations clear and restore mocks.

Generate coverage or the complete CI test reports:

```powershell
npm run test:coverage --prefix server
npm run test:coverage --prefix client
npm run test:ci --prefix server
npm run test:ci --prefix client
```

Each package's `coverage/` contains `index.html`, `lcov.info`, and `coverage-summary.json`. `test:ci` also writes `test-results/junit.xml` and exits nonzero when tests fail. Reports are generated from the current run and are not committed. Open the HTML reports with:

```powershell
Start-Process server/coverage/index.html
Start-Process client/coverage/index.html
```

Coverage includes application source even when it is not imported by a test. It excludes tests, test setup, and the thin startup entry points (`client/src/main.tsx`, `server/src/index.ts`), which are checked by starting the applications. No coverage threshold is imposed on this initial shell. Coverage of this small surface does not imply that future assessment features are implemented or tested.

See the [issue #1 verification record](docs/issue-1-verification.md) for observed local results, the shell RED/GREEN evidence, and outstanding manual actions.

## GitHub Actions and TDD Evidence

[CI](.github/workflows/ci.yml) runs on pushes and pull requests with independent frontend and backend jobs. Each uses Node 24, `npm ci`, and an npm download cache keyed by its own lockfile. Backend checks run tests with coverage and compile TypeScript. Frontend checks run tests with coverage, ESLint, and the production build. Actions are pinned to commit hashes. No PostgreSQL service or deployment is configured.

JUnit and coverage artifacts are retained for 30 days, including failing test runs. Failing commands fail their jobs; failures are not suppressed. Previous runs are not cancelled when a new commit is pushed.

Preserve genuine RED and GREEN commits. To obtain a separate remote CI run for each phase in future work, push RED, allow its run to finish, then push GREEN. Pushing several commits together normally runs CI only for the tip of that push. Local RED/GREEN observations and Git history are evidence separate from GitHub Actions. 
Remote CI execution has been verified successfully for both
frontend and backend jobs.

[Successful CI run](https://github.com/CHOUBEY-VARUN/event-ticket-booking-system/actions/runs/48786575106)

## My AI Usage

### Tools Used and Contributions

- **ChatGPT:** guided initial frontend/backend package setup, dependency placement correction, backend TypeScript and startup configuration, the health endpoint RED/GREEN cycle, and the start of Tailwind Vite integration.
- **Codex:** inspected the repository and issue #1; completed the minimal Tailwind shell, frontend test infrastructure and shell RED/GREEN cycle; configured reports, CI, environment conventions, and setup documentation; ran local verification and audited existing attribution.

### Attribution Practices

Every AI-assisted commit must identify its contributing tools. Codex commits use `Co-authored-by: Codex <AI@users.noreply.github.com>`, with two empty lines before the trailer block. Commits incorporating material ChatGPT contributions also retain `Co-authored-by: ChatGPT <AI@users.noreply.github.com>`. Existing ChatGPT-attributed RED/GREEN history has not been rewritten.

The earlier scaffolding commit `59f67af` has no AI trailer despite the reported ChatGPT assistance. Initial documentation commit `94dd9c8`, README change `e0d7ee9`, and merge `cceb5ef` also have no AI trailer; whether those commits were AI-assisted needs the author's review. Existing ChatGPT trailers have one empty line before the trailer rather than the two requested for this work. No historical commits have been amended or rebased to resolve these concerns.

### Reflection on AI Usage

To be written by Varun after development. This personal reflection has not been authored by AI.

### AI Conversation History

Complete assessment conversation preservation is **pending**. `prompts/` currently contains a placeholder, not preserved conversations. The available Codex chat reader can truncate content and cannot provide a verified complete export of this session. No substitute transcript has been generated.

Before submission, preserve every ChatGPT and Codex assessment session in root `prompts/` as the tool's exact export/save or a public share link. If a tool cannot export or save history, preserve a complete verbatim copy of the conversation and identify the tool. Do not summarize, edit, or convert histories. Only credentials, personal information, and local file paths may be redacted. Capture this Codex session after the final response so the complete conversation is included. Review older sessions and attribution concerns before marking AI transparency requirements complete.
