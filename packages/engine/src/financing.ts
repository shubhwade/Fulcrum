/**
 * A future priced equity round, applied to a cap table before an exit.
 *
 * Conventions (standard US venture practice):
 * - Pre-money valuation is on a fully diluted basis that INCLUDES any option-pool top-up
 *   and the shares that SAFEs and notes convert into (the "option pool shuffle" and the
 *   post-money-SAFE convention), so new investors are not diluted by either.
 *   price = preMoney / (existing FD + pool top-up + conversion shares)
 * - Pool top-up: unissued pool shares are added so that unissued options equal
 *   `targetUnissuedPool` of the post-money fully diluted count. Unissued options are not
 *   paid at an exit, so they dilute the round price but are reported separately.
 * - Post-money SAFEs convert at the lower of cap / Company Capitalization (which includes
 *   the converting securities and the pool top-up) and price x (1 - discount).
 * - Notes convert principal + interest at the lower of cap / pre-round FD and
 *   price x (1 - discount).
 * - Converted SAFEs and notes become shadow series of the new preferred with a 1x
 *   preference equal to the amount converted.
 *
 * The round price, pool top-up and conversion shares depend on each other. Written in terms
 * of the pre-money fully diluted share count x (price = preMoney / x), every one of them is
 * piecewise linear in x, so the round is solved exactly, segment by segment. If the pool and
 * the converting securities would claim the whole pre-money, no price exists and it throws.
 */
import { noteAmountOwed, preConversionShares } from './convertibles';
import type { CapTable, PreferredSeries } from './types';
import { assertValid, validateCapTable } from './validate';

export interface FinancingRound {
  name: string;
  preMoney: number;
  raise: number;
  /** Unissued pool as a fraction of post-money fully diluted shares (e.g. 0.1). Default 0. */
  targetUnissuedPool?: number;
  /** Unissued pool shares that already exist before the round. Default 0. */
  existingUnissuedPool?: number;
  prefMultiple?: number;
  participating?: boolean;
  participationCap?: number;
  /** Rank of the new series (default 1: pari passu with today's most senior preferred). */
  seniorityRank?: number;
  /** Discounts for SAFEs / notes, by index (default 0). */
  safeDiscounts?: number[];
  noteDiscounts?: number[];
}

export interface Conversion {
  id: string;
  name: string;
  amount: number;
  shares: number;
  price: number;
  basis: 'cap' | 'discount' | 'round';
}

export interface FinancingResult {
  cap: CapTable;
  pricePerShare: number;
  postMoney: number;
  newShares: number;
  poolTopUp: number;
  conversions: Conversion[];
  /** Fully diluted shares (incl. unissued pool) before and after. */
  fdBefore: number;
  fdAfter: number;
  /** Fraction of fully diluted ownership a pre-round share keeps (dilution factor). */
  retained: number;
}

/** Shares issued as a function of x: the larger of a fixed count and a multiple of x. */
interface Claim {
  fixed: number;
  slope: number;
}

const sharesAt = (c: Claim, x: number): number => Math.max(c.fixed, c.slope * x);

/**
 * Smallest x with x - Σ claims(x) = existing. The left side is concave and piecewise linear
 * in x, so it is walked kink by kink. Null when no pre-money share count satisfies it.
 */
function solveShareCount(existing: number, claims: Claim[]): number | null {
  // The x from which a claim is proportional to x rather than fixed.
  const kink = (c: Claim): number => (c.slope > 0 ? c.fixed / c.slope : Infinity);
  const ends = [...new Set(claims.map(kink))]
    .filter((k) => k > 0 && k < Infinity)
    .sort((a, b) => a - b);
  let start = 0;
  for (const end of [...ends, Infinity]) {
    const from = start;
    const active = claims.filter((c) => kink(c) <= from);
    const slope = 1 - active.reduce((s, c) => s + c.slope, 0);
    const fixed = claims.filter((c) => !active.includes(c)).reduce((s, c) => s + c.fixed, 0);
    if (slope <= 1e-12) return null; // concave: later segments only get flatter
    const x = (existing + fixed) / slope;
    if (x <= end) return x;
    start = end;
  }
  return null;
}

const isFraction = (n: number): boolean => Number.isFinite(n) && n >= 0 && n < 1;

export function applyFinancing(cap: CapTable, round: FinancingRound): FinancingResult {
  assertValid(validateCapTable(cap));
  const { preMoney, raise } = round;
  if (!(Number.isFinite(preMoney) && preMoney > 0) || !(Number.isFinite(raise) && raise >= 0))
    throw new RangeError('preMoney must be > 0 and raise >= 0.');
  const target = round.targetUnissuedPool ?? 0;
  if (!isFraction(target)) throw new RangeError('targetUnissuedPool must be in [0, 1).');
  const u0 = round.existingUnissuedPool ?? 0;
  if (!(Number.isFinite(u0) && u0 >= 0))
    throw new RangeError('existingUnissuedPool must be a non-negative number.');
  const issued = preConversionShares(cap);
  if (issued <= 0) throw new RangeError('The cap table needs shares outstanding before a round.');
  const N = issued + u0;

  // Shares each instrument converts into, as a function of x = preMoney / price.
  const instruments = [
    ...(cap.notes ?? []).map((n, i) => {
      const amount = noteAmountOwed(n);
      return {
        id: `note:${i}`,
        name: n.name,
        amount,
        discount: round.noteDiscounts?.[i] ?? 0,
        capped: n.valuationCap ? { fixed: (amount * issued) / n.valuationCap, slope: 0 } : null,
      };
    }),
    ...(cap.safes ?? []).map((s, i) => ({
      id: `safe:${i}`,
      name: s.name,
      amount: s.investment,
      discount: round.safeDiscounts?.[i] ?? s.discount ?? 0,
      // Company Capitalization is x itself: it includes the pool and everything converting.
      capped: s.valuationCap ? { fixed: 0, slope: s.investment / s.valuationCap } : null,
    })),
  ].map((k) => {
    if (!isFraction(k.discount))
      throw new RangeError(`The discount of "${k.name}" must be in [0, 1).`);
    const discounted = k.amount / (preMoney * (1 - k.discount));
    const claim: Claim = {
      fixed: k.capped?.fixed ?? 0,
      slope: Math.max(discounted, k.capped?.slope ?? 0),
    };
    return { ...k, discounted, claim };
  });
  // Unissued pool after the round: the target share of the post-money, or what exists already.
  const pool: Claim = { fixed: u0, slope: (target * (preMoney + raise)) / preMoney };

  const x = solveShareCount(issued, [pool, ...instruments.map((k) => k.claim)]);
  if (x === null)
    throw new RangeError(
      'This round cannot be priced: the option pool and the converting SAFEs and notes would take the whole pre-money valuation.',
    );
  const price = preMoney / x;
  const topUp = sharesAt(pool, x) - u0;
  const convs: Conversion[] = instruments.map((k) => {
    const shares = sharesAt(k.claim, x);
    const byDiscount = k.discounted * x;
    return {
      id: k.id,
      name: k.name,
      amount: k.amount,
      shares,
      price: shares > 0 ? k.amount / shares : price * (1 - k.discount),
      basis: k.capped && shares > byDiscount ? 'cap' : k.discount > 0 ? 'discount' : 'round',
    };
  });
  const conv = convs.reduce((s, c) => s + c.shares, 0);

  const newShares = raise / price;
  const rank = round.seniorityRank ?? 1;
  const terms = {
    prefMultiple: round.prefMultiple ?? 1,
    participating: round.participating ?? false,
    seniorityRank: rank,
    ...(round.participationCap !== undefined ? { participationCap: round.participationCap } : {}),
  };
  const newSeries: PreferredSeries = {
    name: round.name,
    invested: round.raise,
    shares: newShares,
    ...terms,
  };
  const shadow: PreferredSeries[] = convs.map((c) => ({
    name: `${c.name} → ${round.name}`,
    invested: c.amount,
    shares: c.shares,
    ...terms,
    prefMultiple: 1,
  }));

  const out: CapTable = {
    debt: cap.debt.map((d) => ({ ...d })),
    preferred: [...cap.preferred.map((p) => ({ ...p })), newSeries, ...shadow],
    commonShares: cap.commonShares,
    optionPoolShares: cap.optionPoolShares,
    ...(cap.optionPoolStrike !== undefined ? { optionPoolStrike: cap.optionPoolStrike } : {}),
    safes: [],
    notes: [],
  };
  const fdBefore = N;
  const fdAfter = N + topUp + conv + newShares;
  return {
    cap: out,
    pricePerShare: price,
    postMoney: round.preMoney + round.raise,
    newShares,
    poolTopUp: topUp,
    conversions: convs,
    fdBefore,
    fdAfter,
    retained: fdBefore / fdAfter,
  };
}
