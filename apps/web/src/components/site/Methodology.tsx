import Link from 'next/link';
import { Counter, Reveal } from '../Motion';
import { SectionHead } from './SectionHead';

const CARDS = [
  {
    n: '01',
    title: 'Primary sources, cited',
    body: 'Brackets, thresholds and phase-outs from IRS Rev. Proc. 2025-32 (tax year 2026, incl. the July 2025 act), the SSA wage base, IRC §§55, 1202, 1411 and 3101, and the YC post-money SAFE.',
    href: '/docs/tax#sources',
    cta: 'Sources',
  },
  {
    n: '02',
    title: 'Solved, not simulated',
    body: 'Once preferences are covered, every payout is a function of the common price per share. That function is piecewise linear, so we invert it exactly: no iteration, no tolerance.',
    href: '/docs/waterfall',
    cta: 'The solver',
  },
  {
    n: '03',
    title: 'Verified three ways',
    body: 'Hand-computed golden cases to the cent, an independent reference implementation of the tax model, and property tests that fuzz thousands of cap tables with SAFEs, notes and dividends.',
    href: '/docs/accuracy',
    cta: 'Accuracy',
  },
];

const FACTS: [string, string][] = [
  ['5,000', 'random taxpayers checked against the reference'],
  ['1,000', 'random cap tables per property, every run'],
  ['$0.00', 'rounding drift, ever'],
  ['0', 'inputs ever sent anywhere'],
];

export function Methodology() {
  return (
    <section
      id="methodology"
      tabIndex={-1}
      aria-labelledby="method-h"
      className="border-b border-line outline-none"
    >
      <div className="frame">
        <SectionHead
          id="method-h"
          n="04"
          tag="Methodology"
          title={
            <>
              Built like it will be <span className="text-accent">audited.</span>
            </>
          }
          body={
            <p>
              Every rule is documented with its source, its simplifications, and the tests that hold
              it in place.
            </p>
          }
          aside={
            <Link href="/docs/methodology" className="btn">
              Read the methodology
              <span className="btn-icon" aria-hidden="true">
                →
              </span>
            </Link>
          }
        />
        <div className="grid md:grid-cols-3">
          {CARDS.map((c, i) => (
            <Reveal key={c.n} delay={i * 0.08} className="h-full">
              <article
                className={`flex h-full flex-col justify-between gap-10 border-b border-line px-5 py-10 sm:px-8 md:border-b-0 ${i < 2 ? 'md:border-r' : ''}`}
              >
                <div>
                  <p className="label slash">{c.n}</p>
                  <h3 className="headline mt-4 text-2xl text-text">{c.title}</h3>
                  <p className="mt-4 text-sm leading-relaxed text-muted">{c.body}</p>
                </div>
                <Link
                  href={c.href}
                  className="label inline-flex items-center gap-2 text-text hover:text-accent"
                >
                  {c.cta} <span aria-hidden="true">→</span>
                </Link>
              </article>
            </Reveal>
          ))}
        </div>
        <dl className="paper grid grid-cols-2 border-t border-line md:grid-cols-4">
          {FACTS.map(([k, v], i) => (
            <div
              key={v}
              className={`border-line px-5 py-8 sm:px-8 ${i % 2 === 0 ? 'border-r' : ''} ${i < 2 ? 'border-b md:border-b-0' : ''} ${i === 1 ? 'md:border-r' : ''}`}
            >
              <dt className="figure tabular text-4xl text-text">
                <Counter value={k} />
              </dt>
              <dd className="label mt-3">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
