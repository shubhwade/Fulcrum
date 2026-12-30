'use client';

import { MotionConfig, motion } from 'framer-motion';
import Link from 'next/link';
import { MaskLines } from '../Motion';
import { ENGINE_VERSION } from '@/lib/site';
import { DotPour } from './DotPour';
import { scrollToId } from './Nav';

const rise = {
  hidden: { opacity: 0, y: 16 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: 0.1 * i, type: 'spring' as const, stiffness: 90, damping: 20 },
  }),
};

const FACTS: [string, string][] = [
  ['Tax year', '2026'],
  ['License', 'MIT'],
  ['Inputs sent', '0'],
];

export function Hero() {
  return (
    <MotionConfig reducedMotion="user">
      <section id="top" tabIndex={-1} className="border-b border-line outline-none">
        <div className="frame grid grid-cols-1 lg:grid-cols-[minmax(0,6fr)_minmax(0,6fr)]">
          <div className="flex flex-col justify-between gap-12 px-5 py-14 sm:px-8 lg:min-h-[calc(100svh-4rem)] lg:border-r lg:border-line lg:py-16">
            <motion.p
              initial="hidden"
              animate="show"
              custom={0}
              variants={rise}
              className="label slash"
            >
              Capital-stack outcome engine · v{ENGINE_VERSION}
            </motion.p>
            <div>
              <h1 className="display text-[clamp(2.3rem,3.7vw,4.1rem)] text-text">
                <MaskLines
                  immediate
                  delay={0.1}
                  lines={[
                    'What you actually',
                    'net, after debt,',
                    'preferences',
                    <span key="t" className="text-accent">
                      and tax.
                    </span>,
                  ]}
                />
              </h1>
              <motion.p
                initial="hidden"
                animate="show"
                custom={5}
                variants={rise}
                className="mt-8 max-w-[33rem] text-[1.05rem] leading-relaxed text-muted"
              >
                Fulcrum runs the full waterfall (debt, preferences, SAFEs and notes, conversion and
                caps) then your 2026 federal and state tax, exactly, for any exit value. In your
                browser, privately.
              </motion.p>
              <motion.div
                initial="hidden"
                animate="show"
                custom={6}
                variants={rise}
                className="mt-10 flex flex-wrap gap-3"
              >
                <a
                  href="#instrument"
                  onClick={(e) => scrollToId(e, 'instrument')}
                  className="btn btn-solid"
                >
                  Run your numbers
                  <span className="btn-icon" aria-hidden="true">
                    ↓
                  </span>
                </a>
                <Link href="/docs/methodology" className="btn">
                  Methodology
                  <span className="btn-icon" aria-hidden="true">
                    →
                  </span>
                </Link>
              </motion.div>
            </div>
            <motion.dl
              initial="hidden"
              animate="show"
              custom={7}
              variants={rise}
              className="grid grid-cols-3 border-t border-line pt-5"
            >
              {FACTS.map(([k, v]) => (
                <div key={k}>
                  <dt className="label">{k}</dt>
                  <dd className="figure tabular mt-2 text-3xl text-text">{v}</dd>
                </div>
              ))}
            </motion.dl>
          </div>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.35, duration: 0.8 }}
            className="border-t border-line px-5 py-10 sm:px-8 lg:border-t-0 lg:py-16"
          >
            <DotPour />
          </motion.div>
        </div>
      </section>
    </MotionConfig>
  );
}
