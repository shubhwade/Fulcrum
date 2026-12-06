import { BRAND } from '@fulcrum/brand';
import { Disclaimer } from '../Disclaimer';
import { Logo } from './Logo';

export function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto max-w-[90rem] px-5 py-20 sm:px-8">
        <p className="display text-[clamp(3rem,10vw,9rem)] text-text">
          Know your <span className="text-accent">number.</span>
        </p>
        <div className="mt-16 grid gap-10 lg:grid-cols-[minmax(0,6fr)_minmax(0,6fr)]">
          <Disclaimer />
          <p className="text-sm leading-relaxed text-muted lg:justify-self-end lg:text-right">
            Private by construction: {BRAND.name} runs entirely in your browser. Your scenario lives
            only in the link after the #, which browsers never send to a server. No accounts,
            cookies or tracking.
          </p>
        </div>
        <div className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-8">
          <span className="flex items-center gap-2.5 text-sm text-muted">
            <Logo size={22} />
            {BRAND.name} · MIT
          </span>
          <a
            href="https://github.com/shubhwade/Fulcrum"
            className="mono text-xs text-muted hover:text-text"
          >
            github.com/shubhwade/Fulcrum
          </a>
        </div>
      </div>
    </footer>
  );
}
