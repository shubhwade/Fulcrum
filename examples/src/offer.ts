/** What an option grant is worth after tax, sold at once or exercised early and held. */
import { grantOutcome, type CapTable, type Grant, type TaxProfile } from '@fulcrum/engine';

const cap: CapTable = {
  debt: [],
  preferred: [
    {
      name: 'Series A',
      invested: 15_000_000,
      shares: 5_000_000,
      prefMultiple: 1,
      participating: false,
      seniorityRank: 1,
    },
  ],
  commonShares: 8_000_000,
  optionPoolShares: 2_000_000,
};
const you: TaxProfile = { filingStatus: 'single', wages: 180_000, state: 'CA' };
const sameDay: Grant = { type: 'ISO', shares: 50_000, strike: 1 };
const heldTwoYears: Grant = {
  ...sameDay,
  heldLongTerm: { fmvAtAcquisition: 1.5 },
  yearsHeld: 2,
};

const usd = (n: number): string => `$${Math.round(n).toLocaleString('en-US')}`;

for (const exit of [30_000_000, 60_000_000, 150_000_000]) {
  console.log(`Exit at ${usd(exit)}`);
  for (const [label, grant] of [
    ['exercise and sell', sameDay],
    ['held two years', heldTwoYears],
  ] as const) {
    const o = grantOutcome(cap, grant, exit, you);
    console.log(
      `  ${label.padEnd(18)} pre-tax ${usd(o.preTax)}, tax ${usd(o.totalTax)}, net ${usd(o.netAfterTax)}`,
    );
  }
}
