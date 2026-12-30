import fc from 'fast-check';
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

describe('applyFinancing solves the round exactly', () => {
  const cap: CapTable = {
    debt: [],
    preferred: [],
    commonShares: 8_000_000,
    optionPoolShares: 2_000_000,
  };
  const round = { name: 'Series B', preMoney: 10e6, raise: 5e6 };
  const withNote = (principal: number, valuationCap?: number): CapTable => ({
    ...cap,
    notes: [
      {
        name: 'Bridge',
        principal,
        interestRate: 0,
        yearsAccrued: 0,
        ...(valuationCap ? { valuationCap } : {}),
      },
    ],
  });

  it('prices a round where the notes take 98% of the pre-money', () => {
    // Existing holders keep $0.2M of a $10M pre-money over 10M shares.
    expect(applyFinancing(withNote(9.8e6), round).pricePerShare).toBeCloseTo(0.02, 12);
  });

  it('refuses a round that the converting notes would swallow whole', () => {
    expect(() => applyFinancing(withNote(12e6), round)).toThrow(/cannot be priced/);
    expect(() => applyFinancing(withNote(9e6), { ...round, targetUnissuedPool: 0.2 })).toThrow(
      /cannot be priced/,
    );
  });

  it('rejects invalid cap tables, empty companies and impossible discounts', () => {
    expect(() => applyFinancing({ ...cap, commonShares: -5 }, round)).toThrow(/commonShares/);
    expect(() => applyFinancing({ ...cap, commonShares: 0, optionPoolShares: 0 }, round)).toThrow(
      /shares outstanding/,
    );
    expect(() => applyFinancing(withNote(1e6), { ...round, noteDiscounts: [1] })).toThrow(
      /discount/,
    );
  });

  it('is self-consistent: every price rule holds at the solution', () => {
    fc.assert(
      fc.property(
        fc.record({
          pre: fc.integer({ min: 20, max: 200 }),
          raise: fc.integer({ min: 0, max: 50 }),
          pool: fc.integer({ min: 0, max: 15 }),
          existing: fc.integer({ min: 0, max: 2_000_000 }),
          note: fc.integer({ min: 0, max: 4 }),
          noteCap: fc.integer({ min: 5, max: 100 }),
          noteDiscount: fc.integer({ min: 0, max: 30 }),
          safe: fc.integer({ min: 0, max: 4 }),
          safeCap: fc.integer({ min: 8, max: 100 }),
        }),
        (v) => {
          const table: CapTable = {
            ...withNote(v.note * 1e6, v.noteCap * 1e6),
            safes: [{ name: 'Seed', investment: v.safe * 1e6, valuationCap: v.safeCap * 1e6 }],
          };
          const target = v.pool / 100;
          const round = {
            name: 'B',
            preMoney: v.pre * 1e6,
            raise: v.raise * 1e6,
            targetUnissuedPool: target,
            existingUnissuedPool: v.existing,
            noteDiscounts: [v.noteDiscount / 100],
          };
          // Shares left for existing holders if the pre-money is x shares. A price exists only
          // if this reaches the 10M they hold. It is concave, so its kinks and its slope at
          // infinity settle whether it ever does.
          const poolRate = (target * (v.pre + v.raise)) / v.pre;
          const noteFixed = (v.note * 10e6) / v.noteCap;
          const noteRate = v.note / (v.pre * (1 - v.noteDiscount / 100));
          const safeRate = v.safe / Math.min(v.safeCap, v.pre);
          const left = (x: number): number =>
            x -
            Math.max(v.existing, poolRate * x) -
            Math.max(noteFixed, noteRate * x) -
            safeRate * x;
          const kinks = [v.existing / poolRate, noteFixed / noteRate].filter(Number.isFinite);
          const slope = 1 - poolRate - noteRate - safeRate;
          if (slope < 1e-9 && kinks.every((x) => left(x) < 10e6)) {
            expect(() => applyFinancing(table, round)).toThrow(/cannot be priced/);
            return;
          }
          const r = applyFinancing(table, round);
          const p = r.pricePerShare;
          const rel = (a: number, b: number): void =>
            expect(Math.abs(a - b)).toBeLessThanOrEqual(1e-9 * Math.max(1, Math.abs(b)));
          const [note, safe] = r.conversions;
          const preShares = r.fdAfter - r.newShares;
          rel(p * preShares, v.pre * 1e6);
          rel(p * r.fdAfter, r.postMoney);
          rel(v.existing + r.poolTopUp, Math.max(v.existing, target * r.fdAfter));
          if (v.note)
            rel(note?.price ?? 0, Math.min(v.noteCap / 10, p * (1 - v.noteDiscount / 100)));
          if (v.safe) rel(safe?.price ?? 0, Math.min((v.safeCap * 1e6) / preShares, p));
        },
      ),
      { numRuns: 2_000 },
    );
  });
});
