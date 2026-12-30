'use client';

import {
  bondPrice,
  convexity,
  dv01,
  irrSimple,
  modifiedDuration,
  moic,
  payoutCurve,
  qsbsExclusion,
  runWaterfall,
  ytm,
  type GrantOutcome,
} from '@fulcrum/engine';
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from 'framer-motion';
import Link from 'next/link';
import {
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { DEMO_CAP, demo } from '@/lib/demo';
import { formatCompactUSD, formatPct, formatUSD, formatUSDCents } from '@/lib/format';
import { SectionHead } from './SectionHead';

interface Item {
  key: string;
  title: string;
  tag: string;
  blurb: ReactNode;
  doc: string;
  figure: () => ReactNode;
}

function Fig({ caption, children }: { caption: string; children: ReactNode }) {
  return (
    <figure className="border-t border-line-2 pt-6">
      {children}
      <figcaption className="label mt-6 border-t border-line pt-4">{caption}</figcaption>
    </figure>
  );
}

/* ---------- figures ---------- */
function ConversionFig() {
  const reduce = useReducedMotion();
  const W = 560;
  const H = 300;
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
    <Fig caption="Payout to Series A ($20M, 1× non-participating) across exit values · golden scenario">
      <div className="mb-4 flex items-end justify-between gap-6">
        <div>
          <p className="label">Conversion breakpoint</p>
          <p className="figure tabular mt-1 text-5xl text-accent">{formatCompactUSD(bp)}</p>
        </div>
        <p className="mono max-w-[14rem] text-right text-xs text-muted">
          max(preference, as-converted) solved exactly
        </p>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto max-h-[38svh] w-full"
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
        <path d={take} fill="none" stroke="var(--n2)" strokeDasharray="4 5" strokeWidth={1.2} />
        <path d={conv} fill="none" stroke="var(--n2)" strokeDasharray="4 5" strokeWidth={1.2} />
        <text x={sx(94e6)} y={sy(20e6) + 16} className="fill-[var(--muted)] text-[11px]">
          take preference
        </text>
        <text x={sx(70e6)} y={sy((5 / 11) * 60e6) + 22} className="fill-[var(--muted)] text-[11px]">
          as-converted
        </text>
        <motion.path
          d={actual}
          fill="none"
          stroke="var(--d1)"
          strokeWidth={2.4}
          strokeLinejoin="round"
          initial={reduce ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={reduce ? { duration: 0 } : { duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
        />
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
      </svg>
    </Fig>
  );
}

function SafeFig() {
  const rows = [
    { exit: 5e6, r: demo.safe5 },
    { exit: 50e6, r: demo.safe50 },
  ];
  const ids = ['safe:0', 'common', 'options'];
  const names: Record<string, string> = {
    'safe:0': '$1M SAFE · $10M post cap',
    common: 'Common (8M)',
    options: 'Options (2M)',
  };
  return (
    <Fig caption="YC post-money SAFE at a liquidity event: greater of cash-out or conversion at cap ÷ liquidity capitalization">
      <table className="w-full text-sm">
        <thead>
          <tr className="label border-b border-line-2 text-left">
            <th scope="col" className="pb-3 font-normal">
              Holder
            </th>
            {rows.map((x) => (
              <th key={x.exit} scope="col" className="pb-3 text-right font-normal">
                Exit {formatCompactUSD(x.exit)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ids.map((id) => (
            <tr key={id} className="border-b border-line">
              <th scope="row" className="py-3.5 text-left font-medium">
                {names[id]}
              </th>
              {rows.map((x) => {
                const p = x.r.payouts.find((q) => q.id === id);
                return (
                  <td key={x.exit} className="mono tabular py-3.5 text-right">
                    {formatUSDCents(p?.amount ?? 0)}
                    {p?.decision && (
                      <span className="label ml-2">
                        {p.decision === 'convert' ? 'converts' : 'cash-out'}
                      </span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-5 text-sm text-muted">
        Liquidity capitalization includes the SAFE itself, so it owns exactly purchase ÷ cap = 10%
        when it converts: S = N·f ⁄ (1 − f), solved in closed form. Convertible notes work the same
        way, but rank ahead of preferred.
      </p>
    </Fig>
  );
}

function taxRows(o: GrantOutcome): [string, number][] {
  const sum = (k: 'federalIncome' | 'amt' | 'niit' | 'state'): number =>
    o.years.reduce((s, y) => s + y.tax[k], 0);
  const payroll = o.years.reduce(
    (s, y) => s + y.tax.socialSecurity + y.tax.medicare + y.tax.additionalMedicare,
    0,
  );
  return [
    ['Federal income tax', sum('federalIncome')],
    ['AMT', sum('amt')],
    ['Net investment income tax', sum('niit')],
    ['Payroll (SS + Medicare)', payroll],
    ['State', sum('state')],
  ];
}

function TaxFig() {
  const a = demo.grant100;
  const b = demo.grantHeld;
  const cols = [
    { k: 'Same-day sale', o: a },
    { k: 'Exercised at $2, held 5 yrs', o: b },
  ];
  return (
    <Fig caption="ISO · 100,000 sh @ $1 · $100M exit · single filer with $200k salary · 2026 federal brackets, no state">
      <table className="w-full text-sm">
        <thead>
          <tr className="label border-b border-line-2 text-left">
            <th scope="col" className="pb-3 font-normal">
              Tax
            </th>
            {cols.map((c) => (
              <th key={c.k} scope="col" className="pb-3 text-right font-normal">
                {c.k}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {taxRows(a).map(([label], i) => (
            <tr key={label} className="border-b border-line">
              <th scope="row" className="py-3 text-left font-normal text-muted">
                {label}
              </th>
              {cols.map((c) => (
                <td key={c.k} className="mono tabular py-3 text-right">
                  {formatUSD(taxRows(c.o)[i]?.[1] ?? 0)}
                </td>
              ))}
            </tr>
          ))}
          <tr>
            <th scope="row" className="pt-4 text-left font-semibold">
              Net after tax
            </th>
            {cols.map((c) => (
              <td key={c.k} className="figure tabular pt-4 text-right text-2xl text-accent">
                {formatUSD(c.o.netAfterTax)}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
      <p className="mt-5 text-sm text-muted">
        The same spread taxed at 37% ordinary rates versus long-term rates plus NIIT, after a year
        of AMT on the bargain element. Incremental: each figure is your tax with the event minus
        your tax without it.
      </p>
    </Fig>
  );
}

function QsbsFig() {
  const gain = 20e6;
  const basis = 100e3;
  const rows = [3, 4, 5].map((y) => ({
    y,
    pre: qsbsExclusion(gain, basis, y, false),
    post: qsbsExclusion(gain, basis, y, true),
  }));
  return (
    <Fig caption="IRC §1202 as amended July 2025 · $20M gain, $100k basis · federal exclusion">
      <table className="w-full text-sm">
        <thead>
          <tr className="label border-b border-line-2 text-left">
            <th scope="col" className="pb-3 font-normal">
              Held
            </th>
            <th scope="col" className="pb-3 text-right font-normal">
              Issued ≤ 4 Jul 2025
            </th>
            <th scope="col" className="pb-3 text-right font-normal">
              Issued after
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.y} className="border-b border-line">
              <th scope="row" className="py-3.5 text-left font-medium">
                {r.y} years
              </th>
              <td className="mono tabular py-3.5 text-right">
                {formatCompactUSD(r.pre.excluded)}{' '}
                <span className="label ml-1">{formatPct(r.pre.exclusionRate, 0)}</span>
              </td>
              <td className="mono tabular py-3.5 text-right">
                {formatCompactUSD(r.post.excluded)}{' '}
                <span className="label ml-1">{formatPct(r.post.exclusionRate, 0)}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-5 text-sm text-muted">
        Per-issuer cap: $10M (old) or $15M (new), or 10× basis if greater. The includible part of a
        partial exclusion is taxed at up to 28%. California and Pennsylvania don&apos;t conform; New
        Jersey does from 2026.
      </p>
    </Fig>
  );
}

function ReturnsFig() {
  const exits = [30e6, 54e6, 100e6, 200e6];
  const years = 5;
  return (
    <Fig caption="Series A · $20M invested · 5-year hold · payout from the waterfall at each exit">
      <table className="w-full text-sm">
        <thead>
          <tr className="label border-b border-line-2 text-left">
            <th scope="col" className="pb-3 font-normal">
              Exit
            </th>
            <th scope="col" className="pb-3 text-right font-normal">
              Payout
            </th>
            <th scope="col" className="pb-3 text-right font-normal">
              MOIC
            </th>
            <th scope="col" className="pb-3 text-right font-normal">
              IRR
            </th>
          </tr>
        </thead>
        <tbody>
          {exits.map((e) => {
            const p =
              runWaterfall(DEMO_CAP, e).payouts.find((x) => x.id === 'preferred:0')?.exact ?? 0;
            return (
              <tr key={e} className="border-b border-line">
                <th scope="row" className="mono tabular py-3.5 text-left font-normal">
                  {formatCompactUSD(e)}
                </th>
                <td className="mono tabular py-3.5 text-right">{formatCompactUSD(p)}</td>
                <td className="mono tabular py-3.5 text-right">{moic(20e6, p).toFixed(2)}×</td>
                <td className="mono tabular py-3.5 text-right text-accent">
                  {formatPct(irrSimple(20e6, p, years), 1)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-5 text-sm text-muted">
        MOIC, IRR and Excel-convention XIRR for any dated cash flows.
      </p>
    </Fig>
  );
}

function BondFig() {
  const price = 96.5;
  const y = ytm(price, 100, 0.05, 20, 2);
  const stats: [string, string][] = [
    ['Yield to maturity', formatPct(y, 3)],
    ['Modified duration', `${modifiedDuration(y, 100, 0.05, 20, 2).toFixed(3)} y`],
    ['Convexity', convexity(y, 100, 0.05, 20, 2).toFixed(2)],
    ['DV01 per 100', dv01(y, 100, 0.05, 20, 2).toFixed(4)],
  ];
  const up = bondPrice(y + 0.01, 100, 0.05, 20, 2);
  return (
    <Fig caption="10-year 5% semi-annual bond priced at 96.50 · Newton–Raphson with bisection fallback">
      <dl className="grid grid-cols-2 gap-x-8 gap-y-8">
        {stats.map(([k, v]) => (
          <div key={k} className="border-t border-line pt-3">
            <dt className="label">{k}</dt>
            <dd className="figure tabular mt-2 text-3xl">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-6 text-sm text-muted">
        +100bp moves the price to <span className="mono text-text">{up.toFixed(3)}</span>. Accrued
        interest under 30/360, ACT/365 and ACT/360.
      </p>
    </Fig>
  );
}

const ITEMS: Item[] = [
  {
    key: 'waterfall',
    title: 'Waterfall & breakpoints',
    tag: 'Exact solver',
    blurb:
      'Debt by seniority, preferences by rank, then every series takes the greater of its preference or its as-converted value, with participation and caps. Breakpoints land on the dollar.',
    doc: '/docs/waterfall',
    figure: () => <ConversionFig />,
  },
  {
    key: 'safes',
    title: 'SAFEs & convertible notes',
    tag: 'Liquidity terms',
    blurb:
      'Post-money SAFEs and capped notes at an exit, following the YC liquidity terms: cash-out or conversion, whichever is worth more, in the right order behind debt.',
    doc: '/docs/safes-notes',
    figure: () => <SafeFig />,
  },
  {
    key: 'tax',
    title: 'Tax year 2026',
    tag: 'Rev. Proc. 2025-32',
    blurb:
      'Progressive brackets stacked on your salary, capital-gain stacking, AMT with the new 50% phase-out, NIIT, Social Security and Medicare, and state presets.',
    doc: '/docs/tax',
    figure: () => <TaxFig />,
  },
  {
    key: 'qsbs',
    title: 'QSBS (§1202)',
    tag: 'July 2025 rules',
    blurb:
      'Pre- and post-July-2025 stock, 3/4/5-year tiers, the $10M / $15M / 10× basis caps, and state non-conformity.',
    doc: '/docs/tax#qsbs',
    figure: () => <QsbsFig />,
  },
  {
    key: 'returns',
    title: 'Investor returns',
    tag: 'MOIC · IRR · XIRR',
    blurb:
      'What each holder makes back, how fast, and how cumulative dividends and participation change it.',
    doc: '/docs/returns',
    figure: () => <ReturnsFig />,
  },
  {
    key: 'fixed',
    title: 'Fixed income',
    tag: 'Bonds & notes',
    blurb:
      'Yield to maturity, current yield, duration, convexity, DV01 and accrued interest for the debt side of the stack.',
    doc: '/docs/fixed-income',
    figure: () => <BondFig />,
  },
];

const DESKTOP = '(min-width: 1024px)';
const subscribeDesktop = (cb: () => void): (() => void) => {
  const mq = window.matchMedia(DESKTOP);
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
};

/**
 * Pinned, scroll-driven capabilities index (desktop): the section sticks while each of the
 * six items takes an equal share of the scroll. The list highlights the current item with
 * a progress line and the figure swaps. Clicking an item scrolls to its position. On small
 * screens and under reduced motion it is a plain click-through list.
 */
export function Capabilities() {
  const id = useId();
  const reduce = useReducedMotion();
  const desktop = useSyncExternalStore(
    subscribeDesktop,
    () => window.matchMedia(DESKTOP).matches,
    () => false,
  );
  const pinned = desktop && !reduce;
  const track = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: track, offset: ['start start', 'end end'] });
  const [scrollP, setScrollP] = useState(0);
  useMotionValueEvent(scrollYProgress, 'change', (v) =>
    setScrollP(Math.min(0.9999, Math.max(0, v))),
  );
  const [clicked, setClicked] = useState(0);
  const N = ITEMS.length;
  const active = pinned ? Math.min(N - 1, Math.floor(scrollP * N)) : clicked;
  const sub = pinned ? scrollP * N - active : 1;
  const item = ITEMS[active] ?? ITEMS[0];

  const go = (i: number): void => {
    const el = track.current;
    if (pinned && el) {
      const top = window.scrollY + el.getBoundingClientRect().top;
      const span = el.offsetHeight - (window.innerHeight - 64);
      window.scrollTo({ top: top + ((i + 0.5) / N) * span, behavior: 'smooth' });
    } else setClicked(i);
  };
  const onKey = (e: KeyboardEvent, i: number): void => {
    const dir =
      e.key === 'ArrowDown' || e.key === 'ArrowRight'
        ? 1
        : e.key === 'ArrowUp' || e.key === 'ArrowLeft'
          ? -1
          : 0;
    if (!dir) return;
    e.preventDefault();
    const next = (i + dir + N) % N;
    go(next);
    document.getElementById(`${id}-tab-${next}`)?.focus();
  };

  return (
    <section
      id="capabilities"
      tabIndex={-1}
      aria-labelledby="cap-h"
      className="border-b border-line outline-none"
    >
      <div className="frame">
        <SectionHead
          id="cap-h"
          n="02"
          tag="What it computes"
          title={
            <>
              One engine for the whole <span className="text-accent">stack.</span>
            </>
          }
          body={
            <p>
              Scroll through six things the engine computes. Every figure is live, from the same
              open-source engine that powers the calculator.
            </p>
          }
        />
        <div ref={track} className={pinned ? 'relative h-[480svh]' : 'relative'}>
          <div
            className={
              pinned
                ? 'sticky top-16 grid h-[calc(100svh-4rem)] grid-cols-[minmax(0,4fr)_minmax(0,8fr)] overflow-hidden'
                : 'grid grid-cols-1 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]'
            }
          >
            <div
              role="tablist"
              aria-orientation="vertical"
              aria-label="Capabilities"
              className="flex flex-col border-b border-line lg:border-r lg:border-b-0"
            >
              {ITEMS.map((it, i) => {
                const on = i === active;
                const done = i < active;
                return (
                  <button
                    key={it.key}
                    id={`${id}-tab-${i}`}
                    role="tab"
                    type="button"
                    aria-selected={on}
                    aria-controls={`${id}-panel`}
                    tabIndex={on ? 0 : -1}
                    onClick={() => go(i)}
                    onKeyDown={(e) => onKey(e, i)}
                    className={`relative flex w-full flex-1 items-center gap-4 border-b border-line px-5 py-5 text-left transition-colors duration-300 last:border-b-0 sm:px-8 ${on ? 'bg-panel' : 'hover:bg-panel/60'}`}
                  >
                    <span className="absolute inset-y-0 left-0 w-0.5 bg-line" aria-hidden="true">
                      <span
                        className="absolute inset-x-0 top-0 bg-accent transition-[height] duration-150"
                        style={{
                          height: on ? `${Math.max(0.04, sub) * 100}%` : done ? '100%' : '0%',
                        }}
                      />
                    </span>
                    <span
                      className={`figure tabular w-12 shrink-0 text-3xl transition-colors duration-300 ${on ? 'text-accent' : 'text-muted'}`}
                    >
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span>
                      <span
                        className={`block text-[0.95rem] transition-colors duration-300 ${on ? 'text-text' : 'text-muted'}`}
                      >
                        {it.title}
                      </span>
                      <span className="label mt-1 block">{it.tag}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            <div
              id={`${id}-panel`}
              role="tabpanel"
              aria-labelledby={`${id}-tab-${active}`}
              className="overflow-hidden px-5 py-10 sm:px-8 lg:py-10"
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={item?.key}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -18 }}
                  transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                >
                  <div className="mb-6 flex flex-wrap items-end justify-between gap-6">
                    <div className="max-w-xl">
                      <p className="label slash">
                        {String(active + 1).padStart(2, '0')} / {String(N).padStart(2, '0')}
                      </p>
                      <h3 className="headline mt-3 text-3xl text-text">{item?.title}</h3>
                      <p className="mt-3 leading-relaxed text-muted">{item?.blurb}</p>
                    </div>
                    <Link href={item?.doc ?? '/docs'} className="btn">
                      Method
                      <span className="btn-icon" aria-hidden="true">
                        →
                      </span>
                    </Link>
                  </div>
                  {item?.figure()}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
