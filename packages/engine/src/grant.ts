import { DEFAULT_TAX_PARAMS, TAX_DISCLAIMER } from './defaults';
import type { CapTable, Grant, TaxParams } from './types';
import { assertValid, validateGrant, validateTaxParams } from './validate';
import { runWaterfall, type WaterfallResult } from './waterfall';

export type TaxEventKind = 'ordinary' | 'capital-gain' | 'amt';

export interface TaxEvent {
  kind: TaxEventKind;
  /** When the tax is triggered. */
  when: 'acquisition' | 'exit';
  label: string;
  /** Amount the rate is applied to. */
  base: number;
  /** Combined rate applied (decimal). */
  rate: number;
  tax: number;
  note?: string;
}

export interface GrantOutcome {
  /** Common price per share at this exit. */
  pricePerShare: number;
  /** Options: is the price above the strike? RSUs: always true when the price is > 0. */
  inTheMoney: boolean;
  /** Whether the grant is converted into cash at this exit. */
  realised: boolean;
  /** Shares x price per share (0 if options are not exercised). */
  gross: number;
  /** Shares x strike (0 for RSUs or unexercised options). */
  exerciseCost: number;
  /** gross - exerciseCost. */
  preTax: number;
  events: TaxEvent[];
  totalTax: number;
  /** preTax - totalTax. */
  netAfterTax: number;
  /** totalTax / preTax (0 when preTax is 0). */
  effectiveTaxRate: number;
  assumptions: string[];
  disclaimer: string;
  waterfall: WaterfallResult;
}

/**
 * Outcome of the user's grant at an exit: gross value, exercise cost, taxable events and an
 * after-tax ESTIMATE. The grant's shares must already be included in the cap table.
 *
 * Treatment (simplified US federal model, see `TaxParams`):
 * - RSU at exit: value taxed as ordinary income (+ payroll).
 * - NSO at exit: spread (price - strike) taxed as ordinary income (+ payroll).
 * - ISO at exit (same-day sale = disqualifying disposition): spread taxed as ordinary
 *   income, no payroll tax, no AMT.
 * - heldLongTerm: income at acquisition (RSU vest value / NSO spread) as ordinary; gain
 *   after acquisition as long-term capital gain (+ NIIT). ISO qualifying disposition:
 *   whole gain over strike is long-term; the bargain element at exercise is an AMT
 *   preference item, estimated as amtRate x (bargain - exemption). That AMT is an
 *   upper-bound estimate (regular tax interplay and credits are not modelled) and is
 *   included in totalTax because it is cash paid.
 * - Capital losses are reported as a zero-tax event (no offset modelled).
 */
export function grantOutcome(
  cap: CapTable,
  grant: Grant,
  exitValue: number,
  taxParams: TaxParams = DEFAULT_TAX_PARAMS,
): GrantOutcome {
  assertValid([...validateGrant(grant), ...validateTaxParams(taxParams)]);
  const waterfall = runWaterfall(cap, exitValue);
  const price = waterfall.pricePerShare;
  const { shares, strike, type } = grant;
  const held = grant.heldLongTerm;
  const tx = taxParams;
  const ordinaryWageRate = tx.ordinaryRate + tx.stateRate + tx.payrollRate;
  const ordinaryNoPayrollRate = tx.ordinaryRate + tx.stateRate;
  const capGainRate = tx.ltcgRate + tx.niitRate + tx.stateRate;
  const assumptions: string[] = [
    'Your grant is assumed to be fully vested and already counted in the cap table.',
  ];

  const isOption = type !== 'RSU';
  const effectiveStrike = isOption ? strike : 0;
  const inTheMoney = price > effectiveStrike;
  // Already-acquired shares are always sold; unexercised options are only exercised if in the money.
  const realised = held ? true : inTheMoney;

  const gross = realised ? shares * price : 0;
  const exerciseCost = realised && isOption ? shares * strike : 0;
  const preTax = gross - exerciseCost;
  const events: TaxEvent[] = [];
  const ev = (e: Omit<TaxEvent, 'tax'>): void => {
    events.push({ ...e, tax: Math.max(0, e.base) * e.rate });
  };

  if (!held) {
    assumptions.push(
      'Shares are acquired at the exit itself (same-day exercise and sale, or RSU settlement).',
    );
    if (realised) {
      const spread = shares * (price - effectiveStrike);
      if (type === 'RSU')
        ev({
          kind: 'ordinary',
          when: 'exit',
          label: 'RSU settlement taxed as ordinary income',
          base: spread,
          rate: ordinaryWageRate,
          note: 'Includes payroll (Medicare) tax.',
        });
      else if (type === 'NSO')
        ev({
          kind: 'ordinary',
          when: 'exit',
          label: 'NSO exercise spread taxed as ordinary income',
          base: spread,
          rate: ordinaryWageRate,
          note: 'Includes payroll (Medicare) tax.',
        });
      else
        ev({
          kind: 'ordinary',
          when: 'exit',
          label: 'ISO disqualifying disposition: spread taxed as ordinary income',
          base: spread,
          rate: ordinaryNoPayrollRate,
          note: 'Same-day sale; no payroll tax and no AMT.',
        });
    } else {
      assumptions.push('Options are out of the money at this exit and are not exercised.');
    }
  } else {
    const fmv = held.fmvAtAcquisition;
    assumptions.push(
      'Shares were acquired earlier and held long enough for long-term capital-gains treatment.',
    );
    if (type === 'RSU') {
      ev({
        kind: 'ordinary',
        when: 'acquisition',
        label: 'RSU vest value taxed as ordinary income',
        base: shares * fmv,
        rate: ordinaryWageRate,
      });
      ev({
        kind: 'capital-gain',
        when: 'exit',
        label: 'Gain since vest taxed as long-term capital gain',
        base: shares * (price - fmv),
        rate: capGainRate,
      });
    } else if (type === 'NSO') {
      const bargain = shares * Math.max(0, fmv - strike);
      ev({
        kind: 'ordinary',
        when: 'acquisition',
        label: 'NSO exercise spread taxed as ordinary income',
        base: bargain,
        rate: ordinaryWageRate,
      });
      ev({
        kind: 'capital-gain',
        when: 'exit',
        label: 'Gain since exercise taxed as long-term capital gain',
        base: shares * (price - Math.max(fmv, strike)),
        rate: capGainRate,
      });
    } else {
      const bargain = shares * Math.max(0, fmv - strike);
      events.push({
        kind: 'amt',
        when: 'acquisition',
        label: 'AMT on ISO bargain element (estimate)',
        base: Math.max(0, bargain - tx.amtExemption),
        rate: tx.amtRate,
        tax: Math.max(0, bargain - tx.amtExemption) * tx.amtRate,
        note: 'Upper-bound estimate: regular-tax interplay, exemption phase-out and future AMT credits are not modelled.',
      });
      ev({
        kind: 'capital-gain',
        when: 'exit',
        label: 'Qualifying disposition: gain over strike taxed as long-term capital gain',
        base: shares * (price - strike),
        rate: capGainRate,
      });
    }
    const loss = shares * (price - Math.max(fmv, effectiveStrike));
    if (loss < 0)
      assumptions.push(
        'The exit price is below your cost basis: a capital loss, whose tax offset is not modelled.',
      );
  }

  const totalTax = events.reduce((s, e) => s + e.tax, 0);
  return {
    pricePerShare: price,
    inTheMoney,
    realised,
    gross,
    exerciseCost,
    preTax,
    events,
    totalTax,
    netAfterTax: preTax - totalTax,
    effectiveTaxRate: preTax > 0 ? totalTax / preTax : 0,
    assumptions,
    disclaimer: TAX_DISCLAIMER,
    waterfall,
  };
}
