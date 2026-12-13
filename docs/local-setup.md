# Local setup on Windows

Run these commands from the repository root with PowerShell 7, Git, Node 24.13.0 or newer within Node 24, npm 11 and Docker Desktop installed. Varun needs to start Docker Desktop, wait for its Linux engine and enter the administrator credentials interactively.

```powershell
node --version
npm --version
docker version
docker info --format '{{.OSType}}'
docker compose version
npm ci --prefix server
npm ci --prefix client
```

Check that Docker prints a Server section and reports `linux`. On a fresh checkout, generate separate credentials and populate the environment templates without printing their values. The script refuses to overwrite any existing configuration. If the Compose volumes already exist, reuse their original credentials.

```powershell
$files = '.env', 'server/.env', 'client/.env'
foreach ($file in $files) {
    if (Test-Path -LiteralPath $file) { throw "$file already exists. Review it before continuing." }
}
$devPassword = [Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(24))
$testPassword = [Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(24))
$jwtSecret = [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(48))
try {
    (Get-Content -Raw .env.example).Replace('replace_me_dev', $devPassword).Replace('replace_me_test', $testPassword) |
        Set-Content -LiteralPath .env
    (Get-Content -Raw server/.env.example).Replace('replace_me_dev', $devPassword).Replace('replace_me_test', $testPassword).Replace('JWT_SECRET=', "JWT_SECRET=$jwtSecret") |
        Set-Content -LiteralPath server/.env
    Copy-Item client/.env.example client/.env
} finally {
    Remove-Variable devPassword, testPassword, jwtSecret
}
git check-ignore .env server/.env client/.env
```

Start and migrate both isolated databases. The root Compose configuration binds development to loopback port 5433 and test to 5434, with distinct databases, roles and volumes.

```powershell
docker compose up -d --wait db db-test
docker compose ps
npm run db:ready:dev --prefix server
npm run db:ready:test --prefix server
npm run db:migrate:dev --prefix server
npm run db:migrate:test --prefix server
npm run admin:create --prefix server
```

At the administrator prompt, Varun enters an email and a unique password of at least 12 Unicode code points and at most 72 UTF-8 bytes. Password input is hidden. Existing accounts are protected from promotion or overwrite.

Run each application in a separate terminal from the repository root.

```powershell
# Terminal 1
npm run dev --prefix server

# Terminal 2
npm run dev --prefix client

# Terminal 3
Invoke-RestMethod http://localhost:3000/api/health
Invoke-RestMethod http://localhost:5173/api/health
```

Open `http://localhost:5173`. Sign in as administrator and create an upcoming event. Use a separate customer account to check discovery and booking. Run the full verification commands from the repository root.

```powershell
npm run test:ci --prefix client
npm run test:ci --prefix client -- --maxWorkers=2
npm run test:ci --prefix server -- --maxWorkers=2
npm run lint --prefix client
& .\client\node_modules\.bin\tsc.cmd -b client
npm run build --prefix client
npm run typecheck --prefix server
npm run build --prefix server
```

Stop the dev terminals with Ctrl+C. Run `docker compose stop` to stop both databases and retain their volumes. The release verification used guarded native PostgreSQL because Docker Engine was unavailable on the verification host.
