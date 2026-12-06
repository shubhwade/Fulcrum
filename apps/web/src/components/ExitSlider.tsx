'use client';

import type { Breakpoint } from '@fulcrum/engine';
import { useId } from 'react';
import { formatCompactUSD, formatUSD } from '@/lib/format';
import { exitToPos, posToExit, SLIDER_STEPS } from '@/lib/exitScale';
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
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <label htmlFor={id} className="text-xs font-medium tracking-wide text-muted">
            Exit value (what the company sells for)
          </label>
          <p
            className="tabular text-3xl font-semibold tracking-tight text-text sm:text-4xl"
            aria-hidden="true"
          >
            {formatCompactUSD(exit)}
          </p>
        </div>
        <NumberField
          className="w-40"
          label="Exact exit value"
          kind="money"
          value={exit}
          onChange={onChange}
        />
      </div>

      <div className="relative mt-3">
        <input
          id={id}
          type="range"
          className="exit-range"
          min={0}
          max={SLIDER_STEPS}
          step={1}
          value={pos}
          style={{ ['--fill' as string]: fill }}
          aria-valuetext={formatUSD(exit)}
          onChange={(e) => onChange(posToExit(Number(e.target.value), max))}
        />
        {/* Breakpoint ticks on the track */}
        <div
          className="pointer-events-none absolute inset-x-[0.85rem] top-1/2 h-0"
          aria-hidden="true"
        >
          {visible.map((b) => {
            const lit = exit >= b.exitValue;
            const left = `${(exitToPos(b.exitValue, max) / SLIDER_STEPS) * 100}%`;
            return (
              <span
                key={b.exitValue}
                className={`absolute h-3.5 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-300 ${lit ? 'bg-accent-2 shadow-[0_0_10px_var(--accent-2)]' : 'bg-border'}`}
                style={{ left }}
              />
            );
          })}
        </div>
      </div>
      <div className="tabular flex justify-between text-[0.7rem] text-muted" aria-hidden="true">
        <span>$0</span>
        <span>{formatCompactUSD(max)}</span>
      </div>

      {visible.length > 0 && (
        <div className="mt-3">
          <p className="mb-1.5 text-xs text-muted">
            <Term term="breakpoint">Breakpoints</Term>: tap to jump there
          </p>
          <ul className="flex flex-wrap gap-1.5">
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
                    className={`tabular rounded-full border px-2.5 py-1 text-xs transition-colors ${lit ? 'border-accent-2/50 bg-accent-2/10 text-text' : 'border-border text-muted hover:text-text'}`}
                  >
                    <span
                      className={`mr-1.5 inline-block h-1.5 w-1.5 rounded-full align-middle ${lit ? 'bg-accent-2' : 'bg-border'}`}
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
