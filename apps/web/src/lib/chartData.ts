import { payoutCurve, type CapTable, type Grant } from '@fulcrum/engine';
import { youClass } from './slices';

export const SERIES = [
  { key: 'debt', label: 'Debt & notes', color: 'var(--d4)' },
  { key: 'preferred', label: 'Preferred & SAFEs', color: 'var(--d3)' },
  { key: 'common', label: 'Other common', color: 'var(--d1)' },
  { key: 'options', label: 'Other options', color: 'var(--d2)' },
  { key: 'you', label: 'You (pre-tax)', color: 'var(--accent)' },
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
      if (id.startsWith('debt:') || id.startsWith('note:')) row.debt += v;
      else if (id.startsWith('preferred:') || id.startsWith('safe:')) row.preferred += v;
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
