import Link from 'next/link';
import { SectionHead } from './SectionHead';

const CODE = `import { runWaterfall, computeBreakpoints, grantOutcome } from '@fulcrum/engine';

const cap = {
  debt: [{ name: 'Senior loan', principal: 10e6, seniority: 1 }],
  preferred: [{ name: 'Series A', invested: 20e6, shares: 5e6,
                prefMultiple: 1, participating: false, seniorityRank: 1 }],
  safes: [{ name: 'Seed SAFE', investment: 1e6, valuationCap: 40e6 }],
  commonShares: 5e6,
  optionPoolShares: 1e6,
};

runWaterfall(cap, 100e6).payouts;      // every holder, to the cent
computeBreakpoints(cap);               // where behaviour changes, and why
grantOutcome(cap, { type: 'ISO', shares: 1e5, strike: 1 }, 100e6,
  { filingStatus: 'single', wages: 200e3, state: 'CA' });`;

const MODULES: [string, string, string][] = [
  ['runWaterfall', 'Payout per holder, tiers, price per share', '/docs/waterfall'],
  ['computeBreakpoints', 'Every exit where behaviour changes', '/docs/waterfall#breakpoints'],
  ['convertibleClaims', 'SAFE & note conversion at a liquidity event', '/docs/safes-notes'],
  ['grantOutcome · incrementalTax', '2026 federal + state, AMT, NIIT, QSBS', '/docs/tax'],
  ['moic · irrSimple · xirr', 'Investor returns', '/docs/returns'],
  ['ytm · convexity · dv01', 'Bonds and notes', '/docs/fixed-income'],
];

function highlight(code: string) {
  return code.split('\n').map((line, i) => {
    const comment = line.indexOf('//');
    const body = comment >= 0 ? line.slice(0, comment) : line;
    const parts = body.split(/('[^']*')/g);
    return (
      <span key={i} className="block">
        {parts.map((p, k) =>
          p.startsWith("'") ? (
            <span key={k} className="text-accent">
              {p}
            </span>
          ) : (
            <span key={k}>{p}</span>
          ),
        )}
        {comment >= 0 && <span className="text-muted">{line.slice(comment)}</span>}
        {line === '' ? ' ' : null}
      </span>
    );
  });
}

export function EngineSection() {
  return (
    <section
      id="engine"
      tabIndex={-1}
      aria-labelledby="engine-h"
      className="border-b border-line outline-none"
    >
      <div className="frame">
        <SectionHead
          id="engine-h"
          n="06"
          tag="Open source"
          title={
            <>
              The engine is <span className="text-accent">yours</span> too.
            </>
          }
          body={
            <p>
              A small, pure TypeScript library: no DOM, no network, zero dependencies. ESM, CJS and
              types. MIT.
            </p>
          }
          aside={
            <div className="flex flex-wrap gap-3">
              <Link href="/docs/api" className="btn">
                API reference
                <span className="btn-icon" aria-hidden="true">
                  →
                </span>
              </Link>
              <a href="https://github.com/shubhwade/fulcrum" className="btn">
                GitHub
                <span className="btn-icon" aria-hidden="true">
                  ↗
                </span>
              </a>
            </div>
          }
        />
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <div className="border-b border-line lg:border-r lg:border-b-0">
            <div className="label flex items-center justify-between border-b border-line px-5 py-3 sm:px-8">
              <span>example.ts</span>
              <Link href="/docs/quick-start" className="text-text hover:text-accent">
                Install
              </Link>
            </div>
            <pre className="mono overflow-x-auto px-5 py-6 text-[0.78rem] leading-relaxed text-text sm:px-8">
              <code>{highlight(CODE)}</code>
            </pre>
          </div>
          <ul>
            {MODULES.map(([fn, what, href], i) => (
              <li key={fn} className="border-b border-line last:border-b-0">
                <Link
                  href={href}
                  className="group flex items-start gap-4 px-5 py-5 transition-colors hover:bg-panel sm:px-8"
                >
                  <span className="mono tabular grid h-7 w-7 shrink-0 place-items-center rounded-full border border-line-2 text-[0.7rem] text-muted">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="flex-1">
                    <span className="mono block text-sm text-text">{fn}</span>
                    <span className="mt-1 block text-sm text-muted">{what}</span>
                  </span>
                  <span
                    className="text-muted transition-colors group-hover:text-accent"
                    aria-hidden="true"
                  >
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
