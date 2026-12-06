'use client';

import { motion } from 'framer-motion';
import { useId } from 'react';

interface Option<T extends string> {
  value: T;
  label: string;
}

/** Accessible segmented control (radio group, arrow keys) with a sliding indicator. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  hideLabel = false,
}: {
  label: string;
  options: readonly Option<T>[];
  value: T;
  onChange: (v: T) => void;
  hideLabel?: boolean;
}) {
  const id = useId();
  return (
    <div>
      <span id={id} className={hideLabel ? 'sr-only' : 'label mb-2 block'}>
        {label}
      </span>
      <div
        role="radiogroup"
        aria-labelledby={id}
        className="relative inline-flex rounded-full border border-line-2 p-1"
      >
        {options.map((o, i) => {
          const checked = o.value === value;
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={checked}
              tabIndex={checked ? 0 : -1}
              onClick={() => onChange(o.value)}
              onKeyDown={(e) => {
                const dir =
                  e.key === 'ArrowRight' || e.key === 'ArrowDown'
                    ? 1
                    : e.key === 'ArrowLeft' || e.key === 'ArrowUp'
                      ? -1
                      : 0;
                if (!dir) return;
                e.preventDefault();
                const next = options[(i + dir + options.length) % options.length];
                if (next) {
                  onChange(next.value);
                  const group = e.currentTarget.parentElement;
                  requestAnimationFrame(() =>
                    group?.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus(),
                  );
                }
              }}
              className={`relative z-10 rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${checked ? 'text-accent-ink' : 'text-muted hover:text-text'}`}
            >
              {checked && (
                <motion.span
                  layoutId={`seg-${id}`}
                  className="absolute inset-0 -z-10 rounded-full bg-accent"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                />
              )}
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
