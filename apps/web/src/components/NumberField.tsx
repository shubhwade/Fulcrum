'use client';

import { useId, useState, type ReactNode } from 'react';
import { formatInt, parseHumanNumber } from '@/lib/format';

export type NumberKind = 'money' | 'shares' | 'percent' | 'multiple' | 'plain';

interface Props {
  label: ReactNode;
  value: number;
  onChange: (value: number) => void;
  kind?: NumberKind;
  min?: number;
  max?: number;
  hint?: ReactNode;
  precise?: boolean;
  className?: string;
}

function display(value: number, kind: NumberKind, precise: boolean): string {
  switch (kind) {
    case 'money':
      return precise || Math.abs(value) < 100
        ? value.toLocaleString('en-US', { maximumFractionDigits: 4 })
        : formatInt(value);
    case 'shares':
      return formatInt(value);
    case 'percent':
      return String(Number((value * 100).toFixed(4)));
    default:
      return String(Number(value.toFixed(6)));
  }
}

/**
 * Hairline numeric field. Accepts friendly input ("1.5m", "20k", "$2,000") and commits
 * on every valid keystroke; invalid text shows an inline error and is never committed.
 */
export function NumberField({
  label,
  value,
  onChange,
  kind = 'plain',
  min = 0,
  max,
  hint,
  precise = false,
  className,
}: Props) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const text = draft ?? display(value, kind, precise);

  const commit = (raw: string): void => {
    setDraft(raw);
    const parsed = parseHumanNumber(raw);
    if (parsed === null) return setError('Enter a number');
    const v = kind === 'percent' ? parsed / 100 : parsed;
    if (v < min) return setError(`At least ${kind === 'percent' ? `${min * 100}%` : min}`);
    if (max !== undefined && v > max)
      return setError(`At most ${kind === 'percent' ? `${max * 100}%` : max}`);
    setError(null);
    onChange(v);
  };

  const prefix = kind === 'money' ? '$' : null;
  const suffix = kind === 'percent' ? '%' : kind === 'multiple' ? '×' : null;

  return (
    <div className={className}>
      <label htmlFor={id} className="label mb-2 block">
        {label}
      </label>
      <div
        className={`group flex items-baseline border-b pb-2 transition-colors focus-within:border-accent ${error ? 'border-danger' : 'border-line-2'}`}
      >
        {prefix && (
          <span className="mr-1 text-muted" aria-hidden="true">
            {prefix}
          </span>
        )}
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          spellCheck={false}
          className="tabular w-full min-w-0 bg-transparent text-lg font-medium tracking-tight text-text outline-none placeholder:text-dim"
          value={text}
          aria-invalid={error !== null}
          aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined}
          onFocus={() => setDraft(display(value, kind, precise))}
          onBlur={() => {
            setDraft(null);
            setError(null);
          }}
          onChange={(e) => commit(e.target.value)}
        />
        {suffix && (
          <span className="ml-1 text-muted" aria-hidden="true">
            {suffix}
          </span>
        )}
      </div>
      {error ? (
        <p id={`${id}-err`} role="alert" className="mt-1.5 text-xs text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
