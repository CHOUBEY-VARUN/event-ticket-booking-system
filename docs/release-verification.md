# FrontRow release verification

This record describes the local release candidate assembled on 13 December 2026. It distinguishes local evidence from hosted deployment evidence.

## Candidate

- Checkout: `C:/Users/Varun/OneDrive/Documents/ChatGPT/event-ticket-release-final4`
- Branch: `release/frontrow-final`
- Candidate: tip of `release/frontrow-final` at the time of verification. The final hash is reported in the release handoff.
- Corrected-history baseline: `a72838caf1949b287d389962a9294bc363471d47`
- Original application baseline: `03ab39cab05b9755101fc55630a1ef53dc0977b8`
- Application candidate: `052a7156a6922b3c849ebd98acf648591ac090c`

The corrected baseline is an ancestor of the candidate. The superseded original UI baseline is absent from the candidate ancestry. The 14 application commits remain separate in chronological RED/GREEN order. [The replay mapping](release-commit-map.csv) records each original and integrated hash.

## Attribution

The corrected baseline was rebuilt from the preserved 144-commit audit with the user-confirmed classifications. A fresh audit reports 129 commits with both Codex and ChatGPT, 8 with ChatGPT only, 5 with Codex only, and 2 with neither. Trees, authors, committer metadata and parent order were preserved for historical commits. The first four FrontRow UI commits carry contiguous Codex and ChatGPT trailers with exactly two empty lines before the block. The private original and corrected bundles remain outside the release checkout.

## Deployment configuration

The backend accepts production `DATABASE_URL` and `MIGRATION_DATABASE_URL` only with `sslmode=verify-full`. `NODE_ENV=production` selects that path. The runtime strips the URL parameter before constructing a `pg` pool and sets `ssl.rejectUnauthorized=true`. Local `dev` and `test` URL guards remain strict and continue to reject query options. Production migrations are forward-only and run with `npm run db:migrate:prod --prefix server` after setting `MIGRATION_DATABASE_URL`. Production administrator provisioning is interactive and uses `npm run admin:create:prod --prefix server`. Render configuration is in [render.yaml](../render.yaml). Vercel's [client/vercel.json](../client/vercel.json) provides SPA fallback. Set Vercel `VITE_API_BASE_URL` to the deployed Render API origin and Render `CORS_ORIGIN` to the Vercel origin. No database or JWT secret belongs in frontend variables.

## Hosted deployment evidence

The following deployment outcomes are user-reported manual deployment results. The corrected release was pushed, Neon PostgreSQL 17 was created in Singapore, all three migrations were applied, the production administrator was provisioned, Render built and started the backend on port 10000, Vercel deployed the frontend, registration succeeded after correcting the CORS origin, and fictional demonstration events were populated. The user reports that the deployed application looks and works well.

Deployment issues and resolutions were recorded as follows. A missing process-scoped migration variable was supplied before migration. Neon's additional `channel_binding` parameter was removed because the strict production URL validator accepts `sslmode=verify-full` without unsupported query parameters. Administrator provisioning was completed through the interactive prompt after credential-entry confusion. Render's environment configuration was corrected after an initial runtime failure. The Vercel-generated domain replaced the provisional CORS origin, and registration succeeded after updating the allowed origin. No independent root cause is claimed for the generic Render startup failure.

Independently verified repository evidence shows the default branch points to `release/frontrow-final`, GitHub's remote branch currently points to application commit `66f3a2d6591c81d94a8b89b358968cf30140ea4b`, and the associated Actions run completed successfully. The local documentation audit commits are intentionally ahead of that deployed application commit and have not been pushed.

## Independent local verification

`npm ci` completed in both `client` and `server` with zero reported vulnerabilities. Frontend lint, TypeScript build and production build passed. Backend test TypeScript and production build passed. Three consecutive default-worker frontend suites passed 107/107 in 16 files, followed by the two-worker suite at 107/107. Frontend coverage was 96.62% statements, 91.97% branches, 97.79% functions and 98.22% lines. The guarded PostgreSQL backend suite passed 256 tests in 31 files, including four narrowly scoped production TLS validation cases. Backend coverage was 94.78% statements, 92.05% branches, 94.38% functions and 97.46% lines. The earlier 99.32% line result belongs to the application-only candidate. The decrease is attributable to the new production URL, pool, migration, provisioning and CORS branches. The added tests cover the meaningful URL validation paths without chasing an arbitrary percentage.

The default-worker instability was resolved in test code only. The two ownership tests now use synchronous DOM events for clicks whose timing is not under test, while controlled promise resolution remains inside explicit `act` blocks. All three default-worker runs and the two-worker run passed without retries or timeout changes. Mutation ownership, failed-operation retry and duplicate-cancellation assertions remain intact.

`git diff --check` passed after the release configuration changes. The rebuilt local production server started with the documented local `.env`, and `GET /api/health` returned `{"status":"ok"}`. The production Vite preview returned HTTP 200 and FrontRow HTML for direct `/events/:id` navigation. Earlier local Chromium verification against the approved application candidate covered registration, login, direct event refresh, stale-price reconfirmation, booking, cancellation, administrator workflows, FrontRow branding and the decorative barcode. Hosted deployment outcomes above are user-reported. Physical-device, cross-browser and screen-reader verification are not claimed.

## Security audit

The release tree contains no tracked environment files, private keys, database credentials, JWT values, API keys or deployment tokens. `.gitignore` continues to ignore `.env`, build output, coverage and test artifacts. The production CLI rejects missing or malformed TLS URLs, does not print credentials, and requires interactive administrator input. The source tree retains historical conversation and verification records without inventing missing links or personal reflection.

## Remaining manual steps

The user must publish the branch through the chosen GitHub strategy, run remote CI, create Neon resources and roles, set Render and Vercel secrets, run production migration and administrator provisioning, deploy both matching artifacts, and record the real URLs and smoke-test results. The assessment reflection and any missing exact conversation exports remain the user's responsibility. Live deployment remains optional under the assessment requirements.
