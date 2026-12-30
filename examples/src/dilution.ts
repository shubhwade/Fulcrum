/** What a new round does to existing holders, and to their payout at the same sale price. */
import { applyFinancing, runWaterfall, type CapTable } from '@fulcrum/engine';

const today: CapTable = {
  debt: [],
  preferred: [],
  commonShares: 8_000_000,
  optionPoolShares: 2_000_000,
  safes: [{ name: 'Seed SAFE', investment: 1_000_000, valuationCap: 10_000_000 }],
};

const round = applyFinancing(today, {
  name: 'Series A',
  preMoney: 40_000_000,
  raise: 10_000_000,
  targetUnissuedPool: 0.1,
});

console.log(`Round price: $${round.pricePerShare.toFixed(4)} a share`);
for (const c of round.conversions) {
  const shares = Math.round(c.shares).toLocaleString('en-US');
  console.log(`${c.name} converts into ${shares} shares at $${c.price.toFixed(4)} (${c.basis})`);
}
console.log(`Existing holders keep ${(round.retained * 100).toFixed(1)}% of the company`);

const exit = 100_000_000;
const common = (cap: CapTable): string => `$${runWaterfall(cap, exit).pricePerShare.toFixed(2)}`;
console.log(`At a $100M sale, common is worth ${common(today)} a share without the round`);
console.log(`and ${common(round.cap)} with it`);
