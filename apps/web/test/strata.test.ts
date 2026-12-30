import { grantOutcome, type CapTable, type Grant } from '@fulcrum/engine';
import { describe, expect, it } from 'vitest';
import { strata } from '../src/lib/strata';

const cap: CapTable = {
  debt: [{ name: 'Loan', principal: 2e6, seniority: 1 }],
  preferred: [],
  commonShares: 8e6,
  optionPoolShares: 2e6,
  notes: [{ name: 'Bridge', principal: 1e6, interestRate: 0, yearsAccrued: 0 }],
};

describe('capital stack layers', () => {
  it('names a convertible note as itself, not as options', () => {
    const grant: Grant = { type: 'ISO', shares: 1e5, strike: 0 };
    const outcome = grantOutcome(cap, grant, 20e6);
    const layers = strata(outcome.waterfall, grant, outcome);
    expect(layers.find((l) => l.id === 'note:0')).toMatchObject({ name: 'Bridge', amount: 1e6 });
    expect(layers.filter((l) => l.name === 'Other options')).toHaveLength(1);
    expect(layers.reduce((s, l) => s + l.amount, 0)).toBeCloseTo(20e6, 4);
  });
});
