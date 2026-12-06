import type { Grant } from '@fulcrum/engine';

export const CLASS_COLOR = {
  debt: 'var(--d4)',
  note: 'var(--d4)',
  preferred: 'var(--d3)',
  safe: 'var(--d3)',
  common: 'var(--d1)',
  options: 'var(--d2)',
  you: 'var(--accent)',
} as const;

/** Which bucket of the residual the user's grant is carved out of. */
export function youClass(grant: Grant): 'common' | 'options' {
  return grant.type === 'RSU' || grant.heldLongTerm ? 'common' : 'options';
}
