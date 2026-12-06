import {
  computeBreakpoints,
  grantOutcome,
  runWaterfall,
  type CapTable,
  type Grant,
  type TaxProfile,
} from '@fulcrum/engine';

/** The spec's golden cap table: every number on the landing page is computed live. */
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
export const DEMO_PROFILE: TaxProfile = { filingStatus: 'single', wages: 200_000, state: 'none' };

export const DEMO_SAFE_CAP: CapTable = {
  debt: [],
  preferred: [],
  commonShares: 8_000_000,
  optionPoolShares: 2_000_000,
  safes: [{ name: 'Seed SAFE', investment: 1_000_000, valuationCap: 10_000_000 }],
};

export const demo = {
  at8: runWaterfall(DEMO_CAP, 8_000_000),
  at25: runWaterfall(DEMO_CAP, 25_000_000),
  at100: runWaterfall(DEMO_CAP, 100_000_000),
  breakpoints: computeBreakpoints(DEMO_CAP),
  grant100: grantOutcome(DEMO_CAP, DEMO_GRANT, 100_000_000, DEMO_PROFILE),
  grantHeld: grantOutcome(
    DEMO_CAP,
    { ...DEMO_GRANT, heldLongTerm: { fmvAtAcquisition: 2 }, yearsHeld: 5 },
    100_000_000,
    DEMO_PROFILE,
  ),
  safe5: runWaterfall(DEMO_SAFE_CAP, 5_000_000),
  safe50: runWaterfall(DEMO_SAFE_CAP, 50_000_000),
};
