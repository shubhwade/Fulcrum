'use client';

import { grantOutcome, runWaterfall } from '@fulcrum/engine';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { DEMO_CAP, DEMO_GRANT, DEMO_PROFILE } from '@/lib/demo';
import { formatCompactUSD, formatUSD } from '@/lib/format';

/**
 * Hero figure: the exit, poured. Every dot is $250k of proceeds. Dots stream from the top
 * and settle into one column per claimant in payment order (debt, then Series A, then the
 * option pool and common, with your slice in the accent colour). The figure cycles through
 * exit values and the dots re-flow between columns as payouts change, all computed by the
 * engine. Canvas 2D, paused off-screen and in hidden tabs; a static final frame under
 * prefers-reduced-motion.
 */
const UNIT = 250_000;
const SCENARIOS = [8e6, 25e6, 54e6, 100e6, 150e6];
const CAPTIONS: Record<number, string> = {
  8e6: 'Below the loan, lenders take every dollar.',
  25e6: 'The loan is repaid; Series A’s preference fills next.',
  54e6: 'Series A is indifferent: preference or conversion.',
  100e6: 'Series A converts. Everyone shares pro rata.',
  150e6: 'Every extra dollar now splits by ownership.',
};
const COLS = [
  { id: 'debt:0', name: 'Senior loan', tone: '--d4' },
  { id: 'preferred:0', name: 'Series A', tone: '--d3' },
  { id: 'options', name: 'Options', tone: '--d2' },
  { id: 'common', name: 'Common', tone: '--d1' },
  { id: 'you', name: 'You', tone: '--accent' },
] as const;

interface Scenario {
  exit: number;
  dots: number[]; // dots per column
  amounts: number[];
  net: number;
}

function scenario(exit: number): Scenario {
  const w = runWaterfall(DEMO_CAP, exit);
  const o = grantOutcome(DEMO_CAP, DEMO_GRANT, exit, DEMO_PROFILE);
  const a: Record<string, number> = {};
  for (const p of w.payouts) a[p.id] = p.exact;
  const you = Math.min(Math.max(0, o.preTax), a.options ?? 0);
  a.options = (a.options ?? 0) - you;
  a.you = you;
  const amounts = COLS.map((c) => a[c.id] ?? 0);
  // Largest-remainder rounding so the dots always sum to exit / UNIT.
  const total = Math.round(exit / UNIT);
  const raw = amounts.map((v) => v / UNIT);
  const dots = raw.map(Math.floor);
  let left = total - dots.reduce((s, d) => s + d, 0);
  const order = raw.map((r, i) => ({ i, f: r - Math.floor(r) })).sort((x, y) => y.f - x.f);
  for (let k = 0; left > 0 && k < order.length; k++, left--) {
    const idx = order[k]?.i ?? 0;
    dots[idx] = (dots[idx] ?? 0) + 1;
  }
  // Your slice is small; always show at least one dot when you receive anything.
  if (you > 0 && (dots[4] ?? 0) === 0) {
    dots[4] = 1;
    const biggest = dots.indexOf(Math.max(...dots));
    dots[biggest] = (dots[biggest] ?? 1) - 1;
  }
  return { exit, dots, amounts, net: o.netAfterTax };
}

interface Dot {
  x: number;
  y: number;
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  t: number; // 0..1 travel progress
  delay: number;
  col: number; // -1 = not in use
  alpha: number;
}

export function DotPour() {
  const scenarios = useMemo(() => SCENARIOS.map(scenario), []);
  const [idx, setIdx] = useState(3);
  const ref = useRef<HTMLCanvasElement>(null);
  const idxRef = useRef(idx);
  const reduce = useReducedMotion() ?? false;

  useEffect(() => {
    idxRef.current = idx;
  }, [idx]);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0;
    let h = 0;
    let raf = 0;
    let visible = true;
    let tones: string[] = [];
    let muted = '#888';
    let font = 'monospace';
    const MAXDOTS = Math.round(150e6 / UNIT) + 8;
    const dots: Dot[] = Array.from({ length: MAXDOTS }, () => ({
      x: 0,
      y: -20,
      sx: 0,
      sy: -20,
      tx: 0,
      ty: -20,
      t: 1,
      delay: 0,
      col: -1,
      alpha: 0,
    }));
    let layout = { colX: [] as number[], base: 0, pitch: 9, perRow: 6, colW: 0 };

    const read = (): void => {
      const cs = getComputedStyle(canvas);
      tones = COLS.map((c) => cs.getPropertyValue(c.tone).trim() || '#ccc');
      muted = cs.getPropertyValue('--muted').trim() || '#888';
      font = cs.getPropertyValue('--font-mono').trim() || 'monospace';
    };
    const resize = (): void => {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = r.width;
      h = r.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const colW = (w - 24) / COLS.length;
      // Largest dot pitch at which the tallest column of any scenario still fits.
      const maxDots = Math.max(...scenarios.flatMap((sc) => sc.dots));
      let pitch = 18;
      let perRow = 3;
      for (; pitch > 5; pitch -= 0.5) {
        perRow = Math.max(3, Math.floor((colW - 12) / pitch));
        if (Math.ceil(maxDots / perRow) * pitch <= h - 52) break;
      }
      layout = {
        colX: COLS.map((_, i) => 12 + i * colW + (colW - perRow * pitch) / 2),
        base: h - 34,
        pitch,
        perRow,
        colW,
      };
    };
    const slot = (col: number, k: number): [number, number] => {
      const x = (layout.colX[col] ?? 0) + (k % layout.perRow) * layout.pitch + layout.pitch / 2;
      const y = layout.base - Math.floor(k / layout.perRow) * layout.pitch - layout.pitch / 2;
      return [x, y];
    };

    let shown = -1;
    const apply = (si: number, instant: boolean): void => {
      const sc = scenarios[si];
      if (!sc) return;
      shown = si;
      // Assign dots to columns in payment order; reuse a dot already in that column first.
      const want = sc.dots.slice();
      const byCol: number[][] = COLS.map(() => []);
      dots.forEach((d, i) => {
        if (d.col >= 0) byCol[d.col]?.push(i);
      });
      const assigned = new Set<number>();
      const plan: [number, number, number][] = []; // dot index, col, k
      COLS.forEach((_, c) => {
        const keep = (byCol[c] ?? []).slice(0, want[c] ?? 0);
        keep.forEach((i, k) => {
          plan.push([i, c, k]);
          assigned.add(i);
        });
      });
      let free = dots.map((_, i) => i).filter((i) => !assigned.has(i));
      COLS.forEach((_, c) => {
        const have = plan.filter((p) => p[1] === c).length;
        for (let k = have; k < (want[c] ?? 0); k++) {
          const i = free.shift();
          if (i === undefined) break;
          plan.push([i, c, k]);
          assigned.add(i);
        }
      });
      free = dots.map((_, i) => i).filter((i) => !assigned.has(i));
      let order = 0;
      plan
        .sort((a, b) => a[1] - b[1] || a[2] - b[2])
        .forEach(([i, c, k]) => {
          const d = dots[i];
          if (!d) return;
          const [tx, ty] = slot(c, k);
          const moved = d.col !== c || Math.abs(d.tx - tx) > 0.5 || Math.abs(d.ty - ty) > 0.5;
          const fresh = d.col < 0;
          if (fresh) {
            d.x = w / 2 + (Math.random() - 0.5) * 30;
            d.y = -10 - Math.random() * 30;
            d.alpha = 0;
          }
          d.sx = d.x;
          d.sy = d.y;
          d.tx = tx;
          d.ty = ty;
          d.col = c;
          if (instant) {
            d.t = 1;
            d.x = tx;
            d.y = ty;
            d.alpha = 1;
          } else if (moved || fresh) {
            d.t = 0;
            d.delay = (fresh ? order++ * 7 : order++ * 2) + (fresh ? 120 : 0);
          }
        });
      free.forEach((i) => {
        const d = dots[i];
        if (!d || d.col < 0) return;
        d.col = -1;
        d.sx = d.x;
        d.sy = d.y;
        d.tx = d.x;
        d.ty = -30;
        d.t = 0;
        d.delay = Math.random() * 200;
      });
    };

    const ease = (x: number): number => 1 - Math.pow(1 - x, 3);
    let last = performance.now();
    const draw = (now: number): void => {
      const dt = Math.min(64, now - last);
      last = now;
      ctx.clearRect(0, 0, w, h);
      // column guides and labels
      ctx.font = `10px ${font}`;
      ctx.textAlign = 'left';
      COLS.forEach((c, i) => {
        const x0 = layout.colX[i] ?? 0;
        const wCol = layout.perRow * layout.pitch;
        ctx.globalAlpha = 0.5;
        ctx.fillStyle = muted;
        ctx.fillRect(x0, layout.base + 4, wCol, 1);
        ctx.globalAlpha = 1;
        ctx.fillStyle = i === 4 ? (tones[4] ?? muted) : muted;
        ctx.fillText(c.name.toUpperCase(), x0, layout.base + 20);
      });
      for (const d of dots) {
        if (d.t < 1) {
          if (d.delay > 0) d.delay -= dt;
          else {
            d.t = Math.min(1, d.t + dt / 720);
            const e = ease(d.t);
            // arc: rise slightly, then fall into the slot
            const cx = (d.sx + d.tx) / 2;
            const cy = Math.min(d.sy, d.ty) - 60;
            const u = 1 - e;
            d.x = u * u * d.sx + 2 * u * e * cx + e * e * d.tx;
            d.y = u * u * d.sy + 2 * u * e * cy + e * e * d.ty;
            d.alpha = d.col < 0 ? 1 - e : Math.min(1, d.alpha + dt / 200);
          }
        }
        if (d.alpha <= 0.01) continue;
        ctx.globalAlpha = d.alpha;
        ctx.fillStyle = d.col >= 0 ? (tones[d.col] ?? muted) : muted;
        const r = layout.pitch * 0.36;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.col === 4 ? r * 1.15 : r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const loop = (now: number): void => {
      raf = requestAnimationFrame(loop);
      if (!visible || document.hidden) {
        last = now;
        return;
      }
      if (idxRef.current !== shown) apply(idxRef.current, false);
      draw(now);
    };

    read();
    resize();
    apply(idxRef.current, still);
    const ro = new ResizeObserver(() => {
      resize();
      apply(idxRef.current, true);
      draw(performance.now());
    });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      visible = e?.isIntersecting ?? true;
    });
    io.observe(canvas);
    const mo = new MutationObserver(() => {
      read();
      draw(performance.now());
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    if (still) draw(performance.now());
    else raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
    };
  }, [scenarios]);

  // Auto-advance through the exits.
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (reduce || paused) return;
    const t = window.setInterval(() => setIdx((i) => (i + 1) % SCENARIOS.length), 4200);
    return () => window.clearInterval(t);
  }, [reduce, paused]);

  const sc = scenarios[idx] ?? scenarios[0];

  return (
    <figure
      className="flex h-full flex-col"
      aria-label="Animated figure: an exit poured into the capital stack, one dot per $250,000"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label">Exit value · 1 dot = {formatCompactUSD(UNIT)}</p>
          <p className="mega mt-2 text-[clamp(2.6rem,5vw,4.4rem)] text-text">
            {formatCompactUSD(sc?.exit ?? 0)}
          </p>
        </div>
        <div className="text-right">
          <p className="label text-accent">You net, after tax</p>
          <p className="figure tabular mt-2 text-3xl text-accent">{formatUSD(sc?.net ?? 0)}</p>
        </div>
      </div>
      <div className="relative mt-4 min-h-[18rem] flex-1">
        <canvas ref={ref} className="absolute inset-0 h-full w-full" aria-hidden="true" />
      </div>
      <figcaption className="mt-4 border-t border-line pt-4">
        <div className="min-h-12">
          <AnimatePresence mode="wait">
            <motion.p
              key={idx}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.35 }}
              className="headline text-xl text-text"
            >
              {CAPTIONS[sc?.exit ?? 0]}
            </motion.p>
          </AnimatePresence>
        </div>
        <div
          className="mt-3 flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Choose an exit value"
        >
          {SCENARIOS.map((s, i) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setIdx(i);
                setPaused(true);
              }}
              aria-pressed={i === idx}
              className={`mono border px-2.5 py-1 text-xs transition-colors ${i === idx ? 'border-accent text-accent' : 'border-line-2 text-muted hover:text-text'}`}
            >
              {formatCompactUSD(s)}
            </button>
          ))}
          {!reduce && (
            <button
              type="button"
              onClick={() => setPaused((v) => !v)}
              className="label ml-auto hover:text-text"
            >
              {paused ? 'Play' : 'Pause'}
            </button>
          )}
        </div>
      </figcaption>
    </figure>
  );
}
