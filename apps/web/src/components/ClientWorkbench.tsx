'use client';

import dynamic from 'next/dynamic';

function Skeleton() {
  return (
    <div
      className="mx-auto max-w-[90rem] px-5 py-28 sm:px-8"
      aria-busy="true"
      aria-label="Loading calculator"
    >
      <div className="h-24 w-2/3 animate-pulse rounded-2xl bg-panel" />
      <div className="mt-16 h-[36rem] animate-pulse rounded-2xl bg-panel" />
    </div>
  );
}

/** Reads the scenario from the URL fragment, so it renders on the client only. */
export const ClientWorkbench = dynamic(() => import('./Workbench'), {
  ssr: false,
  loading: Skeleton,
});
