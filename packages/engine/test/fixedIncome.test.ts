import { describe, expect, it } from 'vitest';
import {
  accruedInterest,
  actualDays,
  bondPrice,
  currentYield,
  days30360,
  macaulayDuration,
  modifiedDuration,
  ytm,
} from '../src';

describe('ytm', () => {
  it('a bond priced at par yields its coupon (5% semi-annual, 10y)', () => {
    expect(Math.abs(ytm(100, 100, 0.05, 20, 2) - 0.05)).toBeLessThan(1e-6);
  });

  it('a zero-coupon bond matches the closed form (F/P)^(1/n) - 1', () => {
    const price = 1000 / Math.pow(1.06, 10);
    expect(Math.abs(ytm(price, 1000, 0, 10, 1) - 0.06)).toBeLessThan(1e-6);
  });

  it('textbook: 3y 10% annual coupon at $951.9634 yields 12%', () => {
    // 100/1.12 + 100/1.12^2 + 1100/1.12^3 = 951.96337464 (to 8 dp)
    expect(Math.abs(ytm(951.96337464, 1000, 0.1, 3, 1) - 0.12)).toBeLessThan(1e-6);
  });

  it('round-trips through bondPrice for discount and premium bonds', () => {
    for (const y of [0.001, 0.03, 0.0725, 0.15, 0.4]) {
      const p = bondPrice(y, 100, 0.06, 14, 2);
      expect(Math.abs(ytm(p, 100, 0.06, 14, 2) - y)).toBeLessThan(1e-9);
    }
  });

  it('rejects invalid inputs', () => {
    expect(() => ytm(0, 100, 0.05, 10)).toThrow(RangeError);
    expect(() => ytm(100, 100, 0.05, 2.5)).toThrow(RangeError);
  });
});

describe('current yield', () => {
  it('is annual coupon over price', () => {
    expect(currentYield(950, 1000, 0.06)).toBeCloseTo(60 / 950, 12);
  });
});

describe('duration', () => {
  it('par bond Macaulay duration matches the closed form', () => {
    // For a par bond with per-period yield r and n periods: D = (1+r)/r * (1 - (1+r)^-n) periods.
    const r = 0.025;
    const expected = (((1 + r) / r) * (1 - Math.pow(1 + r, -20))) / 2;
    expect(macaulayDuration(0.05, 100, 0.05, 20, 2)).toBeCloseTo(expected, 10);
    expect(modifiedDuration(0.05, 100, 0.05, 20, 2)).toBeCloseTo(expected / 1.025, 10);
    expect(modifiedDuration(0.05, 100, 0.05, 20, 2)).toBeCloseTo(7.79458, 4);
  });

  it('a zero-coupon bond has Macaulay duration equal to its maturity', () => {
    expect(macaulayDuration(0.04, 100, 0, 10, 2)).toBeCloseTo(5, 12);
  });
});

describe('day counts and accrued interest', () => {
  it('30/360 US bond basis applies the 31st-of-month rules', () => {
    expect(days30360('2026-01-31', '2026-03-31')).toBe(60);
    expect(days30360('2026-01-15', '2026-04-10')).toBe(85);
    expect(actualDays('2026-01-31', '2026-03-31')).toBe(59);
    expect(actualDays('2024-02-01', '2024-03-01')).toBe(29); // leap year
  });

  const base = {
    face: 1000,
    couponRate: 0.06,
    lastCouponDate: '2026-01-31',
    settlementDate: '2026-03-31',
  } as const;
  it('30/360', () => {
    expect(accruedInterest({ ...base, dayCount: '30/360' })).toBeCloseTo(10, 12);
  });
  it('ACT/365', () => {
    expect(accruedInterest({ ...base, dayCount: 'ACT/365' })).toBeCloseTo((60 * 59) / 365, 12);
  });
  it('ACT/360', () => {
    expect(accruedInterest({ ...base, dayCount: 'ACT/360' })).toBeCloseTo((60 * 59) / 360, 12);
  });
  it('rejects bad dates', () => {
    expect(() =>
      accruedInterest({ ...base, settlementDate: '2026-02-30', dayCount: 'ACT/365' }),
    ).toThrow(RangeError);
    expect(() =>
      accruedInterest({ ...base, settlementDate: '2025-12-31', dayCount: 'ACT/365' }),
    ).toThrow(RangeError);
  });
});

describe('numerical edges and invalid input', () => {
  it('prices smoothly through a zero yield', () => {
    expect(bondPrice(1e-12, 100, 0.05, 10, 2)).toBeCloseTo(125, 8);
    expect(bondPrice(-1e-12, 100, 0.05, 10, 2)).toBeCloseTo(125, 8);
  });
  it('rejects bonds that cannot exist instead of returning NaN', () => {
    expect(() => macaulayDuration(0.05, 100, 0.05, 0, 2)).toThrow(RangeError);
    expect(() => modifiedDuration(0.05, 100, 0.05, 1.5, 2)).toThrow(RangeError);
    expect(() => bondPrice(-2, 100, 0.05, 10, 2)).toThrow(RangeError);
  });
});
