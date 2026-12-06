'use client';

import { animate, motion, useInView, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, type ReactNode } from 'react';

const EASE = [0.22, 1, 0.36, 1] as const;

/** Fade and rise into view once. */
export function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.8, ease: EASE, delay }}
    >
      {children}
    </motion.div>
  );
}

/**
 * Headline reveal: each line slides up from behind a mask, staggered. Pass lines as an
 * array so the line breaks are intentional (no layout measuring needed).
 */
export function MaskLines({
  lines,
  className,
  delay = 0,
  immediate = false,
}: {
  lines: ReactNode[];
  className?: string;
  delay?: number;
  immediate?: boolean;
}) {
  const reduce = useReducedMotion();
  // Observe the (unclipped) wrapper: the moving lines sit inside overflow-hidden masks,
  // which would hide them from an IntersectionObserver.
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.3 });
  const show = immediate || inView;
  return (
    <span ref={ref} className={className}>
      {lines.map((line, i) => (
        <span key={i} className="block overflow-hidden pb-[0.08em]">
          <motion.span
            className="block"
            initial={reduce ? false : { y: '105%' }}
            animate={show ? { y: '0%' } : { y: reduce ? '0%' : '105%' }}
            transition={{ duration: 0.95, ease: EASE, delay: delay + i * 0.09 }}
          >
            {line}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

/** Counts up to the number inside `value` (keeps any prefix/suffix such as $, +, ×) when scrolled into view. */
export function Counter({ value, className }: { value: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const reduce = useReducedMotion();
  useEffect(() => {
    const node = ref.current;
    if (!node || !inView || reduce) return;
    const m = /^([^\d]*)([\d,]+(?:\.\d+)?)(.*)$/.exec(value);
    if (!m) return;
    const [, pre = '', num = '0', post = ''] = m;
    const target = Number(num.replace(/,/g, ''));
    const decimals = num.includes('.') ? (num.split('.')[1]?.length ?? 0) : 0;
    const c = animate(0, target, {
      duration: 1.6,
      ease: EASE,
      onUpdate: (v) => {
        node.textContent = `${pre}${v.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${post}`;
      },
    });
    return () => c.stop();
  }, [inView, reduce, value]);
  return (
    <span ref={ref} className={className}>
      {value}
    </span>
  );
}
