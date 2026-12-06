'use client';

import { computeBreakpoints, grantOutcome, runWaterfall } from '@fulcrum/engine';
import { useReducedMotion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { DEMO_CAP, DEMO_GRANT, DEMO_PROFILE } from '@/lib/demo';
import { formatCompactUSD, formatUSD } from '@/lib/format';

/**
 * Hero figure: the engine, live. An exit value sweeps from $0 to $150M while the golden
 * capital stack fills bottom-up (debt, preference, options, common, you) with exact engine
 * payouts. Breakpoints light up and are captioned as they are crossed, and the user's
 * after-tax net ticks alongside. Plays on a loop, pauses off-screen and on request, and is
 * a single static frame under prefers-reduced-motion.
 */
const MAX = 150_000_000;
const FRAMES = 241;
const SWEEP = 9000;
const HOLD = 2600;

interface Layer {
  id: string;
  name: string;
  tone: string;
  pattern: string;
}

const LAYERS: Layer[] = [
  { id: 'debt:0', name: 'Senior loan', tone: 'var(--d4)', pattern: 'h-debt' },
  { id: 'preferred:0', name: 'Series A', tone: 'var(--d3)', pattern: 'h-pref' },
  { id: 'options', name: 'Option pool', tone: 'var(--d2)', pattern: 'h-opt' },
  { id: 'common', name: 'Common', tone: 'var(--d1)', pattern: 'h-common' },
  { id: 'you', name: 'You · ISO 100k @ $1', tone: 'var(--accent)', pattern: '' },
];

interface Frame {
  exit: number;
  amounts: Record<string, number>;
  net: number;
}

function buildFrames(): Frame[] {
  return Array.from({ length: FRAMES }, (_, i) => {
    const exit = (MAX * i) / (FRAMES - 1);
    const w = runWaterfall(DEMO_CAP, exit);
    const o = grantOutcome(DEMO_CAP, DEMO_GRANT, exit, DEMO_PROFILE);
    const amounts: Record<string, number> = {};
    for (const p of w.payouts) amounts[p.id] = p.exact;
    const you = Math.min(Math.max(0, o.preTax), amounts.options ?? 0);
    amounts.options = (amounts.options ?? 0) - you;
    amounts.you = you;
    return { exit, amounts, net: o.netAfterTax };
  });
}

const ease = (x: number): number => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

function frameAt(frames: Frame[], p: number): Frame {
  const f = p * (frames.length - 1);
  const i = Math.min(frames.length - 2, Math.floor(f));
  const a = frames[i];
  const b = frames[i + 1];
  if (!a || !b) return frames[frames.length - 1] as Frame;
  const k = f - i;
  const amounts: Record<string, number> = {};
  for (const key of Object.keys(a.amounts))
    amounts[key] = (a.amounts[key] ?? 0) * (1 - k) + (b.amounts[key] ?? 0) * k;
  return { exit: a.exit * (1 - k) + b.exit * k, amounts, net: a.net * (1 - k) + b.net * k };
}

export function HeroStack() {
  const frames = useMemo(() => buildFrames(), []);
  const breakpoints = useMemo(
    () =>
      computeBreakpoints(DEMO_CAP).map((b) => ({
        at: b.exitValue,
        label:
          b.events[0]?.kind === 'debt-repaid'
            ? 'Senior loan repaid'
            : b.events[0]?.kind === 'conversion'
              ? 'Series A converts to common'
              : 'Preference covered · common starts',
      })),
    [],
  );
  const [p, setP] = useState(100 / 150);
  const [playing, setPlaying] = useState(true);
  const reduce = useReducedMotion() ?? false;
  const ref = useRef<HTMLDivElement>(null);
  const visible = useRef(true);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      visible.current = e?.isIntersecting ?? true;
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (reduce || !playing) return;
    let raf = 0;
    let start = performance.now() - p * SWEEP;
    let last = 0;
    const loop = (t: number): void => {
      raf = requestAnimationFrame(loop);
      if (!visible.current || document.hidden) {
        start += t - (last || t);
        last = t;
        return;
      }
      if (t - last < 30) return;
      last = t;
      const el = (t - start) % (SWEEP + HOLD);
      setP(el < SWEEP ? ease(el / SWEEP) : 1);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduce, playing]);

  const fr = frameAt(frames, reduce ? 100 / 150 : p);
  const crossed = breakpoints.filter((b) => fr.exit >= b.at);
  const latest = crossed[crossed.length - 1];

  // Stack geometry (column height scales with the exit).
  const H = 300;
  const W = 88;
  const segs: (Layer & { y: number; h: number })[] = [];
  for (let i = 0, y = H; i < LAYERS.length; i++) {
    const l = LAYERS[i];
    if (!l) continue;
    const h = ((fr.amounts[l.id] ?? 0) / MAX) * H;
    y -= h;
    segs.push({ ...l, y, h });
  }
  const sx = (v: number): number => 8 + (v / MAX) * 284;

  return (
    <div ref={ref} className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4 sm:px-8">
        <span className="label">fig. 01 — the engine, live · golden scenario</span>
        {!reduce && (
          <button
            type="button"
            onClick={() => setPlaying((v) => !v)}
            className="label flex items-center gap-2 hover:text-text"
            aria-label={playing ? 'Pause the animation' : 'Play the animation'}
          >
            <span
              className={`h-1.5 w-1.5 ${playing ? 'blink bg-accent' : 'bg-muted'}`}
              aria-hidden="true"
            />
            {playing ? 'Pause' : 'Play'}
          </button>
        )}
      </div>

      <div className="grid flex-1 gap-8 px-5 py-8 sm:px-8 md:grid-cols-[auto_minmax(0,1fr)]">
        <div className="flex items-end gap-6">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            width={W}
            height={H}
            className="shrink-0"
            aria-hidden="true"
          >
            <defs>
              {LAYERS.filter((l) => l.pattern).map((l, i) => (
                <pattern
                  key={l.pattern}
                  id={l.pattern}
                  width="5"
                  height="5"
                  patternUnits="userSpaceOnUse"
                  patternTransform={`rotate(${i % 2 ? -45 : 45})`}
                >
                  <rect width="5" height="5" fill={l.tone} fillOpacity="0.32" />
                  <line x1="0" y1="0" x2="0" y2="5" stroke={l.tone} strokeWidth="1.6" />
                </pattern>
              ))}
            </defs>
            <rect
              x="0"
              y="0"
              width={W}
              height={H}
              fill="none"
              stroke="var(--line-2)"
              strokeDasharray="2 4"
            />
            {segs.map((s) =>
              s.h > 0.2 ? (
                <rect
                  key={s.id}
                  x="0.5"
                  y={s.y + (s.h > 3 ? 1 : 0)}
                  width={W - 1}
                  height={Math.max(0.5, s.h - (s.h > 3 ? 1 : 0))}
                  fill={s.pattern ? `url(#${s.pattern})` : s.tone}
                />
              ) : null,
            )}
          </svg>
        </div>

        <div className="flex min-w-0 flex-col justify-between gap-6">
          <div>
            <p className="label">Exit value</p>
            <p
              className="figure tabular mt-2 text-[clamp(2.8rem,5vw,4.2rem)] text-text"
              aria-live="off"
            >
              {formatCompactUSD(fr.exit)}
            </p>
          </div>
          <ul className="space-y-2.5">
            {[...LAYERS].reverse().map((l) => {
              const v = fr.amounts[l.id] ?? 0;
              const you = l.id === 'you';
              return (
                <li
                  key={l.id}
                  className="grid grid-cols-[0.6rem_minmax(0,1fr)_auto] items-center gap-3 text-sm"
                >
                  <span
                    className="h-2.5 w-2.5"
                    style={{ background: l.tone, opacity: v > 0 ? 1 : 0.3 }}
                    aria-hidden="true"
                  />
                  <span
                    className={`truncate ${you ? 'text-accent' : v > 0 ? 'text-text' : 'text-muted'}`}
                  >
                    {l.name}
                  </span>
                  <span className={`mono tabular ${you ? 'text-accent' : 'text-text'}`}>
                    {formatCompactUSD(v)}
                  </span>
                </li>
              );
            })}
          </ul>
          <div className="border-t border-line pt-4">
            <p className="label">You net, after 2026 tax</p>
            <p className="figure tabular mt-1 text-3xl text-accent">{formatUSD(fr.net)}</p>
          </div>
        </div>
      </div>

      <div className="border-t border-line px-5 py-5 sm:px-8">
        <svg viewBox="0 0 300 34" className="h-auto w-full" aria-hidden="true">
          <line x1="8" x2="292" y1="12" y2="12" stroke="var(--line-2)" />
          <line x1="8" x2={sx(fr.exit)} y1="12" y2="12" stroke="var(--accent)" strokeWidth="1.5" />
          {breakpoints.map((b) => {
            const on = fr.exit >= b.at;
            return (
              <g key={b.at}>
                <rect
                  x={sx(b.at) - 3}
                  y="9"
                  width="6"
                  height="6"
                  fill={on ? 'var(--accent)' : 'var(--bg)'}
                  stroke={on ? 'var(--accent)' : 'var(--line-2)'}
                />
                <text
                  x={sx(b.at)}
                  y="30"
                  textAnchor="middle"
                  className="mono fill-[var(--muted)] text-[7px]"
                >
                  {formatCompactUSD(b.at)}
                </text>
              </g>
            );
          })}
          <circle cx={sx(fr.exit)} cy="12" r="3.2" fill="var(--text)" />
        </svg>
        <p className="mono mt-2 min-h-5 text-xs text-muted">
          {latest ? (
            <>
              <span className="text-accent">●</span> {latest.label} at {formatCompactUSD(latest.at)}
            </>
          ) : (
            'Below the loan, lenders take every dollar'
          )}
        </p>
      </div>
    </div>
  );
}
