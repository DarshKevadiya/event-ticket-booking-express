import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globalSetup: './tests/support/globalSetup.ts',
    include: ['tests/**/*.test.ts'],
    // All test files share one PostgreSQL database, so they must not overlap.
    fileParallelism: false,
    coverage: {
      include: ['src/**/*.ts'],
      // Thin process entry points; the logic they call is tested directly.
      exclude: ['src/server.ts', 'src/cli/**'],
    },
  },
});
