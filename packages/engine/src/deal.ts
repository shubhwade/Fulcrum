/**
 * From a headline price to what the capital stack actually shares.
 *
 * In an M&A exit the headline (enterprise) value is adjusted before the waterfall:
 * balance-sheet cash is added, transaction expenses (bankers, lawyers) are deducted, and a
 * portion is often held back in escrow for indemnity claims and paid later (or not at all).
 * Debt is NOT netted here: it is paid inside the waterfall by seniority.
 */
import type { WaterfallResult } from './waterfall';

export interface ExitTerms {
  /** Headline / enterprise value agreed in the deal. */
  headline: number;
  /** Cash on the balance sheet at close, added to proceeds. */
  cash?: number;
  /** Transaction expenses paid out of proceeds. */
  transactionFees?: number;
  /** Share of equity proceeds held back in escrow (e.g. 0.1 for 10%). */
  escrowRate?: number;
}

export function distributableProceeds(t: ExitTerms): number {
  return Math.max(0, t.headline + (t.cash ?? 0) - (t.transactionFees ?? 0));
}

export interface EscrowSplit {
  id: string;
  total: number;
  atClose: number;
  inEscrow: number;
}

/**
 * Split each holder's payout into the amount paid at close and the amount held in escrow.
 * Escrow comes out of equity proceeds pro rata; lenders are repaid in full at close.
 */
export function escrowSplit(w: WaterfallResult, escrowRate: number): EscrowSplit[] {
  const r = Math.min(1, Math.max(0, escrowRate));
  return w.payouts.map((p) => {
    const held = p.class === 'debt' ? 0 : p.exact * r;
    return { id: p.id, total: p.exact, atClose: p.exact - held, inEscrow: held };
  });
}
