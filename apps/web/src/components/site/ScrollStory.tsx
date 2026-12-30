'use client';

import { grantOutcome, runWaterfall } from '@fulcrum/engine';
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from 'framer-motion';
import { useMemo, useRef, useState } from 'react';
import { DEMO_CAP, DEMO_GRANT, DEMO_PROFILE } from '@/lib/demo';
import { formatCompactUSD, formatUSD } from '@/lib/format';

/**
 * "The engine, live": a pinned, scroll-driven walk through the golden scenario. Scrolling
 * raises the exit value; each quarter of the scroll covers one regime (loan, preference,
 * common, conversion) so every breakpoint gets equal screen time. Exact engine payouts
 * drive a full-width capital bar, the ledger and the captions.
 */
const STOPS = [0, 10e6, 30e6, 54e6, 150e6];
const MAX = 150e6;

const STAGES = [
  {
    title: 'Lenders take every dollar.',
    body: 'Below $10M the senior loan absorbs the entire exit. Equity gets nothing.',
  },
  {
    title: 'Then the preference fills.',
    body: 'Once the loan is repaid, Series A takes its $20M back before common sees a cent.',
  },
  {
    title: 'Common starts to earn.',
    body: 'Above $30M every preference is covered. Each extra dollar flows to common and options.',
  },
  {
    title: 'Series A converts.',
    body: 'Past $54M converting beats the preference. Everyone now shares pro rata, you included.',
  },
];

const LAYERS = [
  { id: 'debt:0', name: 'Senior loan', tone: 'var(--d4)' },
  { id: 'preferred:0', name: 'Series A', tone: 'var(--d3)' },
  { id: 'options', name: 'Option pool', tone: 'var(--d2)' },
  { id: 'common', name: 'Common', tone: 'var(--d1)' },
  { id: 'you', name: 'You', tone: 'var(--accent)' },
] as const;

function exitFor(p: number): number {
  const seg = Math.min(3, Math.floor(p * 4));
  const k = p * 4 - seg;
  const a = STOPS[seg] ?? 0;
  const b = STOPS[seg + 1] ?? MAX;
  return a + (b - a) * Math.min(1, Math.max(0, k));
}

export function ScrollStory() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const [p, setP] = useState(0);
  useMotionValueEvent(scrollYProgress, 'change', (v) => setP(Math.min(1, Math.max(0, v))));
  const progress = reduce ? 0.8 : p;

  const exit = exitFor(progress);
  const stage = Math.min(3, Math.floor(progress * 4));
  const data = useMemo(() => {
    const w = runWaterfall(DEMO_CAP, exit);
    const o = grantOutcome(DEMO_CAP, DEMO_GRANT, exit, DEMO_PROFILE);
    const amounts: Record<string, number> = {};
    for (const x of w.payouts) amounts[x.id] = x.exact;
    const you = Math.min(Math.max(0, o.preTax), amounts.options ?? 0);
    amounts.options = (amounts.options ?? 0) - you;
    amounts.you = you;
    return { amounts, net: o.netAfterTax, price: w.pricePerShare };
  }, [exit]);

  const st = STAGES[stage] ?? STAGES[0];

  return (
    <section
      id="story"
      ref={ref}
      tabIndex={-1}
      aria-labelledby="story-h"
      className={`relative border-b border-line outline-none ${reduce ? '' : 'h-[420vh]'}`}
    >
      <div className={`${reduce ? '' : 'sticky top-16 h-[calc(100svh-4rem)]'} overflow-hidden`}>
        <div className="frame flex h-full flex-col justify-between px-5 py-8 sm:px-8 lg:py-12">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p id="story-h" className="label slash">
              01 · The engine, live
            </p>
            <p className="label">Golden scenario · scroll to raise the exit</p>
          </div>

          <div className="grid gap-8 grid-cols-1 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-end">
            <div>
              <p className="label">Exit value</p>
              <p
                className="mega tabular mt-2 text-[clamp(4.2rem,12vw,11.5rem)] text-text"
                aria-live="off"
              >
                {formatCompactUSD(exit)}
              </p>
            </div>
            <div className="min-h-[9.5rem]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={stage}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                >
                  <p className="label">{String(stage + 1).padStart(2, '0')} / 04</p>
                  <h3 className="headline mt-3 text-[clamp(1.9rem,3.2vw,2.9rem)] text-text">
                    {st?.title}
                  </h3>
                  <p className="mt-3 max-w-md text-muted">{st?.body}</p>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* Full-width capital bar: grows with the exit, split by who gets paid. */}
          <div>
            <div className="relative h-16 w-full border-y border-line sm:h-20">
              <div
                className="absolute inset-y-0 left-0 flex"
                style={{ width: `${(exit / MAX) * 100}%` }}
              >
                {LAYERS.map((l) => {
                  const v = data.amounts[l.id] ?? 0;
                  const share = exit > 0 ? v / exit : 0;
                  return (
                    <div
                      key={l.id}
                      className="h-full border-r border-bg/60 last:border-r-0"
                      style={{
                        width: `${share * 100}%`,
                        background:
                          l.id === 'you'
                            ? l.tone
                            : `repeating-linear-gradient(135deg, ${l.tone} 0 2px, transparent 2px 6px)`,
                        transition: reduce ? 'none' : 'width 120ms linear',
                      }}
                      title={`${l.name} ${formatUSD(v)}`}
                    />
                  );
                })}
              </div>
              {STOPS.slice(1, 4).map((s, i) => {
                const on = exit >= s;
                return (
                  <div
                    key={s}
                    className="absolute inset-y-0"
                    style={{ left: `${(s / MAX) * 100}%` }}
                  >
                    <div className={`h-full w-px ${on ? 'bg-accent' : 'bg-line-2'}`} />
                    <span
                      className={`mono absolute top-full mt-2 -translate-x-1/2 text-[0.7rem] whitespace-nowrap ${on ? 'text-accent' : 'text-muted'}`}
                    >
                      {formatCompactUSD(s)} ·{' '}
                      {['loan repaid', 'preference covered', 'Series A converts'][i]}
                    </span>
                  </div>
                );
              })}
            </div>

            <dl className="mt-14 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3 lg:grid-cols-6">
              {LAYERS.map((l) => {
                const v = data.amounts[l.id] ?? 0;
                return (
                  <div key={l.id} className="border-t border-line pt-3">
                    <dt className="label flex items-center gap-2">
                      <span className="h-2 w-2" style={{ background: l.tone }} aria-hidden="true" />
                      {l.name}
                    </dt>
                    <dd
                      className={`figure tabular mt-2 text-2xl ${l.id === 'you' ? 'text-accent' : v > 0 ? 'text-text' : 'text-muted'}`}
                    >
                      {formatCompactUSD(v)}
                    </dd>
                  </div>
                );
              })}
              <div className="border-t border-accent pt-3">
                <dt className="label text-accent">You net, after tax</dt>
                <dd className="figure tabular mt-2 text-2xl text-accent">{formatUSD(data.net)}</dd>
              </div>
            </dl>
          </div>

          <div className="h-px w-full bg-line" aria-hidden="true">
            <div className="h-px bg-accent" style={{ width: `${progress * 100}%` }} />
          </div>
        </div>
      </div>
    </section>
  );
}
