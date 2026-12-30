/**
 * US individual tax model, tax year 2026.
 *
 * Every figure is from IRS Rev. Proc. 2025-32 (2026 inflation adjustments incl. the One Big
 * Beautiful Bill Act), the SSA 2026 wage base, IRC §1411 (NIIT), §3101(b)(2) (Additional
 * Medicare Tax), §55 (AMT) and §1202 (QSBS, as amended July 2025). See docs/tax for sources.
 *
 * Method: an event's tax is INCREMENTAL. We compute the year's tax with your other income
 * (wages) and without the event, then with it, and report the difference. Federal regular
 * tax uses the progressive brackets with capital-gain stacking (IRC §1(h), the Schedule D Tax
 * Worksheet method); AMT follows Form 6251 Part III,
 * including the 2026 50% exemption phase-out. This is a planning ESTIMATE, not advice.
 *
 * Not modelled: itemised deductions, credits (incl. the AMT credit carryforward), other
 * investment income, state brackets (states use a flat top marginal rate), local taxes other
 * than NYC, capital-loss carryforwards and wash sales.
 */

export type FilingStatus = 'single' | 'mfj';

interface Bracket {
  upTo: number;
  rate: number;
}

export const FEDERAL_2026 = {
  year: 2026,
  brackets: {
    single: [
      { upTo: 12_400, rate: 0.1 },
      { upTo: 50_400, rate: 0.12 },
      { upTo: 105_700, rate: 0.22 },
      { upTo: 201_775, rate: 0.24 },
      { upTo: 256_225, rate: 0.32 },
      { upTo: 640_600, rate: 0.35 },
      { upTo: Infinity, rate: 0.37 },
    ],
    mfj: [
      { upTo: 24_800, rate: 0.1 },
      { upTo: 100_800, rate: 0.12 },
      { upTo: 211_400, rate: 0.22 },
      { upTo: 403_550, rate: 0.24 },
      { upTo: 512_450, rate: 0.32 },
      { upTo: 768_700, rate: 0.35 },
      { upTo: Infinity, rate: 0.37 },
    ],
  } satisfies Record<FilingStatus, Bracket[]>,
  standardDeduction: { single: 16_100, mfj: 32_200 },
  /** Top of the 0% and 15% long-term capital gain bands (taxable income). */
  ltcg: {
    single: { zeroUpTo: 49_450, fifteenUpTo: 545_500 },
    mfj: { zeroUpTo: 98_900, fifteenUpTo: 613_700 },
  },
  amt: {
    exemption: { single: 90_100, mfj: 140_200 },
    phaseoutStart: { single: 500_000, mfj: 1_000_000 },
    phaseoutRate: 0.5,
    rate26UpTo: 244_500,
  },
  niit: { rate: 0.038, threshold: { single: 200_000, mfj: 250_000 } },
  medicare: {
    rate: 0.0145,
    additionalRate: 0.009,
    additionalThreshold: { single: 200_000, mfj: 250_000 },
  },
  socialSecurity: { rate: 0.062, wageBase: 184_500 },
  /** Max rate on the includible part of a partially excluded §1202 gain. */
  section1202Rate: 0.28,
} as const;

export type StateId = 'none' | 'CA' | 'NY' | 'NYC' | 'MA' | 'NJ' | 'custom';

export interface StateTax {
  id: StateId;
  name: string;
  /** Rate on ordinary income and short-term gains (top marginal, an approximation). */
  ordinaryRate: number;
  /** Rate on long-term gains. */
  capitalGainsRate: number;
  /** Extra employee payroll tax on wages (e.g. California SDI, uncapped since 2024). */
  wagePayrollRate: number;
  /** Does the state follow the federal §1202 QSBS exclusion? */
  qsbsConforms: boolean;
  note: string;
}

export const STATE_PRESETS: Record<Exclude<StateId, 'custom'>, StateTax> = {
  none: {
    id: 'none',
    name: 'No state income tax',
    ordinaryRate: 0,
    capitalGainsRate: 0,
    wagePayrollRate: 0,
    qsbsConforms: true,
    note: 'e.g. Texas, Florida, Nevada. Washington taxes long-term gains separately: use Custom.',
  },
  CA: {
    id: 'CA',
    name: 'California',
    ordinaryRate: 0.133,
    capitalGainsRate: 0.133,
    wagePayrollRate: 0.013,
    qsbsConforms: false,
    note: '13.3% top rate incl. the 1% mental-health surcharge; 1.3% SDI on wages; no QSBS conformity.',
  },
  NY: {
    id: 'NY',
    name: 'New York State',
    ordinaryRate: 0.109,
    capitalGainsRate: 0.109,
    wagePayrollRate: 0,
    qsbsConforms: true,
    note: '10.9% top rate.',
  },
  NYC: {
    id: 'NYC',
    name: 'New York City resident',
    ordinaryRate: 0.109 + 0.03876,
    capitalGainsRate: 0.109 + 0.03876,
    wagePayrollRate: 0,
    qsbsConforms: true,
    note: '10.9% state + 3.876% city top rates.',
  },
  MA: {
    id: 'MA',
    name: 'Massachusetts',
    ordinaryRate: 0.09,
    capitalGainsRate: 0.09,
    wagePayrollRate: 0,
    qsbsConforms: true,
    note: '5% + 4% surtax on income above ~$1.1M (applied here at the top marginal rate).',
  },
  NJ: {
    id: 'NJ',
    name: 'New Jersey',
    ordinaryRate: 0.1075,
    capitalGainsRate: 0.1075,
    wagePayrollRate: 0,
    qsbsConforms: true,
    note: '10.75% top rate; conforms to §1202 from 2026.',
  },
};

export interface TaxProfile {
  filingStatus: FilingStatus;
  /** Other wages / ordinary income in each relevant year (e.g. salary). */
  wages: number;
  state: StateId;
  /** Used when `state` is 'custom'. */
  customState?: { ordinaryRate: number; capitalGainsRate: number; qsbsConforms: boolean };
}

export const DEFAULT_TAX_PROFILE: Readonly<TaxProfile> = Object.freeze({
  filingStatus: 'single',
  wages: 200_000,
  state: 'none',
});

export function stateFor(p: TaxProfile): StateTax {
  if (p.state === 'custom') {
    const c = p.customState ?? { ordinaryRate: 0, capitalGainsRate: 0, qsbsConforms: true };
    return { id: 'custom', name: 'Custom', ...c, wagePayrollRate: 0, note: 'Your own flat rates.' };
  }
  return STATE_PRESETS[p.state];
}

/** Income created by an event in one tax year. All amounts >= 0 except `amtAdjustment` and gains. */
export interface YearIncome {
  /** Wage income subject to payroll tax (RSU vest/settlement, NSO spread). */
  wages: number;
  /** Ordinary income NOT subject to payroll (ISO disqualifying disposition). */
  ordinary: number;
  shortTermGain: number;
  longTermGain: number;
  /** Includible part of a partially excluded §1202 gain (taxed at max 28%). */
  section1202Gain: number;
  /** §1202 gain excluded federally (states that don't conform tax it). */
  excludedGain: number;
  /** AMT-only income adjustment (ISO bargain element; negative in the sale year). */
  amtAdjustment: number;
}

export const EMPTY_INCOME: YearIncome = {
  wages: 0,
  ordinary: 0,
  shortTermGain: 0,
  longTermGain: 0,
  section1202Gain: 0,
  excludedGain: 0,
  amtAdjustment: 0,
};

export interface TaxBreakdown {
  federalIncome: number;
  amt: number;
  niit: number;
  socialSecurity: number;
  medicare: number;
  additionalMedicare: number;
  state: number;
  total: number;
}

/** Tax on `income` through progressive brackets. */
export function bracketTax(income: number, brackets: readonly Bracket[]): number {
  let tax = 0;
  let lower = 0;
  for (const b of brackets) {
    if (income <= lower) break;
    tax += (Math.min(income, b.upTo) - lower) * b.rate;
    lower = b.upTo;
  }
  return tax;
}

/**
 * Tax on `gain` at the 0 / 15 / 20% rates (IRC §1(h)(1)(B)-(D)).
 *
 * The 0% band is what is left of `zeroUpTo` above `below` (taxable income without the
 * gain). The 15% band is what is left of `fifteenUpTo` above `atOrdinaryRates` (the income
 * taxed at ordinary rates) plus the 0% amount. The two only differ when part of a §1202
 * gain is taxed at the flat 28% rate.
 */
function preferentialTax(
  gain: number,
  below: number,
  atOrdinaryRates: number,
  status: FilingStatus,
): number {
  if (gain <= 0) return 0;
  const { zeroUpTo, fifteenUpTo } = FEDERAL_2026.ltcg[status];
  const zero = Math.min(gain, Math.max(0, zeroUpTo - below));
  const fifteen = Math.min(gain - zero, Math.max(0, fifteenUpTo - atOrdinaryRates - zero));
  return fifteen * 0.15 + (gain - zero - fifteen) * 0.2;
}

interface Totals {
  ordinary: number; // wages + ordinary + short-term
  g1202: number;
  ltcg: number;
  amtAdjustment: number;
}

interface RegularTax {
  tax: number;
  /** Taxable income without the 0/15/20% gains (Schedule D Tax Worksheet, line 14). */
  below: number;
  /** Taxable income taxed at ordinary rates (Schedule D Tax Worksheet, line 21). */
  atOrdinaryRates: number;
}

/** Regular tax with capital gains at their preferential rates (IRC §1(h)(1)). */
function regularTax(t: Totals, status: FilingStatus): RegularTax {
  const brackets = FEDERAL_2026.brackets[status];
  let deduction: number = FEDERAL_2026.standardDeduction[status];
  const ord = Math.max(0, t.ordinary - deduction);
  deduction = Math.max(0, deduction - t.ordinary);
  const g28 = Math.max(0, t.g1202 - deduction);
  deduction = Math.max(0, deduction - t.g1202);
  const lt = Math.max(0, t.ltcg - deduction);
  // A 28%-rate gain first fills the brackets below 28%; only the rest pays the flat 28%.
  const below28 = brackets.reduce(
    (top, b) => (b.rate < FEDERAL_2026.section1202Rate ? b.upTo : top),
    0,
  );
  const below = ord + g28;
  const atOrdinaryRates = Math.max(ord, Math.min(below, below28));
  return {
    tax:
      bracketTax(atOrdinaryRates, brackets) +
      (below - atOrdinaryRates) * FEDERAL_2026.section1202Rate +
      preferentialTax(lt, below, atOrdinaryRates, status),
    below,
    atOrdinaryRates,
  };
}

function amtRates(base: number): number {
  const { rate26UpTo } = FEDERAL_2026.amt;
  return Math.min(base, rate26UpTo) * 0.26 + Math.max(0, base - rate26UpTo) * 0.28;
}

/**
 * Tentative minimum tax (Form 6251 Part III, capital gains at preferential rates). The 0%
 * and 15% bands are measured from the REGULAR taxable income (Form 6251 lines 20 and 27),
 * not from the AMT base.
 */
function tentativeMinimumTax(t: Totals, regular: RegularTax, status: FilingStatus): number {
  const a = FEDERAL_2026.amt;
  const amti = t.ordinary + t.amtAdjustment + t.g1202 + t.ltcg;
  const exemption = Math.max(
    0,
    a.exemption[status] - a.phaseoutRate * Math.max(0, amti - a.phaseoutStart[status]),
  );
  const base = Math.max(0, amti - exemption);
  const lt = Math.min(Math.max(0, t.ltcg), base);
  const rest = base - lt;
  const split =
    amtRates(rest) + preferentialTax(lt, regular.below, regular.atOrdinaryRates, status);
  return Math.min(amtRates(base), split);
}

/** Federal income tax including AMT for a whole year. */
function federal(t: Totals, status: FilingStatus): { regular: number; amt: number } {
  const regular = regularTax(t, status);
  return {
    regular: regular.tax,
    amt: Math.max(0, tentativeMinimumTax(t, regular, status) - regular.tax),
  };
}

/** Net capital loss that may offset ordinary income in one year (IRC §1211(b)). */
const CAPITAL_LOSS_LIMIT = 3_000;

interface NetGains {
  shortTerm: number;
  g1202: number;
  longTerm: number;
  /** Net capital loss allowed against ordinary income this year. The rest is not modelled. */
  allowedLoss: number;
}

/** Net an event's gains and losses against each other (Schedule D), then apply the loss limit. */
function netGains(event: YearIncome): NetGains {
  let shortTerm = event.shortTermGain;
  let longTerm = event.longTermGain;
  let g1202 = event.section1202Gain;
  let loss = Math.max(0, -shortTerm) + Math.max(0, -longTerm);
  shortTerm = Math.max(0, shortTerm);
  longTerm = Math.max(0, longTerm);
  // Losses absorb the highest-taxed long-term gain first (28% group), then the other groups.
  const absorb = (gain: number): number => {
    const used = Math.min(gain, loss);
    loss -= used;
    return gain - used;
  };
  g1202 = absorb(g1202);
  longTerm = absorb(longTerm);
  shortTerm = absorb(shortTerm);
  return { shortTerm, g1202, longTerm, allowedLoss: Math.min(loss, CAPITAL_LOSS_LIMIT) };
}

/**
 * Incremental tax caused by `event` in one year, on top of `profile.wages`.
 */
export function incrementalTax(profile: TaxProfile, event: YearIncome): TaxBreakdown {
  const status = profile.filingStatus;
  const w = Math.max(0, profile.wages);
  const base: Totals = { ordinary: w, g1202: 0, ltcg: 0, amtAdjustment: 0 };
  const g = netGains(event);
  const withEvent: Totals = {
    ordinary: w + event.wages + event.ordinary + g.shortTerm - g.allowedLoss,
    g1202: g.g1202,
    ltcg: g.longTerm,
    amtAdjustment: event.amtAdjustment,
  };
  const f0 = federal(base, status);
  const f1 = federal(withEvent, status);

  // NIIT on investment income (gains), above the MAGI threshold.
  const nii = g.shortTerm + g.longTerm + g.g1202;
  const magi = w + event.wages + event.ordinary + nii - g.allowedLoss;
  const niitThreshold = FEDERAL_2026.niit.threshold[status];
  const niit = FEDERAL_2026.niit.rate * Math.max(0, Math.min(nii, magi - niitThreshold));

  // Employee payroll on wage income.
  const ss = FEDERAL_2026.socialSecurity;
  const socialSecurity = ss.rate * Math.max(0, Math.min(event.wages, ss.wageBase - w));
  const med = FEDERAL_2026.medicare;
  const medicare = med.rate * event.wages;
  const thr = med.additionalThreshold[status];
  const additionalMedicare =
    med.additionalRate * (Math.max(0, w + event.wages - thr) - Math.max(0, w - thr));

  const st = stateFor(profile);
  const state =
    st.ordinaryRate * (event.wages + event.ordinary + g.shortTerm) +
    st.capitalGainsRate * (g.longTerm + g.g1202 + (st.qsbsConforms ? 0 : event.excludedGain)) +
    st.wagePayrollRate * event.wages;

  const out = {
    federalIncome: f1.regular - f0.regular,
    amt: f1.amt - f0.amt,
    niit,
    socialSecurity,
    medicare,
    additionalMedicare,
    state,
    total: 0,
  };
  out.total =
    out.federalIncome +
    out.amt +
    out.niit +
    out.socialSecurity +
    out.medicare +
    out.additionalMedicare +
    out.state;
  return out;
}

export interface QsbsResult {
  exclusionRate: number;
  /** Gain eligible for exclusion after the per-issuer cap. */
  eligibleGain: number;
  excluded: number;
  /** Includible part of eligible gain (post-July-2025 partial exclusion), taxed at max 28%. */
  includible: number;
  /** Gain above the cap: ordinary long-term gain. */
  overCap: number;
}

/**
 * §1202 exclusion. Pre-OBBBA stock (issued on or before 4 July 2025): 100% after 5 years,
 * $10M cap. Post-OBBBA stock: 50% / 75% / 100% after 3 / 4 / 5 years, $15M cap. Either
 * way the cap is the greater of that amount or 10x basis.
 */
export function qsbsExclusion(
  gain: number,
  basis: number,
  yearsHeld: number,
  issuedAfterJuly4_2025: boolean,
): QsbsResult {
  const rate = issuedAfterJuly4_2025
    ? yearsHeld >= 5
      ? 1
      : yearsHeld >= 4
        ? 0.75
        : yearsHeld >= 3
          ? 0.5
          : 0
    : yearsHeld >= 5
      ? 1
      : 0;
  const capAmount = Math.max(
    issuedAfterJuly4_2025 ? 15_000_000 : 10_000_000,
    10 * Math.max(0, basis),
  );
  const g = Math.max(0, gain);
  const eligibleGain = rate > 0 ? Math.min(g, capAmount) : 0;
  const excluded = eligibleGain * rate;
  return {
    exclusionRate: rate,
    eligibleGain,
    excluded,
    includible: eligibleGain - excluded,
    overCap: g - eligibleGain,
  };
}
