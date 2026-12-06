'use client';

import { exitDistribution, type CapTable, type Grant, type TaxProfile } from '@fulcrum/engine';
import { useMemo, useState } from 'react';
import { formatCompactUSD, formatPct, formatUSD } from '@/lib/format';
import { Segmented } from './Segmented';

const SPREADS = [
  { value: '0.4', label: 'Narrow' },
  { value: '0.7', label: 'Moderate' },
  { value: '1.0', label: 'Wide' },
] as const;

/** Lognormal outcome range around the current exit, evaluated by the engine. */
export function OutcomeRange({
  cap,
  grant,
  profile,
  median,
}: {
  cap: CapTable;
  grant: Grant;
  profile: TaxProfile;
  median: number;
}) {
  const [spread, setSpread] = useState<(typeof SPREADS)[number]['value']>('0.7');
  const d = useMemo(() => {
    if (!(median > 0)) return null;
    try {
      return exitDistribution(cap, grant, profile, { median, sigma: Number(spread), points: 200 });
    } catch {
      return null;
    }
  }, [cap, grant, profile, median, spread]);
  if (!d) return <p className="text-sm text-muted">Set an exit value above zero to see a range.</p>;
  const cells: [string, string, string][] = [
    ['Pessimistic · P10', formatUSD(d.p10), `exit ${formatCompactUSD(d.exitAt.p10)}`],
    ['Median · P50', formatUSD(d.p50), `exit ${formatCompactUSD(d.exitAt.p50)}`],
    ['Optimistic · P90', formatUSD(d.p90), `exit ${formatCompactUSD(d.exitAt.p90)}`],
    ['Expected value', formatUSD(d.expectedNet), `mean exit ${formatCompactUSD(d.expectedExit)}`],
  ];
  return (
    <div className="space-y-6">
      <Segmented
        label="Uncertainty around this exit"
        options={SPREADS}
        value={spread}
        onChange={setSpread}
      />
      <dl className="grid grid-cols-2 gap-x-6 gap-y-6">
        {cells.map(([k, v, hint]) => (
          <div key={k} className="border-t border-line pt-3">
            <dt className="label">{k}</dt>
            <dd className="figure tabular mt-2 text-3xl text-text">{v}</dd>
            <dd className="mono mt-1 text-xs text-muted">{hint}</dd>
          </div>
        ))}
      </dl>
      <p className="text-sm text-muted">
        Chance you receive nothing:{' '}
        <span className="mono text-text">{formatPct(d.probabilityNothing, 1)}</span>. Exit value is
        modelled as lognormal around today&apos;s exit (σ = {spread}), evaluated at 200 quantiles by
        the engine, after 2026 tax.
      </p>
    </div>
  );
}
