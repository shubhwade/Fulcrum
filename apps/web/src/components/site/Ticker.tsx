import { demo } from '@/lib/demo';
import { formatUSDCents } from '@/lib/format';

/** A running strip of real engine output (the golden scenario at a $100M exit). */
export function Ticker() {
  const p = demo.at100.payouts;
  const conv = demo.breakpoints.find((b) => b.events.some((e) => e.kind === 'conversion'));
  const items: [string, string, boolean?][] = [
    ['Exit', formatUSDCents(demo.at100.exitValue)],
    ...p.map((x): [string, string] => [x.name, formatUSDCents(x.amount)]),
    ['Series A converts above', formatUSDCents(conv?.exitValue ?? 0), true],
    ['Σ allocations', `${formatUSDCents(p.reduce((s, x) => s + x.cents, 0) / 100)} ✓`],
    ['ISO net after 2026 tax', formatUSDCents(demo.grant100.netAfterTax), true],
    ['Federal model', 'Rev. Proc. 2025-32'],
    ['Dependencies', '0'],
  ];
  const row = (hidden: boolean) => (
    <ul className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {items.map(([k, v, hi]) => (
        <li
          key={k}
          className="mono flex items-center gap-3 border-r border-line px-7 py-3.5 text-[0.75rem] whitespace-nowrap"
        >
          <span className="text-muted uppercase">{k}</span>
          <span className={`tabular ${hi ? 'text-accent' : 'text-text'}`}>{v}</span>
        </li>
      ))}
    </ul>
  );
  return (
    <div
      className="paper overflow-hidden border-b border-line"
      role="region"
      aria-label="Sample engine output"
    >
      <div className="marquee flex w-max">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}
