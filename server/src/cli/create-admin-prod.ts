import 'dotenv/config';
import { CredentialInputError, readCredentials } from '../admin/credentials';
import { ProvisioningError, provisionAdministrator } from '../admin/provision';
import { DatabaseConfigurationError, productionDatabaseUrl } from '../db/config';
import { assertProductionIdentity, createPool } from '../db/pool';

async function main(): Promise<void> {
  if (process.argv.length !== 2 || !process.stdin.isTTY || !process.stdout.isTTY)
    throw new CredentialInputError('Run admin:create:prod in an interactive terminal without arguments or redirected input');
  const connectionString = productionDatabaseUrl('MIGRATION_DATABASE_URL');
  const pool = createPool(connectionString, true);
  try {
    const client = await pool.connect();
    try { await assertProductionIdentity(client, connectionString); } finally { client.release(); }
    const credentials = await readCredentials(process.stdin, process.stdout);
    const admin = await provisionAdministrator(pool, credentials.email, credentials.password);
    console.log(`Administrator created: ${admin.id}`);
  } finally { await pool.end(); }
}

main().catch((error: unknown) => {
  console.error(error instanceof ProvisioningError || error instanceof CredentialInputError || error instanceof DatabaseConfigurationError
    ? error.message : 'Administrator creation failed. Check production database configuration and migrations. No credentials are logged.');
  process.exitCode = 1;
});
