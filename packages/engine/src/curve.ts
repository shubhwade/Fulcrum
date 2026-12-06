import { computeBreakpoints } from './breakpoints';
import type { CapTable } from './types';
import { runWaterfall } from './waterfall';

export interface CurvePoint {
  exitValue: number;
  pricePerShare: number;
  /** Unrounded payout per holder id. */
  payouts: Record<string, number>;
}

/**
 * Sample every holder's payout from 0 to `maxExit`. Includes every breakpoint inside the
 * range, so a line chart drawn through these points is exact (payouts are linear between
 * breakpoints).
 */
export function payoutCurve(cap: CapTable, maxExit: number, samples = 60): CurvePoint[] {
  const n = Math.max(2, Math.floor(samples));
  const xs = new Set<number>();
  for (let k = 0; k <= n; k++) xs.add((maxExit * k) / n);
  for (const b of computeBreakpoints(cap))
    if (b.exitValue > 0 && b.exitValue < maxExit) xs.add(b.exitValue);
  return [...xs]
    .sort((a, b) => a - b)
    .map((x) => {
      const r = runWaterfall(cap, x);
      const payouts: Record<string, number> = {};
      for (const p of r.payouts) payouts[p.id] = p.exact;
      return { exitValue: x, pricePerShare: r.pricePerShare, payouts };
    });
}
