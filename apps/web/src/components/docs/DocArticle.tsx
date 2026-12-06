import Link from 'next/link';
import { DOCS, type DocPage } from '@/lib/docs';

export function DocArticle({ doc }: { doc: DocPage }) {
  const i = DOCS.findIndex((d) => d.slug === doc.slug);
  const prev = DOCS[i - 1];
  const next = DOCS[i + 1];
  return (
    <article className="px-5 py-12 sm:px-8 lg:px-14 lg:py-16">
      <p className="label slash">{doc.group}</p>
      <h1 className="display mt-5 text-[clamp(2.6rem,5vw,4.2rem)] text-text">{doc.title}</h1>
      <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">{doc.summary}</p>
      <div className="prose-doc mt-10 max-w-3xl border-t border-line pt-4">{doc.body()}</div>
      <nav
        aria-label="Pagination"
        className="mt-16 grid max-w-3xl grid-cols-2 border-t border-line"
      >
        {prev ? (
          <Link
            href={`/docs/${prev.slug}`}
            className="border-r border-line py-6 pr-6 hover:text-accent"
          >
            <span className="label block">← Previous</span>
            <span className="headline mt-2 block text-xl">{prev.title}</span>
          </Link>
        ) : (
          <span className="border-r border-line" />
        )}
        {next ? (
          <Link href={`/docs/${next.slug}`} className="py-6 pl-6 text-right hover:text-accent">
            <span className="label block">Next →</span>
            <span className="headline mt-2 block text-xl">{next.title}</span>
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </article>
  );
}
