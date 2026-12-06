'use client';

import type { GrantOutcome, Grant, WaterfallResult } from '@fulcrum/engine';
import { motion, useReducedMotion, type Transition } from 'framer-motion';
import { formatCompactUSD, formatUSD } from '@/lib/format';
import { youClass } from '@/lib/slices';

const WATER: Transition = { type: 'spring', stiffness: 120, damping: 22, mass: 0.9 };

interface Stratum {
  id: string;
  name: string;
  amount: number;
  color: string;
  you?: boolean;
  note?: string;
}

function strata(w: WaterfallResult, grant: Grant, outcome: GrantOutcome): Stratum[] {
  const cls = youClass(grant);
  const youRaw = Math.max(0, cls === 'options' ? outcome.preTax : outcome.gross);
  const out: Stratum[] = [];
  let you = 0;
  for (const p of w.payouts) {
    if (p.class === 'debt')
      out.push({ id: p.id, name: p.name, amount: p.exact, color: 'var(--d4)' });
    else if (p.class === 'preferred' || p.class === 'safe')
      out.push({
        id: p.id,
        name: p.name,
        amount: p.exact,
        color: 'var(--d3)',
        ...(p.decision === 'convert'
          ? { note: 'converted' }
          : p.decision?.startsWith('participate')
            ? { note: 'participating' }
            : {}),
      });
    else {
      let amt = p.exact;
      if (p.class === cls) {
        you = Math.min(youRaw, amt);
        amt -= you;
      }
      out.push({
        id: p.id,
        name: p.class === 'common' ? 'Other common' : 'Other options',
        amount: amt,
        color: p.class === 'common' ? 'var(--d1)' : 'var(--d2)',
      });
    }
  }
  out.push({ id: 'you', name: 'You', amount: you, color: 'var(--accent)', you: true });
  return out;
}

/** Push labels apart (min `gap`) while keeping them inside [lo, hi] and in order. */
function spread(ys: number[], gap: number, lo: number, hi: number): number[] {
  const order = ys.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y);
  for (let k = 1; k < order.length; k++) {
    const cur = order[k];
    const prev = order[k - 1];
    if (cur && prev) cur.y = Math.max(cur.y, prev.y + gap);
  }
  const last = order[order.length - 1];
  if (last) last.y = Math.min(last.y, hi);
  for (let k = order.length - 2; k >= 0; k--) {
    const cur = order[k];
    const next = order[k + 1];
    if (cur && next) cur.y = Math.min(cur.y, next.y - gap);
  }
  const out = new Array<number>(ys.length).fill(lo);
  for (const o of order) out[o.i] = Math.max(lo, o.y);
  return out;
}

export function StackColumn({
  result,
  grant,
  outcome,
}: {
  result: WaterfallResult;
  grant: Grant;
  outcome: GrantOutcome;
}) {
  const reduce = useReducedMotion();
  const t = reduce ? { duration: 0 } : WATER;
  const W = 340;
  const TOP = 14;
  const BOT = 306;
  const H = BOT - TOP;
  const COL = 58;
  const exit = result.exitValue;
  const list = strata(result, grant, outcome);
  const you = list.find((s) => s.you);
  const youAmt = you?.amount ?? 0;
  const youH = youAmt > 0 ? Math.max(5, (youAmt / Math.max(exit, 1)) * H) : 0;
  const available = exit > 0 ? (result.distributed / exit) * H : 0;
  const others = list.filter((s) => !s.you).reduce((s, x) => s + x.amount, 0);
  const k = others > 0 ? Math.max(0, available - youH) / others : 0;

  const geo: (Stratum & { y: number; h: number })[] = [];
  for (let i = 0, cursor = BOT; i < list.length; i++) {
    const s = list[i];
    if (!s) continue;
    const h = s.you ? youH : s.amount * k;
    cursor -= h;
    geo.push({ ...s, y: cursor, h });
  }
  const labelled = geo.filter((g) => g.amount > 0.5 || g.you);
  const ys = spread(
    labelled.map((g) => (g.h > 0 ? g.y + g.h / 2 : g.y)),
    22,
    TOP + 6,
    BOT - 4,
  );

  return (
    <svg
      viewBox={`0 0 ${W} 320`}
      className="h-auto w-full"
      role="img"
      aria-label={`Where a ${formatUSD(exit)} exit goes: ${labelled.map((g) => `${g.name} ${formatUSD(g.amount)}`).join(', ')}.`}
    >
      <rect x={0} y={TOP} width={COL} height={H} rx={6} fill="var(--panel-2)" />
      {geo.map((g) => (
        <motion.rect
          key={g.id}
          x={0}
          width={COL}
          rx={g.you ? 2 : 3}
          fill={g.color}
          initial={false}
          animate={{ y: g.y + (g.h > 3 ? 1 : 0), height: Math.max(0, g.h - (g.h > 3 ? 2 : 0)) }}
          transition={t}
        />
      ))}
      {labelled.map((g, i) => {
        const ly = ys[i] ?? g.y;
        const mid = g.h > 0 ? g.y + g.h / 2 : g.y;
        return (
          <g key={`l-${g.id}`}>
            <motion.path
              fill="none"
              stroke={g.you ? 'var(--accent)' : 'var(--line-2)'}
              strokeWidth={1}
              initial={false}
              animate={{
                d: `M${COL + 4},${mid} L${COL + 16},${mid} L${COL + 28},${ly} L${COL + 36},${ly}`,
              }}
              transition={t}
            />
            <motion.text
              x={COL + 42}
              className={`text-[12.5px] ${g.you ? 'fill-[var(--accent)] font-semibold' : 'fill-[var(--text)]'}`}
              initial={false}
              animate={{ y: ly + 4 }}
              transition={t}
            >
              {g.name}
              {g.note ? (
                <tspan className="fill-[var(--muted)] text-[10.5px]">{`  ${g.note}`}</tspan>
              ) : null}
            </motion.text>
            <motion.text
              x={W}
              textAnchor="end"
              className={`mono text-[12px] ${g.you ? 'fill-[var(--accent)] font-semibold' : 'fill-[var(--text)]'}`}
              initial={false}
              animate={{ y: ly + 4 }}
              transition={t}
            >
              {formatCompactUSD(g.amount)}
            </motion.text>
          </g>
        );
      })}
    </svg>
  );
}

export function Bridge({ outcome }: { outcome: GrantOutcome }) {
  const reduce = useReducedMotion();
  const t = reduce ? { duration: 0 } : WATER;
  const W = 340;
  const BASE = 280;
  const MAXH = 220;
  const g = outcome;
  const scale = g.gross > 0 ? MAXH / g.gross : 0;
  const cols = [
    { k: 'Gross', top: g.gross, bottom: 0, color: 'var(--n1)', value: g.gross },
    {
      k: 'Exercise',
      top: g.gross,
      bottom: g.gross - g.exerciseCost,
      color: 'var(--d3)',
      value: -g.exerciseCost,
    },
    {
      k: 'Tax',
      top: g.gross - g.exerciseCost,
      bottom: Math.max(0, g.netAfterTax),
      color: 'var(--d2)',
      value: -g.totalTax,
    },
    {
      k: 'Net',
      top: Math.max(0, g.netAfterTax),
      bottom: 0,
      color: 'var(--accent)',
      value: g.netAfterTax,
    },
  ];
  const cw = 54;
  const gap = (W - cw * 4) / 3;
  return (
    <svg
      viewBox={`0 0 ${W} 320`}
      className="h-auto w-full"
      role="img"
      aria-label={`Your slice: gross ${formatUSD(g.gross)}, exercise cost ${formatUSD(g.exerciseCost)}, tax ${formatUSD(g.totalTax)}, net ${formatUSD(g.netAfterTax)}.`}
    >
      <line x1={0} x2={W} y1={BASE} y2={BASE} stroke="var(--line-2)" />
      {g.gross <= 0 && (
        <text
          x={W / 2}
          y={BASE - 100}
          textAnchor="middle"
          className="fill-[var(--muted)] text-[13px]"
        >
          Nothing reaches your shares at this exit
        </text>
      )}
      {cols.map((c, i) => {
        const x = i * (cw + gap);
        const y = BASE - c.top * scale;
        const h = Math.max(0, (c.top - c.bottom) * scale);
        const net = c.k === 'Net';
        return (
          <g key={c.k}>
            {i > 0 && i < 3 && (
              <motion.line
                x1={x - gap}
                x2={x}
                stroke="var(--line-2)"
                strokeDasharray="2 3"
                initial={false}
                animate={{ y1: y, y2: y }}
                transition={t}
              />
            )}
            <motion.rect
              x={x}
              width={cw}
              rx={3}
              fill={c.color}
              initial={false}
              animate={{ y, height: h }}
              transition={t}
            />
            <motion.text
              x={x + cw / 2}
              textAnchor="middle"
              className={`mono text-[11.5px] ${net ? 'fill-[var(--accent)] font-semibold' : 'fill-[var(--text)]'}`}
              initial={false}
              animate={{ y: Math.min(y, BASE) - 9 }}
              transition={t}
            >
              {g.gross > 0 ? `${c.value < 0 ? '−' : ''}${formatCompactUSD(Math.abs(c.value))}` : ''}
            </motion.text>
            <text
              x={x + cw / 2}
              y={BASE + 22}
              textAnchor="middle"
              className="mono fill-[var(--muted)] text-[10px] tracking-[0.12em] uppercase"
            >
              {c.k}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
