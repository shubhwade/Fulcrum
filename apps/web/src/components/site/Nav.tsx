'use client';

import { BRAND } from '@fulcrum/brand';
import { motion, useScroll, useSpring } from 'framer-motion';
import type { MouseEvent } from 'react';
import { ThemeToggle } from '../ThemeToggle';
import { Logo } from './Logo';

const LINKS = [
  { id: 'waterfall', label: 'Waterfall' },
  { id: 'instrument', label: 'Calculator' },
  { id: 'fixed-income', label: 'Fixed income' },
  { id: 'engine', label: 'Engine' },
] as const;

/**
 * In-page links scroll without touching the URL fragment, because the fragment holds
 * the user's scenario (#s=...).
 */
export function scrollToId(e: MouseEvent, id: string): void {
  const el = document.getElementById(id);
  if (!el) return;
  e.preventDefault();
  el.scrollIntoView({
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
  });
  el.focus({ preventScroll: true });
}

export function Nav() {
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 200, damping: 40, restDelta: 0.001 });
  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-line bg-bg/75 backdrop-blur-xl">
      <motion.div
        className="absolute top-0 left-0 h-[2px] w-full origin-left bg-accent"
        style={{ scaleX: progress }}
        aria-hidden="true"
      />
      <nav
        aria-label="Primary"
        className="mx-auto flex h-16 max-w-[90rem] items-center justify-between px-5 sm:px-8"
      >
        <a href="#top" onClick={(e) => scrollToId(e, 'top')} className="flex items-center gap-2.5">
          <Logo />
          <span className="text-[1.05rem] font-semibold tracking-tight text-text">
            {BRAND.name.toLowerCase()}
          </span>
        </a>
        <div className="flex items-center gap-1 sm:gap-2">
          <ul className="mr-2 hidden items-center gap-7 md:flex">
            {LINKS.map((l) => (
              <li key={l.id}>
                <a
                  href={`#${l.id}`}
                  onClick={(e) => scrollToId(e, l.id)}
                  className="text-sm text-muted transition-colors hover:text-text"
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
          <ThemeToggle />
          <a
            href="https://github.com/shubhwade/Fulcrum"
            className="ml-1 hidden h-9 items-center gap-2 rounded-full border border-line-2 px-4 text-sm text-text transition-colors hover:border-text sm:inline-flex"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.53-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.56-.29-5.25-1.28-5.25-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.7 5.39-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
            </svg>
            GitHub
          </a>
        </div>
      </nav>
    </header>
  );
}
