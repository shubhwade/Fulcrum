import { payoutCurve, type CapTable, type Grant } from '@fulcrum/engine';
import { youClass } from './slices';

export const SERIES = [
  { key: 'debt', label: 'Debt', color: 'var(--debt)' },
  { key: 'preferred', label: 'Preferred', color: 'var(--pref)' },
  { key: 'common', label: 'Other common', color: 'var(--common)' },
  { key: 'options', label: 'Other options', color: 'var(--options)' },
  { key: 'you', label: 'You (pre-tax)', color: 'var(--you)' },
] as const;

export type SeriesKey = (typeof SERIES)[number]['key'];
export type ChartRow = { exit: number } & Record<SeriesKey, number>;

/** Stacked payouts by class across exit values (exact at every breakpoint). */
export function buildChartRows(cap: CapTable, grant: Grant, maxExit: number): ChartRow[] {
  const cls = youClass(grant);
  return payoutCurve(cap, maxExit, 80).map((pt) => {
    const row: ChartRow = {
      exit: pt.exitValue,
      debt: 0,
      preferred: 0,
      common: 0,
      options: 0,
      you: 0,
    };
    for (const [id, v] of Object.entries(pt.payouts)) {
      if (id.startsWith('debt:')) row.debt += v;
      else if (id.startsWith('preferred:')) row.preferred += v;
      else if (id === 'common') row.common += v;
      else if (id === 'options') row.options += v;
    }
    const p = pt.pricePerShare;
    const strike = cls === 'options' ? grant.strike : 0;
    const you = Math.min(grant.shares * Math.max(0, p - strike), row[cls]);
    row.you = you;
    row[cls] -= you;
    return row;
  });
}
