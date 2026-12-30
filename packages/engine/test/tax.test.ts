/**
 * 2026 federal model. Expected values were worked by hand. `tax.reference.test.ts` checks the
 * same model against an independent implementation over random incomes.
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
    expect(t.amt).toBeCloseTo(12_830, 6); // TMT 26% x 100,000 + 176,920 = 202,920, less regular 190,090
    expect(t.niit).toBeCloseTo(34_200, 6); // 3.8% x (1.1M - 200k)
    expect(t.total).toBeCloseTo(223_950, 6);
  });

  it('ISO exercise-year AMT: $100k bargain element on $200k wages', () => {
    const t = incrementalTax(
      { filingStatus: 'single', wages: 200_000, state: 'none' },
      ev({ amtAdjustment: 100_000 }),
    );
    expect(t.federalIncome).toBe(0);
    expect(t.amt).toBeCloseTo(17_840, 6); // 26% x (300k - 90.1k) - 36,734
  });

  it('$1M of 28%-rate §1202 gain on $200k (single) fills the 24% bracket before the flat 28%', () => {
    const t = incrementalTax(
      { filingStatus: 'single', wages: 200_000, state: 'none' },
      ev({ section1202Gain: 1_000_000 }),
    );
    // Taxable wages 183,900. 24% x (201,775 - 183,900) + 28% x (1,000,000 - 17,875)
    expect(t.federalIncome).toBeCloseTo(4_290 + 274_995, 6);
  });

  it('limits a net capital loss to $3,000 against ordinary income, short- or long-term', () => {
    const p = { filingStatus: 'single', wages: 200_000, state: 'none' } as const;
    for (const loss of [{ shortTermGain: -100_000 }, { longTermGain: -100_000 }])
      expect(incrementalTax(p, ev(loss)).total).toBeCloseTo(-720, 6); // 24% x 3,000
    const both = incrementalTax(p, ev({ shortTermGain: -100_000, longTermGain: -100_000 }));
    expect(both.total).toBeCloseTo(-720, 6);
  });

  it('nets losses against the gains of the same event, for every tax', () => {
    const p = { filingStatus: 'single', wages: 200_000, state: 'NY' } as const;
    const net = (a: Partial<YearIncome>, b: Partial<YearIncome>): void =>
      expect(incrementalTax(p, ev(a))).toEqual(incrementalTax(p, ev(b)));
    net({ shortTermGain: 200_000, longTermGain: -100_000 }, { shortTermGain: 100_000 });
    net({ shortTermGain: -100_000, longTermGain: 250_000 }, { longTermGain: 150_000 });
    net({ shortTermGain: -50_000, section1202Gain: 80_000 }, { section1202Gain: 30_000 });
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
