'use client';

import { MotionConfig, motion } from 'framer-motion';
import { useState } from 'react';
import { scrollToId } from './Nav';
import { StrataCanvas } from './StrataCanvas';

const rise = {
  hidden: { opacity: 0, y: 28 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: 0.08 * i, type: 'spring' as const, stiffness: 90, damping: 18 },
  }),
};

export function Hero() {
  const [copied, setCopied] = useState(false);
  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText('npm i @fulcrum/engine');
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard unavailable: the command is visible anyway */
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <section
        id="top"
        tabIndex={-1}
        className="relative isolate flex min-h-[100svh] flex-col justify-end overflow-hidden pt-16 outline-none"
      >
        <StrataCanvas className="absolute inset-0 -z-10 h-full w-full" />
        <div className="mx-auto w-full max-w-[90rem] px-5 pb-14 sm:px-8 sm:pb-20">
          <motion.p
            initial="hidden"
            animate="show"
            custom={0}
            variants={rise}
            className="label flex items-center gap-3"
          >
            <span className="blink h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
            Capital-stack outcome engine · Open source · MIT
          </motion.p>
          <h1 className="display mt-6 text-[clamp(3.6rem,12.5vw,11.5rem)] text-text">
            <motion.span
              initial="hidden"
              animate="show"
              custom={1}
              variants={rise}
              className="block"
            >
              What you
            </motion.span>
            <motion.span
              initial="hidden"
              animate="show"
              custom={2}
              variants={rise}
              className="block"
            >
              actually <span className="text-accent">net.</span>
            </motion.span>
          </h1>
          <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,34rem)_1fr] lg:items-end">
            <motion.p
              initial="hidden"
              animate="show"
              custom={3}
              variants={rise}
              className="text-lg leading-relaxed text-muted sm:text-xl"
            >
              Debt, liquidation preferences, conversion, participation caps and tax, solved exactly
              for any exit value. Drag the exit and watch the money move. It all runs in your
              browser, and nothing leaves it.
            </motion.p>
            <motion.div
              initial="hidden"
              animate="show"
              custom={4}
              variants={rise}
              className="flex flex-wrap items-center gap-3 lg:justify-end"
            >
              <a
                href="#instrument"
                onClick={(e) => scrollToId(e, 'instrument')}
                className="inline-flex h-12 items-center gap-2 rounded-full bg-accent px-6 text-[0.95rem] font-semibold text-accent-ink transition-transform hover:-translate-y-0.5"
              >
                Run your numbers
                <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    d="M12 4v16m0 0-6-6m6 6 6-6"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                </svg>
              </a>
              <button
                type="button"
                onClick={copy}
                className="mono inline-flex h-12 items-center gap-3 rounded-full border border-line-2 pr-2 pl-5 text-sm text-text transition-colors hover:border-text"
                aria-label="Copy install command: npm i @fulcrum/engine"
              >
                <span>
                  <span className="text-muted">$ </span>npm i @fulcrum/engine
                </span>
                <span className="grid h-8 min-w-8 place-items-center rounded-full bg-panel-2 px-2 text-xs text-muted">
                  {copied ? 'copied' : '⧉'}
                </span>
              </button>
            </motion.div>
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}
