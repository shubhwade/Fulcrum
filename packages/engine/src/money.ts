/** Round a money amount to integer cents (half away from zero). */
export function toCents(amount: number): number {
  const scaled = amount * 100;
  // Nudge by a tiny relative epsilon so binary artefacts like 1.005 -> 100.49999 round as humans expect.
  const nudged = scaled + Math.sign(scaled) * Math.abs(scaled) * 1e-12;
  return Math.sign(nudged) * Math.round(Math.abs(nudged));
}

export function fromCents(cents: number): number {
  return cents / 100;
}

/** Round to cents and return dollars. */
export function roundMoney(amount: number): number {
  return fromCents(toCents(amount));
}

/**
 * Round a list of non-negative amounts to integer cents so that the rounded parts sum
 * EXACTLY to the rounded total (largest-remainder / Hamilton method). Deterministic:
 * ties are broken by original index.
 */
export function allocateCents(amounts: readonly number[], totalCents: number): number[] {
  const floors = amounts.map((a) => Math.floor(Math.max(0, a) * 100 + 1e-7));
  let remaining = totalCents - floors.reduce((s, c) => s + c, 0);
  const order = amounts
    .map((a, i) => ({ i, frac: Math.max(0, a) * 100 - (floors[i] ?? 0) }))
    .sort((x, y) => y.frac - x.frac || x.i - y.i);
  const out = floors.slice();
  let k = 0;
  while (remaining > 0 && order.length > 0) {
    const idx = order[k % order.length]?.i ?? 0;
    out[idx] = (out[idx] ?? 0) + 1;
    remaining--;
    k++;
  }
  while (remaining < 0 && order.length > 0) {
    // Over-allocation can only come from float noise; take cents back from smallest remainders.
    const idx = order[order.length - 1 - (k % order.length)]?.i ?? 0;
    if ((out[idx] ?? 0) > 0) {
      out[idx] = (out[idx] ?? 0) - 1;
      remaining++;
    }
    k++;
  }
  return out;
}
