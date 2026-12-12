import { expect, it } from 'vitest';
import { databaseFixture } from '../helpers/database';

const db = databaseFixture();
it('connects to the isolated PostgreSQL 17 database', async () => {
  const result = await db().query("SELECT current_database() AS name, current_setting('server_version_num') AS version");
  expect(result.rows[0].name).toBe('event_booking_test');
  expect(Math.floor(Number(result.rows[0].version) / 10000)).toBe(17);
});
