export class DatabaseConfigurationError extends Error {}

export type DatabaseTarget = 'dev' | 'test' | 'prod';
type Environment = Record<string, string | undefined>;

export function databaseUrl(variable: 'DATABASE_URL' | 'TEST_DATABASE_URL', env: Environment = process.env): string {
  const value = env[variable];
  if (!value) throw new DatabaseConfigurationError(`${variable} is required`);
  try {
    const url = new URL(value);
    if (!['postgres:', 'postgresql:'].includes(url.protocol) ||
        !url.hostname || !url.username || !url.password ||
        !/^\/[a-zA-Z0-9_]+$/.test(url.pathname) || url.search || url.hash) {
      throw new DatabaseConfigurationError();
    }
  } catch {
    // Never include a connection string (which contains credentials) in errors.
    throw new DatabaseConfigurationError(`${variable} must be a PostgreSQL URL with user, password, host and database; query options are not supported`);
  }
  return value;
}

export function productionDatabaseUrl(variable: 'DATABASE_URL' | 'MIGRATION_DATABASE_URL', env: Environment = process.env): string {
  const value = env[variable];
  if (!value) throw new DatabaseConfigurationError(`${variable} is required`);
  try {
    const url = new URL(value);
    if (!['postgres:', 'postgresql:'].includes(url.protocol) || !url.hostname || !url.username || !url.password ||
        !/^\/[a-zA-Z0-9_]+$/.test(url.pathname) || url.hash || url.searchParams.get('sslmode') !== 'verify-full' ||
        [...url.searchParams.keys()].some((key) => key !== 'sslmode')) throw new DatabaseConfigurationError();
  } catch {
    throw new DatabaseConfigurationError(`${variable} must be a PostgreSQL URL with sslmode=verify-full`);
  }
  return value;
}

export function localDatabaseUrl(target: DatabaseTarget, env: Environment = process.env): string {
  const variable = target === 'test' ? 'TEST_DATABASE_URL' : 'DATABASE_URL';
  const value = databaseUrl(variable, env);
  const url = new URL(value);
  const suffix = target === 'test' ? 'test' : 'dev';
  if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) ||
      url.pathname !== `/event_booking_${suffix}` ||
      decodeURIComponent(url.username) !== `event_${suffix}`) {
    throw new DatabaseConfigurationError(`${variable} must target the local event_booking_${suffix} database as event_${suffix}`);
  }
  if (target === 'test' && env.DATABASE_URL) {
    const dev = new URL(databaseUrl('DATABASE_URL', env));
    // Compare database identity without credentials, including localhost aliases.
    if (dev.pathname === url.pathname && (dev.port || '5432') === (url.port || '5432') &&
        (dev.hostname === url.hostname ||
         (['localhost', '127.0.0.1', '[::1]'].includes(dev.hostname) &&
          ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)))) {
      throw new DatabaseConfigurationError('Development and test databases must be different');
    }
  }
  return value;
}
