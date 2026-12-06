'use client';

import { BRAND } from '@fulcrum/brand';
import { MotionConfig } from 'framer-motion';
import { useState, type KeyboardEvent } from 'react';
import type { Tab } from '@/lib/scenario';
import { useScenario } from '@/lib/useScenario';
import { Disclaimer } from './Disclaimer';
import { EquityPanel } from './EquityPanel';
import { FixedIncomePanel } from './FixedIncomePanel';
import { ThemeToggle } from './ThemeToggle';

const TABS: { id: Tab; label: string }[] = [
  { id: 'equity', label: 'Equity outcome' },
  { id: 'fixed', label: 'Fixed income' },
];

function Logo() {
  return (
    <svg width="30" height="30" viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id="logo-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--water-1)" />
          <stop offset="1" stopColor="var(--accent-2)" />
        </linearGradient>
      </defs>
      <path d="M10 46h44" stroke="url(#logo-g)" strokeWidth="6" strokeLinecap="round" />
      <path d="M32 46 20 22h24z" fill="url(#logo-g)" />
      <circle cx="32" cy="14" r="6" fill="var(--you)" />
    </svg>
  );
}

export default function Calculator() {
  const { scenario, update, reset, notice, dismissNotice } = useScenario();
  const [copied, setCopied] = useState(false);

  const setTab = (tab: Tab): void => update((s) => ({ ...s, tab }));
  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>, i: number): void => {
    const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const next = TABS[(i + dir + TABS.length) % TABS.length];
    if (next) {
      setTab(next.id);
      document.getElementById(`tab-${next.id}`)?.focus();
    }
  };

  const copyLink = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt('Copy this link', window.location.href);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-3 focus:py-2"
      >
        Skip to calculator
      </a>
      <div className="mx-auto max-w-6xl px-4 pt-5 pb-16 sm:px-6 lg:pt-8">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Logo />
            <div>
              <p className="text-lg leading-none font-semibold tracking-tight text-text">
                {BRAND.name}
              </p>
              <p className="mt-1 text-xs text-muted">{BRAND.tagline}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5 text-xs text-muted sm:inline-flex">
              <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M6 10V8a6 6 0 1 1 12 0v2M5 10h14v11H5z"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
              </svg>
              Private: runs entirely in your browser
            </span>
            <button
              type="button"
              onClick={copyLink}
              className="inline-flex h-9 items-center rounded-full bg-accent px-4 text-xs font-semibold text-[var(--bg)] hover:opacity-90"
            >
              {copied ? 'Link copied' : 'Share link'}
            </button>
            <ThemeToggle />
          </div>
        </header>

        <div className="mt-6">
          <h1 className="max-w-3xl text-2xl font-semibold tracking-tight text-balance text-text sm:text-3xl">
            {scenario.tab === 'equity'
              ? 'After the debt, the preference stack and taxes, what do you actually take home?'
              : 'What does this bond or note actually yield?'}
          </h1>
        </div>

        {notice && (
          <div
            role="status"
            className="mt-4 flex items-start justify-between gap-3 rounded-2xl border border-danger/40 bg-danger/10 p-3 text-sm text-text"
          >
            <span>{notice}</span>
            <button type="button" onClick={dismissNotice} className="text-xs text-muted underline">
              Dismiss
            </button>
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Calculator"
            className="inline-flex rounded-2xl border border-border bg-surface p-1"
          >
            {TABS.map((t, i) => {
              const selected = scenario.tab === t.id;
              return (
                <button
                  key={t.id}
                  id={`tab-${t.id}`}
                  role="tab"
                  type="button"
                  aria-selected={selected}
                  aria-controls={`panel-${t.id}`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setTab(t.id)}
                  onKeyDown={(e) => onTabKey(e, i)}
                  className={`rounded-xl px-4 py-2 text-sm font-medium transition-colors ${selected ? 'bg-accent-soft text-accent' : 'text-muted hover:text-text'}`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={reset}
            className="text-xs text-muted underline underline-offset-4 hover:text-text"
          >
            Reset to example
          </button>
        </div>

        <main id="main" className="mt-5">
          <div role="tabpanel" id={`panel-${scenario.tab}`} aria-labelledby={`tab-${scenario.tab}`}>
            {scenario.tab === 'equity' ? (
              <EquityPanel scenario={scenario} update={update} />
            ) : (
              <FixedIncomePanel
                bond={scenario.bond}
                onChange={(bond) => update((s) => ({ ...s, bond }))}
              />
            )}
          </div>
        </main>

        <footer className="mt-10 space-y-4">
          <Disclaimer />
          <p className="text-xs text-muted">
            {BRAND.name} runs entirely in your browser. Nothing you type is sent anywhere: your
            scenario lives only in the link (after the #), which browsers never send to a server. No
            accounts, cookies or tracking.
          </p>
        </footer>
      </div>
    </MotionConfig>
  );
}
