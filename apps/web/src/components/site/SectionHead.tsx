import type { ReactNode } from 'react';
import { MaskLines, Reveal } from '../Motion';

export function SectionHead({
  n,
  tag,
  title,
  body,
  id,
  aside,
}: {
  n: string;
  tag: string;
  title: ReactNode;
  body?: ReactNode;
  id: string;
  aside?: ReactNode;
}) {
  return (
    <header className="grid gap-8 border-b border-line px-5 py-14 sm:px-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-end lg:py-20">
      <div>
        <p className="label slash">
          {n} · {tag}
        </p>
        <h2 id={id} className="display mt-6 text-[clamp(2.4rem,5vw,4.4rem)] text-text">
          <MaskLines lines={[title]} />
        </h2>
      </div>
      <Reveal className="max-w-md lg:justify-self-end" delay={0.15}>
        {body && <div className="text-[1rem] leading-relaxed text-muted">{body}</div>}
        {aside && <div className="mt-6">{aside}</div>}
      </Reveal>
    </header>
  );
}
