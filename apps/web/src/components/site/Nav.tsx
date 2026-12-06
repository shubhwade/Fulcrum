'use client';

import { BRAND } from '@fulcrum/brand';
import { motion, useScroll, useSpring } from 'framer-motion';
import Link from 'next/link';
import type { MouseEvent } from 'react';
import { ThemeToggle } from '../ThemeToggle';
import { Logo } from './Logo';

/**
 * In-page links scroll without touching the URL fragment, because the fragment holds the
 * user's scenario (#s=...).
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

const HOME_LINKS = [
  { id: 'capabilities', label: 'Capabilities' },
  { id: 'instrument', label: 'Calculator' },
  { id: 'methodology', label: 'Methodology' },
  { id: 'fixed-income', label: 'Fixed income' },
] as const;

export function Nav({ home = true }: { home?: boolean }) {
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 200, damping: 40, restDelta: 0.001 });
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur-xl">
      <motion.div
        className="absolute bottom-0 left-0 h-px w-full origin-left bg-accent"
        style={{ scaleX: progress }}
        aria-hidden="true"
      />
      <nav
        aria-label="Primary"
        className="frame flex h-16 items-center justify-between px-5 sm:px-8"
      >
        <Link href="/" className="flex items-center gap-2.5">
          <Logo />
          <span className="text-[1.05rem] font-semibold tracking-tight text-text">
            {BRAND.name.toLowerCase()}
          </span>
        </Link>
        <div className="flex items-center gap-2">
          <ul className="mr-3 hidden items-center gap-7 lg:flex">
            {home &&
              HOME_LINKS.map((l) => (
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
            <li>
              <Link href="/docs" className="text-sm text-muted transition-colors hover:text-text">
                Docs
              </Link>
            </li>
            <li>
              <a
                href="https://github.com/shubhwade/Fulcrum"
                className="text-sm text-muted transition-colors hover:text-text"
              >
                GitHub
              </a>
            </li>
          </ul>
          <ThemeToggle />
          {home ? (
            <a
              href="#instrument"
              onClick={(e) => scrollToId(e, 'instrument')}
              className="btn btn-solid hidden h-9 sm:inline-flex"
            >
              Open calculator
              <span className="btn-icon h-6 w-6" aria-hidden="true">
                →
              </span>
            </a>
          ) : (
            <Link href="/" className="btn btn-solid hidden h-9 sm:inline-flex">
              Open calculator
              <span className="btn-icon h-6 w-6" aria-hidden="true">
                →
              </span>
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
}
