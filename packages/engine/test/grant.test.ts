import { describe, expect, it } from 'vitest';
import { grantOutcome, type TaxProfile } from '../src';
import { golden } from './fixtures';

const single200: TaxProfile = { filingStatus: 'single', wages: 200_000, state: 'none' };
const P100 = 90 / 11; // golden price per share at a $100M exit

describe('grantOutcome (2026 model)', () => {
  it('RSU at the $54M breakpoint: $4/share, $40k wages, $12,310 tax', () => {
    const o = grantOutcome(
      golden,
      { type: 'RSU', shares: 10_000, strike: 0 },
      54_000_000,
      single200,
    );
    expect(o.gross).toBeCloseTo(40_000, 6);
    expect(o.totalTax).toBeCloseTo(12_310, 6);
    expect(o.netAfterTax).toBeCloseTo(27_690, 6);
    expect(o.years.map((y) => y.when)).toEqual(['exit']);
  });

  it('ISO same-day sale at $100M: spread is ordinary income, no payroll, no AMT', () => {
    const o = grantOutcome(
      golden,
      { type: 'ISO', shares: 100_000, strike: 1 },
      100_000_000,
      single200,
    );
    const spread = 100_000 * (P100 - 1);
    expect(o.preTax).toBeCloseTo(spread, 6);
    const t = o.years[0]?.tax;
    expect(t?.federalIncome).toBeCloseTo(252_993.5227, 3);
    expect(t?.amt).toBe(0);
    expect(t?.medicare).toBe(0);
    expect(o.netAfterTax).toBeCloseTo(spread - 252_993.5227, 3);
  });

  it('ISO held 5 years (qualifying): AMT in the exercise year, long-term gain + NIIT at exit', () => {
    const o = grantOutcome(
      golden,
      {
        type: 'ISO',
        shares: 100_000,
        strike: 1,
        heldLongTerm: { fmvAtAcquisition: 2 },
        yearsHeld: 5,
      },
      100_000_000,
      single200,
    );
    const [acq, exit] = o.years;
    expect(acq?.when).toBe('acquisition');
    expect(acq?.tax.amt).toBeCloseTo(17_840, 6);
    expect(exit?.tax.federalIncome).toBeCloseTo(125_556.3636, 3);
    expect(exit?.tax.niit).toBeCloseTo(27_290.9091, 3);
    expect(exit?.tax.amt).toBe(0);
    expect(o.totalTax).toBeCloseTo(17_840 + 152_847.2727, 3);
  });

  it('ISO sold within a year is a disqualifying disposition', () => {
    const o = grantOutcome(
      golden,
      {
        type: 'ISO',
        shares: 1_000,
        strike: 1,
        heldLongTerm: { fmvAtAcquisition: 3 },
        yearsHeld: 0,
      },
      100_000_000,
      single200,
    );
    expect(o.years[0]?.income.amtAdjustment).toBe(0);
    expect(o.years[1]?.income.ordinary).toBeCloseTo(2_000, 9);
    expect(o.years[1]?.income.shortTermGain).toBeCloseTo(1_000 * (P100 - 1) - 2_000, 6);
  });

  it('QSBS-eligible RSU shares held 5 years exclude the gain', () => {
    const o = grantOutcome(
      golden,
      {
        type: 'RSU',
        shares: 100_000,
        strike: 0,
        heldLongTerm: { fmvAtAcquisition: 1 },
        yearsHeld: 5,
        qsbs: { eligible: true, issuedAfterJuly4_2025: false },
      },
      100_000_000,
      single200,
    );
    expect(o.qsbs?.exclusionRate).toBe(1);
    expect(o.years[1]?.tax.federalIncome).toBe(0);
    expect(o.years[1]?.income.excludedGain).toBeCloseTo(100_000 * (P100 - 1), 6);
  });

  it('out-of-the-money NSO is not exercised and nets zero', () => {
    const o = grantOutcome(
      golden,
      { type: 'NSO', shares: 10_000, strike: 5 },
      54_000_000,
      single200,
    );
    expect(o.realised).toBe(false);
    expect(o.netAfterTax).toBe(0);
    expect(o.totalTax).toBe(0);
  });

  it('carries the disclaimer', () => {
    expect(grantOutcome(golden, { type: 'RSU', shares: 1, strike: 0 }, 1).disclaimer).toMatch(
      /not tax/,
    );
  });
});
