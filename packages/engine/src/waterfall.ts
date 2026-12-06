import { allocateCents, fromCents, toCents } from './money';
import {
  buildModel,
  optionsPayoutAtPrice,
  seriesPayoutAtPrice,
  solvePrice,
  type SeriesDecision,
} from './model';
import type { CapTable } from './types';
import { assertValid, validateCapTable } from './validate';

/** Largest exit value allocated exactly to the cent (cents stay below 2^53). */
export const MAX_EXIT_VALUE = 10_000_000_000_000;

export type HolderClass = 'debt' | 'note' | 'preferred' | 'safe' | 'common' | 'options';

export interface HolderPayout {
  /** Stable id: `debt:<i>`, `note:<i>`, `preferred:<i>`, `safe:<i>` (index into the input arrays), `common`, `options`. */
  id: string;
  name: string;
  class: HolderClass;
  /** Payout rounded to cents. Across all holders these sum exactly to `distributed`. */
  amount: number;
  /** Payout in integer cents. */
  cents: number;
  /** Unrounded payout. */
  exact: number;
  /** Debt: the claim (principal + accrued). Preferred: the liquidation preference. */
  claim?: number;
  /** Preferred only: accrued cumulative dividends included in `claim`. */
  dividends?: number;
  /** Preferred, SAFE and note: how the claim is paid at this exit. */
  decision?: SeriesDecision;
  /** Preferred only: amount received from the preference itself. */
  preferencePaid?: number;
  /** Participating preferred only: amount received from participation. */
  participationPaid?: number;
  /** Shares (preferred as-converted, common, options). */
  shares?: number;
}

export type TierKind = 'debt' | 'preference' | 'residual';

export interface Tier {
  kind: TierKind;
  /** Seniority (debt) or seniorityRank (preference). Undefined for residual. */
  rank?: number;
  label: string;
  /** Total claim of the tier (Infinity for residual). */
  claim: number;
  /** Amount actually paid into this tier (unrounded). */
  paid: number;
  holderIds: string[];
}

export interface WaterfallResult {
  exitValue: number;
  /** Amount distributed to holders (= exitValue unless nobody can absorb the residual). */
  distributed: number;
  /** Proceeds no one has a claim on (only possible with no shares outstanding). */
  unallocated: number;
  /** Value of one common share. */
  pricePerShare: number;
  optionsInTheMoney: boolean;
  payouts: HolderPayout[];
  tiers: Tier[];
}

function groupBy<T>(items: T[], key: (t: T) => number): Map<number, T[]> {
  const map = new Map<number, T[]>();
  for (const it of items) {
    const k = key(it);
    const arr = map.get(k);
    if (arr) arr.push(it);
    else map.set(k, [it]);
  }
  return new Map([...map.entries()].sort((a, b) => a[0] - b[0]));
}

/**
 * Run the liquidation waterfall at a given exit value.
 *
 * 1. Debt by seniority (pari passu within a seniority, pro rata to claim).
 * 2. Preferred by seniorityRank (pari passu within a rank, pro rata to preference).
 *    Each series independently takes the greater of its preference (plus capped/uncapped
 *    participation if participating) or its as-converted common value.
 * 3. Residual to common, converted preferred, participating preferred and in-the-money
 *    options (net of strike), pro rata.
 */
export function runWaterfall(cap: CapTable, exitValue: number): WaterfallResult {
  assertValid(validateCapTable(cap));
  if (!Number.isFinite(exitValue)) throw new RangeError('exitValue must be a finite number.');
  if (exitValue > MAX_EXIT_VALUE)
    throw new RangeError(
      'exitValue above $10 trillion cannot be allocated to the cent in double precision.',
    );
  const exit = Math.max(0, exitValue);
  const m = buildModel(cap);

  const exact = new Map<string, number>();
  const tiers: Tier[] = [];

  // 1. Debt
  let remaining = exit;
  const debts = cap.debt.map((d, i) => ({ d, i, claim: d.principal + (d.accruedInterest ?? 0) }));
  for (const [seniority, group] of groupBy(debts, (x) => x.d.seniority)) {
    const claim = group.reduce((s, x) => s + x.claim, 0);
    const paid = Math.min(remaining, claim);
    for (const x of group) exact.set(`debt:${x.i}`, claim > 0 ? (paid * x.claim) / claim : 0);
    remaining -= paid;
    tiers.push({
      kind: 'debt',
      rank: seniority,
      label: group.length === 1 ? (group[0]?.d.name ?? 'Debt') : `Debt (seniority ${seniority})`,
      claim,
      paid,
      holderIds: group.map((x) => `debt:${x.i}`),
    });
  }

  // 2 + 3. Equity
  const equity = remaining;
  let price = 0;
  let unallocated = 0;
  const seriesDetail = new Map<number, ReturnType<typeof seriesPayoutAtPrice>>();

  if (equity <= m.totalPref) {
    // Preferences not all covered: nobody converts (converting would rank behind an unpaid preference).
    let left = equity;
    for (const [, group] of groupBy(m.series, (s) => s.rank)) {
      const claim = group.reduce((s, x) => s + x.pref, 0);
      const paid = Math.min(left, claim);
      for (const s of group) {
        const amt = claim > 0 ? (paid * s.pref) / claim : 0;
        seriesDetail.set(s.index, {
          total: amt,
          preference: amt,
          participation: 0,
          asConverted: 0,
          decision: s.participating ? 'participate' : 'preference',
        });
      }
      left -= paid;
    }
  } else {
    const sol = solvePrice(m, equity);
    price = sol.price;
    unallocated = sol.unallocated;
    for (const s of m.series) seriesDetail.set(s.index, seriesPayoutAtPrice(s, price));
  }

  // Preference tiers (by rank) for display
  for (const [rank, group] of groupBy(m.series, (s) => s.rank)) {
    tiers.push({
      kind: 'preference',
      rank,
      label: group.length === 1 ? (group[0]?.name ?? 'Preferred') : `Preferred (rank ${rank})`,
      claim: group.reduce((s, x) => s + x.pref, 0),
      paid: group.reduce((s, x) => s + (seriesDetail.get(x.index)?.preference ?? 0), 0),
      holderIds: group.map((x) => x.id),
    });
  }

  // Report in seniority order: notes, then preferred series and SAFEs in input order.
  const ordered = [...m.series].sort((a, b) => Number(a.cls !== 'note') - Number(b.cls !== 'note'));
  for (const s of ordered) exact.set(s.id, seriesDetail.get(s.index)?.total ?? 0);
  const byId = new Map(m.series.map((s) => [s.id, s]));
  const commonExact = m.commonShares * price;
  const optionsExact = optionsPayoutAtPrice(m, price);
  exact.set('common', commonExact);
  if (m.poolShares > 0) exact.set('options', optionsExact);

  const residualPaid =
    commonExact +
    optionsExact +
    m.series.reduce((sum, s) => {
      const d = seriesDetail.get(s.index);
      return sum + (d ? d.participation + d.asConverted : 0);
    }, 0);
  tiers.push({
    kind: 'residual',
    label: 'Common & as-converted',
    claim: Infinity,
    paid: residualPaid,
    holderIds: [
      ...m.series.filter((s) => s.participating || s.shares > 0).map((s) => s.id),
      'common',
      ...(m.poolShares > 0 ? ['options'] : []),
    ],
  });

  const distributed = exit - unallocated;
  const ids = [...exact.keys()];
  const exactValues = ids.map((id) => exact.get(id) ?? 0);
  const cents = allocateCents(exactValues, toCents(distributed));

  const payouts: HolderPayout[] = ids.map((id, k) => {
    const c = cents[k] ?? 0;
    const base = { id, cents: c, amount: fromCents(c), exact: exactValues[k] ?? 0 };
    if (id.startsWith('debt:')) {
      const i = Number(id.slice(5));
      const d = debts[i];
      return { ...base, name: d?.d.name ?? id, class: 'debt', claim: d?.claim ?? 0 };
    }
    const s = byId.get(id);
    if (s) {
      const det = seriesDetail.get(s.index);
      const p: HolderPayout = {
        ...base,
        name: s.name,
        class: s.cls,
        claim: s.pref,
        dividends: s.dividends,
        shares: s.shares,
        preferencePaid: det?.preference ?? 0,
        participationPaid: det?.participation ?? 0,
      };
      if (det) p.decision = det.decision;
      return p;
    }
    if (id === 'common')
      return { ...base, name: 'Common', class: 'common', shares: m.commonShares };
    return { ...base, name: 'Option pool', class: 'options', shares: m.poolShares };
  });

  return {
    exitValue: exit,
    distributed,
    unallocated,
    pricePerShare: price,
    optionsInTheMoney: m.poolShares > 0 && price > m.poolStrike,
    payouts,
    tiers,
  };
}
