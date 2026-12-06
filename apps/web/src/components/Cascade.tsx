'use client';

import type { WaterfallResult } from '@fulcrum/engine';
import { motion, type Transition } from 'framer-motion';
import { useId } from 'react';
import { formatCompactUSD } from '@/lib/format';
import { CLASS_COLOR, type Segment } from '@/lib/slices';

/** Water-like spring: quick to respond, a soft settle, no hard stops. */
const WATER: Transition = { type: 'spring', stiffness: 140, damping: 24, mass: 0.9 };

const VB_W = 400;
const X0 = 16;
const X1 = 384;
const W = X1 - X0;
const SOURCE_Y = 6;
const SOURCE_H = 30;
const TOP = 76;
const TRAY_H = 36;
const ROW = 66;
const BASIN_H = 52;
const LIP = 28;
const MIN_YOU_W = 18;
const YOU_LABEL_H = 22;

interface Props {
  result: WaterfallResult;
  segments: Segment[];
  /** Holder ids to glow (e.g. a breakpoint just crossed). */
  highlight: ReadonlySet<string>;
}

interface Tray {
  key: string;
  label: string;
  claim: number;
  paid: number;
  color: string;
  converted: boolean;
  holderIds: string[];
}

/**
 * The hero: proceeds pour from the exit value through each tier of the capital stack,
 * filling it to its claim before spilling into the next, and finally pooling in the
 * residual basin where the user's slice glows. Trays alternate direction so the cascade
 * zig-zags like water down a fountain.
 */
export function Cascade({ result, segments, highlight }: Props) {
  const uid = useId().replace(/:/g, '');
  const exit = result.exitValue;

  const trays: Tray[] = result.tiers
    .filter((t) => t.kind !== 'residual' && t.claim > 0)
    .map((t) => {
      const converted =
        t.kind === 'preference' &&
        t.holderIds.every((id) => result.payouts.find((p) => p.id === id)?.decision === 'convert');
      return {
        key: `${t.kind}-${t.rank ?? 0}`,
        label: t.label,
        claim: t.claim,
        paid: t.paid,
        color: t.kind === 'debt' ? CLASS_COLOR.debt : CLASS_COLOR.preferred,
        converted,
        holderIds: t.holderIds,
      };
    });

  // Flow leaving each tray = exit - everything absorbed so far (converted trays pass it all on).
  const flows: number[] = [];
  for (let i = 0, absorbed = 0; i < trays.length; i++) {
    absorbed += trays[i]?.paid ?? 0;
    flows.push(Math.max(0, exit - absorbed));
  }

  const basinY = TOP + trays.length * ROW;
  const height = basinY + BASIN_H + YOU_LABEL_H + 6;
  const streamWidth = (flow: number): number =>
    flow > 0 && exit > 0 ? 3 + 11 * Math.sqrt(flow / exit) : 0;
  const outX = (i: number): number => (i % 2 === 0 ? X1 - LIP : X0 + LIP);
  const entryX = (i: number): number => (i === 0 ? X0 + LIP : outX(i - 1));

  const residualTotal = segments.reduce((s, x) => s + x.amount, 0);
  const basinInner = W - 6;
  // Your slice is often a sliver of the residual; give it a minimum visible width (the
  // legend and headline carry the exact numbers) and scale everyone else into the rest.
  const youAmount = segments.find((s) => s.you)?.amount ?? 0;
  const youMinW =
    youAmount > 0
      ? Math.max(MIN_YOU_W, residualTotal > 0 ? (youAmount / residualTotal) * basinInner : 0)
      : 0;
  const othersTotal = residualTotal - youAmount;
  const laidOut: (Segment & { x: number; w: number })[] = [];
  for (let i = 0, cursor = X0 + 3; i < segments.length; i++) {
    const s = segments[i];
    if (!s) continue;
    const w = s.you
      ? youMinW
      : othersTotal > 0
        ? (s.amount / othersTotal) * (basinInner - youMinW)
        : 0;
    laidOut.push({ ...s, x: cursor, w });
    cursor += w;
  }
  const lastFlow = trays.length === 0 ? exit : (flows[flows.length - 1] ?? 0);
  const you = laidOut.find((s) => s.you);

  return (
    <svg
      viewBox={`0 0 ${VB_W} ${height}`}
      className="h-auto w-full select-none"
      role="img"
      aria-labelledby={`${uid}-t ${uid}-d`}
    >
      <title id={`${uid}-t`}>Capital stack cascade</title>
      <desc id={`${uid}-d`}>
        {`Exit of ${formatCompactUSD(exit)}. ` +
          trays
            .map(
              (t) =>
                `${t.label}: ${t.converted ? 'converted to common' : `${formatCompactUSD(t.paid)} of ${formatCompactUSD(t.claim)}`}.`,
            )
            .join(' ') +
          ` Residual to common and as-converted holders: ${formatCompactUSD(residualTotal)}.`}
      </desc>
      <defs>
        <linearGradient id={`${uid}-water`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="var(--water-1)" />
          <stop offset="1" stopColor="var(--water-2)" />
        </linearGradient>
        <clipPath id={`${uid}-basin`}>
          <rect x={X0} y={basinY} width={W} height={BASIN_H} rx={18} />
        </clipPath>
        {trays.map((t, i) => (
          <clipPath key={t.key} id={`${uid}-tray-${i}`}>
            <rect x={X0} y={TOP + i * ROW} width={W} height={TRAY_H} rx={TRAY_H / 2} />
          </clipPath>
        ))}
        <filter id={`${uid}-glow`} x="-20%" y="-50%" width="140%" height="200%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
      </defs>

      {/* Source */}
      <rect
        x={X0}
        y={SOURCE_Y}
        width={W}
        height={SOURCE_H}
        rx={SOURCE_H / 2}
        fill={`url(#${uid}-water)`}
        opacity={0.9}
      />
      <text
        x={X0 + 16}
        y={SOURCE_Y + 20}
        className="fill-[var(--on-water)] text-[12px] font-semibold"
      >
        Exit proceeds
      </text>
      <text
        x={X1 - 16}
        y={SOURCE_Y + 20}
        textAnchor="end"
        className="tabular fill-[var(--on-water)] text-[12px] font-semibold"
      >
        {formatCompactUSD(exit)}
      </text>

      {/* Streams (drawn under trays so water appears to pass through) */}
      <Stream
        x={entryX(0)}
        y1={SOURCE_Y + SOURCE_H}
        y2={trays.length ? TOP : basinY}
        width={streamWidth(exit)}
      />
      {trays.map((t, i) => (
        <Stream
          key={`s-${t.key}`}
          x={outX(i)}
          y1={TOP + i * ROW + TRAY_H}
          y2={i === trays.length - 1 ? basinY : TOP + (i + 1) * ROW}
          width={streamWidth(flows[i] ?? 0)}
        />
      ))}

      {/* Trays */}
      {trays.map((t, i) => {
        const y = TOP + i * ROW;
        const frac = t.converted ? 0 : Math.min(1, t.claim > 0 ? t.paid / t.claim : 0);
        const w = frac * W;
        const ltr = i % 2 === 0;
        const full = frac >= 0.9999;
        const lit = t.holderIds.some((id) => highlight.has(id));
        return (
          <g key={t.key}>
            <motion.rect
              x={X0 - 2}
              y={y - 2}
              width={W + 4}
              height={TRAY_H + 4}
              rx={TRAY_H / 2 + 2}
              fill="none"
              stroke="var(--accent-2)"
              strokeWidth={2}
              filter={`url(#${uid}-glow)`}
              initial={false}
              animate={{ opacity: lit ? 0.9 : 0 }}
              transition={{ duration: 0.4 }}
            />
            <rect
              x={X0}
              y={y}
              width={W}
              height={TRAY_H}
              rx={TRAY_H / 2}
              fill="var(--track)"
              stroke="var(--border)"
            />
            <g clipPath={`url(#${uid}-tray-${i})`}>
              <motion.rect
                y={y}
                height={TRAY_H}
                fill={t.color}
                initial={false}
                animate={{ x: ltr ? X0 : X1 - w, width: w, opacity: full ? 0.55 : 0.42 }}
                transition={WATER}
              />
            </g>
            <text x={X0 + 16} y={y + 22} className="fill-[var(--text)] text-[12px] font-medium">
              {t.label}
              {full && !t.converted ? ' ✓' : ''}
            </text>
            <text
              x={X1 - 16}
              y={y + 22}
              textAnchor="end"
              className="tabular fill-[var(--text)] text-[11.5px]"
            >
              {t.converted
                ? 'converted → common'
                : `${formatCompactUSD(t.paid)} / ${formatCompactUSD(t.claim)}`}
            </text>
          </g>
        );
      })}

      {/* Residual basin */}
      <g>
        <rect
          x={X0}
          y={basinY}
          width={W}
          height={BASIN_H}
          rx={18}
          fill="var(--track)"
          stroke="var(--border)"
        />
        <g clipPath={`url(#${uid}-basin)`}>
          {laidOut.map((s) => (
            <motion.rect
              key={s.id}
              y={basinY + 3}
              height={BASIN_H - 6}
              rx={6}
              fill={s.color}
              initial={false}
              animate={{
                x: s.x,
                width: Math.max(0, s.w - (s.w > 3 ? 2 : 0)),
                opacity: s.you ? 0.95 : 0.5,
              }}
              transition={WATER}
            />
          ))}
          {you && you.w > 4 && (
            <motion.rect
              y={basinY}
              height={BASIN_H}
              width={14}
              fill="var(--surface)"
              opacity={0.35}
              initial={false}
              animate={{ x: [you.x, you.x + you.w - 14] }}
              transition={{
                duration: 2.6,
                repeat: Infinity,
                repeatType: 'mirror',
                ease: 'easeInOut',
              }}
            />
          )}
        </g>
        {you && you.amount > 0 && (
          <g>
            <motion.circle
              r={3.5}
              fill="var(--you)"
              initial={false}
              animate={{ cx: you.x + you.w / 2, cy: basinY + BASIN_H + 12 }}
              transition={WATER}
            />
            <motion.text
              y={basinY + BASIN_H + 16}
              className="tabular fill-[var(--text)] text-[11.5px] font-semibold"
              initial={false}
              animate={{ x: you.x + you.w / 2 + 8 }}
              transition={WATER}
            >
              {`Your slice · ${formatCompactUSD(you.amount)} pre-tax`}
            </motion.text>
          </g>
        )}
        {residualTotal <= 0 && lastFlow <= 0 && (
          <text
            x={VB_W / 2}
            y={basinY + 31}
            textAnchor="middle"
            className="fill-[var(--muted)] text-[12px]"
          >
            Nothing reaches common at this exit
          </text>
        )}
      </g>
    </svg>
  );
}

/** A falling stream: a solid body whose width tracks the flow, with a moving highlight. */
function Stream({ x, y1, y2, width }: { x: number; y1: number; y2: number; width: number }) {
  return (
    <g>
      <motion.line
        x1={x}
        x2={x}
        y1={y1}
        y2={y2}
        stroke="var(--water-1)"
        initial={false}
        animate={{ strokeWidth: width, opacity: width > 0 ? 0.7 : 0 }}
        transition={WATER}
      />
      <motion.line
        x1={x}
        x2={x}
        y1={y1}
        y2={y2}
        stroke="var(--water-2)"
        strokeDasharray="6 14"
        strokeLinecap="round"
        className="stream"
        initial={false}
        animate={{ strokeWidth: width * 0.35, opacity: width > 0 ? 0.9 : 0 }}
        transition={WATER}
      />
    </g>
  );
}
