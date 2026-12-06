'use client';

import { MotionConfig, motion } from 'framer-motion';
import Link from 'next/link';
import { MaskLines } from '../Motion';
import { HeroStack } from './HeroStack';
import { scrollToId } from './Nav';

const rise = {
  hidden: { opacity: 0, y: 18 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: 0.08 * i, type: 'spring' as const, stiffness: 90, damping: 20 },
  }),
};

export function Hero() {
  return (
    <MotionConfig reducedMotion="user">
      <section id="top" tabIndex={-1} className="border-b border-line outline-none">
        <div className="frame grid lg:grid-cols-[minmax(0,6fr)_minmax(0,6fr)]">
          <div className="flex flex-col justify-between gap-12 px-5 py-16 sm:px-8 lg:min-h-[calc(100svh-4rem)] lg:border-r lg:border-line lg:py-20">
            <motion.p
              initial="hidden"
              animate="show"
              custom={0}
              variants={rise}
              className="label slash"
            >
              Capital-stack outcome engine
            </motion.p>
            <div>
              <h1 className="display text-[clamp(3.2rem,7vw,6.4rem)] text-text">
                <MaskLines
                  immediate
                  delay={0.1}
                  lines={[
                    'What you',
                    <>
                      actually <em className="text-accent italic">net</em>,
                    </>,
                    'after everything.',
                  ]}
                />
              </h1>
              <motion.p
                initial="hidden"
                animate="show"
                custom={4}
                variants={rise}
                className="mt-8 max-w-[34rem] text-[1.05rem] leading-relaxed text-muted"
              >
                Debt, liquidation preferences, SAFEs and notes, conversion and participation caps,
                then 2026 federal and state tax with AMT, NIIT and QSBS. Solved exactly for any exit
                value, in your browser. Your numbers never leave it.
              </motion.p>
              <motion.div
                initial="hidden"
                animate="show"
                custom={5}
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
                  Read the methodology
                  <span className="btn-icon" aria-hidden="true">
                    →
                  </span>
                </Link>
              </motion.div>
            </div>
            <motion.dl
              initial="hidden"
              animate="show"
              custom={4}
              variants={rise}
              className="grid grid-cols-3 border-t border-line pt-6"
            >
              {[
                ['Tax year', '2026'],
                ['Tests', '72 + fuzz'],
                ['Inputs sent', '0'],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="label">{k}</dt>
                  <dd className="headline mt-2 text-2xl text-text">{v}</dd>
                </div>
              ))}
            </motion.dl>
          </div>
          <figure
            className="paper relative border-t border-line lg:border-t-0"
            aria-label="Animated demonstration: an exit value sweeping through the capital stack"
          >
            <HeroStack />
          </figure>
        </div>
      </section>
    </MotionConfig>
  );
}
