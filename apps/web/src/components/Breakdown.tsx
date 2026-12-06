'use client';

import type { GrantOutcome, WaterfallResult } from '@fulcrum/engine';
import { formatInt, formatPct, formatPrice, formatUSDCents } from '@/lib/format';
import { CLASS_COLOR } from '@/lib/slices';
import { Term } from './Term';

const DECISION: Record<string, string> = {
  preference: 'takes preference',
  convert: 'converts to common',
  participate: 'preference + participation',
  'participate-capped': 'capped participation',
};

export function WaterfallTable({ result }: { result: WaterfallResult }) {
  return (
    <div className="overflow-x-auto">
      <table className="tabular w-full text-sm">
        <caption className="sr-only">
          Payout to each holder at an exit of {formatUSDCents(result.exitValue)}
        </caption>
        <thead>
          <tr className="border-b border-border text-left text-xs text-muted">
            <th scope="col" className="py-2 pr-3 font-medium">
              Holder
            </th>
            <th scope="col" className="py-2 pr-3 font-medium">
              How they&apos;re paid
            </th>
            <th scope="col" className="py-2 text-right font-medium">
              Payout
            </th>
          </tr>
        </thead>
        <tbody>
          {result.payouts.map((p) => (
            <tr key={p.id} className="border-b border-border/60 last:border-0">
              <th scope="row" className="py-2.5 pr-3 text-left font-medium text-text">
                <span
                  className="mr-2 inline-block h-2.5 w-2.5 rounded-sm align-middle"
                  style={{ background: CLASS_COLOR[p.class] }}
                />
                {p.name}
              </th>
              <td className="py-2.5 pr-3 text-muted">
                {p.class === 'debt' &&
                  `repaid ${formatPct(p.claim ? p.exact / p.claim : 0, 0)} of ${formatUSDCents(p.claim ?? 0)}`}
                {p.class === 'preferred' && (p.decision ? DECISION[p.decision] : '')}
                {(p.class === 'common' || p.class === 'options') &&
                  `${formatInt(p.shares ?? 0)} shares`}
              </td>
              <td className="py-2.5 text-right text-text">{formatUSDCents(p.amount)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t border-border text-text">
            <th scope="row" className="py-2.5 text-left font-semibold" colSpan={2}>
              Total distributed
              <span className="ml-2 font-normal text-muted">
                · common at {formatPrice(result.pricePerShare)}/share
              </span>
            </th>
            <td className="py-2.5 text-right font-semibold">
              {formatUSDCents(result.distributed)}
            </td>
          </tr>
          {result.unallocated > 0 && (
            <tr>
              <td colSpan={3} className="pt-1 text-xs text-muted">
                {formatUSDCents(result.unallocated)} has no claimant (no shares outstanding).
              </td>
            </tr>
          )}
        </tfoot>
      </table>
    </div>
  );
}

export function TaxDetail({ outcome }: { outcome: GrantOutcome }) {
  const rows: [string, number, boolean?][] = [
    ['Gross value of your shares', outcome.gross],
    ['Exercise cost (shares × strike)', -outcome.exerciseCost],
    ['Pre-tax', outcome.preTax, true],
  ];
  return (
    <div className="space-y-4 text-sm">
      <dl className="tabular space-y-1.5">
        {rows.map(([k, v, strong]) => (
          <div
            key={k}
            className={`flex justify-between gap-4 ${strong ? 'border-t border-border pt-1.5 font-semibold text-text' : 'text-muted'}`}
          >
            <dt>{k}</dt>
            <dd className="text-text">{formatUSDCents(v)}</dd>
          </div>
        ))}
      </dl>
      {outcome.events.length > 0 ? (
        <div>
          <h4 className="mb-2 text-xs font-medium tracking-wide text-muted uppercase">
            Taxable events (estimate)
          </h4>
          <ul className="space-y-2">
            {outcome.events.map((e) => (
              <li key={e.label} className="rounded-xl border border-border bg-surface p-3">
                <div className="flex justify-between gap-4">
                  <span className="text-text">
                    {e.kind === 'amt' ? (
                      <>
                        <Term term="AMT">AMT</Term> on ISO bargain element
                      </>
                    ) : (
                      e.label
                    )}
                  </span>
                  <span className="tabular shrink-0 text-text">−{formatUSDCents(e.tax)}</span>
                </div>
                <p className="tabular mt-1 text-xs text-muted">
                  {formatUSDCents(e.base)} × {formatPct(e.rate, 2)} ·{' '}
                  {e.when === 'exit' ? 'at exit' : 'when acquired'}
                  {e.note ? ` · ${e.note}` : ''}
                </p>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="text-muted">No taxable event at this exit.</p>
      )}
      <dl className="tabular space-y-1.5 border-t border-border pt-2">
        <div className="flex justify-between gap-4 text-muted">
          <dt>Total estimated tax</dt>
          <dd className="text-text">−{formatUSDCents(outcome.totalTax)}</dd>
        </div>
        <div className="flex justify-between gap-4 font-semibold text-text">
          <dt>Net after tax</dt>
          <dd className="text-accent">{formatUSDCents(outcome.netAfterTax)}</dd>
        </div>
        <div className="flex justify-between gap-4 text-xs text-muted">
          <dt>Effective tax rate</dt>
          <dd>{formatPct(outcome.effectiveTaxRate)}</dd>
        </div>
      </dl>
      <ul className="list-disc space-y-1 pl-5 text-xs text-muted">
        {outcome.assumptions.map((a) => (
          <li key={a}>{a}</li>
        ))}
        <li>{outcome.disclaimer}</li>
      </ul>
    </div>
  );
}
