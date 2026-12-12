import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { describe, expect, it } from 'vitest';

const execute = promisify(execFile);
describe('Database CLI diagnostics', () => {
  it.each([
    ['', 'TEST_DATABASE_URL is required'],
    ['postgresql://event_test:do-not-log-me@production.example.com/event_booking_test', 'must target the local'],
  ])('reports unsafe or missing configuration without revealing credentials', async (url, message) => {
    let result: { code?: unknown; stderr?: string } = {};
    try {
      await execute(process.execPath, ['--import', 'tsx', 'src/cli/database.ts', 'up', 'test'], {
        env: { ...process.env, TEST_DATABASE_URL: url },
      });
    } catch (error) {
      result = error as typeof result;
    }
    expect(result.code).toBe(1);
    expect(result.stderr).toContain(message);
    expect(result.stderr).not.toContain('do-not-log-me');
  }, 15000);
});

