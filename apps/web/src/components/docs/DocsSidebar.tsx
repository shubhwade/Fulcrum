'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { DOC_GROUPS, DOCS } from '@/lib/docs';

export function DocsSidebar() {
  const path = usePathname();
  return (
    <nav
      aria-label="Documentation"
      className="lg:sticky lg:top-16 lg:max-h-[calc(100svh-4rem)] lg:overflow-y-auto"
    >
      {DOC_GROUPS.map((g) => (
        <div key={g} className="border-b border-line px-5 py-6 sm:px-8 lg:px-6">
          <p className="label slash mb-3">{g}</p>
          <ul className="space-y-0.5">
            {DOCS.filter((d) => d.group === g).map((d) => {
              const href = `/docs/${d.slug}`;
              const on = path === href || (path === '/docs' && d.slug === 'overview');
              return (
                <li key={d.slug}>
                  <Link
                    href={href}
                    aria-current={on ? 'page' : undefined}
                    className={`block border-l py-1.5 pl-3 text-sm transition-colors ${on ? 'border-accent text-text' : 'border-transparent text-muted hover:text-text'}`}
                  >
                    {d.title}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
