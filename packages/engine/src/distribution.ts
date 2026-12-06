/**
 * Outcome range under exit-value uncertainty.
 *
 * Exit value is modelled as lognormal: ln(exit) ~ N(ln(median), sigma²), the standard
 * assumption for firm values (it is positive and right-skewed). Instead of random
 * Monte Carlo, the distribution is evaluated deterministically at n equally spaced
 * probability midpoints (q_i = (i + 0.5) / n), so results are reproducible and smooth.
 * Because your net is non-decreasing in exit value, net percentiles are simply the net at
 * the corresponding exit percentiles.
 */
import { grantOutcome } from './grant';
import type { TaxProfile } from './tax';
import type { CapTable, Grant } from './types';

/** Inverse standard normal CDF (Acklam's rational approximation, |error| < 1.2e-9). */
export function normalQuantile(p: number): number {
  if (!(p > 0 && p < 1)) throw new RangeError('p must be in (0, 1).');
  const a = [
    -3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2,
    -3.066479806614716e1, 2.506628277459239,
  ];
  const b = [
    -5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1,
    -1.328068155288572e1,
  ];
  const c = [
    -7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734,
    4.374664141464968, 2.938163982698783,
  ];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
  const lo = 0.02425;
  const at = (arr: number[], i: number): number => arr[i] ?? 0;
  if (p < lo) {
    const q = Math.sqrt(-2 * Math.log(p));
    return (
      (((((at(c, 0) * q + at(c, 1)) * q + at(c, 2)) * q + at(c, 3)) * q + at(c, 4)) * q +
        at(c, 5)) /
      ((((at(d, 0) * q + at(d, 1)) * q + at(d, 2)) * q + at(d, 3)) * q + 1)
    );
  }
  if (p > 1 - lo) return -normalQuantile(1 - p);
  const q = p - 0.5;
  const r = q * q;
  return (
    ((((((at(a, 0) * r + at(a, 1)) * r + at(a, 2)) * r + at(a, 3)) * r + at(a, 4)) * r + at(a, 5)) *
      q) /
    (((((at(b, 0) * r + at(b, 1)) * r + at(b, 2)) * r + at(b, 3)) * r + at(b, 4)) * r + 1)
  );
}

export interface ExitAssumption {
  /** Median exit value. */
  median: number;
  /** Volatility of ln(exit). 0.5 is moderate uncertainty, 1.0 is wide. */
  sigma: number;
  /** Quantile points to evaluate (default 400). */
  points?: number;
}

export interface DistributionResult {
  expectedExit: number;
  expectedNet: number;
  expectedPreTax: number;
  /** Net after tax at the 10th / 50th / 90th exit percentiles. */
  p10: number;
  p50: number;
  p90: number;
  /** Probability your net is zero or less (e.g. options underwater). */
  probabilityNothing: number;
  /** Exit-value percentiles that produced p10 / p50 / p90. */
  exitAt: { p10: number; p50: number; p90: number };
}

export function exitDistribution(
  cap: CapTable,
  grant: Grant,
  profile: TaxProfile,
  a: ExitAssumption,
): DistributionResult {
  if (!(a.median > 0) || !(a.sigma >= 0))
    throw new RangeError('median must be > 0 and sigma >= 0.');
  const n = Math.max(20, Math.floor(a.points ?? 400));
  const exitAtQ = (q: number): number => a.median * Math.exp(a.sigma * normalQuantile(q));
  let sumNet = 0;
  let sumPre = 0;
  let sumExit = 0;
  let nothing = 0;
  for (let i = 0; i < n; i++) {
    const x = exitAtQ((i + 0.5) / n);
    const o = grantOutcome(cap, grant, x, profile);
    sumNet += o.netAfterTax;
    sumPre += o.preTax;
    sumExit += x;
    if (o.netAfterTax <= 0) nothing++;
  }
  const netAt = (q: number): number => grantOutcome(cap, grant, exitAtQ(q), profile).netAfterTax;
  return {
    expectedExit: sumExit / n,
    expectedNet: sumNet / n,
    expectedPreTax: sumPre / n,
    p10: netAt(0.1),
    p50: netAt(0.5),
    p90: netAt(0.9),
    probabilityNothing: nothing / n,
    exitAt: { p10: exitAtQ(0.1), p50: a.median, p90: exitAtQ(0.9) },
  };
}
