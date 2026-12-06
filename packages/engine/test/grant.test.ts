import { describe, expect, it } from 'vitest';
import { DEFAULT_TAX_PARAMS, grantOutcome } from '../src';
import { golden } from './fixtures';

const tax = DEFAULT_TAX_PARAMS;

describe('grantOutcome', () => {
  it('ISO same-day sale at $100M: spread taxed as ordinary income, no payroll, no AMT', () => {
    const o = grantOutcome(golden, { type: 'ISO', shares: 100_000, strike: 1 }, 100_000_000, tax);
    const price = 90 / 11;
    expect(o.pricePerShare).toBeCloseTo(price, 12);
    expect(o.gross).toBeCloseTo(100_000 * price, 6);
    expect(o.exerciseCost).toBe(100_000);
    expect(o.preTax).toBeCloseTo(100_000 * (price - 1), 6);
    expect(o.events).toHaveLength(1);
    expect(o.events[0]?.kind).toBe('ordinary');
    expect(o.events[0]?.rate).toBeCloseTo(0.37, 12);
    expect(o.totalTax).toBeCloseTo(100_000 * (price - 1) * 0.37, 6);
    expect(o.netAfterTax).toBeCloseTo(100_000 * (price - 1) * 0.63, 6);
  });

  it('RSU at the $54M breakpoint: $4/share, ordinary + payroll', () => {
    const o = grantOutcome(golden, { type: 'RSU', shares: 10_000, strike: 0 }, 54_000_000, tax);
    expect(o.gross).toBeCloseTo(40_000, 6);
    expect(o.totalTax).toBeCloseTo(40_000 * 0.3935, 6);
    expect(o.netAfterTax).toBeCloseTo(24_260, 6);
  });

  it('out-of-the-money NSO is not exercised and nets zero', () => {
    const o = grantOutcome(golden, { type: 'NSO', shares: 10_000, strike: 5 }, 54_000_000, tax);
    expect(o.realised).toBe(false);
    expect(o.gross).toBe(0);
    expect(o.exerciseCost).toBe(0);
    expect(o.netAfterTax).toBe(0);
  });

  it('nothing to common below the preference means nothing for the grant', () => {
    const o = grantOutcome(golden, { type: 'RSU', shares: 10_000, strike: 0 }, 25_000_000, tax);
    expect(o.netAfterTax).toBe(0);
  });

  it('ISO qualifying disposition: LTCG + NIIT on the gain, AMT estimate on bargain over exemption', () => {
    const o = grantOutcome(
      golden,
      { type: 'ISO', shares: 100_000, strike: 1, heldLongTerm: { fmvAtAcquisition: 2 } },
      100_000_000,
      tax,
    );
    const price = 90 / 11;
    const amt = (100_000 - 88_100) * 0.28;
    const cg = 100_000 * (price - 1) * 0.238;
    expect(o.events.map((e) => e.kind)).toEqual(['amt', 'capital-gain']);
    expect(o.events[0]?.tax).toBeCloseTo(amt, 6);
    expect(o.events[1]?.tax).toBeCloseTo(cg, 6);
    expect(o.netAfterTax).toBeCloseTo(100_000 * (price - 1) - amt - cg, 6);
  });

  it('NSO held long-term: ordinary on exercise spread, LTCG on later gain', () => {
    const o = grantOutcome(
      golden,
      { type: 'NSO', shares: 1_000, strike: 1, heldLongTerm: { fmvAtAcquisition: 3 } },
      54_000_000,
      tax,
    );
    expect(o.events[0]?.base).toBeCloseTo(2_000, 9);
    expect(o.events[0]?.rate).toBeCloseTo(0.3935, 12);
    expect(o.events[1]?.base).toBeCloseTo(1_000, 9);
    expect(o.events[1]?.rate).toBeCloseTo(0.238, 12);
  });

  it('state tax is applied when provided', () => {
    const o = grantOutcome(golden, { type: 'RSU', shares: 10_000, strike: 0 }, 54_000_000, {
      ...tax,
      stateRate: 0.1,
    });
    expect(o.totalTax).toBeCloseTo(40_000 * 0.4935, 6);
  });

  it('always carries the disclaimer', () => {
    const o = grantOutcome(golden, { type: 'RSU', shares: 1, strike: 0 }, 1, tax);
    expect(o.disclaimer).toMatch(/not tax/);
  });
});
