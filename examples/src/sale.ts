/** Who gets what when the company is sold, and where the answer changes. */
import { computeBreakpoints, runWaterfall, type CapTable } from '@fulcrum/engine';

const cap: CapTable = {
  debt: [{ name: 'Senior loan', principal: 10_000_000, seniority: 1 }],
  preferred: [
    {
      name: 'Series A',
      invested: 20_000_000,
      shares: 5_000_000,
      prefMultiple: 1,
      participating: false,
      seniorityRank: 1,
    },
  ],
  commonShares: 5_000_000,
  optionPoolShares: 1_000_000,
};

const usd = (n: number): string =>
  n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });

for (const exit of [25_000_000, 100_000_000]) {
  console.log(`Sold for ${usd(exit)}`);
  for (const p of runWaterfall(cap, exit).payouts)
    console.log(`  ${p.name.padEnd(12)} ${usd(p.amount).padStart(16)}`);
}

console.log('What changes, and at which price');
for (const b of computeBreakpoints(cap))
  console.log(`  ${usd(b.exitValue)}: ${b.events.map((e) => e.description).join('; ')}`);
