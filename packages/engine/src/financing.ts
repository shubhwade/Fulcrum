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
 * The round price, pool top-up and conversion shares depend on each other, so they are
 * solved by fixed-point iteration (it contracts quickly; converged to 1e-12 relative).
 */
import { noteAmountOwed, preConversionShares } from './convertibles';
import type { CapTable, PreferredSeries } from './types';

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
  iterations: number;
}

export function applyFinancing(cap: CapTable, round: FinancingRound): FinancingResult {
  if (!(round.preMoney > 0) || !(round.raise >= 0))
    throw new RangeError('preMoney must be > 0 and raise >= 0.');
  const target = round.targetUnissuedPool ?? 0;
  if (target < 0 || target >= 1) throw new RangeError('targetUnissuedPool must be in [0, 1).');
  const u0 = round.existingUnissuedPool ?? 0;
  const N = preConversionShares(cap) + u0;
  const safes = cap.safes ?? [];
  const notes = cap.notes ?? [];

  let topUp = 0;
  let conv = 0;
  let price = round.preMoney / N;
  let convs: Conversion[] = [];
  let it = 0;
  for (; it < 500; it++) {
    const base = N + topUp + conv;
    const nextPrice = round.preMoney / base;
    const postFd = (round.preMoney + round.raise) / nextPrice;
    const nextTop = Math.max(0, target * postFd - u0);

    const next: Conversion[] = [];
    notes.forEach((n, i) => {
      const owed = noteAmountOwed(n);
      const d = round.noteDiscounts?.[i] ?? 0;
      const capPrice =
        n.valuationCap && n.valuationCap > 0 ? n.valuationCap / preConversionShares(cap) : Infinity;
      const discPrice = nextPrice * (1 - d);
      const p = Math.min(capPrice, discPrice);
      next.push({
        id: `note:${i}`,
        name: n.name,
        amount: owed,
        shares: owed / p,
        price: p,
        basis: p === capPrice ? 'cap' : d > 0 ? 'discount' : 'round',
      });
    });
    const companyCap = N + nextTop + conv; // includes converting securities (previous iterate)
    safes.forEach((x, i) => {
      const d = round.safeDiscounts?.[i] ?? x.discount ?? 0;
      const capPrice =
        x.valuationCap && x.valuationCap > 0 ? x.valuationCap / companyCap : Infinity;
      const discPrice = nextPrice * (1 - d);
      const p = Math.min(capPrice, discPrice);
      next.push({
        id: `safe:${i}`,
        name: x.name,
        amount: x.investment,
        shares: x.investment / p,
        price: p,
        basis: p === capPrice ? 'cap' : d > 0 ? 'discount' : 'round',
      });
    });
    const nextConv = next.reduce((s, c) => s + c.shares, 0);
    const done =
      Math.abs(nextPrice - price) <= 1e-12 * price &&
      Math.abs(nextTop - topUp) <= 1e-9 * Math.max(1, topUp) &&
      Math.abs(nextConv - conv) <= 1e-9 * Math.max(1, conv);
    price = nextPrice;
    topUp = nextTop;
    conv = nextConv;
    convs = next;
    if (done && it > 0) break;
  }

  const newShares = round.raise / price;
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
    iterations: it + 1,
  };
}
