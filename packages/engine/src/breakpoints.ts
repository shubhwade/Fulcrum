import { buildModel, equityAtPrice, thresholds } from './model';
import type { CapTable } from './types';
import { assertValid, validateCapTable } from './validate';

export type BreakpointKind =
  | 'debt-repaid'
  | 'preference-covered'
  | 'common-starts'
  | 'options-in-the-money'
  | 'conversion'
  | 'participation-cap';

export interface BreakpointEvent {
  kind: BreakpointKind;
  /** Holder ids affected (matching `HolderPayout.id`). */
  holderIds: string[];
  description: string;
}

export interface Breakpoint {
  /** Exit value at which the behaviour changes. */
  exitValue: number;
  events: BreakpointEvent[];
}

const fmt = (n: number): string =>
  n.toLocaleString('en-US', { maximumFractionDigits: 2, minimumFractionDigits: 0 });

/**
 * Exit values at which any holder's behaviour changes: a debt tier is fully repaid, a
 * preference tier is covered, common starts receiving value, options move into the money,
 * a participating series hits its cap, or a series converts to common. Between two
 * adjacent breakpoints every payout is linear in the exit value. Sorted ascending; events
 * at the same exit value are merged.
 */
export function computeBreakpoints(cap: CapTable): Breakpoint[] {
  assertValid(validateCapTable(cap));
  const m = buildModel(cap);
  const raw: { exitValue: number; event: BreakpointEvent }[] = [];

  // Debt tiers
  const bySeniority = new Map<number, { i: number; claim: number; name: string }[]>();
  cap.debt.forEach((d, i) => {
    const arr = bySeniority.get(d.seniority) ?? [];
    arr.push({ i, claim: d.principal + (d.accruedInterest ?? 0), name: d.name });
    bySeniority.set(d.seniority, arr);
  });
  let cumulative = 0;
  for (const [, group] of [...bySeniority.entries()].sort((a, b) => a[0] - b[0])) {
    const claim = group.reduce((s, x) => s + x.claim, 0);
    if (claim <= 0) continue;
    cumulative += claim;
    raw.push({
      exitValue: cumulative,
      event: {
        kind: 'debt-repaid',
        holderIds: group.map((x) => `debt:${x.i}`),
        description: `${group.map((x) => x.name).join(', ')} fully repaid`,
      },
    });
  }
  const totalDebt = cumulative;

  // Preference tiers
  const byRank = new Map<number, typeof m.series>();
  for (const s of m.series) {
    const arr = byRank.get(s.series.seniorityRank) ?? [];
    arr.push(s);
    byRank.set(s.series.seniorityRank, arr);
  }
  let cumPref = totalDebt;
  for (const [, group] of [...byRank.entries()].sort((a, b) => a[0] - b[0])) {
    const claim = group.reduce((s, x) => s + x.pref, 0);
    if (claim <= 0) continue;
    cumPref += claim;
    raw.push({
      exitValue: cumPref,
      event: {
        kind: 'preference-covered',
        holderIds: group.map((x) => `preferred:${x.index}`),
        description: `${group.map((x) => x.series.name).join(', ')} preference fully covered`,
      },
    });
  }

  const residualStart = totalDebt + m.totalPref;
  const commonLike =
    m.commonShares + m.series.filter((s) => s.participating).reduce((a, s) => a + s.shares, 0);
  if (residualStart > 0 && (commonLike > 0 || (m.poolShares > 0 && m.poolStrike === 0))) {
    raw.push({
      exitValue: residualStart,
      event: {
        kind: 'common-starts',
        holderIds: ['common'],
        description: 'Every claim ahead of common is paid; further proceeds flow to common',
      },
    });
  }

  for (const th of thresholds(m)) {
    const exitValue = totalDebt + equityAtPrice(m, th.price);
    const s = th.seriesIndex !== undefined ? m.series[th.seriesIndex] : undefined;
    const price = `$${fmt(th.price)}/share`;
    if (th.kind === 'options-in-the-money') {
      raw.push({
        exitValue,
        event: {
          kind: th.kind,
          holderIds: ['options'],
          description: `Option pool moves into the money (common above ${price})`,
        },
      });
    } else if (s && th.kind === 'participation-cap') {
      raw.push({
        exitValue,
        event: {
          kind: th.kind,
          holderIds: [`preferred:${s.index}`],
          description: `${s.series.name} reaches its participation cap (common at ${price})`,
        },
      });
    } else if (s) {
      raw.push({
        exitValue,
        event: {
          kind: 'conversion',
          holderIds: [`preferred:${s.index}`],
          description: `${s.series.name} is better off converting to common (common above ${price})`,
        },
      });
    }
  }

  raw.sort((a, b) => a.exitValue - b.exitValue);
  const out: Breakpoint[] = [];
  for (const r of raw) {
    const last = out[out.length - 1];
    if (last && Math.abs(last.exitValue - r.exitValue) <= 1e-6 * Math.max(1, r.exitValue))
      last.events.push(r.event);
    else out.push({ exitValue: r.exitValue, events: [r.event] });
  }
  return out;
}
