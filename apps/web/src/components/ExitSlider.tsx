'use client';

import type { Breakpoint } from '@fulcrum/engine';
import { useId } from 'react';
import { exitToPos, posToExit, SLIDER_STEPS } from '@/lib/exitScale';
import { formatCompactUSD, formatUSD } from '@/lib/format';
import { NumberField } from './NumberField';
import { Term } from './Term';

interface Props {
  exit: number;
  max: number;
  breakpoints: Breakpoint[];
  onChange: (exit: number) => void;
}

export function ExitSlider({ exit, max, breakpoints, onChange }: Props) {
  const id = useId();
  const pos = exitToPos(exit, max);
  const fill = `${(pos / SLIDER_STEPS) * 100}%`;
  const visible = breakpoints.filter((b) => b.exitValue > 0 && b.exitValue <= max);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <label htmlFor={id} className="label">
            Exit value
          </label>
          <p className="headline tabular mt-2 text-5xl text-text sm:text-6xl" aria-hidden="true">
            {formatCompactUSD(exit)}
          </p>
        </div>
        <NumberField className="w-44" label="Exact" kind="money" value={exit} onChange={onChange} />
      </div>

      <div className="relative mt-5">
        {/* breakpoint ticks */}
        <div className="pointer-events-none absolute inset-x-[12px] top-1/2 h-0" aria-hidden="true">
          {visible.map((b) => {
            const lit = exit >= b.exitValue;
            return (
              <span
                key={b.exitValue}
                className={`absolute h-4 w-px -translate-y-1/2 transition-colors duration-300 ${lit ? 'bg-accent' : 'bg-line-2'}`}
                style={{ left: `${(exitToPos(b.exitValue, max) / SLIDER_STEPS) * 100}%` }}
              />
            );
          })}
        </div>
        <input
          id={id}
          type="range"
          className="exit-range relative"
          min={0}
          max={SLIDER_STEPS}
          step={1}
          value={pos}
          style={{ ['--fill' as string]: fill }}
          aria-valuetext={formatUSD(exit)}
          onChange={(e) => onChange(posToExit(Number(e.target.value), max))}
        />
      </div>
      <div
        className="mono tabular flex justify-between text-[0.7rem] text-muted"
        aria-hidden="true"
      >
        <span>$0</span>
        <span>{formatCompactUSD(max)}</span>
      </div>

      {visible.length > 0 && (
        <div className="mt-6">
          <p className="label mb-3">
            <Term term="breakpoint">Breakpoints</Term>
          </p>
          <ul className="flex flex-wrap gap-2">
            {visible.map((b) => {
              const lit = exit >= b.exitValue;
              const label = b.events.map((e) => e.description).join('; ');
              return (
                <li key={b.exitValue}>
                  <button
                    type="button"
                    onClick={() => onChange(b.exitValue)}
                    title={label}
                    aria-label={`Jump to ${formatUSD(b.exitValue)}: ${label}`}
                    className={`mono tabular inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition-colors ${lit ? 'border-accent/50 text-text' : 'border-line-2 text-muted hover:text-text'}`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${lit ? 'bg-accent' : 'bg-line-2'}`}
                      aria-hidden="true"
                    />
                    {formatCompactUSD(b.exitValue)}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
