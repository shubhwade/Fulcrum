import { describe, expect, it } from 'vitest';
import { computeBreakpoints, runWaterfall, type CapTable } from '../src';

const byId = (cap: CapTable, exit: number): Record<string, number> =>
  Object.fromEntries(runWaterfall(cap, exit).payouts.map((p) => [p.id, p.amount]));

describe('post-money SAFE at a liquidity event', () => {
  // 10M shares (8M common + 2M options). $1M SAFE at a $10M post-money cap owns 10%:
  // S = 10M x 0.1 / 0.9 = 1,111,111.11 shares.
  const cap: CapTable = {
    debt: [],
    preferred: [],
    commonShares: 8e6,
    optionPoolShares: 2e6,
    safes: [{ name: 'Seed SAFE', investment: 1e6, valuationCap: 10e6 }],
  };
  it('cashes out (1x) below the cap', () => {
    expect(byId(cap, 5e6)).toEqual({ 'safe:0': 1e6, common: 3.2e6, options: 0.8e6 });
  });
  it('converts to exactly 10% above the cap', () => {
    expect(byId(cap, 50e6)).toEqual({ 'safe:0': 5e6, common: 36e6, options: 9e6 });
  });
  it('breakpoint at the post-money cap', () => {
    expect(
      computeBreakpoints(cap).find((b) => b.events.some((e) => e.kind === 'conversion'))?.exitValue,
    ).toBeCloseTo(10e6, 4);
  });
});

describe('convertible note at a liquidity event', () => {
  // $1M at 10% simple for 2 years = $1.2M owed; $12M pre-money cap on 10M shares -> 1M shares.
  const cap: CapTable = {
    debt: [],
    preferred: [],
    commonShares: 10e6,
    optionPoolShares: 0,
    notes: [
      {
        name: 'Bridge note',
        principal: 1e6,
        interestRate: 0.1,
        yearsAccrued: 2,
        valuationCap: 12e6,
      },
    ],
  };
  it('is repaid principal + interest at a small exit', () => {
    expect(byId(cap, 6e6)).toEqual({ 'note:0': 1.2e6, common: 4.8e6 });
  });
  it('converts above its breakpoint ($13.2M)', () => {
    expect(byId(cap, 33e6)).toEqual({ 'note:0': 3e6, common: 30e6 });
    expect(computeBreakpoints(cap).at(-1)?.exitValue).toBeCloseTo(13.2e6, 4);
  });
  it('ranks ahead of preferred and behind debt', () => {
    const c: CapTable = {
      ...cap,
      debt: [{ name: 'Bank', principal: 1e6, seniority: 1 }],
      preferred: [
        {
          name: 'A',
          invested: 2e6,
          shares: 1e6,
          prefMultiple: 1,
          participating: false,
          seniorityRank: 1,
        },
      ],
    };
    expect(byId(c, 3e6)).toMatchObject({
      'debt:0': 1e6,
      'note:0': 1.2e6,
      'preferred:0': 0.8e6,
      common: 0,
    });
  });
  it('honours a 2x repayment multiple', () => {
    const c: CapTable = {
      ...cap,
      notes: [
        { name: 'N', principal: 1e6, interestRate: 0, yearsAccrued: 0, repaymentMultiple: 2 },
      ],
    };
    expect(byId(c, 5e6)).toEqual({ 'note:0': 2e6, common: 3e6 });
  });
});

describe('cumulative dividends', () => {
  const base = {
    name: 'A',
    invested: 10e6,
    shares: 10e6,
    prefMultiple: 1,
    participating: false,
    seniorityRank: 1,
  };
  it('simple 8% for 3 years adds $2.4M to the preference', () => {
    const cap: CapTable = {
      debt: [],
      preferred: [{ ...base, cumulativeDividend: { rate: 0.08, years: 3 } }],
      commonShares: 10e6,
      optionPoolShares: 0,
    };
    const r = runWaterfall(cap, 15e6);
    expect(r.payouts[0]?.claim).toBeCloseTo(12.4e6, 6);
    expect(r.payouts[0]?.dividends).toBeCloseTo(2.4e6, 6);
    expect(byId(cap, 12e6)).toEqual({ 'preferred:0': 12e6, common: 0 });
  });
  it('compounding 8% for 3 years', () => {
    const cap: CapTable = {
      debt: [],
      preferred: [{ ...base, cumulativeDividend: { rate: 0.08, years: 3, compounding: true } }],
      commonShares: 10e6,
      optionPoolShares: 0,
    };
    expect(runWaterfall(cap, 1).payouts[0]?.claim).toBeCloseTo(12_597_120, 4);
  });
});
