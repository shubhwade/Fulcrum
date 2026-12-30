import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    environment: 'node',
    // The randomised tests take over a second on a fast machine; CI runners are slower.
    testTimeout: 30_000,
  },
});
