'use client';

import { MotionConfig } from 'framer-motion';
import { useState } from 'react';
import { useScenario } from '@/lib/useScenario';
import { FixedIncomePanel } from './FixedIncomePanel';
import { Instrument } from './Instrument';
import { Methodology } from './site/Methodology';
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
        className="border-b border-line outline-none"
      >
        <div className="frame">
          <SectionHead
            id="instrument-h"
            n="02"
            tag="The instrument"
            title={
              <>
                Now, <em className="text-accent italic">your</em> numbers.
              </>
            }
            body={
              <p>
                Your grant, a minimal cap table and your tax profile. Everything else has a sensible
                default and waits behind Advanced.
              </p>
            }
            aside={
              <div className="flex flex-wrap gap-3">
                <button type="button" onClick={copyLink} className="btn btn-solid">
                  {copied ? 'Link copied' : 'Copy shareable link'}
                  <span className="btn-icon" aria-hidden="true">
                    ⧉
                  </span>
                </button>
                <button type="button" onClick={reset} className="btn">
                  Reset
                  <span className="btn-icon" aria-hidden="true">
                    ↺
                  </span>
                </button>
              </div>
            }
          />
          {notice && (
            <div
              role="status"
              className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 text-sm text-text sm:px-8"
            >
              <span className="border-l-2 border-danger pl-3">{notice}</span>
              <button type="button" onClick={dismissNotice} className="label underline">
                Dismiss
              </button>
            </div>
          )}
          <Instrument scenario={scenario} update={update} />
        </div>
      </section>

      <Methodology />

      <section
        id="fixed-income"
        tabIndex={-1}
        aria-labelledby="fi-h"
        className="border-b border-line outline-none"
      >
        <div className="frame">
          <SectionHead
            id="fi-h"
            n="04"
            tag="Fixed income"
            title={
              <>
                And for the <em className="text-accent italic">debt</em> side.
              </>
            }
            body={
              <p>
                Price a bond or note: yield to maturity, current yield, duration, convexity, DV01
                and accrued interest.
              </p>
            }
          />
          <div className="px-5 py-12 sm:px-8">
            <FixedIncomePanel
              bond={scenario.bond}
              onChange={(bond) => update((s) => ({ ...s, bond }))}
            />
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}
