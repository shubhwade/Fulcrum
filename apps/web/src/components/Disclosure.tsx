'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useId, useState, type ReactNode } from 'react';

/** Hairline expand/collapse row. */
export function Disclosure({
  title,
  meta,
  children,
  defaultOpen = false,
}: {
  title: ReactNode;
  meta?: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <div className="border-t border-line">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className="group flex w-full items-center justify-between gap-4 py-4 text-left"
      >
        <span className="text-[0.95rem] font-medium text-text">{title}</span>
        <span className="flex items-center gap-3">
          {meta && <span className="label hidden sm:inline">{meta}</span>}
          <span
            aria-hidden="true"
            className={`relative h-3 w-3 transition-transform duration-300 ${open ? 'rotate-45' : ''}`}
          >
            <span className="absolute top-1/2 left-0 h-px w-3 bg-muted group-hover:bg-text" />
            <span className="absolute top-0 left-1/2 h-3 w-px bg-muted group-hover:bg-text" />
          </span>
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={id}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 32 }}
            className="overflow-hidden"
          >
            <div className="pb-6">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
