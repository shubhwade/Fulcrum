'use client';

import { useState } from 'react';

type Mode = 'system' | 'light' | 'dark';
const NEXT: Record<Mode, Mode> = { system: 'light', light: 'dark', dark: 'system' };
const LABEL: Record<Mode, string> = {
  system: 'Theme: system',
  light: 'Theme: light',
  dark: 'Theme: dark',
};

/** Cycles system → light → dark for this visit only (nothing is stored). */
export function ThemeToggle() {
  const [mode, setMode] = useState<Mode>('system');
  const apply = (m: Mode): void => {
    setMode(m);
    if (m === 'system') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = m;
  };
  return (
    <button
      type="button"
      onClick={() => apply(NEXT[mode])}
      className="inline-flex h-9 items-center gap-2 rounded-full border border-border bg-surface px-3 text-xs font-medium text-muted hover:text-text"
      aria-label={`${LABEL[mode]}. Switch to ${NEXT[mode]}.`}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        {mode === 'dark' ? (
          <path
            d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        ) : mode === 'light' ? (
          <g stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </g>
        ) : (
          <g stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 3a9 9 0 0 1 0 18Z" fill="currentColor" />
          </g>
        )}
      </svg>
      <span className="capitalize">{mode}</span>
    </button>
  );
}
