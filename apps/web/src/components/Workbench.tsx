'use client';

import { MotionConfig } from 'framer-motion';
import { useState } from 'react';
import { useScenario } from '@/lib/useScenario';
import { FixedIncomePanel } from './FixedIncomePanel';
import { Instrument } from './Instrument';
import { SectionHead } from './site/SectionHead';

/** The interactive part of the page. Its state lives in the URL fragment, so it is client-only. */
export default function Workbench() {
  const { scenario, update, reset, notice, dismissNotice } = useScenario();
  const [copied, setCopied] = useState(false);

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
      <section
        id="instrument"
        tabIndex={-1}
        aria-labelledby="instrument-h"
        className="mx-auto max-w-[90rem] px-5 py-28 outline-none sm:px-8 lg:py-36"
      >
        <SectionHead
          id="instrument-h"
          n="06"
          tag="The instrument"
          title={
            <>
              Now, <span className="text-accent">your</span> numbers.
            </>
          }
          body={
            <>
              <p>
                Three inputs and an exit. Everything else has a sensible default and waits behind
                Advanced.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={copyLink}
                  className="inline-flex h-10 items-center rounded-full bg-accent px-5 text-sm font-semibold text-accent-ink transition-transform hover:-translate-y-0.5"
                >
                  {copied ? 'Link copied' : 'Copy shareable link'}
                </button>
                <button
                  type="button"
                  onClick={reset}
                  className="inline-flex h-10 items-center rounded-full border border-line-2 px-5 text-sm text-muted transition-colors hover:text-text"
                >
                  Reset
                </button>
              </div>
            </>
          }
        />
        {notice && (
          <div
            role="status"
            className="mb-10 flex items-start justify-between gap-4 border-l-2 border-danger py-1 pl-4 text-sm text-text"
          >
            <span>{notice}</span>
            <button type="button" onClick={dismissNotice} className="text-xs text-muted underline">
              Dismiss
            </button>
          </div>
        )}
        <Instrument scenario={scenario} update={update} />
      </section>

      <section
        id="fixed-income"
        tabIndex={-1}
        aria-labelledby="fi-h"
        className="border-t border-line outline-none"
      >
        <div className="mx-auto max-w-[90rem] px-5 py-28 sm:px-8 lg:py-36">
          <SectionHead
            id="fi-h"
            n="07"
            tag="Fixed income"
            title={<>And for the debt side.</>}
            body={
              <p>
                Price a bond or note: yield to maturity, current yield, duration and accrued
                interest.
              </p>
            }
          />
          <FixedIncomePanel
            bond={scenario.bond}
            onChange={(bond) => update((s) => ({ ...s, bond }))}
          />
        </div>
      </section>
    </MotionConfig>
  );
}
