'use client';

import {
  computeBreakpoints,
  grantOutcome,
  InvalidInputError,
  type Breakpoint,
  type GrantOutcome,
} from '@fulcrum/engine';
import { useReducedMotion } from 'framer-motion';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { buildChartRows } from '@/lib/chartData';
import { niceCeil } from '@/lib/exitScale';
import { formatCompactUSD, formatPrice, formatUSD } from '@/lib/format';
import type { Scenario } from '@/lib/scenario';
import { residualSegments } from '@/lib/slices';
import { WaterfallTable, TaxDetail } from './Breakdown';
import { Cascade } from './Cascade';
import { CountUp } from './CountUp';
import { Disclosure } from './Disclosure';
import { ExitSlider } from './ExitSlider';
import {
  AdvancedTerms as AdvancedTermsRaw,
  CompanyInputs as CompanyInputsRaw,
  GrantInputs as GrantInputsRaw,
} from './Inputs';
import { PayoutChart } from './PayoutChart';

type Update = (fn: (s: Scenario) => Scenario) => void;

// Inputs don't depend on the exit value, so skip re-rendering them while the slider moves.
const GrantInputs = memo(GrantInputsRaw);
const CompanyInputs = memo(CompanyInputsRaw);
const AdvancedTerms = memo(AdvancedTermsRaw);

function baseMaxFor(bps: Breakpoint[]): number {
  const last = bps.length ? (bps[bps.length - 1]?.exitValue ?? 0) : 0;
  return niceCeil(Math.max(10_000_000, last * 2.5));
}

export function EquityPanel({ scenario, update }: { scenario: Scenario; update: Update }) {
  const { cap, grant, exit, tax } = scenario;
  const reduceMotion = useReducedMotion();

  const computed = useMemo(():
    { ok: true; breakpoints: Breakpoint[] } | { ok: false; error: string } => {
    try {
      return { ok: true, breakpoints: computeBreakpoints(cap) };
    } catch (e) {
      return {
        ok: false,
        error:
          e instanceof InvalidInputError ? (e.issues[0]?.message ?? e.message) : 'Invalid inputs.',
      };
    }
  }, [cap]);
  const breakpoints = useMemo(() => (computed.ok ? computed.breakpoints : []), [computed]);

  const baseMax = baseMaxFor(breakpoints);
  const [userMax, setUserMax] = useState(() => (exit > baseMax ? niceCeil(exit * 1.25) : 0));
  const max = Math.max(baseMax, userMax);

  const outcome = useMemo((): GrantOutcome | null => {
    try {
      return grantOutcome(cap, grant, exit, tax);
    } catch {
      return null;
    }
  }, [cap, grant, exit, tax]);

  const rows = useMemo(
    () => (computed.ok ? buildChartRows(cap, grant, max) : []),
    [computed.ok, cap, grant, max],
  );
  const segments = useMemo(
    () => (outcome ? residualSegments(outcome.waterfall, grant, outcome) : []),
    [outcome, grant],
  );

  // Light up breakpoints as the exit crosses them, and announce the change.
  const prevExit = useRef(exit);
  const [announce, setAnnounce] = useState<{ text: string; key: number } | null>(null);
  const [highlight, setHighlight] = useState<ReadonlySet<string>>(new Set());
  useEffect(() => {
    const a = prevExit.current;
    prevExit.current = exit;
    if (a === exit) return;
    const lo = Math.min(a, exit);
    const hi = Math.max(a, exit);
    const crossed = breakpoints.filter((b) => b.exitValue > lo && b.exitValue <= hi);
    if (crossed.length === 0) return;
    const last = exit > a ? crossed[crossed.length - 1] : crossed[0];
    if (!last) return;
    const what = last.events.map((e) => e.description).join('; ');
    const at = formatCompactUSD(last.exitValue);
    setAnnounce({
      text: exit > a ? `Crossed ${at}: ${what}` : `Back below ${at}. Above it: ${what}`,
      key: Date.now(),
    });
    setHighlight(new Set(last.events.flatMap((e) => e.holderIds)));
  }, [exit, breakpoints]);
  useEffect(() => {
    if (highlight.size === 0) return;
    const t = window.setTimeout(() => setHighlight(new Set()), 1600);
    return () => window.clearTimeout(t);
  }, [highlight]);

  const setExit = (v: number): void => update((s) => ({ ...s, exit: v }));
  const setExitTyped = (v: number): void => {
    if (v > max) setUserMax(niceCeil(v * 1.25));
    setExit(v);
  };

  const onGrant = useCallback(
    (g: Scenario['grant']) => update((s) => ({ ...s, grant: g })),
    [update],
  );
  const onCap = useCallback((c: Scenario['cap']) => update((s) => ({ ...s, cap: c })), [update]);
  const onTax = useCallback((t: Scenario['tax']) => update((s) => ({ ...s, tax: t })), [update]);

  const underwater = outcome && !outcome.realised && grant.type !== 'RSU';

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-6">
      {/* Results first on mobile; right column on desktop */}
      <div className="space-y-5 lg:sticky lg:top-6 lg:order-2 lg:self-start">
        <section className="card relative overflow-hidden p-5 sm:p-7" aria-labelledby="headline">
          <div
            className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-[radial-gradient(closest-side,var(--you),transparent)] opacity-20 blur-2xl"
            aria-hidden="true"
          />
          <p id="headline" className="text-sm font-medium text-muted">
            You&apos;d net
          </p>
          <p className="mt-1" aria-live="polite" aria-atomic="true">
            <CountUp
              value={outcome?.netAfterTax ?? 0}
              format={formatUSD}
              className="tabular block text-5xl font-semibold tracking-tight text-accent sm:text-6xl"
            />
            <span className="sr-only"> after estimated tax</span>
          </p>
          <p className="mt-2 text-sm text-muted">
            after estimated tax, at a{' '}
            <span className="tabular text-text">{formatCompactUSD(exit)}</span> exit · common worth{' '}
            <span className="tabular text-text">{formatPrice(outcome?.pricePerShare ?? 0)}</span>
            /share
          </p>
          {underwater && (
            <p className="mt-3 rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">
              Your options are underwater here: the share value is below your{' '}
              {formatPrice(grant.strike)} strike, so you wouldn&apos;t exercise.
            </p>
          )}
          {!computed.ok && (
            <p role="alert" className="mt-3 rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">
              {computed.error}
            </p>
          )}
        </section>

        <section className="card p-5 sm:p-6" aria-label="Exit value and capital stack">
          <ExitSlider exit={exit} max={max} breakpoints={breakpoints} onChange={setExitTyped} />
          <div className="mt-2 min-h-6 text-xs" aria-live="polite">
            {announce && (
              <p
                key={announce.key}
                className="pulse-ring inline-flex items-center gap-2 rounded-full bg-accent-2/10 px-3 py-1 text-text"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-accent-2" aria-hidden="true" />
                {announce.text}
              </p>
            )}
          </div>
          <div className="mt-3">
            {outcome &&
              (reduceMotion ? (
                <PayoutChart rows={rows} exit={exit} max={max} breakpoints={breakpoints} />
              ) : (
                <>
                  <Cascade result={outcome.waterfall} segments={segments} highlight={highlight} />
                  <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted">
                    {segments
                      .filter((s) => s.you || s.amount > 0)
                      .map((s) => (
                        <li
                          key={s.id}
                          className={`flex items-center gap-1.5 ${s.you ? 'font-semibold text-text' : ''}`}
                        >
                          <span
                            className="inline-block h-2.5 w-2.5 rounded-sm"
                            style={{ background: s.color }}
                            aria-hidden="true"
                          />
                          {s.label}
                          <span className="tabular text-text">{formatCompactUSD(s.amount)}</span>
                        </li>
                      ))}
                  </ul>
                </>
              ))}
          </div>
        </section>

        <div className="space-y-3">
          {outcome && (
            <Disclosure
              title="Tier-by-tier waterfall"
              subtitle="Exactly who gets what at this exit, to the cent"
            >
              <WaterfallTable result={outcome.waterfall} />
            </Disclosure>
          )}
          {outcome && (
            <Disclosure title="Tax detail" subtitle="Gross, exercise cost, each taxable event">
              <TaxDetail outcome={outcome} />
            </Disclosure>
          )}
          {!reduceMotion && computed.ok && (
            <Disclosure
              title="Payouts across every exit"
              subtitle="Each class's payout, with breakpoints marked"
            >
              <PayoutChart rows={rows} exit={exit} max={max} breakpoints={breakpoints} />
            </Disclosure>
          )}
        </div>
      </div>

      <div className="space-y-5 lg:order-1">
        <GrantInputs grant={grant} onChange={onGrant} />
        <CompanyInputs cap={cap} onChange={onCap} />
        <section aria-labelledby="advanced-h">
          <h2
            id="advanced-h"
            className="mb-2 px-1 text-xs font-medium tracking-wide text-muted uppercase"
          >
            Advanced terms
          </h2>
          <AdvancedTerms
            cap={cap}
            grant={grant}
            tax={tax}
            onCap={onCap}
            onGrant={onGrant}
            onTax={onTax}
          />
        </section>
      </div>
    </div>
  );
}
