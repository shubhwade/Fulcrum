import type { Grant, GrantOutcome, WaterfallResult } from '@fulcrum/engine';
import { CLASS_COLOR, youClass } from './slices';

export interface Stratum {
  id: string;
  name: string;
  amount: number;
  color: string;
  you?: boolean;
  note?: string;
}

/** One payout per layer of the stack, with the user's own slice carved out on top. */
export function strata(w: WaterfallResult, grant: Grant, outcome: GrantOutcome): Stratum[] {
  const cls = youClass(grant);
  const youRaw = Math.max(0, cls === 'options' ? outcome.preTax : outcome.gross);
  const out: Stratum[] = [];
  let you = 0;
  for (const p of w.payouts) {
    if (p.class === 'debt')
      out.push({ id: p.id, name: p.name, amount: p.exact, color: 'var(--d4)' });
    else if (p.class === 'preferred' || p.class === 'safe' || p.class === 'note')
      out.push({
        id: p.id,
        name: p.name,
        amount: p.exact,
        color: CLASS_COLOR[p.class],
        ...(p.decision === 'convert'
          ? { note: 'converted' }
          : p.decision?.startsWith('participate')
            ? { note: 'participating' }
            : {}),
      });
    else {
      let amt = p.exact;
      if (p.class === cls) {
        you = Math.min(youRaw, amt);
        amt -= you;
      }
      out.push({
        id: p.id,
        name: p.class === 'common' ? 'Other common' : 'Other options',
        amount: amt,
        color: p.class === 'common' ? 'var(--d1)' : 'var(--d2)',
      });
    }
  }
  out.push({ id: 'you', name: 'You', amount: you, color: 'var(--accent)', you: true });
  return out;
}
