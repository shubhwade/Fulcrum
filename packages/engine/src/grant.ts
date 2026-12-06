import { TAX_DISCLAIMER } from './defaults';
import {
  DEFAULT_TAX_PROFILE,
  EMPTY_INCOME,
  incrementalTax,
  qsbsExclusion,
  type QsbsResult,
  type TaxBreakdown,
  type TaxProfile,
  type YearIncome,
} from './tax';
import type { CapTable, Grant } from './types';
import { assertValid, validateGrant, validateTaxProfile } from './validate';
import { runWaterfall, type WaterfallResult } from './waterfall';

export type TaxEventKind =
  | 'wages'
  | 'ordinary'
  | 'short-term'
  | 'long-term'
  | 'section-1202'
  | 'excluded'
  | 'amt-adjustment';

export interface TaxEvent {
  kind: TaxEventKind;
  when: 'acquisition' | 'exit';
  label: string;
  /** Income amount (may be negative for a loss or a negative AMT adjustment). */
  amount: number;
}

export interface YearTax {
  when: 'acquisition' | 'exit';
  income: YearIncome;
  tax: TaxBreakdown;
}

export interface GrantOutcome {
  /** Common price per share at this exit. */
  pricePerShare: number;
  /** Options: price above strike. RSUs: price above 0. */
  inTheMoney: boolean;
  /** Whether the grant turns into cash at this exit. */
  realised: boolean;
  /** Shares x price per share (0 if options are not exercised). */
  gross: number;
  /** Shares x strike (0 for RSUs or unexercised options). */
  exerciseCost: number;
  /** gross - exerciseCost. */
  preTax: number;
  /** Income items, by year. */
  events: TaxEvent[];
  /** Incremental tax per year (acquisition year only when shares were acquired earlier). */
  years: YearTax[];
  /** Sum of every year's incremental tax. */
  totalTax: number;
  /** preTax - totalTax. */
  netAfterTax: number;
  /** totalTax / preTax (0 when preTax <= 0). */
  effectiveTaxRate: number;
  qsbs: QsbsResult | null;
  assumptions: string[];
  disclaimer: string;
  waterfall: WaterfallResult;
}

const add = (a: YearIncome, b: Partial<YearIncome>): YearIncome => {
  const out = { ...a };
  for (const [k, v] of Object.entries(b) as [keyof YearIncome, number][]) out[k] += v;
  return out;
};

/**
 * The user's grant at an exit: gross value, exercise cost, income by year and an incremental
 * after-tax ESTIMATE using the 2026 federal model plus state presets. The grant's shares
 * must already be included in the cap table.
 *
 * - RSU at exit: settlement value is wage income (income tax + payroll).
 * - NSO at exit: spread is wage income.
 * - ISO at exit (same-day sale): disqualifying disposition, spread is ordinary income, no
 *   payroll tax and no AMT.
 * - heldLongTerm: income at acquisition (RSU vest value / NSO spread as wages; ISO bargain
 *   element as an AMT adjustment), then the gain since acquisition at exit: short-term under
 *   1 year (and an ISO becomes a disqualifying disposition), long-term otherwise, with the
 *   §1202 QSBS exclusion when eligible.
 */
export function grantOutcome(
  cap: CapTable,
  grant: Grant,
  exitValue: number,
  profile: TaxProfile = DEFAULT_TAX_PROFILE,
): GrantOutcome {
  assertValid([...validateGrant(grant), ...validateTaxProfile(profile)]);
  const waterfall = runWaterfall(cap, exitValue);
  const P = waterfall.pricePerShare;
  const { shares: n, strike: K, type } = grant;
  const held = grant.heldLongTerm;
  const isOption = type !== 'RSU';
  const effK = isOption ? K : 0;
  const inTheMoney = P > effK;
  const realised = held ? true : inTheMoney;
  const gross = realised ? n * P : 0;
  const exerciseCost = realised && isOption ? n * K : 0;
  const preTax = gross - exerciseCost;

  const events: TaxEvent[] = [];
  let acq: YearIncome = { ...EMPTY_INCOME };
  let exit: YearIncome = { ...EMPTY_INCOME };
  let qsbs: QsbsResult | null = null;
  const assumptions = ['Your grant is assumed fully vested and already counted in the cap table.'];
  const push = (
    when: TaxEvent['when'],
    kind: TaxEventKind,
    label: string,
    amount: number,
  ): void => {
    if (amount !== 0) events.push({ kind, when, label, amount });
  };

  if (!held) {
    assumptions.push(
      'Shares are acquired at the exit itself (same-day exercise and sale, or RSU settlement).',
    );
    if (realised) {
      const spread = n * (P - effK);
      if (type === 'ISO') {
        exit = add(exit, { ordinary: spread });
        push(
          'exit',
          'ordinary',
          'ISO disqualifying disposition: spread as ordinary income (no payroll, no AMT)',
          spread,
        );
      } else {
        exit = add(exit, { wages: spread });
        push(
          'exit',
          'wages',
          type === 'RSU' ? 'RSU settlement taxed as wages' : 'NSO exercise spread taxed as wages',
          spread,
        );
      }
    } else {
      assumptions.push('Options are out of the money at this exit and are not exercised.');
    }
  } else {
    const F = held.fmvAtAcquisition;
    const years = grant.yearsHeld ?? 5;
    const longTerm = years >= 1;
    const bargain = n * Math.max(0, F - K);
    assumptions.push(
      `Shares were acquired earlier at ${F.toFixed(4)}/share and held ${years} year(s) before the exit.`,
    );

    if (type === 'RSU') {
      acq = add(acq, { wages: n * F });
      push('acquisition', 'wages', 'RSU vest value taxed as wages', n * F);
    } else if (type === 'NSO') {
      acq = add(acq, { wages: bargain });
      push('acquisition', 'wages', 'NSO exercise spread taxed as wages', bargain);
    } else if (longTerm) {
      acq = add(acq, { amtAdjustment: bargain });
      push(
        'acquisition',
        'amt-adjustment',
        'ISO bargain element: AMT adjustment in the exercise year',
        bargain,
      );
    }

    // Basis for the sale.
    const basisPerShare = type === 'RSU' ? F : type === 'NSO' ? Math.max(F, K) : K;
    if (type === 'ISO' && !longTerm) {
      // Disqualifying disposition: ordinary income = lesser of the bargain element and the actual gain.
      const ord = Math.max(0, Math.min(bargain, n * (P - K)));
      exit = add(exit, { ordinary: ord, shortTermGain: n * (P - K) - ord });
      push(
        'exit',
        'ordinary',
        'ISO sold within a year: disqualifying disposition, bargain element as ordinary income',
        ord,
      );
      push('exit', 'short-term', 'Remaining gain is short-term', n * (P - K) - ord);
    } else {
      const gain = n * (P - basisPerShare);
      if (!longTerm) {
        exit = add(exit, { shortTermGain: gain });
        push(
          'exit',
          'short-term',
          'Gain since acquisition, held under a year: short-term (ordinary rates)',
          gain,
        );
      } else if (grant.qsbs?.eligible && gain > 0) {
        qsbs = qsbsExclusion(gain, n * basisPerShare, years, grant.qsbs.issuedAfterJuly4_2025);
        exit = add(exit, {
          excludedGain: qsbs.excluded,
          section1202Gain: qsbs.includible,
          longTermGain: qsbs.overCap,
        });
        push(
          'exit',
          'excluded',
          `QSBS §1202: ${Math.round(qsbs.exclusionRate * 100)}% of eligible gain excluded federally`,
          qsbs.excluded,
        );
        push('exit', 'section-1202', 'Includible §1202 gain (max 28% rate)', qsbs.includible);
        push('exit', 'long-term', 'Gain above the §1202 cap: long-term', qsbs.overCap);
        if (qsbs.exclusionRate === 0)
          assumptions.push('QSBS holding period not met: no exclusion.');
      } else {
        exit = add(exit, { longTermGain: gain });
        push('exit', 'long-term', 'Gain since acquisition: long-term capital gain', gain);
      }
      if (type === 'ISO') {
        // AMT basis includes the bargain element, so the sale reverses the exercise-year adjustment.
        exit = add(exit, { amtAdjustment: -bargain });
      }
    }
    if (n * (P - basisPerShare) < 0)
      assumptions.push(
        'The exit price is below your cost basis: a capital loss (up to $3,000 offsets ordinary income).',
      );
  }

  const yearsOut: YearTax[] = [];
  if (held) yearsOut.push({ when: 'acquisition', income: acq, tax: incrementalTax(profile, acq) });
  yearsOut.push({ when: 'exit', income: exit, tax: incrementalTax(profile, exit) });
  const totalTax = yearsOut.reduce((s, y) => s + y.tax.total, 0);

  return {
    pricePerShare: P,
    inTheMoney,
    realised,
    gross,
    exerciseCost,
    preTax,
    events,
    years: yearsOut,
    totalTax,
    netAfterTax: preTax - totalTax,
    effectiveTaxRate: preTax > 0 ? totalTax / preTax : 0,
    qsbs,
    assumptions,
    disclaimer: TAX_DISCLAIMER,
    waterfall,
  };
}
