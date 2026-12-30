import { describe, expect, it } from 'vitest';
import { computeBreakpoints, runWaterfall, type CapTable } from '../src';

const byId = (cap: CapTable, exit: number): Record<string, number> =>
  Object.fromEntries(runWaterfall(cap, exit).payouts.map((p) => [p.id, p.amount]));

describe('participating preferred with a cap', () => {
  // A: $10M invested, 1x participating, 3x total cap, 10M shares. Common 10M.
  // Cap reached at common price $2 (equity 50M); converts above $3 (equity 60M).
  const cap: CapTable = {
    debt: [],
    preferred: [
      {
        name: 'A',
        invested: 10e6,
        shares: 10e6,
        prefMultiple: 1,
        participating: true,
        participationCap: 3,
        seniorityRank: 1,
      },
    ],
    commonShares: 10e6,
    optionPoolShares: 0,
  };
  it('participates below the cap', () => {
    expect(byId(cap, 30e6)).toEqual({ 'preferred:0': 20e6, common: 10e6 });
    expect(runWaterfall(cap, 30e6).payouts[0]?.decision).toBe('participate');
  });
  it('is held at the cap between the cap and conversion points', () => {
    expect(byId(cap, 55e6)).toEqual({ 'preferred:0': 30e6, common: 25e6 });
    expect(runWaterfall(cap, 55e6).payouts[0]?.decision).toBe('participate-capped');
  });
  it('converts above the conversion point', () => {
    expect(byId(cap, 100e6)).toEqual({ 'preferred:0': 50e6, common: 50e6 });
    expect(runWaterfall(cap, 100e6).payouts[0]?.decision).toBe('convert');
  });
  it('reports cap and conversion breakpoints', () => {
    const bps = computeBreakpoints(cap).map((b) => [b.exitValue, b.events.map((e) => e.kind)]);
    expect(bps).toEqual([
      [10e6, ['preference-covered', 'common-starts']],
      [50e6, ['participation-cap']],
      [60e6, ['conversion']],
    ]);
  });
});

describe('uncapped participating preferred never converts', () => {
  const cap: CapTable = {
    debt: [],
    preferred: [
      {
        name: 'A',
        invested: 5e6,
        shares: 5e6,
        prefMultiple: 2,
        participating: true,
        seniorityRank: 1,
      },
    ],
    commonShares: 5e6,
    optionPoolShares: 0,
  };
  it('takes 2x preference plus half the residual', () => {
    expect(byId(cap, 110e6)).toEqual({ 'preferred:0': 10e6 + 50e6, common: 50e6 });
  });
});

describe('seniority and pari passu', () => {
  const cap: CapTable = {
    debt: [
      { name: 'Senior', principal: 4e6, seniority: 1 },
      { name: 'Mezz A', principal: 3e6, seniority: 2, accruedInterest: 1e6 },
      { name: 'Mezz B', principal: 4e6, seniority: 2 },
    ],
    preferred: [
      {
        name: 'B',
        invested: 6e6,
        shares: 1e6,
        prefMultiple: 1,
        participating: false,
        seniorityRank: 1,
      },
      {
        name: 'A',
        invested: 2e6,
        shares: 1e6,
        prefMultiple: 1,
        participating: false,
        seniorityRank: 2,
      },
    ],
    commonShares: 8e6,
    optionPoolShares: 0,
  };
  it('splits a seniority level pro rata to claim (incl. accrued interest)', () => {
    expect(byId(cap, 8e6)).toMatchObject({ 'debt:0': 4e6, 'debt:1': 2e6, 'debt:2': 2e6 });
  });
  it('pays senior preferred rank before junior', () => {
    expect(byId(cap, 12e6 + 7e6)).toMatchObject({
      'preferred:0': 6e6,
      'preferred:1': 1e6,
      common: 0,
    });
  });
});

describe('options with a strike', () => {
  const cap: CapTable = {
    debt: [],
    preferred: [],
    commonShares: 9e6,
    optionPoolShares: 1e6,
    optionPoolStrike: 2,
  };
  it('are out of the money when the price is below strike', () => {
    const r = runWaterfall(cap, 9e6);
    expect(r.optionsInTheMoney).toBe(false);
    expect(byId(cap, 9e6)).toEqual({ common: 9e6, options: 0 });
  });
  it('receive price minus strike when in the money, and allocations still sum to exit', () => {
    // E = 9M t + 1M (t - 2) = 50M -> t = 5.2; options 1M x 3.2.
    const r = runWaterfall(cap, 50e6);
    expect(r.pricePerShare).toBeCloseTo(5.2, 12);
    expect(byId(cap, 50e6)).toEqual({ common: 46.8e6, options: 3.2e6 });
    expect(computeBreakpoints(cap).map((b) => b.exitValue)).toEqual([18e6]);
  });
});

describe('no residual claimants', () => {
  it('leaves surplus unallocated when there is only debt', () => {
    const r = runWaterfall(
      {
        debt: [{ name: 'Loan', principal: 5, seniority: 1 }],
        preferred: [],
        commonShares: 0,
        optionPoolShares: 0,
      },
      8,
    );
    expect(r.distributed).toBe(5);
    expect(r.unallocated).toBe(3);
  });
});

describe('validation', () => {
  it('rejects negative inputs', () => {
    expect(() =>
      runWaterfall({ debt: [], preferred: [], commonShares: -1, optionPoolShares: 0 }, 1),
    ).toThrow(/commonShares/);
  });
});

describe('breakpoints that nearly coincide', () => {
  it('keeps two loans $50 apart as separate breakpoints at $100M', () => {
    const cap: CapTable = {
      debt: [
        { name: 'Senior loan', principal: 100_000_000, seniority: 1 },
        { name: 'Small loan', principal: 50, seniority: 2 },
      ],
      preferred: [],
      commonShares: 1_000_000,
      optionPoolShares: 0,
    };
    expect(computeBreakpoints(cap).map((b) => b.exitValue)).toEqual([100_000_000, 100_000_050]);
  });
});
