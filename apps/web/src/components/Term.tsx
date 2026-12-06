'use client';

import { useId, useState, type ReactNode } from 'react';
import { GLOSSARY, type GlossaryTerm } from '@/lib/glossary';

/**
 * An inline glossary term. Shows its definition on hover, keyboard focus or tap.
 * The definition is linked with aria-describedby so screen readers announce it.
 */
export function Term({ term, children }: { term: GlossaryTerm; children?: ReactNode }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <span className="group relative inline-block">
      <button
        type="button"
        aria-describedby={id}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setOpen(false);
        }}
        className="cursor-help [font:inherit] [letter-spacing:inherit] [text-transform:inherit] underline decoration-line-2 decoration-dotted decoration-1 underline-offset-[5px] transition-colors hover:text-accent hover:decoration-accent"
      >
        {children ?? term}
      </button>
      <span
        id={id}
        role="tooltip"
        className={`pointer-events-none absolute bottom-full left-1/2 z-30 mb-2.5 w-72 -translate-x-1/2 rounded-xl border border-line-2 bg-panel-2 p-3.5 text-left font-sans text-[0.8rem] leading-relaxed font-normal normal-case tracking-normal text-text shadow-2xl shadow-black/30 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100 ${open ? 'opacity-100' : 'opacity-0'}`}
      >
        {GLOSSARY[term]}
      </span>
    </span>
  );
}
