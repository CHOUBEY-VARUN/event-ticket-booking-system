# FrontRow publication and deployment runbook

This runbook contains user-controlled external steps. The local release branch has not been pushed or deployed.

## Publish the verified history

From the release checkout, verify `git status --short` is empty and `git rev-parse HEAD` matches the handoff. Publish a new branch first so the existing remote history remains available for comparison.

```powershell
git remote add github https://github.com/CHOUBEY-VARUN/event-ticket-booking-system.git
git push github HEAD:refs/heads/release/frontrow-final
```

Open the GitHub Actions run for `release/frontrow-final` and wait for the repository's checks. Record the run URL and result in the assessment evidence. Do not force-push `main`, delete historical branches, or change the default branch without reviewing branch protections and obtaining the required assessment approval. If a corrected history must become the default, the safer publication path is to keep `main` intact, publish this branch, and change the default branch through GitHub's protected settings after reviewing the consequence for existing links.

## Neon and Render

Create separate production database and migration roles in Neon. Keep the direct connection strings private. Each production URL must include `sslmode=verify-full`. Set these Render secrets:

- `DATABASE_URL` for the runtime role
- `JWT_SECRET` generated privately with `node -e "console.log(require('node:crypto').randomBytes(48).toString('base64'))"`
- `CORS_ORIGIN` set to the exact Vercel origin
- `NODE_ENV=production`

Configure Render from `render.yaml` with root directory `server`, build command `npm ci --include=dev && npm run build`, start command `npm start`, and health check `/api/health`. From a trusted terminal with the migration URL set, run:

```powershell
$env:MIGRATION_DATABASE_URL = '<private Neon migration URL ending in ?sslmode=verify-full>'
npm ci --prefix server
npm run db:migrate:prod --prefix server
npm run admin:create:prod --prefix server
```

The administrator command requires an interactive terminal and does not accept credentials through arguments or redirected input. Verify `https://<actual-render-host>/api/health` returns JSON before configuring the frontend.

## Vercel

Create a Vercel project with root directory `client`, framework `Vite`, install command `npm ci`, build command `npm run build`, and output directory `dist`. Set the public variable `VITE_API_BASE_URL` to the actual Render API origin followed by `/api`. Do not set `DATABASE_URL`, `MIGRATION_DATABASE_URL` or `JWT_SECRET` in Vercel. `client/vercel.json` supplies the SPA fallback for `/login`, `/bookings`, `/admin/events` and `/events/:id`.

Deploy the frontend and backend from the same release commit. Verify `/api/health` through the configured API origin, direct-refresh an upcoming `/events/:id` route, register and log in a customer, book with the accepted quote, exercise a stale-price conflict and explicit reconfirmation, cancel once, and complete an administrator event workflow. Record both real deployment URLs, the GitHub Actions run, and the smoke-test results.
