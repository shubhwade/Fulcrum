'use client';

import {
  applyFinancing,
  computeBreakpoints,
  distributableProceeds,
  grantOutcome,
  InvalidInputError,
  MAX_EXIT_VALUE,
  type Breakpoint,
  type GrantOutcome,
} from '@fulcrum/engine';
import { useReducedMotion } from 'framer-motion';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { buildChartRows } from '@/lib/chartData';
import { niceCeil } from '@/lib/exitScale';
import { formatCompactUSD, formatPct, formatPrice, formatUSD } from '@/lib/format';
import type { Scenario } from '@/lib/scenario';
import { TaxDetail, WaterfallTable } from './Breakdown';
import { CountUp } from './CountUp';
import { Disclosure } from './Disclosure';
import { ExitSlider } from './ExitSlider';
import {
  AdvancedTerms as AdvancedTermsRaw,
  CompanyInputs as CompanyInputsRaw,
  GrantInputs as GrantInputsRaw,
  TaxInputs as TaxInputsRaw,
} from './Inputs';
import { OutcomeRange } from './OutcomeRange';
import { PayoutChart } from './PayoutChart';
import { Bridge, StackColumn } from './StackBridge';

type Update = (fn: (s: Scenario) => Scenario) => void;

// Inputs don't depend on the exit value: skip re-rendering them while the slider moves.
const GrantInputs = memo(GrantInputsRaw);
const CompanyInputs = memo(CompanyInputsRaw);
const TaxInputs = memo(TaxInputsRaw);
const AdvancedTerms = memo(AdvancedTermsRaw);

export function Instrument({ scenario, update }: { scenario: Scenario; update: Update }) {
  const { cap, grant, exit, tax, deal, round } = scenario;

  // Optional priced round before the exit: the waterfall runs on the post-round cap table.
  const { result: financing, error: roundError } = useMemo(() => {
    if (!round.enabled) return { result: null, error: null };
    try {
      const result = applyFinancing(cap, {
        name: round.name,
        preMoney: round.preMoney,
        raise: round.raise,
        targetUnissuedPool: round.targetUnissuedPool,
      });
      return { result, error: null };
    } catch (e) {
      // An invalid cap table already has its own message below.
      const error = e instanceof RangeError && !(e instanceof InvalidInputError) ? e.message : null;
      return { result: null, error };
    }
  }, [cap, round]);
  const effCap = financing?.cap ?? cap;
  const reduceMotion = useReducedMotion();

  // Headline -> distributable proceeds. Breakpoints are found in proceeds space and shown
  // on the headline scale the slider uses.
  const adjust = deal.cash - deal.transactionFees;
  const proceeds = distributableProceeds({
    headline: exit,
    cash: deal.cash,
    transactionFees: deal.transactionFees,
  });

  const computed = useMemo(():
    { ok: true; breakpoints: Breakpoint[] } | { ok: false; error: string } => {
    try {
      const bps = computeBreakpoints(effCap)
        .map((b) => ({ ...b, exitValue: b.exitValue - adjust }))
        .filter((b) => b.exitValue > 0);
      return { ok: true, breakpoints: bps };
    } catch (e) {
      return {
        ok: false,
        error:
          e instanceof InvalidInputError ? (e.issues[0]?.message ?? e.message) : 'Invalid inputs.',
      };
    }
  }, [effCap, adjust]);
  const breakpoints = useMemo(() => (computed.ok ? computed.breakpoints : []), [computed]);

  const lastBp = breakpoints.length ? (breakpoints[breakpoints.length - 1]?.exitValue ?? 0) : 0;
  const baseMax = niceCeil(Math.max(10_000_000, Math.min(lastBp * 2.5, MAX_EXIT_VALUE / 4)));
  const [userMax, setUserMax] = useState(() => (exit > baseMax ? niceCeil(exit * 1.25) : 0));
  const max = Math.max(baseMax, userMax);

  const outcome = useMemo((): GrantOutcome | null => {
    try {
      return grantOutcome(effCap, grant, proceeds, tax);
    } catch {
      return null;
    }
  }, [effCap, grant, proceeds, tax]);

  const rows = useMemo(
    () =>
      computed.ok
        ? buildChartRows(effCap, grant, max + adjust)
            .map((r) => ({ ...r, exit: r.exit - adjust }))
            .filter((r) => r.exit >= 0)
        : [],
    [computed.ok, effCap, grant, max, adjust],
  );

  const escrow = outcome
    ? { atClose: outcome.gross * (1 - deal.escrowRate), inEscrow: outcome.gross * deal.escrowRate }
    : undefined;

  // Announce breakpoints as the exit crosses them.
  const prevExit = useRef(exit);
  const [announce, setAnnounce] = useState<string | null>(null);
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
    setAnnounce(exit > a ? `Crossed ${at} — ${what}` : `Back below ${at} — above it, ${what}`);
  }, [exit, breakpoints]);

  const setExit = useCallback(
    (v: number) => {
      const clamped = Math.min(v, MAX_EXIT_VALUE);
      if (clamped > max) setUserMax(niceCeil(clamped * 1.25));
      update((s) => ({ ...s, exit: clamped }));
    },
    [max, update],
  );
  const onGrant = useCallback(
    (g: Scenario['grant']) => update((s) => ({ ...s, grant: g })),
    [update],
  );
  const onCap = useCallback((c: Scenario['cap']) => update((s) => ({ ...s, cap: c })), [update]);
  const onTax = useCallback((t: Scenario['tax']) => update((s) => ({ ...s, tax: t })), [update]);
  const onRound = useCallback(
    (r: Scenario['round']) => update((s) => ({ ...s, round: r })),
    [update],
  );
  const onDeal = useCallback((d: Scenario['deal']) => update((s) => ({ ...s, deal: d })), [update]);

  const underwater = outcome && !outcome.realised && grant.type !== 'RSU';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div className="order-2 space-y-12 px-5 py-12 sm:px-8 lg:order-1 lg:border-r lg:border-line">
        <GrantInputs grant={grant} onChange={onGrant} />
        <CompanyInputs cap={cap} onChange={onCap} />
        <TaxInputs tax={tax} onChange={onTax} />
        <section aria-labelledby="advanced-h" className="border-t border-line pt-6">
          <h3
            id="advanced-h"
            className="mb-2 flex items-baseline gap-3 text-[1.05rem] font-semibold tracking-tight text-text"
          >
            <span className="mono text-xs text-accent" aria-hidden="true">
              04
            </span>
            Advanced terms
          </h3>
          <AdvancedTerms
            cap={cap}
            grant={grant}
            deal={deal}
            round={round}
            onCap={onCap}
            onGrant={onGrant}
            onDeal={onDeal}
            onRound={onRound}
          />
        </section>
      </div>

      <div className="order-1 px-5 py-12 sm:px-8 lg:order-2">
        <div className="lg:sticky lg:top-24">
          <p className="label slash">You&apos;d net, after estimated 2026 tax</p>
          <p className="mt-3" aria-live="polite" aria-atomic="true">
            <CountUp
              value={outcome?.netAfterTax ?? 0}
              format={formatUSD}
              className="figure tabular block text-[clamp(3.6rem,8.5vw,7.4rem)] text-text"
            />
          </p>
          <dl className="mono tabular mt-5 grid grid-cols-2 gap-y-2 border-t border-line pt-4 text-xs sm:grid-cols-4">
            {[
              ['Headline', formatCompactUSD(exit)],
              ['Common / sh', formatPrice(outcome?.pricePerShare ?? 0)],
              ['Pre-tax', formatCompactUSD(outcome?.preTax ?? 0)],
              ['Eff. tax rate', formatPct(outcome?.effectiveTaxRate ?? 0)],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="label">{k}</dt>
                <dd className="mt-1 text-sm text-text">{v}</dd>
              </div>
            ))}
          </dl>
          {proceeds !== exit && (
            <p className="mono mt-3 text-xs text-muted">
              Distributable proceeds {formatCompactUSD(proceeds)} (headline + cash − fees)
              {deal.escrowRate > 0 ? ` · ${formatPct(deal.escrowRate, 0)} held in escrow` : ''}
            </p>
          )}
          {financing && (
            <p className="mono mt-3 text-xs text-muted">
              After {round.name} at {formatPrice(financing.pricePerShare)}/sh (
              {formatCompactUSD(round.raise)} on {formatCompactUSD(round.preMoney)} pre): existing
              holders keep {formatPct(financing.retained, 1)} of the fully diluted company
            </p>
          )}
          {roundError && (
            <p role="alert" className="mt-4 border-l-2 border-danger pl-3 text-sm text-danger">
              {roundError} The figures shown leave {round.name} out.
            </p>
          )}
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

          <div className="mt-10 border border-line p-5 sm:p-7">
            <ExitSlider exit={exit} max={max} breakpoints={breakpoints} onChange={setExit} />
            <p className="mono mt-4 min-h-5 text-xs text-accent" aria-live="polite">
              {announce}
            </p>
          </div>

          {outcome && (
            <div className="paper mt-6 border border-line p-5 sm:p-7">
              {reduceMotion ? (
                <div>
                  <p className="label mb-4">fig. — payouts at every exit</p>
                  <PayoutChart rows={rows} exit={exit} max={max} breakpoints={breakpoints} />
                </div>
              ) : (
                <div className="grid gap-10 md:grid-cols-2">
                  <figure>
                    <figcaption className="label mb-5">fig. A — where the proceeds go</figcaption>
                    <StackColumn result={outcome.waterfall} grant={grant} outcome={outcome} />
                  </figure>
                  <figure>
                    <figcaption className="label mb-5">
                      fig. B — your slice → your pocket
                    </figcaption>
                    <Bridge outcome={outcome} />
                  </figure>
                </div>
              )}
            </div>
          )}

          <div className="mt-8 border-b border-line">
            {outcome && (
              <Disclosure title="Tier-by-tier waterfall" meta="to the cent">
                <WaterfallTable result={outcome.waterfall} />
              </Disclosure>
            )}
            {outcome && (
              <Disclosure title="Tax detail" meta="2026 · incremental">
                <TaxDetail outcome={outcome} {...(escrow ? { escrow } : {})} />
              </Disclosure>
            )}
            {outcome && (
              <Disclosure title="Outcome range" meta="P10 · P50 · P90">
                <OutcomeRange cap={effCap} grant={grant} profile={tax} median={proceeds} />
              </Disclosure>
            )}
            {!reduceMotion && computed.ok && (
              <Disclosure title="Payouts across every exit" meta="breakpoints marked">
                <div className="paper border border-line p-4">
                  <PayoutChart rows={rows} exit={exit} max={max} breakpoints={breakpoints} />
                </div>
              </Disclosure>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
