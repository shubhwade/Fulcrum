/**
 * Internal normalised model shared by the waterfall and breakpoint solvers.
 *
 * Key idea: once every liquidation preference is covered, every holder's payout is a
 * function of a single number, the common price per share `t`:
 *
 *   common            : shares * t
 *   option pool       : shares * max(t - strike, 0)
 *   non-participating : max(pref, shares * t)                         (take vs convert)
 *   participating     : pref + shares * t                              (uncapped)
 *   capped particip.  : max(min(pref + shares * t, cap), shares * t)   (take vs convert)
 *
 * Summing these gives E(t), the equity needed for common to be worth `t` per share. E(t)
 * is continuous, piecewise linear and non-decreasing, so for any equity value we can
 * invert it exactly. Each series independently picks the better of its two options at
 * that price, which is a self-consistent (equilibrium) set of conversion decisions.
 */
import { convertibleClaims } from './convertibles';
import type { CapTable } from './types';

export type SeriesClass = 'preferred' | 'safe' | 'note';

export interface SeriesModel {
  /** Position in EquityModel.series. */
  index: number;
  /** Holder id: `preferred:i`, `safe:i` or `note:i`. */
  id: string;
  name: string;
  cls: SeriesClass;
  /** Payment order among preference-like claims (lower is more senior). */
  rank: number;
  /** Liquidation claim: prefMultiple x invested + accrued cumulative dividends (or SAFE / note amount). */
  pref: number;
  /** Accrued cumulative dividends included in `pref`. */
  dividends: number;
  shares: number;
  participating: boolean;
  /** Total-return cap in money (>= pref), or Infinity when uncapped / non-participating. */
  capTotal: number;
}

export interface EquityModel {
  series: SeriesModel[];
  commonShares: number;
  poolShares: number;
  poolStrike: number;
  totalPref: number;
}

export type ThresholdKind = 'options-in-the-money' | 'conversion' | 'participation-cap';

export interface Threshold {
  price: number;
  kind: ThresholdKind;
  seriesIndex?: number;
}

export function buildModel(cap: CapTable): EquityModel {
  const series: SeriesModel[] = cap.preferred.map((s, index) => {
    const d = s.cumulativeDividend;
    const dividends = d
      ? s.invested * (d.compounding ? Math.pow(1 + d.rate, d.years) - 1 : d.rate * d.years)
      : 0;
    const pref = s.prefMultiple * s.invested + dividends;
    const capped = s.participating && s.participationCap !== undefined;
    const capTotal = capped ? Math.max(pref, (s.participationCap ?? 0) * s.invested) : Infinity;
    return {
      index,
      id: `preferred:${index}`,
      name: s.name,
      cls: 'preferred',
      rank: s.seniorityRank,
      pref,
      dividends,
      shares: s.shares,
      participating: s.participating,
      capTotal,
    };
  });
  for (const c of convertibleClaims(cap)) {
    series.push({
      index: series.length,
      id: c.id,
      name: c.name,
      cls: c.cls,
      rank: c.rank,
      pref: c.claim,
      dividends: 0,
      shares: c.shares,
      participating: false,
      capTotal: Infinity,
    });
  }
  return {
    series,
    commonShares: cap.commonShares,
    poolShares: cap.optionPoolShares,
    poolStrike: cap.optionPoolStrike ?? 0,
    totalPref: series.reduce((sum, s) => sum + s.pref, 0),
  };
}

export type SeriesDecision = 'preference' | 'convert' | 'participate' | 'participate-capped';

export interface SeriesPayoutAtPrice {
  total: number;
  preference: number;
  participation: number;
  asConverted: number;
  decision: SeriesDecision;
}

export function seriesPayoutAtPrice(s: SeriesModel, t: number): SeriesPayoutAtPrice {
  const converted = s.shares * t;
  if (!s.participating) {
    if (converted > s.pref)
      return {
        total: converted,
        preference: 0,
        participation: 0,
        asConverted: converted,
        decision: 'convert',
      };
    return {
      total: s.pref,
      preference: s.pref,
      participation: 0,
      asConverted: 0,
      decision: 'preference',
    };
  }
  const uncappedTake = s.pref + converted;
  if (uncappedTake <= s.capTotal) {
    return {
      total: uncappedTake,
      preference: s.pref,
      participation: converted,
      asConverted: 0,
      decision: 'participate',
    };
  }
  if (converted > s.capTotal)
    return {
      total: converted,
      preference: 0,
      participation: 0,
      asConverted: converted,
      decision: 'convert',
    };
  return {
    total: s.capTotal,
    preference: s.pref,
    participation: s.capTotal - s.pref,
    asConverted: 0,
    decision: 'participate-capped',
  };
}

export function optionsPayoutAtPrice(m: EquityModel, t: number): number {
  return m.poolShares * Math.max(t - m.poolStrike, 0);
}

/** E(t): equity required for the common price per share to equal t (t >= 0). */
export function equityAtPrice(m: EquityModel, t: number): number {
  let e = m.commonShares * t + optionsPayoutAtPrice(m, t);
  for (const s of m.series) e += seriesPayoutAtPrice(s, t).total;
  return e;
}

/** Prices at which some holder's behaviour changes. Sorted ascending, strictly positive. */
export function thresholds(m: EquityModel): Threshold[] {
  const out: Threshold[] = [];
  if (m.poolShares > 0 && m.poolStrike > 0)
    out.push({ price: m.poolStrike, kind: 'options-in-the-money' });
  for (const s of m.series) {
    if (s.shares <= 0) continue;
    if (!s.participating) {
      if (s.pref > 0)
        out.push({ price: s.pref / s.shares, kind: 'conversion', seriesIndex: s.index });
    } else if (Number.isFinite(s.capTotal)) {
      const capHit = (s.capTotal - s.pref) / s.shares;
      if (capHit > 0) out.push({ price: capHit, kind: 'participation-cap', seriesIndex: s.index });
      out.push({ price: s.capTotal / s.shares, kind: 'conversion', seriesIndex: s.index });
    }
  }
  return out
    .filter((x) => x.price > 0 && Number.isFinite(x.price))
    .sort((a, b) => a.price - b.price);
}

export interface PriceSolution {
  /** Common price per share. */
  price: number;
  /** Equity that no holder can claim (only when there are no residual claimants). */
  unallocated: number;
}

/** Invert E(t) for an equity value >= totalPref. Exact for piecewise-linear E. */
export function solvePrice(m: EquityModel, equity: number): PriceSolution {
  const knots = [0, ...new Set(thresholds(m).map((t) => t.price))];
  let prevT = 0;
  let prevE = equityAtPrice(m, 0);
  if (equity <= prevE) return { price: 0, unallocated: 0 };
  for (let k = 1; k < knots.length; k++) {
    const t = knots[k] ?? 0;
    const e = equityAtPrice(m, t);
    if (equity <= e && e > prevE) {
      return { price: prevT + ((equity - prevE) * (t - prevT)) / (e - prevE), unallocated: 0 };
    }
    prevT = t;
    prevE = e;
  }
  // Beyond the last knot E is linear with slope = shares participating at high prices.
  const slope = equityAtPrice(m, prevT + 1) - prevE;
  if (slope <= 0) return { price: prevT, unallocated: equity - prevE };
  return { price: prevT + (equity - prevE) / slope, unallocated: 0 };
}
