import { BRAND } from '@fulcrum/brand';
import Link from 'next/link';
import { Disclaimer } from '../Disclaimer';
import { MaskLines } from '../Motion';
import { Logo } from './Logo';

export function Footer() {
  return (
    <footer>
      <div className="frame">
        <div className="paper border-b border-line px-5 py-16 sm:px-8 lg:py-24">
          <p className="display text-[clamp(2.8rem,8vw,7rem)] text-text">
            <MaskLines
              lines={[
                <>
                  Know your <em className="text-accent italic">number.</em>
                </>,
              ]}
            />
          </p>
        </div>
        <div className="grid gap-10 border-b border-line px-5 py-10 sm:px-8 lg:grid-cols-2">
          <Disclaimer />
          <p className="text-sm leading-relaxed text-muted lg:justify-self-end lg:text-right">
            Private by construction: {BRAND.name} runs entirely in your browser. Your scenario lives
            only in the link after the #, which browsers never send to a server. No accounts or
            cookies; only anonymous, cookieless page-view counts, never your inputs.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-6 sm:px-8">
          <span className="flex items-center gap-2.5 text-sm text-muted">
            <Logo size={22} title={BRAND.name} />
            {BRAND.name} · MIT · Tax year 2026
          </span>
          <span className="flex gap-6">
            <Link href="/docs" className="label hover:text-text">
              Docs
            </Link>
            <a href="https://github.com/shubhwade/Fulcrum" className="label hover:text-text">
              GitHub
            </a>
          </span>
        </div>
      </div>
    </footer>
  );
}
