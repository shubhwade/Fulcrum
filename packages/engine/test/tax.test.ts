/**
 * 2026 federal model. Expected values were worked by hand and cross-checked with an
 * independent Python implementation of Rev. Proc. 2025-32 (see docs: Tax model).
 */
import { describe, expect, it } from 'vitest';
import {
  EMPTY_INCOME,
  bracketTax,
  FEDERAL_2026,
  incrementalTax,
  qsbsExclusion,
  type YearIncome,
} from '../src';

const ev = (p: Partial<YearIncome>): YearIncome => ({ ...EMPTY_INCOME, ...p });

describe('brackets', () => {
  it('single 2026: $183,900 taxable -> $36,734', () => {
    // 10% x 12,400 + 12% x 38,000 + 22% x 55,300 + 24% x 78,200
    expect(bracketTax(183_900, FEDERAL_2026.brackets.single)).toBeCloseTo(36_734, 6);
  });
  it('mfj 2026: $67,800 taxable -> $7,640', () => {
    expect(bracketTax(67_800, FEDERAL_2026.brackets.mfj)).toBeCloseTo(7_640, 6);
  });
});

describe('incrementalTax', () => {
  it('$40k of RSU wages on a $200k salary (single): income tax, Medicare and Additional Medicare', () => {
    const t = incrementalTax(
      { filingStatus: 'single', wages: 200_000, state: 'none' },
      ev({ wages: 40_000 }),
    );
    expect(t.federalIncome).toBeCloseTo(11_370, 6);
    expect(t.amt).toBe(0);
    expect(t.socialSecurity).toBe(0); // salary already above the $184,500 wage base
    expect(t.medicare).toBeCloseTo(580, 6);
    expect(t.additionalMedicare).toBeCloseTo(360, 6);
    expect(t.total).toBeCloseTo(12_310, 6);
  });

  it('$50k NSO spread on $100k (mfj): Social Security up to the wage base', () => {
    const t = incrementalTax(
      { filingStatus: 'mfj', wages: 100_000, state: 'none' },
      ev({ wages: 50_000 }),
    );
    expect(t.federalIncome).toBeCloseTo(7_700, 6);
    expect(t.socialSecurity).toBeCloseTo(3_100, 6);
    expect(t.medicare).toBeCloseTo(725, 6);
    expect(t.total).toBeCloseTo(11_525, 6);
  });

  it('$1M long-term gain on $100k (single): gain stacking, NIIT, and AMT from the lost deduction', () => {
    const t = incrementalTax(
      { filingStatus: 'single', wages: 100_000, state: 'none' },
      ev({ longTermGain: 1_000_000 }),
    );
    expect(t.federalIncome).toBeCloseTo(176_920, 6); // 15% x 461,600 + 20% x 538,400
    expect(t.amt).toBeCloseTo(13_635, 6); // TMT 203,725 - regular 190,090
    expect(t.niit).toBeCloseTo(34_200, 6); // 3.8% x (1.1M - 200k)
    expect(t.total).toBeCloseTo(224_755, 6);
  });

  it('ISO exercise-year AMT: $100k bargain element on $200k wages', () => {
    const t = incrementalTax(
      { filingStatus: 'single', wages: 200_000, state: 'none' },
      ev({ amtAdjustment: 100_000 }),
    );
    expect(t.federalIncome).toBe(0);
    expect(t.amt).toBeCloseTo(17_840, 6); // 26% x (300k - 90.1k) - 36,734
  });

  it('California taxes the federally excluded QSBS gain and adds SDI on wages', () => {
    const t = incrementalTax(
      { filingStatus: 'single', wages: 0, state: 'CA' },
      ev({ excludedGain: 1_000_000, wages: 10_000 }),
    );
    expect(t.state).toBeCloseTo(1_000_000 * 0.133 + 10_000 * 0.133 + 10_000 * 0.013, 6);
  });

  it('a conforming state does not tax the excluded gain', () => {
    const t = incrementalTax(
      { filingStatus: 'single', wages: 0, state: 'NJ' },
      ev({ excludedGain: 1_000_000 }),
    );
    expect(t.state).toBe(0);
  });
});

describe('qsbsExclusion (§1202)', () => {
  it('post-July-2025 stock: 100% at 5 years, capped at $15M', () => {
    expect(qsbsExclusion(20e6, 100e3, 5, true)).toEqual({
      exclusionRate: 1,
      eligibleGain: 15e6,
      excluded: 15e6,
      includible: 0,
      overCap: 5e6,
    });
  });
  it('post-July-2025 stock: 75% at 4 years', () => {
    const q = qsbsExclusion(20e6, 100e3, 4, true);
    expect(q.excluded).toBe(11.25e6);
    expect(q.includible).toBe(3.75e6);
  });
  it('pre-July-2025 stock: nothing before 5 years; $10M or 10x basis cap after', () => {
    expect(qsbsExclusion(20e6, 100e3, 4, false).excluded).toBe(0);
    expect(qsbsExclusion(20e6, 1.5e6, 5, false).eligibleGain).toBe(15e6); // 10x basis beats $10M
  });
});
