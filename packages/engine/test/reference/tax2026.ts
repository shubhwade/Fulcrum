/**
 * An independent reference for the 2026 federal model, used only by the tests.
 *
 * It shares no code or constants with `src/tax.ts`. It is written from the statute and the
 * forms (IRC §1(h)(1) and §55, Form 6251 Part III, Form 8960), with the dollar amounts typed
 * in again from Rev. Proc. 2025-32, and it computes tax by adding up slices of income at
 * their marginal rate instead of using worksheet formulas.
 */
export interface ReferenceInput {
  status: 'single' | 'mfj';
  /** Wages and other ordinary income, including any net short-term gain. */
  ordinary: number;
  /** Includible §1202 gain (28% group). */
  gain28: number;
  /** Net long-term gain in the 0/15/20% group. */
  longTerm: number;
  /** AMT-only adjustment, such as an ISO bargain element. */
  amtAdjustment: number;
}

const AMOUNTS = {
  single: {
    deduction: 16_100,
    // [start of the slice, marginal rate]
    schedule: [
      [0, 0.1],
      [12_400, 0.12],
      [50_400, 0.22],
      [105_700, 0.24],
      [201_775, 0.32],
      [256_225, 0.35],
      [640_600, 0.37],
    ],
    below25: 201_775,
    zeroTop: 49_450,
    fifteenTop: 545_500,
    exemption: 90_100,
    phaseout: 500_000,
  },
  mfj: {
    deduction: 32_200,
    schedule: [
      [0, 0.1],
      [24_800, 0.12],
      [100_800, 0.22],
      [211_400, 0.24],
      [403_550, 0.32],
      [512_450, 0.35],
      [768_700, 0.37],
    ],
    below25: 403_550,
    zeroTop: 98_900,
    fifteenTop: 613_700,
    exemption: 140_200,
    phaseout: 1_000_000,
  },
} as const;

/** Tax on the first `amount` dollars of a [start, marginal rate] schedule. */
function slices(amount: number, schedule: readonly (readonly [number, number])[]): number {
  return schedule.reduce((tax, [start, rate], i) => {
    const previous = i === 0 ? 0 : (schedule[i - 1]?.[1] ?? 0);
    return tax + Math.max(0, amount - start) * (rate - previous);
  }, 0);
}

export function referenceFederal(x: ReferenceInput): { regular: number; amt: number } {
  const a = AMOUNTS[x.status];
  const taxable = Math.max(0, x.ordinary + x.gain28 + x.longTerm - a.deduction);

  // IRC §1(h)(1). "Adjusted net capital gain" is the 0/15/20% group.
  const adjusted = Math.min(x.longTerm, taxable);
  const netCapitalGain = Math.min(x.longTerm + x.gain28, taxable);
  const lessAdjusted = taxable - adjusted;
  const amountA = Math.max(taxable - netCapitalGain, Math.min(a.below25, lessAdjusted));
  const amountB = Math.min(adjusted, Math.max(0, a.zeroTop - lessAdjusted));
  const amountC = Math.min(adjusted - amountB, Math.max(0, a.fifteenTop - amountA - amountB));
  const amountD = adjusted - amountB - amountC;
  const amountF = taxable - amountA - amountB - amountC - amountD;
  const preferential = 0.15 * amountC + 0.2 * amountD;
  const regular = slices(amountA, a.schedule) + preferential + 0.28 * amountF;

  // Form 6251. No standard deduction; exemption lost at 50 cents per dollar.
  const amti = x.ordinary + x.gain28 + x.longTerm + x.amtAdjustment;
  const exemption = Math.max(0, a.exemption - Math.max(0, amti - a.phaseout) / 2);
  const line6 = Math.max(0, amti - exemption);
  const amtSchedule = [
    [0, 0.26],
    [244_500, 0.28],
  ] as const;
  const line16 = Math.min(line6, x.longTerm);
  const zero = Math.min(line16, Math.max(0, a.zeroTop - lessAdjusted)); // lines 19 to 23
  const room15 = Math.max(0, a.fifteenTop - Math.max(0, a.zeroTop - lessAdjusted) - amountA); // 25 to 29
  const fifteen = Math.min(line16 - zero, room15);
  const line38 =
    slices(line6 - line16, amtSchedule) + 0.15 * fifteen + 0.2 * (line16 - zero - fifteen);
  const tentative = Math.min(line38, slices(line6, amtSchedule));
  return { regular, amt: Math.max(0, tentative - regular) };
}

/** Net investment income tax on an event's gains (Form 8960, gains only). */
export function referenceNiit(
  status: 'single' | 'mfj',
  gains: number,
  otherIncome: number,
): number {
  const over = otherIncome + gains - (status === 'single' ? 200_000 : 250_000);
  return over <= 0 ? 0 : 0.038 * Math.min(gains, over);
}
