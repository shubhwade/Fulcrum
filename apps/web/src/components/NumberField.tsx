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
  /** Decimal places shown for money (default 0, or 2 for small values). */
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
 * Text-based numeric input that accepts friendly input ("1.5m", "20k", "$2,000").
 * Commits on every valid keystroke; shows an inline error for invalid text.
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
  // While editing, show the user's own text; otherwise always mirror the committed value.
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const text = draft ?? display(value, kind, precise);

  const commit = (raw: string): void => {
    setDraft(raw);
    const parsed = parseHumanNumber(raw);
    if (parsed === null) {
      setError('Enter a number');
      return;
    }
    const v = kind === 'percent' ? parsed / 100 : parsed;
    if (v < min) {
      setError(`Must be at least ${kind === 'percent' ? `${min * 100}%` : min}`);
      return;
    }
    if (max !== undefined && v > max) {
      setError(`Must be at most ${kind === 'percent' ? `${max * 100}%` : max}`);
      return;
    }
    setError(null);
    onChange(v);
  };

  const prefix = kind === 'money' ? '$' : null;
  const suffix = kind === 'percent' ? '%' : kind === 'multiple' ? '×' : null;

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-xs font-medium tracking-wide text-muted">
        {label}
      </label>
      <div
        className={`flex items-center rounded-xl border bg-surface px-3 transition-colors focus-within:border-accent ${error ? 'border-danger' : 'border-border'}`}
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
          className="tabular w-full min-w-0 bg-transparent py-2.5 text-[0.95rem] text-text outline-none"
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
        <p id={`${id}-err`} role="alert" className="mt-1 text-xs text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1 text-xs text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
