/**
 * SAFEs and convertible notes at a liquidity event (a sale of the company before they
 * convert in a priced round).
 *
 * Post-money SAFE (YC form): the holder receives the greater of
 *   (i)  the Cash-Out Amount (its purchase amount), or
 *   (ii) the Conversion Amount: purchase amount / Liquidity Price common-equivalent shares,
 *        where Liquidity Price = Post-Money Valuation Cap / Liquidity Capitalization.
 * It ranks junior to debt (including notes) and on par with standard non-participating
 * preferred: exactly a 1x non-participating claim. Liquidity Capitalization includes all
 * outstanding stock, options and the converting securities themselves, so with total
 * cap-ratio f = Σ purchase_i / cap_i the SAFE shares solve S = f (N + S), i.e.
 * S_total = N f / (1 - f), and each SAFE owns purchase_i / cap_i of the result.
 *
 * Convertible note: at a liquidity event the holder is typically entitled to the greater
 * of a repayment (principal + accrued interest, times a `repaymentMultiple`, often 1x or
 * 2x) or conversion at the valuation cap into common. The cap is treated as pre-money:
 * conversion price = cap / fully diluted shares before the notes and SAFEs convert.
 * Notes rank behind all debt tranches and ahead of preferred stock and SAFEs.
 */
import type { CapTable } from './types';

export interface Safe {
  name: string;
  /** Purchase amount. */
  investment: number;
  /** Post-money valuation cap. Without a cap the SAFE can only cash out (1x). */
  valuationCap?: number;
  /** Discount (e.g. 0.2). Informational at a liquidity event; used in priced-round conversion. */
  discount?: number;
  /** Seniority rank alongside preferred series (default: the most junior preferred rank). */
  seniorityRank?: number;
}

export interface ConvertibleNote {
  name: string;
  principal: number;
  /** Simple annual interest rate, e.g. 0.06. */
  interestRate: number;
  /** Years of interest accrued to the exit. */
  yearsAccrued: number;
  /** Pre-money valuation cap for conversion. Without a cap the note is repaid only. */
  valuationCap?: number;
  /** Repayment multiple of principal + interest at a liquidity event (default 1). */
  repaymentMultiple?: number;
}

export interface ConvertedClaim {
  id: string;
  name: string;
  cls: 'safe' | 'note';
  /** Amount owed if the holder does not convert. */
  claim: number;
  /** Common-equivalent shares if the holder converts. */
  shares: number;
  rank: number;
}

/** Fully diluted shares before any SAFE or note converts. */
export function preConversionShares(cap: CapTable): number {
  return cap.commonShares + cap.optionPoolShares + cap.preferred.reduce((s, p) => s + p.shares, 0);
}

export function noteAmountOwed(n: ConvertibleNote): number {
  return n.principal * (1 + n.interestRate * n.yearsAccrued);
}

/** Map SAFEs and notes onto non-participating claims with conversion shares. */
export function convertibleClaims(cap: CapTable): ConvertedClaim[] {
  const N = preConversionShares(cap);
  const juniorPrefRank = cap.preferred.length
    ? Math.max(...cap.preferred.map((p) => p.seniorityRank))
    : 1;
  const out: ConvertedClaim[] = [];

  (cap.notes ?? []).forEach((n, i) => {
    const owed = noteAmountOwed(n);
    out.push({
      id: `note:${i}`,
      name: n.name,
      cls: 'note',
      claim: owed * (n.repaymentMultiple ?? 1),
      shares: n.valuationCap && n.valuationCap > 0 ? (owed * N) / n.valuationCap : 0,
      rank: 0.5, // behind every debt tranche, ahead of preferred rank 1
    });
  });

  const safes = cap.safes ?? [];
  const noteShares = out.reduce((s, c) => s + c.shares, 0);
  const f = safes.reduce(
    (s, x) => s + (x.valuationCap && x.valuationCap > 0 ? x.investment / x.valuationCap : 0),
    0,
  );
  // Liquidity Capitalization includes converting notes; SAFEs own f of the post-money total.
  const base = N + noteShares;
  const total = f < 1 ? base / (1 - f) : Infinity;
  safes.forEach((x, i) => {
    const frac = x.valuationCap && x.valuationCap > 0 ? x.investment / x.valuationCap : 0;
    out.push({
      id: `safe:${i}`,
      name: x.name,
      cls: 'safe',
      claim: x.investment,
      shares: Number.isFinite(total) ? frac * total : 0,
      rank: x.seniorityRank ?? juniorPrefRank,
    });
  });
  return out;
}
