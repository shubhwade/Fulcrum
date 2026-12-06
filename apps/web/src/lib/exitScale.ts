/** Round up to a "nice" number: 1, 2, 2.5, 5 x 10^k. */
export function niceCeil(n: number): number {
  if (n <= 0) return 1;
  const exp = Math.floor(Math.log10(n));
  const base = 10 ** exp;
  for (const m of [1, 2, 2.5, 5, 10]) if (m * base >= n) return m * base;
  return 10 * base;
}

export const SLIDER_STEPS = 1000;

/** Slider position (0..SLIDER_STEPS) -> exit. Quadratic: finer control at low values. */
export function posToExit(pos: number, max: number): number {
  const f = pos / SLIDER_STEPS;
  return snap(max * f * f);
}

export function exitToPos(exit: number, max: number): number {
  return Math.round(Math.sqrt(Math.min(1, Math.max(0, exit / max))) * SLIDER_STEPS);
}

/** Snap to 3 significant figures so slider values read cleanly. */
function snap(v: number): number {
  if (v <= 0) return 0;
  const p = 10 ** (Math.floor(Math.log10(v)) - 2);
  return Math.round(v / p) * p;
}
