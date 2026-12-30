import fc from 'fast-check';

/**
 * CI and releases check the same generated cases every time, so a run only fails when the
 * code or a test changed. `pnpm test:random` explores new cases.
 */
fc.configureGlobal({ seed: 20_261_230 });
