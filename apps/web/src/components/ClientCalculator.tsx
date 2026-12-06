'use client';

import dynamic from 'next/dynamic';

function Skeleton() {
  return (
    <div
      className="mx-auto max-w-6xl px-4 pt-8 sm:px-6"
      aria-busy="true"
      aria-label="Loading calculator"
    >
      <div className="h-8 w-40 animate-pulse rounded-lg bg-surface-2" />
      <div className="mt-8 grid gap-5 lg:grid-cols-[5fr_7fr]">
        <div className="h-96 animate-pulse rounded-2xl bg-surface-2" />
        <div className="h-[32rem] animate-pulse rounded-2xl bg-surface-2" />
      </div>
    </div>
  );
}

/** The calculator reads its scenario from the URL fragment, so it renders on the client only. */
export const ClientCalculator = dynamic(() => import('./Calculator'), {
  ssr: false,
  loading: Skeleton,
});
