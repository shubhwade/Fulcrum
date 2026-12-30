import { describe, expect, it } from 'vitest';
import {
  convexity,
  distributableProceeds,
  dv01,
  escrowSplit,
  irrSimple,
  modifiedDuration,
  moic,
  runWaterfall,
  xirr,
} from '../src';
import { golden } from './fixtures';

describe('deal terms', () => {
  it('headline + cash - fees', () => {
    expect(distributableProceeds({ headline: 100e6, cash: 5e6, transactionFees: 3e6 })).toBe(102e6);
  });
  it('escrow is held back from equity only', () => {
    const s = escrowSplit(runWaterfall(golden, 100e6), 0.1);
    expect(s.find((x) => x.id === 'debt:0')?.inEscrow).toBe(0);
    const c = s.find((x) => x.id === 'common');
    expect(c?.inEscrow).toBeCloseTo(4_090_909.0909, 3);
    expect((c?.atClose ?? 0) + (c?.inEscrow ?? 0)).toBeCloseTo(c?.total ?? 0, 9);
  });
});

describe('returns', () => {
  it('MOIC and simple IRR', () => {
    expect(moic(10, 40)).toBe(4);
    expect(irrSimple(10, 40, 2)).toBeCloseTo(1, 12);
  });
  it('XIRR uses actual/365 (2020 is a leap year)', () => {
    const r = xirr([
      { date: '2020-01-01', amount: -1000 },
      { date: '2021-01-01', amount: 1100 },
    ]);
    expect(r).not.toBeNull();
    expect(r ?? 0).toBeCloseTo(Math.pow(1.1, 365 / 366) - 1, 9);
  });
  it('XIRR returns null without a sign change', () => {
    expect(
      xirr([
        { date: '2020-01-01', amount: 5 },
        { date: '2021-01-01', amount: 5 },
      ]),
    ).toBeNull();
  });
});

describe('convexity and DV01', () => {
  it('zero-coupon convexity matches n(n+1)/(1+r)^2', () => {
    expect(convexity(0.05, 100, 0, 10, 1)).toBeCloseTo(110 / 1.05 ** 2, 9);
  });
  it('DV01 of a par bond ~ modified duration x price x 1bp', () => {
    expect(dv01(0.05, 100, 0.05, 20, 2)).toBeCloseTo(
      modifiedDuration(0.05, 100, 0.05, 20, 2) * 100 * 0.0001,
      5,
    );
  });
});

describe('xirr dates', () => {
  it('rejects impossible calendar dates', () => {
    expect(() =>
      xirr([
        { date: '2026-02-31', amount: -1 },
        { date: '2027-03-03', amount: 2 },
      ]),
    ).toThrow(/Invalid calendar date/);
  });
});
