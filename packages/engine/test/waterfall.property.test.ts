import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  computeBreakpoints,
  runWaterfall,
  toCents,
  type CapTable,
  type PreferredSeries,
} from '../src';

const money = fc.integer({ min: 0, max: 50_000_000 });
const shares = fc.integer({ min: 0, max: 20_000_000 });

const capTableArb: fc.Arbitrary<CapTable> = fc.record({
  debt: fc.array(
    fc.record({
      name: fc.constant('D'),
      principal: money,
      seniority: fc.integer({ min: 1, max: 3 }),
    }),
    { maxLength: 3 },
  ),
  preferred: fc.array(
    fc
      .record({
        name: fc.constant('P'),
        invested: money,
        shares: shares,
        prefMultiple: fc.constantFrom(0.5, 1, 1.5, 2),
        participating: fc.boolean(),
        cap: fc.option(fc.constantFrom(1, 2, 3, 5), { nil: null }),
        seniorityRank: fc.integer({ min: 1, max: 3 }),
      })
      .map(({ cap, ...rest }): PreferredSeries =>
        cap === null ? rest : { ...rest, participationCap: cap },
      ),
    { maxLength: 4 },
  ),
  commonShares: fc.integer({ min: 1, max: 20_000_000 }),
  optionPoolShares: shares,
  optionPoolStrike: fc.constantFrom(0, 0.5, 2, 10),
});

const exitArb = fc.integer({ min: 0, max: 400_000_000 });
const runs = { numRuns: 400 };

describe('waterfall properties', () => {
  it('allocations sum exactly (in cents) to min(exit, total proceeds)', () => {
    fc.assert(
      fc.property(capTableArb, exitArb, (cap, exit) => {
        const r = runWaterfall(cap, exit);
        // With at least one common share there is always a residual claimant.
        expect(r.unallocated).toBe(0);
        expect(r.distributed).toBe(exit);
        const cents = r.payouts.reduce((s, p) => s + p.cents, 0);
        expect(cents).toBe(toCents(exit));
        const exact = r.payouts.reduce((s, p) => s + p.exact, 0);
        expect(Math.abs(exact - exit)).toBeLessThanOrEqual(1e-6 * Math.max(1, exit));
        for (const p of r.payouts) expect(p.exact).toBeGreaterThanOrEqual(-1e-9);
      }),
      runs,
    );
  });

  it('no payout ever falls as the exit rises (senior holders included)', () => {
    fc.assert(
      fc.property(
        capTableArb,
        exitArb,
        fc.integer({ min: 1, max: 100_000_000 }),
        (cap, a, delta) => {
          const lo = runWaterfall(cap, a);
          const hi = runWaterfall(cap, a + delta);
          lo.payouts.forEach((p, i) => {
            const q = hi.payouts[i];
            expect(q?.id).toBe(p.id);
            expect((q?.exact ?? 0) - p.exact).toBeGreaterThanOrEqual(-1e-6);
          });
        },
      ),
      runs,
    );
  });

  it('a 1x non-participating holder never exceeds max(preference, as-converted)', () => {
    fc.assert(
      fc.property(capTableArb, exitArb, (raw, exit) => {
        // As-converted is measured against fully diluted shares, so options are struck at 0.
        const cap: CapTable = {
          ...raw,
          optionPoolStrike: 0,
          preferred: raw.preferred.map((p) => ({ ...p, prefMultiple: 1, participating: false })),
        };
        const r = runWaterfall(cap, exit);
        const debt = cap.debt.reduce((s, d) => s + d.principal, 0);
        const fd =
          cap.commonShares + cap.optionPoolShares + cap.preferred.reduce((s, p) => s + p.shares, 0);
        const equity = Math.max(0, exit - debt);
        cap.preferred.forEach((p, i) => {
          const pay = r.payouts.find((x) => x.id === `preferred:${i}`)?.exact ?? 0;
          const bound = Math.max(p.invested, (p.shares / fd) * equity);
          expect(pay).toBeLessThanOrEqual(bound + 1e-6 * Math.max(1, bound));
        });
      }),
      runs,
    );
  });

  it('payouts are linear between consecutive breakpoints', () => {
    fc.assert(
      fc.property(capTableArb, (cap) => {
        const xs = [0, ...computeBreakpoints(cap).map((b) => b.exitValue)];
        xs.push((xs[xs.length - 1] ?? 0) * 2 + 1_000_000);
        for (let k = 1; k < xs.length; k++) {
          const a = xs[k - 1] ?? 0;
          const b = xs[k] ?? 0;
          if (b - a < 1) continue;
          const ra = runWaterfall(cap, a);
          const rb = runWaterfall(cap, b);
          const rm = runWaterfall(cap, (a + b) / 2);
          rm.payouts.forEach((p, i) => {
            const mid = ((ra.payouts[i]?.exact ?? 0) + (rb.payouts[i]?.exact ?? 0)) / 2;
            expect(Math.abs(p.exact - mid)).toBeLessThanOrEqual(1e-6 * Math.max(1, b));
          });
        }
      }),
      { numRuns: 200 },
    );
  });

  it('breakpoints are sorted and strictly increasing', () => {
    fc.assert(
      fc.property(capTableArb, (cap) => {
        const xs = computeBreakpoints(cap).map((b) => b.exitValue);
        for (let k = 1; k < xs.length; k++) expect(xs[k]).toBeGreaterThan(xs[k - 1] ?? -Infinity);
      }),
      runs,
    );
  });
});
