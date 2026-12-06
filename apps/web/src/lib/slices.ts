import type { GrantOutcome, Grant, WaterfallResult } from '@fulcrum/engine';

export interface Segment {
  id: string;
  label: string;
  amount: number;
  color: string;
  you?: boolean;
}

export const CLASS_COLOR = {
  debt: 'var(--debt)',
  preferred: 'var(--pref)',
  common: 'var(--common)',
  options: 'var(--options)',
  you: 'var(--you)',
} as const;

/** Which bucket of the residual the user's grant is carved out of. */
export function youClass(grant: Grant): 'common' | 'options' {
  return grant.type === 'RSU' || grant.heldLongTerm ? 'common' : 'options';
}

/**
 * Split everything paid to residual holders (common, options, participating or converted
 * preferred) into display segments, carving the user's own slice out of its class.
 */
export function residualSegments(
  w: WaterfallResult,
  grant: Grant,
  outcome: GrantOutcome | null,
): Segment[] {
  const cls = youClass(grant);
  const youRaw = outcome ? Math.max(0, cls === 'options' ? outcome.preTax : outcome.gross) : 0;
  const segs: Segment[] = [];
  let you = 0;
  for (const p of w.payouts) {
    if (p.class === 'common' || p.class === 'options') {
      let amount = p.exact;
      if (p.class === cls) {
        you = Math.min(youRaw, amount);
        amount -= you;
      }
      segs.push({
        id: p.id,
        label: p.class === 'common' ? 'Other common' : 'Other options',
        amount,
        color: CLASS_COLOR[p.class],
      });
    } else if (p.class === 'preferred') {
      const residual = p.decision === 'convert' ? p.exact : (p.participationPaid ?? 0);
      if (residual > 0) {
        segs.push({
          id: p.id,
          label: `${p.name} (${p.decision === 'convert' ? 'converted' : 'participating'})`,
          amount: residual,
          color: CLASS_COLOR.preferred,
        });
      }
    }
  }
  return [{ id: 'you', label: 'You', amount: you, color: CLASS_COLOR.you, you: true }, ...segs];
}
