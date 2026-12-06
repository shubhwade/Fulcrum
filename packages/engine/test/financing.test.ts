import { describe, expect, it } from 'vitest';
import {
  applyFinancing,
  exitDistribution,
  grantOutcome,
  normalQuantile,
  runWaterfall,
  type CapTable,
} from '../src';
import { golden } from './fixtures';

const base: CapTable = { debt: [], preferred: [], commonShares: 8e6, optionPoolShares: 2e6 };

describe('applyFinancing', () => {
  it('prices a plain round: $40M pre, $10M raise on 10M shares -> $4.00, investor owns 20%', () => {
    const r = applyFinancing(base, { name: 'Series A', preMoney: 40e6, raise: 10e6 });
    expect(r.pricePerShare).toBeCloseTo(4, 12);
    expect(r.newShares).toBeCloseTo(2.5e6, 6);
    expect(r.newShares / r.fdAfter).toBeCloseTo(0.2, 12);
    expect(r.cap.preferred[0]?.invested).toBe(10e6);
  });

  it('option pool shuffle: a 10% post-money unissued pool comes out of the pre-money', () => {
    // T = 0.1 x 50M x (10M + T) / 40M  ->  T = 1,428,571.43 ; price = $3.50
    const r = applyFinancing(base, {
      name: 'A',
      preMoney: 40e6,
      raise: 10e6,
      targetUnissuedPool: 0.1,
    });
    expect(r.poolTopUp).toBeCloseTo(1_428_571.4286, 3);
    expect(r.pricePerShare).toBeCloseTo(3.5, 10);
    expect(r.poolTopUp / r.fdAfter).toBeCloseTo(0.1, 10);
    expect(r.newShares / r.fdAfter).toBeCloseTo(0.2, 10); // new money still buys 10/50
  });

  it('post-money SAFE converts at its cap and keeps exactly purchase / cap of the pre-money capitalization', () => {
    const cap: CapTable = {
      ...base,
      safes: [{ name: 'Seed', investment: 1e6, valuationCap: 10e6 }],
    };
    const r = applyFinancing(cap, { name: 'A', preMoney: 40e6, raise: 10e6 });
    const s = r.conversions[0];
    expect(s?.basis).toBe('cap');
    expect(s?.shares).toBeCloseTo(1_111_111.1111, 3);
    expect(r.pricePerShare).toBeCloseTo(3.6, 9);
    expect(s?.price).toBeCloseTo(0.9, 9);
    expect(r.cap.safes).toEqual([]);
  });

  it('uses the discount when it beats the cap', () => {
    const cap: CapTable = {
      ...base,
      safes: [{ name: 'Seed', investment: 1e6, valuationCap: 500e6, discount: 0.2 }],
    };
    const r = applyFinancing(cap, { name: 'A', preMoney: 40e6, raise: 10e6 });
    expect(r.conversions[0]?.basis).toBe('discount');
    expect(r.conversions[0]?.price).toBeCloseTo(r.pricePerShare * 0.8, 12);
  });

  it('the new series slots into the waterfall', () => {
    const r = applyFinancing(golden, {
      name: 'Series B',
      preMoney: 60e6,
      raise: 20e6,
      seniorityRank: 1,
    });
    const w = runWaterfall(r.cap, 50e6);
    expect(w.payouts.some((p) => p.name === 'Series B')).toBe(true);
    expect(w.payouts.reduce((s, p) => s + p.cents, 0)).toBe(50e6 * 100);
  });
});

describe('normalQuantile', () => {
  it('matches standard values', () => {
    expect(normalQuantile(0.5)).toBeCloseTo(0, 9);
    expect(normalQuantile(0.975)).toBeCloseTo(1.959964, 6);
    expect(normalQuantile(0.01)).toBeCloseTo(-2.326348, 6);
  });
});

describe('exitDistribution', () => {
  const profile = { filingStatus: 'single' as const, wages: 200_000, state: 'none' as const };
  const grant = { type: 'ISO' as const, shares: 100_000, strike: 1 };
  it('collapses to the point estimate when sigma = 0', () => {
    const d = exitDistribution(golden, grant, profile, { median: 100e6, sigma: 0, points: 40 });
    const point = grantOutcome(golden, grant, 100e6, profile).netAfterTax;
    expect(d.expectedNet).toBeCloseTo(point, 6);
    expect(d.p10).toBeCloseTo(point, 6);
    expect(d.probabilityNothing).toBe(0);
  });
  it('is ordered and reports the chance of nothing', () => {
    const d = exitDistribution(golden, grant, profile, { median: 60e6, sigma: 0.8 });
    expect(d.p10).toBeLessThanOrEqual(d.p50);
    expect(d.p50).toBeLessThanOrEqual(d.p90);
    expect(d.probabilityNothing).toBeGreaterThan(0);
    expect(d.probabilityNothing).toBeLessThan(1);
    // Lognormal mean = median * exp(sigma^2 / 2)
    expect(d.expectedExit / (60e6 * Math.exp(0.32))).toBeCloseTo(1, 2);
  });
});
