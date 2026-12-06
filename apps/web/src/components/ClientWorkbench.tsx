'use client';

import dynamic from 'next/dynamic';

function Skeleton() {
  return (
    <div className="px-5 py-28 sm:px-8" aria-busy="true" aria-label="Loading calculator">
      <div className="frame h-24 animate-pulse bg-panel" />
      <div className="frame mt-16 h-[36rem] animate-pulse bg-panel" />
    </div>
  );
}

/** Reads the scenario from the URL fragment, so it renders on the client only. */
export const ClientWorkbench = dynamic(() => import('./Workbench'), {
  ssr: false,
  loading: Skeleton,
});
