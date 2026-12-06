'use client';

import type { Breakpoint } from '@fulcrum/engine';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SERIES, type ChartRow } from '@/lib/chartData';
import { formatCompactUSD } from '@/lib/format';

interface Props {
  rows: ChartRow[];
  exit: number;
  max: number;
  breakpoints: Breakpoint[];
}

/** Static stacked-area view of who gets what at every exit value. */
export function PayoutChart({ rows, exit, max, breakpoints }: Props) {
  return (
    <figure>
      <div className="h-64 w-full sm:h-72" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={rows}
            margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
            accessibilityLayer={false}
          >
            <CartesianGrid vertical={false} stroke="var(--border)" strokeOpacity={0.6} />
            <XAxis
              dataKey="exit"
              type="number"
              domain={[0, max]}
              tickFormatter={formatCompactUSD}
              tick={{ fill: 'var(--muted)', fontSize: 11 }}
              axisLine={{ stroke: 'var(--border)' }}
              tickLine={false}
            />
            <YAxis
              tickFormatter={formatCompactUSD}
              tick={{ fill: 'var(--muted)', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              width={52}
            />
            <Tooltip
              cursor={{ stroke: 'var(--muted)', strokeWidth: 1 }}
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null;
                return (
                  <div className="rounded-xl border border-border bg-surface-2 p-3 text-xs shadow-xl">
                    <p className="mb-1 font-semibold text-text">
                      Exit {formatCompactUSD(Number(label))}
                    </p>
                    <ul className="space-y-0.5">
                      {[...SERIES].reverse().map((s) => {
                        const v = Number(payload.find((p) => p.dataKey === s.key)?.value ?? 0);
                        return (
                          <li
                            key={s.key}
                            className="flex items-center justify-between gap-4 text-text"
                          >
                            <span className="flex items-center gap-1.5">
                              <span
                                className="inline-block h-2 w-2 rounded-sm"
                                style={{ background: s.color }}
                              />
                              {s.label}
                            </span>
                            <span className="tabular">{formatCompactUSD(v)}</span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              }}
            />
            {SERIES.map((s) => (
              <Area
                key={s.key}
                type="linear"
                dataKey={s.key}
                stackId="1"
                stroke={s.color}
                strokeWidth={s.key === 'you' ? 2 : 1.5}
                fill={s.color}
                fillOpacity={s.key === 'you' ? 0.75 : 0.35}
                isAnimationActive={false}
              />
            ))}
            {breakpoints
              .filter((b) => b.exitValue <= max)
              .map((b) => (
                <ReferenceLine
                  key={b.exitValue}
                  x={b.exitValue}
                  stroke="var(--accent-2)"
                  strokeDasharray="3 4"
                  strokeOpacity={0.7}
                />
              ))}
            <ReferenceLine x={exit} stroke="var(--text)" strokeWidth={1.5} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="mt-3">
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
          {SERIES.map((s) => (
            <li key={s.key} className="flex items-center gap-1.5">
              <span
                className="inline-block h-2.5 w-2.5 rounded-sm"
                style={{ background: s.color }}
              />
              {s.label}
            </li>
          ))}
          <li className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-0.5 bg-accent-2" />
            Breakpoints
          </li>
        </ul>
        <p className="sr-only">
          Stacked chart of payouts to each class across exit values. The table below lists exact
          amounts at the selected exit.
        </p>
      </figcaption>
    </figure>
  );
}
