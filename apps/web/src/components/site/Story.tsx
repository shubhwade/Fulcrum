'use client';

import { payoutCurve } from '@fulcrum/engine';
import {
  MotionConfig,
  motion,
  useReducedMotion,
  type Transition,
  type Variants,
} from 'framer-motion';
import { createContext, useContext, type ReactNode } from 'react';
import { DEMO_CAP, demo } from '@/lib/demo';
import { formatCompactUSD, formatInt, formatUSDCents } from '@/lib/format';
import { Term } from '../Term';

const SPRING = { type: 'spring' as const, stiffness: 70, damping: 18 };
const VIEW = { once: true, amount: 0.35 } as const;
const fadeUp: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: (i: number = 0) => ({ opacity: 1, y: 0, transition: { ...SPRING, delay: i * 0.06 } }),
};

const TOTAL = 5;

/** Under prefers-reduced-motion every story animation resolves instantly. */
const ReduceCtx = createContext(false);
function useTr(): (t: Transition) => Transition {
  const reduce = useContext(ReduceCtx);
  return (t) => (reduce ? { duration: 0 } : t);
}

function Chapter({
  n,
  tag,
  title,
  body,
  children,
}: {
  n: number;
  tag: string;
  title: ReactNode;
  body: ReactNode;
  children: ReactNode;
}) {
  const tr = useTr();
  return (
    <section
      aria-labelledby={`ch-${n}`}
      className="mx-auto grid min-h-[92svh] max-w-[90rem] items-center gap-12 px-5 py-24 sm:px-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20"
    >
      <motion.div
        initial="hidden"
        whileInView="show"
        viewport={VIEW}
        className="lg:sticky lg:top-32"
      >
        <motion.p variants={fadeUp} className="label flex items-center gap-4">
          <span className="tabular">
            {String(n).padStart(2, '0')} / {String(TOTAL).padStart(2, '0')}
          </span>
          <span className="relative h-px w-32 bg-line-2" aria-hidden="true">
            <motion.span
              className="absolute inset-y-0 left-0 bg-accent"
              initial={{ width: 0 }}
              whileInView={{ width: `${(n / TOTAL) * 100}%` }}
              viewport={VIEW}
              transition={tr({ duration: 1.1, ease: [0.22, 1, 0.36, 1] })}
            />
          </span>
          <span>{tag}</span>
        </motion.p>
        <motion.h2
          id={`ch-${n}`}
          variants={fadeUp}
          custom={1}
          className="headline mt-7 text-[clamp(2.6rem,5.6vw,5.25rem)] text-text"
        >
          {title}
        </motion.h2>
        <motion.div
          variants={fadeUp}
          custom={2}
          className="mt-6 max-w-[32rem] text-[1.05rem] leading-relaxed text-muted"
        >
          {body}
        </motion.div>
      </motion.div>
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={VIEW}
        transition={tr(SPRING)}
        className="panel overflow-hidden p-6 sm:p-8"
      >
        {children}
      </motion.div>
    </section>
  );
}

function PanelHead({
  left,
  right,
  accent = false,
}: {
  left: string;
  right: string;
  accent?: boolean;
}) {
  return (
    <div className="label mb-8 flex items-center justify-between gap-4">
      <span>{left}</span>
      <span className={accent ? 'text-accent' : ''}>{right}</span>
    </div>
  );
}

function Track({
  label,
  paid,
  claim,
  i,
  highlight = false,
}: {
  label: string;
  paid: number;
  /** Omit for a residual tier with no fixed claim. */
  claim?: number;
  i: number;
  highlight?: boolean;
}) {
  const tr = useTr();
  const frac = claim ? Math.min(1, paid / claim) : paid > 0 ? 1 : 0;
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-4 text-sm">
        <span className="text-text">{label}</span>
        <span className="mono tabular text-muted">
          <span className="text-text">{formatCompactUSD(paid)}</span>
          {claim ? ` / ${formatCompactUSD(claim)}` : ' · residual'}
        </span>
      </div>
      <div className="h-9 overflow-hidden rounded-md bg-panel-2">
        <motion.div
          className="h-full rounded-md"
          style={{ background: highlight ? 'var(--accent)' : 'var(--d2)' }}
          initial={{ width: 0 }}
          whileInView={{ width: `${frac * 100}%` }}
          viewport={VIEW}
          transition={tr({ ...SPRING, delay: 0.25 + i * 0.35 })}
        />
      </div>
    </div>
  );
}

/* 01: Debt first */
function LedgerPanel() {
  const rows: [string, string, string, string][] = [
    ['Senior loan', 'Debt · 1', formatUSDCents(10_000_000), '—'],
    ['Series A', 'Preferred · 1× non-part.', formatUSDCents(20_000_000), formatInt(5_000_000)],
    ['Common', 'Common', '—', formatInt(5_000_000)],
    ['Option pool', 'Options · strike $0', '—', formatInt(1_000_000)],
  ];
  const loan = demo.at8.payouts.find((p) => p.id === 'debt:0');
  return (
    <>
      <PanelHead left="Cap table · USD" right="Golden scenario" accent />
      <table className="w-full text-sm">
        <thead>
          <tr className="label border-b border-line text-left">
            <th scope="col" className="pb-3 font-normal">
              Holder
            </th>
            <th scope="col" className="hidden pb-3 font-normal sm:table-cell">
              Class
            </th>
            <th scope="col" className="pb-3 text-right font-normal">
              Claim
            </th>
            <th scope="col" className="pb-3 text-right font-normal">
              Shares
            </th>
          </tr>
        </thead>
        <motion.tbody initial="hidden" whileInView="show" viewport={VIEW}>
          {rows.map((r, i) => (
            <motion.tr key={r[0]} variants={fadeUp} custom={i} className="border-b border-line">
              <th scope="row" className="py-3.5 text-left font-medium text-text">
                {r[0]}
              </th>
              <td className="hidden py-3.5 text-muted sm:table-cell">{r[1]}</td>
              <td className="mono tabular py-3.5 text-right text-text">{r[2]}</td>
              <td className="mono tabular py-3.5 text-right text-muted">{r[3]}</td>
            </motion.tr>
          ))}
        </motion.tbody>
      </table>
      <div className="mt-10">
        <p className="label mb-4">At an $8M exit</p>
        <Track label="Senior loan" paid={loan?.exact ?? 0} claim={10_000_000} i={0} />
        <p className="mt-4 text-sm text-muted">
          Equity receives <span className="mono text-text">$0.00</span>. Lenders absorb every
          dollar.
        </p>
      </div>
    </>
  );
}

/* 02: Preference stack */
function PreferencePanel() {
  const a = demo.at25.payouts;
  const loan = a.find((p) => p.id === 'debt:0')?.exact ?? 0;
  const pref = a.find((p) => p.id === 'preferred:0')?.exact ?? 0;
  const common = a.find((p) => p.id === 'common')?.exact ?? 0;
  return (
    <>
      <PanelHead left="Waterfall · exit $25M" right="Preference not yet covered" />
      <div className="space-y-7">
        <Track label="Senior loan" paid={loan} claim={10_000_000} i={0} />
        <Track label="Series A · 1× preference" paid={pref} claim={20_000_000} i={1} />
        <Track label="Common & options" paid={common} i={2} />
      </div>
      <div className="mt-10 flex items-end justify-between gap-6 border-t border-line pt-6">
        <div>
          <p className="label">To common</p>
          <p className="display tabular mt-2 text-6xl text-text sm:text-7xl">$0</p>
        </div>
        <p className="max-w-[15rem] text-right text-sm text-muted">
          Common starts receiving value only above{' '}
          <span className="mono text-text">$30,000,000</span>.
        </p>
      </div>
    </>
  );
}

/* 03: Convert or take */
function ConversionPanel() {
  const tr = useTr();
  const W = 560;
  const H = 320;
  const PAD = { l: 8, r: 8, t: 16, b: 28 };
  const X = 120_000_000;
  const Y = 50_000_000;
  const sx = (v: number): number => PAD.l + (v / X) * (W - PAD.l - PAD.r);
  const sy = (v: number): number => H - PAD.b - (v / Y) * (H - PAD.t - PAD.b);
  const pts = payoutCurve(DEMO_CAP, X, 24);
  const actual = pts
    .map(
      (p, i) =>
        `${i ? 'L' : 'M'}${sx(p.exitValue).toFixed(1)},${sy(p.payouts['preferred:0'] ?? 0).toFixed(1)}`,
    )
    .join(' ');
  const take = `M${sx(0)},${sy(0)} L${sx(10e6)},${sy(0)} L${sx(30e6)},${sy(20e6)} L${sx(X)},${sy(20e6)}`;
  const conv = `M${sx(10e6)},${sy(0)} L${sx(X)},${sy((5 / 11) * (X - 10e6))}`;
  const bp =
    demo.breakpoints.find((b) => b.events.some((e) => e.kind === 'conversion'))?.exitValue ?? 54e6;
  return (
    <>
      <div className="mb-6 flex items-end justify-between gap-6">
        <div>
          <p className="label">Series A breakpoint</p>
          <p className="display tabular mt-2 text-5xl text-accent sm:text-6xl">
            {formatCompactUSD(bp)}
          </p>
        </div>
        <p className="label text-right">Payout to Series A vs exit</p>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label="Series A takes its $20M preference until a $54M exit, then converts to common."
      >
        {[0, 10e6, 20e6, 30e6, 40e6, 50e6].map((v) => (
          <line key={v} x1={PAD.l} x2={W - PAD.r} y1={sy(v)} y2={sy(v)} stroke="var(--line)" />
        ))}
        {[0, 30e6, 60e6, 90e6, 120e6].map((v) => (
          <text
            key={v}
            x={sx(v)}
            y={H - 8}
            textAnchor={v === 0 ? 'start' : v === X ? 'end' : 'middle'}
            className="mono fill-[var(--muted)] text-[10px]"
          >
            {formatCompactUSD(v)}
          </text>
        ))}
        <path d={take} fill="none" stroke="var(--d3)" strokeDasharray="4 5" strokeWidth={1.2} />
        <path d={conv} fill="none" stroke="var(--d3)" strokeDasharray="4 5" strokeWidth={1.2} />
        <text x={sx(96e6)} y={sy(20e6) + 16} className="fill-[var(--muted)] text-[11px]">
          take preference
        </text>
        <text x={sx(70e6)} y={sy((5 / 11) * 60e6) + 22} className="fill-[var(--muted)] text-[11px]">
          as-converted
        </text>
        <motion.path
          d={actual}
          fill="none"
          stroke="var(--accent)"
          strokeWidth={2.4}
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={VIEW}
          transition={tr({ duration: 1.8, ease: [0.22, 1, 0.36, 1], delay: 0.2 })}
        />
        <motion.g
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={VIEW}
          transition={tr({ delay: 1.6 })}
        >
          <line
            x1={sx(bp)}
            x2={sx(bp)}
            y1={PAD.t}
            y2={H - PAD.b}
            stroke="var(--accent)"
            strokeDasharray="2 4"
          />
          <circle
            cx={sx(bp)}
            cy={sy(20e6)}
            r={5}
            fill="var(--bg)"
            stroke="var(--accent)"
            strokeWidth={2}
          />
        </motion.g>
      </svg>
    </>
  );
}

/* 04: To the cent */
function CentsPanel() {
  const r = demo.at100;
  return (
    <>
      <PanelHead left="Allocations · exit $100M" right="Reconciled" accent />
      <motion.dl
        initial="hidden"
        whileInView="show"
        viewport={VIEW}
        className="mono tabular text-sm"
      >
        {r.payouts.map((p, i) => (
          <motion.div
            key={p.id}
            variants={fadeUp}
            custom={i}
            className="flex items-baseline justify-between gap-4 border-b border-line py-4"
          >
            <dt className="font-sans text-text">
              {p.name}
              {p.decision === 'convert' && <span className="label ml-3">converted</span>}
            </dt>
            <dd className="text-text">{formatUSDCents(p.amount)}</dd>
          </motion.div>
        ))}
        <motion.div
          variants={fadeUp}
          custom={r.payouts.length}
          className="flex items-baseline justify-between gap-4 pt-5"
        >
          <dt className="font-sans font-semibold text-text">Σ total</dt>
          <dd className="text-lg font-semibold text-accent">
            {formatUSDCents(r.payouts.reduce((s, p) => s + p.cents, 0) / 100)} ✓
          </dd>
        </motion.div>
      </motion.dl>
      <p className="mt-6 text-xs text-muted">
        Rounded with largest-remainder reconciliation, so the parts always sum exactly to the exit.
      </p>
    </>
  );
}

/* 05: Tax */
function TaxPanel() {
  const tr = useTr();
  const g = demo.grant100;
  const cols = [
    { k: 'Gross', v: g.gross, base: 0, color: 'var(--d1)' },
    { k: 'Exercise', v: -g.exerciseCost, base: g.gross, color: 'var(--d3)' },
    { k: 'Tax', v: -g.totalTax, base: g.gross - g.exerciseCost, color: 'var(--d2)' },
    { k: 'Net', v: g.netAfterTax, base: 0, color: 'var(--accent)' },
  ];
  const H = 220;
  const scale = (v: number): number => (v / g.gross) * H;
  return (
    <>
      <PanelHead left="ISO · 100,000 sh @ $1 · exit $100M" right="Estimate" />
      <div
        className="flex h-[280px] items-end gap-4 sm:gap-8"
        role="img"
        aria-label={`Gross ${formatUSDCents(g.gross)}, exercise cost ${formatUSDCents(g.exerciseCost)}, tax ${formatUSDCents(g.totalTax)}, net ${formatUSDCents(g.netAfterTax)}.`}
      >
        {cols.map((c, i) => {
          const top = c.v >= 0 ? c.base + c.v : c.base;
          const height = scale(Math.abs(c.v));
          return (
            <div key={c.k} className="flex flex-1 flex-col items-center" style={{ height: '100%' }}>
              <div className="relative w-full flex-1">
                <motion.div
                  className="absolute inset-x-0 rounded-sm"
                  style={{ bottom: scale(top) - height, background: c.color }}
                  initial={{ height: 0 }}
                  whileInView={{ height }}
                  viewport={VIEW}
                  transition={tr({ ...SPRING, delay: 0.2 + i * 0.25 })}
                />
                <motion.span
                  className={`mono tabular absolute inset-x-0 text-center text-xs ${c.k === 'Net' ? 'text-accent' : 'text-text'}`}
                  style={{ bottom: scale(top) + 8 }}
                  initial={{ opacity: 0 }}
                  whileInView={{ opacity: 1 }}
                  viewport={VIEW}
                  transition={tr({ delay: 0.5 + i * 0.25 })}
                >
                  {c.v < 0 ? '−' : ''}
                  {formatCompactUSD(Math.abs(c.v))}
                </motion.span>
              </div>
              <span className="label mt-3">{c.k}</span>
            </div>
          );
        })}
      </div>
      <div className="mt-8 flex items-end justify-between gap-6 border-t border-line pt-6">
        <div>
          <p className="label">Net after tax</p>
          <p className="display tabular mt-2 text-5xl text-accent sm:text-6xl">
            {formatCompactUSD(g.netAfterTax)}
          </p>
        </div>
        <p className="max-w-[16rem] text-right text-sm text-muted">
          Same-day sale: the spread is ordinary income at 37%. Every rate is editable.
        </p>
      </div>
    </>
  );
}

export function Story() {
  const reduce = useReducedMotion() ?? false;
  return (
    <ReduceCtx.Provider value={reduce}>
      <MotionConfig reducedMotion="user">
        <div id="waterfall" tabIndex={-1} className="outline-none">
          <Chapter
            n={1}
            tag="Debt"
            title={<>Debt is paid first.</>}
            body={
              <p>
                A $10M senior loan is repaid before equity sees a dollar. Tranches are paid in order
                of seniority, and equal ranks share pro rata.
              </p>
            }
          >
            <LedgerPanel />
          </Chapter>
          <Chapter
            n={2}
            tag="Preferences"
            title={
              <>
                Then the <span className="text-accent">preference</span> stack.
              </>
            }
            body={
              <p>
                Investors get their{' '}
                <Term term="liquidation preference">liquidation preference</Term> back next, senior
                ranks first. At $25M, Series A&apos;s 1× preference absorbs everything left after
                the loan.
              </p>
            }
          >
            <PreferencePanel />
          </Chapter>
          <Chapter
            n={3}
            tag="Conversion"
            title={<>Convert, or take the preference.</>}
            body={
              <p>
                Each series takes whichever is worth more: its preference, or its{' '}
                <Term term="as-converted">as-converted</Term> share of common. Fulcrum solves every
                decision exactly, so <Term term="breakpoint">breakpoints</Term> land on the dollar.
              </p>
            }
          >
            <ConversionPanel />
          </Chapter>
          <Chapter
            n={4}
            tag="Precision"
            title={
              <>
                Every dollar, <span className="text-accent">to the cent.</span>
              </>
            }
            body={
              <p>
                Allocations are reconciled so they sum exactly to the exit. Hand-computed golden
                tests and property tests guard every release.
              </p>
            }
          >
            <CentsPanel />
          </Chapter>
          <Chapter
            n={5}
            tag="Tax"
            title={<>Then the tax.</>}
            body={
              <p>
                ISO, NSO or RSU, sold the same day or held long-term, with{' '}
                <Term term="AMT">AMT</Term> where it applies. Tax is a labelled, editable estimate,
                never silent advice.
              </p>
            }
          >
            <TaxPanel />
          </Chapter>
        </div>
      </MotionConfig>
    </ReduceCtx.Provider>
  );
}
