/** The tax model against an independently written reference, over random taxpayers. */
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { EMPTY_INCOME, incrementalTax } from '../src';
import { referenceFederal, referenceNiit } from './reference/tax2026';

const money = (max: number) =>
  fc.oneof(fc.constant(0), fc.integer({ min: 0, max: 200_000 }), fc.integer({ min: 0, max }));

describe('2026 federal model vs the independent reference', () => {
  it('agrees on income tax, AMT and NIIT for any mix of income and gains', () => {
    fc.assert(
      fc.property(
        fc.record({
          status: fc.constantFrom('single' as const, 'mfj' as const),
          salary: money(2_000_000),
          wages: money(5_000_000),
          ordinary: money(5_000_000),
          shortTermGain: money(5_000_000),
          section1202Gain: money(10_000_000),
          longTermGain: money(30_000_000),
          amtAdjustment: money(5_000_000),
        }),
        ({ status, salary, ...event }) => {
          const t = incrementalTax(
            { filingStatus: status, wages: salary, state: 'none' },
            { ...EMPTY_INCOME, ...event },
          );
          const none = { gain28: 0, longTerm: 0, amtAdjustment: 0 };
          const before = referenceFederal({ status, ordinary: salary, ...none });
          const otherIncome = salary + event.wages + event.ordinary;
          const after = referenceFederal({
            status,
            ordinary: otherIncome + event.shortTermGain,
            gain28: event.section1202Gain,
            longTerm: event.longTermGain,
            amtAdjustment: event.amtAdjustment,
          });
          const gains = event.shortTermGain + event.section1202Gain + event.longTermGain;
          expect(t.federalIncome).toBeCloseTo(after.regular - before.regular, 4);
          expect(t.amt).toBeCloseTo(after.amt - before.amt, 4);
          expect(t.niit).toBeCloseTo(referenceNiit(status, gains, otherIncome), 4);
        },
      ),
      { numRuns: 5_000 },
    );
  });
});
