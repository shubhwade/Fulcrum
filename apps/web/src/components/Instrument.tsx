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
import { TaxDetail, WaterfallTable } from './Breakdown';
import { CountUp } from './CountUp';
import { Disclosure } from './Disclosure';
import { ExitSlider } from './ExitSlider';
import {
  AdvancedTerms as AdvancedTermsRaw,
  CompanyInputs as CompanyInputsRaw,
  GrantInputs as GrantInputsRaw,
} from './Inputs';
import { PayoutChart } from './PayoutChart';
import { Bridge, StackColumn } from './StackBridge';

type Update = (fn: (s: Scenario) => Scenario) => void;

// Inputs don't depend on the exit value: skip re-rendering them while the slider moves.
const GrantInputs = memo(GrantInputsRaw);
const CompanyInputs = memo(CompanyInputsRaw);
const AdvancedTerms = memo(AdvancedTermsRaw);

function baseMaxFor(bps: Breakpoint[]): number {
  const last = bps.length ? (bps[bps.length - 1]?.exitValue ?? 0) : 0;
  return niceCeil(Math.max(10_000_000, last * 2.5));
}

export function Instrument({ scenario, update }: { scenario: Scenario; update: Update }) {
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

  // Announce breakpoints as the exit crosses them.
  const prevExit = useRef(exit);
  const [announce, setAnnounce] = useState<{ text: string; key: number } | null>(null);
  useEffect(() => {
    const a = prevExit.current;
    prevExit.current = exit;
    if (a === exit) return;
    const lo = Math.min(a, exit);
    const hi = Math.max(a, exit);
    const crossed = breakpoints.filter((b) => b.exitValue > lo && b.exitValue <= hi);
    const last = exit > a ? crossed[crossed.length - 1] : crossed[0];
    if (!last) return;
    const what = last.events.map((e) => e.description).join('; ');
    const at = formatCompactUSD(last.exitValue);
    setAnnounce({
      text: exit > a ? `Crossed ${at} — ${what}` : `Back below ${at} — above it, ${what}`,
      key: Date.now(),
    });
  }, [exit, breakpoints]);

  const setExit = useCallback(
    (v: number) => {
      if (v > max) setUserMax(niceCeil(v * 1.25));
      update((s) => ({ ...s, exit: v }));
    },
    [max, update],
  );
  const onGrant = useCallback(
    (g: Scenario['grant']) => update((s) => ({ ...s, grant: g })),
    [update],
  );
  const onCap = useCallback((c: Scenario['cap']) => update((s) => ({ ...s, cap: c })), [update]);
  const onTax = useCallback((t: Scenario['tax']) => update((s) => ({ ...s, tax: t })), [update]);

  const underwater = outcome && !outcome.realised && grant.type !== 'RSU';

  return (
    <div className="grid gap-16 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-20">
      <div className="order-2 space-y-10 lg:order-1">
        <GrantInputs grant={grant} onChange={onGrant} />
        <CompanyInputs cap={cap} onChange={onCap} />
        <section aria-labelledby="advanced-h" className="border-t border-line pt-6">
          <h3
            id="advanced-h"
            className="mb-2 flex items-baseline gap-3 text-[1.05rem] font-semibold tracking-tight text-text"
          >
            <span className="mono text-xs text-accent" aria-hidden="true">
              03
            </span>
            Advanced terms
          </h3>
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

      <div className="order-1 lg:order-2">
        <div className="lg:sticky lg:top-24">
          <p className="label">You&apos;d net, after estimated tax</p>
          <p className="mt-3" aria-live="polite" aria-atomic="true">
            <CountUp
              value={outcome?.netAfterTax ?? 0}
              format={formatUSD}
              className="display tabular block text-[clamp(3.6rem,9vw,8rem)] text-accent"
            />
          </p>
          <p className="mono tabular mt-4 text-sm text-muted">
            exit <span className="text-text">{formatCompactUSD(exit)}</span> · common{' '}
            <span className="text-text">{formatPrice(outcome?.pricePerShare ?? 0)}</span>/sh ·
            pre-tax <span className="text-text">{formatCompactUSD(outcome?.preTax ?? 0)}</span>
          </p>
          {underwater && (
            <p className="mt-4 border-l-2 border-danger pl-3 text-sm text-danger">
              Underwater: common is worth less than your {formatPrice(grant.strike)} strike here, so
              you wouldn&apos;t exercise.
            </p>
          )}
          {!computed.ok && (
            <p role="alert" className="mt-4 border-l-2 border-danger pl-3 text-sm text-danger">
              {computed.error}
            </p>
          )}

          <div className="panel mt-10 p-6 sm:p-8">
            <ExitSlider exit={exit} max={max} breakpoints={breakpoints} onChange={setExit} />
            <p className="mono mt-5 min-h-5 text-xs text-accent" aria-live="polite">
              {announce?.text}
            </p>
            {outcome && (
              <div className="mt-8 grid gap-10 border-t border-line pt-8 md:grid-cols-2">
                {reduceMotion ? (
                  <div className="md:col-span-2">
                    <p className="label mb-4">Payouts at every exit</p>
                    <PayoutChart rows={rows} exit={exit} max={max} breakpoints={breakpoints} />
                  </div>
                ) : (
                  <>
                    <figure>
                      <figcaption className="label mb-5">Where the exit goes</figcaption>
                      <StackColumn result={outcome.waterfall} grant={grant} outcome={outcome} />
                    </figure>
                    <figure>
                      <figcaption className="label mb-5 flex justify-between">
                        <span>Your slice → your pocket</span>
                      </figcaption>
                      <Bridge outcome={outcome} />
                    </figure>
                  </>
                )}
              </div>
            )}
          </div>

          <div className="mt-8 border-b border-line">
            {outcome && (
              <Disclosure title="Tier-by-tier waterfall" meta="to the cent">
                <WaterfallTable result={outcome.waterfall} />
              </Disclosure>
            )}
            {outcome && (
              <Disclosure title="Tax detail" meta="estimate">
                <TaxDetail outcome={outcome} />
              </Disclosure>
            )}
            {!reduceMotion && computed.ok && (
              <Disclosure title="Payouts across every exit" meta="breakpoints marked">
                <PayoutChart rows={rows} exit={exit} max={max} breakpoints={breakpoints} />
              </Disclosure>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
