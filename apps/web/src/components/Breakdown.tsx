'use client';

import {
  FEDERAL_2026,
  type GrantOutcome,
  type TaxBreakdown,
  type WaterfallResult,
} from '@fulcrum/engine';
import type { ReactNode } from 'react';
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
      <table className="tabular w-full text-sm [&_td:last-child]:font-mono">
        <caption className="sr-only">
          Payout to each holder at an exit of {formatUSDCents(result.exitValue)}
        </caption>
        <thead>
          <tr className="border-b border-line label text-left">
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
            <tr key={p.id} className="border-b border-line last:border-0">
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
                {(p.class === 'preferred' || p.class === 'safe' || p.class === 'note') &&
                  p.decision &&
                  (p.decision === 'preference' && p.class !== 'preferred'
                    ? p.class === 'note'
                      ? 'repaid'
                      : 'cashes out'
                    : DECISION[p.decision])}
                {p.dividends ? ` · incl. ${formatUSDCents(p.dividends)} dividends` : ''}
                {(p.class === 'common' || p.class === 'options') &&
                  `${formatInt(p.shares ?? 0)} shares`}
              </td>
              <td className="py-2.5 text-right text-text">{formatUSDCents(p.amount)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t border-line text-text">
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

const TAX_LINES: [keyof Omit<TaxBreakdown, 'total'>, ReactNode][] = [
  ['federalIncome', 'Federal income tax'],
  [
    'amt',
    <Term key="amt" term="AMT">
      AMT
    </Term>,
  ],
  ['niit', 'Net investment income tax (3.8%)'],
  ['socialSecurity', 'Social Security (6.2%)'],
  ['medicare', 'Medicare (1.45%)'],
  ['additionalMedicare', 'Additional Medicare (0.9%)'],
  ['state', 'State'],
];

export function TaxDetail({
  outcome,
  escrow,
}: {
  outcome: GrantOutcome;
  escrow?: { atClose: number; inEscrow: number };
}) {
  const head: [string, number, boolean?][] = [
    ['Gross value of your shares', outcome.gross],
    ['Exercise cost (shares × strike)', -outcome.exerciseCost],
    ['Pre-tax', outcome.preTax, true],
  ];
  return (
    <div className="space-y-6 text-sm">
      <dl className="tabular space-y-1.5">
        {head.map(([k, v, strong]) => (
          <div
            key={k}
            className={`flex justify-between gap-4 ${strong ? 'border-t border-line pt-1.5 font-semibold text-text' : 'text-muted'}`}
          >
            <dt>{k}</dt>
            <dd className="mono text-text">{formatUSDCents(v)}</dd>
          </div>
        ))}
      </dl>

      {outcome.events.length > 0 && (
        <div>
          <h4 className="label mb-3">Income created</h4>
          <ul className="space-y-1.5">
            {outcome.events.map((e) => (
              <li key={e.label} className="flex justify-between gap-4">
                <span className="text-muted">
                  <span className="label mr-2">{e.when === 'exit' ? 'exit' : 'acq.'}</span>
                  {e.label}
                </span>
                <span className="mono tabular shrink-0 text-text">{formatUSDCents(e.amount)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {outcome.years.map((y) => (
        <div key={y.when}>
          <h4 className="label mb-3">
            {y.when === 'exit' ? 'Tax in the exit year' : 'Tax in the year you acquired the shares'}{' '}
            · incremental
          </h4>
          <dl className="tabular space-y-1.5">
            {TAX_LINES.filter(([k]) => Math.abs(y.tax[k]) > 0.005).map(([k, label]) => (
              <div key={k} className="flex justify-between gap-4 text-muted">
                <dt>{label}</dt>
                <dd className="mono text-text">−{formatUSDCents(y.tax[k])}</dd>
              </div>
            ))}
            {y.tax.total === 0 && <p className="text-muted">No tax from this event.</p>}
          </dl>
        </div>
      ))}

      <dl className="tabular space-y-1.5 border-t border-line pt-3">
        <div className="flex justify-between gap-4 text-muted">
          <dt>Total estimated tax</dt>
          <dd className="mono text-text">−{formatUSDCents(outcome.totalTax)}</dd>
        </div>
        <div className="flex justify-between gap-4 font-semibold text-text">
          <dt>Net after tax</dt>
          <dd className="mono text-accent">{formatUSDCents(outcome.netAfterTax)}</dd>
        </div>
        <div className="flex justify-between gap-4 text-xs text-muted">
          <dt>Effective tax rate</dt>
          <dd className="mono">{formatPct(outcome.effectiveTaxRate)}</dd>
        </div>
        {escrow && escrow.inEscrow > 0 && (
          <div className="flex justify-between gap-4 text-xs text-muted">
            <dt>Of the gross, paid at close · held in escrow</dt>
            <dd className="mono">
              {formatUSDCents(escrow.atClose)} · {formatUSDCents(escrow.inEscrow)}
            </dd>
          </div>
        )}
      </dl>
      <ul className="list-disc space-y-1 pl-5 text-xs text-muted">
        {outcome.assumptions.map((a) => (
          <li key={a}>{a}</li>
        ))}
        <li>
          Incremental method: your {FEDERAL_2026.year} tax with this event minus without it, using
          the standard deduction. Credits, itemised deductions and AMT credit carryforwards are not
          modelled.
        </li>
        <li>{outcome.disclaimer}</li>
      </ul>
    </div>
  );
}
