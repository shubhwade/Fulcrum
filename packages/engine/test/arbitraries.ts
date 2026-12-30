import fc from 'fast-check';
import type { CapTable, ConvertibleNote, PreferredSeries } from '../src';

const money = fc.integer({ min: 0, max: 50_000_000 });
// Mostly realistic counts, sometimes a handful, which pushes breakpoints into the trillions.
const shares = fc.oneof(
  { weight: 4, arbitrary: fc.integer({ min: 0, max: 20_000_000 }) },
  { weight: 1, arbitrary: fc.integer({ min: 0, max: 100 }) },
);

export const capTableArb: fc.Arbitrary<CapTable> = fc.record({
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
        div: fc.option(
          fc.record({
            rate: fc.constantFrom(0.06, 0.08),
            years: fc.constantFrom(1, 3),
            compounding: fc.boolean(),
          }),
          { nil: null },
        ),
      })
      .map(({ cap, ...rest }): PreferredSeries =>
        cap === null ? rest : { ...rest, participationCap: cap },
      ),
    { maxLength: 4 },
  ),
  commonShares: shares.map((n) => Math.max(1, n)),
  optionPoolShares: shares,
  optionPoolStrike: fc.constantFrom(0, 0.5, 2, 10),
  safes: fc.array(
    fc.record({
      name: fc.constant('S'),
      investment: fc.integer({ min: 0, max: 5_000_000 }),
      valuationCap: fc.integer({ min: 50_000_000, max: 200_000_000 }),
      seniorityRank: fc.integer({ min: 1, max: 3 }),
    }),
    { maxLength: 3 },
  ),
  notes: fc.array(
    fc
      .record({
        name: fc.constant('N'),
        principal: fc.integer({ min: 0, max: 5_000_000 }),
        interestRate: fc.constantFrom(0, 0.05, 0.08),
        yearsAccrued: fc.constantFrom(0, 1, 2.5),
        cap: fc.option(fc.integer({ min: 5_000_000, max: 80_000_000 }), { nil: null }),
        repaymentMultiple: fc.constantFrom(1, 1.5, 2),
      })
      .map(({ cap, ...rest }): ConvertibleNote =>
        cap === null ? rest : { ...rest, valuationCap: cap },
      ),
    { maxLength: 2 },
  ),
});
