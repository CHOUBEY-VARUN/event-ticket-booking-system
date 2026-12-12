$ErrorActionPreference = 'Stop'
Push-Location (Join-Path $PSScriptRoot '..')
try {
    $marker = [guid]::NewGuid().ToString()
    npm run db:ready:dev --prefix server
    if ($LASTEXITCODE -ne 0) { throw 'Development database is not ready' }
    npm run db:ready:test --prefix server
    if ($LASTEXITCODE -ne 0) { throw 'Test database is not ready' }
    npm run db:migrate:dev --prefix server
    if ($LASTEXITCODE -ne 0) { throw 'Development migration failed' }
    npm run db:migrate:test --prefix server
    if ($LASTEXITCODE -ne 0) { throw 'Test migration failed' }
    try {
        npm run db:probe --prefix server -- write $marker
        if ($LASTEXITCODE -ne 0) { throw 'Writing test probe failed' }
        docker compose restart db-test
        if ($LASTEXITCODE -ne 0) { throw 'Restart failed' }
        npm run db:ready:test --prefix server
        if ($LASTEXITCODE -ne 0) { throw 'Test database did not restart' }
        npm run db:probe --prefix server -- verify $marker
        if ($LASTEXITCODE -ne 0) { throw 'Restart persistence or development isolation check failed' }
    } finally {
        npm run db:probe --prefix server -- clean $marker
        if ($LASTEXITCODE -ne 0) { throw 'Probe cleanup failed; retain the marker to clean it manually' }
    }
} finally {
    Pop-Location
}

