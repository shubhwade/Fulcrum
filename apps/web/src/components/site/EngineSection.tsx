import { BRAND } from '@fulcrum/brand';
import { SectionHead } from './SectionHead';

const CODE = `import { runWaterfall, computeBreakpoints, grantOutcome } from '@fulcrum/engine';

const cap = {
  debt: [{ name: 'Senior loan', principal: 10e6, seniority: 1 }],
  preferred: [{ name: 'Series A', invested: 20e6, shares: 5e6,
                prefMultiple: 1, participating: false, seniorityRank: 1 }],
  commonShares: 5e6,
  optionPoolShares: 1e6,
};

runWaterfall(cap, 100e6).payouts;   // every holder, to the cent
computeBreakpoints(cap);            // [10M, 30M, 54M] + what changes
grantOutcome(cap, { type: 'ISO', shares: 1e5, strike: 1 }, 100e6);`;

const FACTS: [string, string][] = [
  ['Exact', 'Conversion solved in closed form. No iteration, no tolerance.'],
  ['To the cent', 'Allocations reconciled to sum exactly to the exit.'],
  ['Tested', 'Hand-computed golden cases plus fast-check property tests.'],
  ['Pure', 'Zero dependencies. No DOM, no network. ESM + CJS + types.'],
];

const API: [string, string][] = [
  ['runWaterfall(cap, exit)', 'Payout per holder, tiers, common price per share'],
  ['computeBreakpoints(cap)', 'Every exit value where behaviour changes'],
  ['payoutCurve(cap, max)', 'Chart-ready samples, exact through breakpoints'],
  ['grantOutcome(cap, grant, exit, tax)', 'Gross, exercise cost, tax events, net'],
  ['ytm · duration · accruedInterest', 'Fixed income: 30/360, ACT/365, ACT/360'],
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
      className="border-t border-line outline-none"
    >
      <div className="mx-auto max-w-[90rem] px-5 py-28 sm:px-8 lg:py-36">
        <SectionHead
          id="engine-h"
          n="08"
          tag="The engine"
          title={
            <>
              Correctness <span className="text-accent">is</span> the product.
            </>
          }
          body={
            <p>
              {BRAND.name}&apos;s math ships as a small, pure TypeScript library you can use
              anywhere.
            </p>
          }
        />
        <div className="grid gap-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16">
          <div className="panel overflow-hidden">
            <div className="label flex items-center justify-between border-b border-line px-6 py-4">
              <span>example.ts</span>
              <span>@fulcrum/engine</span>
            </div>
            <pre className="mono overflow-x-auto p-6 text-[0.8rem] leading-relaxed text-text">
              <code>{highlight(CODE)}</code>
            </pre>
          </div>
          <dl className="grid grid-cols-2 gap-x-8 gap-y-10 self-start">
            {FACTS.map(([k, v]) => (
              <div key={k} className="border-t border-line pt-4">
                <dt className="headline text-2xl text-text">{k}</dt>
                <dd className="mt-2 text-sm leading-relaxed text-muted">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <table className="mt-20 w-full text-sm">
          <caption className="label mb-4 text-left">API</caption>
          <tbody>
            {API.map(([fn, what]) => (
              <tr key={fn} className="border-t border-line">
                <th scope="row" className="mono py-4 pr-6 text-left font-normal text-text">
                  {fn}
                </th>
                <td className="py-4 text-muted">{what}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
