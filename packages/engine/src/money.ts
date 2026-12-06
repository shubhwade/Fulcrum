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
  const n = amounts.length;
  if (n === 0) return [];
  const floors = amounts.map((a) => Math.floor(Math.max(0, a) * 100 + 1e-7));
  let remaining = totalCents - floors.reduce((s, c) => s + c, 0);
  const order = amounts
    .map((a, i) => ({ i, frac: Math.max(0, a) * 100 - (floors[i] ?? 0) }))
    .sort((x, y) => y.frac - x.frac || x.i - y.i);
  const out = floors.slice();
  if (remaining > 0) {
    // Whole rounds first (only reachable through float noise on huge values), then by remainder.
    const each = Math.floor(remaining / n);
    if (each > 0) for (let i = 0; i < n; i++) out[i] = (out[i] ?? 0) + each;
    remaining -= each * n;
    for (let k = 0; k < remaining; k++) {
      const idx = order[k]?.i ?? 0;
      out[idx] = (out[idx] ?? 0) + 1;
    }
  } else if (remaining < 0) {
    // Over-allocation from float noise: take cents back from the smallest remainders first.
    let need = -remaining;
    for (let k = order.length - 1; k >= 0 && need > 0; k--) {
      const idx = order[k]?.i ?? 0;
      const take = Math.min(out[idx] ?? 0, need);
      out[idx] = (out[idx] ?? 0) - take;
      need -= take;
    }
  }
  return out;
}
