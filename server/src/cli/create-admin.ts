import 'dotenv/config';
import { CredentialInputError, readCredentials } from '../admin/credentials';
import { ProvisioningError, provisionAdministrator } from '../admin/provision';
import { DatabaseConfigurationError, localDatabaseUrl } from '../db/config';
import { assertDatabaseIdentity, createPool } from '../db/pool';

async function main(): Promise<void> {
  if (process.argv.length !== 2 || !process.stdin.isTTY || !process.stdout.isTTY) {
    throw new CredentialInputError('Run admin:create in an interactive terminal without arguments or redirected input');
  }
  const pool = createPool(localDatabaseUrl('dev'));
  try {
    const client = await pool.connect();
    try { await assertDatabaseIdentity(client, 'dev'); } finally { client.release(); }
    const credentials = await readCredentials(process.stdin, process.stdout);
    const admin = await provisionAdministrator(pool, credentials.email, credentials.password);
    console.log(`Administrator created: ${admin.id}`);
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof ProvisioningError || error instanceof CredentialInputError || error instanceof DatabaseConfigurationError
    ? error.message
    : 'Administrator creation failed. Check database configuration, readiness and migrations. No credentials are logged.');
  process.exitCode = 1;
});
