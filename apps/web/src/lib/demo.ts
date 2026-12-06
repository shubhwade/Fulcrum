import {
  DEFAULT_TAX_PARAMS,
  computeBreakpoints,
  grantOutcome,
  runWaterfall,
  type CapTable,
  type Grant,
} from '@fulcrum/engine';

/** The spec's golden cap table: every number in the story is computed live by the engine. */
export const DEMO_CAP: CapTable = {
  debt: [{ name: 'Senior loan', principal: 10_000_000, seniority: 1 }],
  preferred: [
    {
      name: 'Series A',
      invested: 20_000_000,
      shares: 5_000_000,
      prefMultiple: 1,
      participating: false,
      seniorityRank: 1,
    },
  ],
  commonShares: 5_000_000,
  optionPoolShares: 1_000_000,
};

export const DEMO_GRANT: Grant = { type: 'ISO', shares: 100_000, strike: 1 };

export const demo = {
  at8: runWaterfall(DEMO_CAP, 8_000_000),
  at25: runWaterfall(DEMO_CAP, 25_000_000),
  at100: runWaterfall(DEMO_CAP, 100_000_000),
  breakpoints: computeBreakpoints(DEMO_CAP),
  grant100: grantOutcome(DEMO_CAP, DEMO_GRANT, 100_000_000, DEFAULT_TAX_PARAMS),
};
