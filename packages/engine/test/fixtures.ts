import type { CapTable } from '../src';

/** Golden cap table from the spec. */
export const golden: CapTable = {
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
