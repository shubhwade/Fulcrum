'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_SCENARIO, hashForScenario, scenarioFromHash, type Scenario } from './scenario';

function initial(): { scenario: Scenario; notice: string | null } {
  if (typeof window === 'undefined') return { scenario: DEFAULT_SCENARIO, notice: null };
  const r = scenarioFromHash(window.location.hash);
  if (!r) return { scenario: DEFAULT_SCENARIO, notice: null };
  if (r.ok) return { scenario: r.scenario, notice: null };
  return {
    scenario: DEFAULT_SCENARIO,
    notice: `${r.reason} Showing the example scenario instead.`,
  };
}

/**
 * Scenario state mirrored into the URL fragment (#s=...). The fragment is never sent to a
 * server, so a shared link carries the scenario without anything leaving the browser.
 * No cookies, no localStorage.
 */
export function useScenario() {
  const [{ scenario, notice }, setState] = useState(initial);
  const skipNextWrite = useRef(false);
  const current = useRef(scenario);
  useEffect(() => {
    current.current = scenario;
  }, [scenario]);

  const update = useCallback((fn: (s: Scenario) => Scenario) => {
    setState((st) => ({ scenario: fn(st.scenario), notice: null }));
  }, []);

  const reset = useCallback(() => setState({ scenario: DEFAULT_SCENARIO, notice: null }), []);
  const dismissNotice = useCallback(() => setState((st) => ({ ...st, notice: null })), []);

  // Write to the URL (debounced; replaceState so the back button isn't flooded).
  useEffect(() => {
    if (skipNextWrite.current) {
      skipNextWrite.current = false;
      return;
    }
    const t = window.setTimeout(() => {
      const hash = hashForScenario(scenario);
      if (window.location.hash !== hash) window.history.replaceState(null, '', hash);
    }, 180);
    return () => window.clearTimeout(t);
  }, [scenario]);

  // Restore when the user pastes a different link into the same tab.
  useEffect(() => {
    const onHash = (): void => {
      const r = scenarioFromHash(window.location.hash);
      if (r?.ok) {
        skipNextWrite.current = true;
        setState({ scenario: r.scenario, notice: null });
      } else if (r) {
        setState((st) => ({ ...st, notice: `${r.reason} Your scenario is unchanged.` }));
        window.history.replaceState(null, '', hashForScenario(current.current));
      } else {
        // A plain in-page anchor (e.g. the skip link) replaced the fragment: put the scenario back.
        window.history.replaceState(null, '', hashForScenario(current.current));
      }
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  return { scenario, update, reset, notice, dismissNotice };
}
