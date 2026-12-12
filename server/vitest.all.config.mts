import { defineConfig } from 'vitest/config';
import integration from './vitest.integration.config.mts';

export default defineConfig({
  ...integration,
  test: {
    ...integration.test,
    include: ['tests/**/*.test.ts'],
  },
});
