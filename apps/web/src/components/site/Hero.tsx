'use client';

import { MotionConfig, motion } from 'framer-motion';
import Link from 'next/link';
import { MaskLines } from '../Motion';
import { LineField } from './LineField';
import { scrollToId } from './Nav';

const rise = {
  hidden: { opacity: 0, y: 16 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: 0.1 * i, type: 'spring' as const, stiffness: 90, damping: 20 },
  }),
};

export function Hero() {
  return (
    <MotionConfig reducedMotion="user">
      <section
        id="top"
        tabIndex={-1}
        className="relative isolate overflow-hidden border-b border-line outline-none"
      >
        <LineField className="absolute inset-0 -z-10 h-full w-full" />
        <div className="frame relative flex min-h-[calc(100svh-4rem)] flex-col justify-between px-5 pt-14 pb-10 sm:px-8 lg:pt-20">
          <motion.p
            initial="hidden"
            animate="show"
            custom={0}
            variants={rise}
            className="label flex items-center gap-3"
          >
            <span className="blink h-1.5 w-1.5 bg-accent" aria-hidden="true" />
            v0.3 · Capital-stack outcome engine · Open source · MIT
          </motion.p>

          <h1 className="mega my-10 text-[clamp(3.6rem,11.2vw,11rem)] text-text">
            <MaskLines
              immediate
              delay={0.15}
              lines={[
                'What you',
                'actually net,',
                <span key="a" className="text-accent">
                  after everything.
                </span>,
              ]}
            />
          </h1>

          <div className="grid gap-10 lg:grid-cols-[minmax(0,34rem)_1fr] lg:items-end">
            <motion.p
              initial="hidden"
              animate="show"
              custom={5}
              variants={rise}
              className="text-lg leading-relaxed text-muted"
            >
              Debt, liquidation preferences, SAFEs and notes, conversion and participation caps,
              then 2026 federal and state tax with AMT, NIIT and QSBS. Solved exactly for any exit
              value, in your browser.
            </motion.p>
            <motion.div
              initial="hidden"
              animate="show"
              custom={6}
              variants={rise}
              className="flex flex-wrap gap-3 lg:justify-end"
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
              <Link href="/docs/methodology" className="btn bg-bg/60 backdrop-blur">
                Read the methodology
                <span className="btn-icon" aria-hidden="true">
                  →
                </span>
              </Link>
            </motion.div>
          </div>

          <motion.a
            href="#story"
            onClick={(e) => scrollToId(e, 'story')}
            initial="hidden"
            animate="show"
            custom={7}
            variants={rise}
            className="label mt-12 flex items-center gap-3 self-start hover:text-text"
          >
            <span className="relative block h-8 w-px overflow-hidden bg-line-2" aria-hidden="true">
              <span className="scroll-cue absolute inset-x-0 top-0 h-3 bg-accent" />
            </span>
            Scroll · watch the money move
          </motion.a>
        </div>
      </section>
    </MotionConfig>
  );
}
