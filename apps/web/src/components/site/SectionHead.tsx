import type { ReactNode } from 'react';

export function SectionHead({
  n,
  tag,
  title,
  body,
  id,
}: {
  n: string;
  tag: string;
  title: ReactNode;
  body?: ReactNode;
  id: string;
}) {
  return (
    <header className="mb-14 grid gap-8 lg:mb-20 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-end">
      <div>
        <p className="label flex items-center gap-4">
          <span className="tabular">{n}</span>
          <span className="h-px w-16 bg-line-2" aria-hidden="true" />
          <span>{tag}</span>
        </p>
        <h2 id={id} className="headline mt-7 text-[clamp(2.8rem,6.5vw,6rem)] text-text">
          {title}
        </h2>
      </div>
      {body && (
        <div className="max-w-md text-[1.05rem] leading-relaxed text-muted lg:justify-self-end">
          {body}
        </div>
      )}
    </header>
  );
}
