import { defineConfig } from 'vitest/config';

export default defineConfig(({ mode }) => ({
  test: {
    include: ['test/**/*.test.ts'],
    environment: 'node',
    // Fixed cases by default, new ones with `pnpm test:random`.
    setupFiles: mode === 'random' ? [] : ['test/setup.ts'],
    // The generated tests take over a second on a fast machine; CI runners are slower.
    testTimeout: 30_000,
  },
}));
