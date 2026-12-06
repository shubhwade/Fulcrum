'use client';

import { Analytics } from '@vercel/analytics/next';
import { useSyncExternalStore } from 'react';

/**
 * Anonymous, cookieless visit counts via Vercel Web Analytics. The URL fragment (#s=...)
 * holds the user's scenario, so it is stripped from every event before it is sent: no
 * inputs ever leave the browser. Not loaded on localhost.
 */
export function SiteAnalytics() {
  const on = useSyncExternalStore(
    () => () => {},
    () => !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(window.location.hostname),
    () => false,
  );
  if (!on) return null;
  return <Analytics beforeSend={(e) => ({ ...e, url: e.url.split('#')[0] ?? e.url })} />;
}
