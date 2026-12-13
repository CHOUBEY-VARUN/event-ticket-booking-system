# Optional deployment plan

The integrated local candidate adds production-safe configuration. Use `render.yaml` for the backend service and `client/vercel.json` for SPA fallback. The exact candidate, checks and known limitations are in [release verification](release-verification.md).

## Supported production commands

From the repository root, set `MIGRATION_DATABASE_URL` to a direct Neon PostgreSQL URL with `sslmode=verify-full`, then run `npm run db:migrate:prod --prefix server`. Provision the administrator from a trusted interactive terminal with `npm run admin:create:prod --prefix server`. The runtime uses `DATABASE_URL` with the same TLS requirement and `JWT_SECRET`. Render supplies `PORT`. Set `CORS_ORIGIN` to the exact Vercel origin when the frontend uses an absolute Render API URL.

This plan is for a separate deployment branch after authorization. The current release builds successfully. Hosted database compatibility needs a small connection and provisioning change before deployment.

## Prepare the deployment branch

- For the production runtime, accept a PostgreSQL URL with the explicitly validated TLS option `sslmode=verify-full` and preserve it when constructing the pool. Use a direct Neon endpoint for the initial deployment. The current URL validator rejects query options, including Neon's TLS parameter. Keep strict localhost/role/database guards for local commands and integration tests. Verify hostname and certificate checks against a disposable Neon branch first. [Neon connection guide](https://neon.com/docs/connect/connect-from-any-app) · [node-postgres TLS](https://node-postgres.com/features/ssl)
- Add a dedicated forward-only `db:migrate:prod` command using `node-pg-migrate`, the existing SQL directory, transaction ordering and `pgmigrations` table. Read a protected direct `MIGRATION_DATABASE_URL` and verify the intended database and role. Retain the current rollback guard. The production runtime role needs ordinary read/write access, while the migration role needs schema DDL permissions.
- Add a dedicated interactive `admin:create:prod` command using the existing hidden input and provisioning service, with production database identity verification and duplicate-account protection. Run it once from a trusted local terminal with the approved production connection configuration. Keep administrator passwords out of process arguments, environment variables and logs.
- Bind Express explicitly to `0.0.0.0` and the supplied `PORT`. The current listener already honors `PORT` and leaves the host implicit. The current health endpoint checks HTTP liveness. A separate readiness endpoint can check connectivity if required. [Render web services](https://render.com/docs/web-services)
- Use Vercel's same-origin /api proxy so browser requests need no cross-origin CORS response. Express currently installs no CORS middleware. A direct browser-to-Render configuration would instead require an explicit Vercel-origin allowlist, including authorization header preflight.

## Neon and Render

1. Create a PostgreSQL 17 Neon database and direct TLS connection URLs for the migration and runtime roles. Grant the runtime role the required schema and table access, including default grants for newly migrated tables. Store the URLs as secrets.
2. Create a Render Node web service from the production branch. Set the root to `server`, Node to a patched 24.x release satisfying the package engines, build command to `npm ci --include=dev && npm run build`, and start command to `npm start`. Set health check to `/api/health` and let Render provide `PORT`.
3. Configure Render secrets `DATABASE_URL`, `MIGRATION_DATABASE_URL` where the migration command executes, and a unique `JWT_SECRET` generated with `node -e "console.log(require('node:crypto').randomBytes(48).toString('base64'))"` in a private terminal. Keep production and test connection configuration separate. Run `npm run db:migrate:prod` before first start using Render pre-deploy if the plan supports it, or from an authorized workstation using `npm ci --prefix server` followed by `npm run db:migrate:prod --prefix server`. Run the approved administrator command after migration. [Render deploys](https://render.com/docs/deploys)
4. Check `https://<render-service>.onrender.com/api/health`. A successful health response verifies liveness. Verify login and event discovery separately to exercise Neon-backed routes.

## Vercel

Set project root to `client`, framework to Vite, Node to 24.x, install command to `npm ci`, build command to `npm run build`, and output directory to `dist`. Set `VITE_API_BASE_URL=/api`. Add `client/vercel.json` on the deployment branch with the real Render hostname. Keep API forwarding before the React Router SPA fallback.

```json
{
  "rewrites": [
    { "source": "/api/:path*", "destination": "https://<render-service>.onrender.com/api/:path*" },
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

Test direct URLs to `/login`, `/bookings`, `/admin/events` and `/events/:id` with a real upcoming fixture, and confirm `/api/health` returns JSON through the proxy. Deploy matching frontend and backend artifacts from the integrated FrontRow revision because booking requires `quotedUnitPricePaise`. Run registration, protected login, an administrator workflow and a stale-price reconfirmation with synthetic accounts. Verify authenticated API responses are served without shared caching and keep secrets out of all `VITE_*` variables. [Vercel Vite guide](https://vercel.com/docs/frameworks/frontend/vite) · [Vercel rewrites](https://vercel.com/docs/routing/rewrites)
