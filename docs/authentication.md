# Authentication — Issue #3

## Architecture

The Express application factory accepts an existing pg Pool or PoolClient and
an explicit JWT secret. Tests inject transaction-bound clients or an isolated
test pool. The default app export contains the health endpoint and requires no
database or secret. The server entry point validates environment configuration,
owns its pool and closes it on SIGINT/SIGTERM. Startup does not run migrations.

Routing, runtime input validation, business logic, parameterized user queries,
token handling and middleware are separate modules under `server/src/auth/`.
Administrator provisioning shares the credential policy without changing its
CLI contract. No schema or dependency changes were required.

## API contracts

Send JSON with `Content-Type: application/json`. Request bodies are limited to
16 KiB. Both endpoints accept `{ "email": "name@example.com", "password": "..." }`.

| Endpoint | Success |
| --- | --- |
| POST /api/auth/register | 201 with `{ "id": "uuid", "email": "name@example.com", "role": "USER" }` |
| POST /api/auth/login | 200 with `{ "token": "signed-jwt", "user": { "id": "uuid", "email": "name@example.com", "role": "USER" } }` |

Administrator login returns ADMIN in the safe user object and token.
Neither response contains password hashes or passwords. Tokens contain only
subject, role, issued-at and expiration claims.

Email is trimmed and lowercased using the existing basic administrator email
validation convention. This checks syntax, not ownership or deliverability.
Raw email input rejects C0 controls, DEL and C1 controls before trimming,
hashing or database queries, including leading/trailing tabs. Ordinary spaces
around an otherwise valid email are still trimmed. The administrator CLI uses
the same policy.
Passwords require at least 12 Unicode code points, at most 72 UTF-8 bytes and
no NUL characters. Passwords are never trimmed, normalized or truncated.
Login accepts nonempty passwords up to 72 UTF-8 bytes without NUL, including short incorrect passwords; malformed credentials return 400.
Well-formed but incorrect credentials return the uniform 401 response below.
Any supplied `role` property is rejected, even USER or null. Other unused
properties have no persistence effect. Public registration explicitly inserts
USER. Existing unique-email constraints arbitrate concurrent requests; one wins
and the others receive 409. No preliminary account lookup is used for registration.

## Errors

All authentication errors have the shape `{ "error": "message" }`.

| Status | Message / condition |
| --- | --- |
| 400 | `Invalid credentials input`: types, missing fields, email/password policy or role injection |
| 400 | `Invalid request body`: malformed JSON or body above 16 KiB |
| 415 | `Unsupported request encoding`: unsupported JSON charset or Content-Encoding |
| 409 | `Account already exists`: normalized duplicate registration |
| 401 | `Invalid email or password`: unknown account or incorrect password |
| 401 | `Authentication required`: absent or invalid bearer token/identity |
| 403 | `Administrator access required`: authenticated USER accessing administrator operation |
| 500 | `Internal server error`: unexpected failures |

Unexpected error objects, SQL values, stack traces, tokens and credentials are
not returned or logged by authentication handlers. Unknown accounts undergo a
bcrypt comparison against a public cost-12 dummy hash. This reduces a large
timing discrepancy; it is not a guarantee of constant-time HTTP responses.

Parser errors are classified inside the JSON parser callback only. Recognized
aborted requests and invalid request sizes also map to sanitized 400 responses
(an aborted connection may no longer receive a response). Stream-state/programming
errors remain 500. No arbitrary error status is trusted; parser-like properties
on application/database errors do not receive client-error classification.
The parser has no custom verify hook and this app does not use a URL-encoded parser.

## Password and token security

Passwords use bcrypt cost 12. The shared byte limit avoids bcrypt's silent
truncation boundary. The database stores only the resulting hash.

JWTs use HS256, with an explicit verification algorithm allowlist and a
one-hour lifetime. The UUID user id is `sub`; role is USER or ADMIN. Signature,
expiration, subject syntax and role are validated at runtime. No insecure
secret default exists. The configured string must contain at least 32 UTF-8
bytes; length validation cannot establish entropy.

Generate a secret using a cryptographically secure RNG:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"
```

Paste the result into ignored `server/.env` as `JWT_SECRET=...`. The base64
text is used directly as the signing key; it encodes 32 random bytes. Never
commit it, reuse test fixture secrets, or put it in frontend VITE variables.
Server startup now requires both DATABASE_URL and JWT_SECRET. Health/unit test
imports still require neither. Tests inject dedicated public fixture secrets,
so CI needs no production secret or additional JWT environment variable.

`authenticate(tokens)` accepts `Authorization: Bearer <token>` and attaches
`req.identity` with typed id/role. `requireAdministrator` requires that identity
and ADMIN role. Apply authentication before authorization. Tests mount protected
routes on test-only Express instances; production has no dummy protected route.

The existing `npm run admin:create --prefix server` command remains the only
administrator-creation flow. Run development migrations first; enter credentials
at its hidden terminal prompt. Never grant ADMIN through public registration.

## Limitations and deferred work

- Tokens are stateless: role changes, account deletion and password changes do
  not revoke previously issued tokens. They remain usable until expiration;
  rotating the secret invalidates all tokens. No refresh or revocation system.
- No rate limiting, lockout, email verification, password reset, MFA or audit
  logging is implemented in this issue. These are explicit limitations, not
  claims of production deployment readiness.
- Registration's required 409 exposes account existence. Login uses uniform
  errors and comparable bcrypt work but does not eliminate all timing signals.
- TLS, deployment secret storage, frontend token storage and browser-specific
  protections are outside this backend-only issue. Do not send credentials over
  plaintext networks outside local development.
- No event, booking or frontend authentication implementation is included.

Library reference: [jsonwebtoken signing and verification documentation](https://github.com/auth0/node-jsonwebtoken/blob/master/README.md).
