import type { TaxProfile } from './tax';
import type { CapTable, Grant } from './types';

export interface ValidationIssue {
  path: string;
  message: string;
}

const isNonNegFinite = (n: number): boolean => Number.isFinite(n) && n >= 0;

export function validateCapTable(cap: CapTable): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  cap.debt.forEach((d, i) => {
    if (!isNonNegFinite(d.principal))
      issues.push({
        path: `debt[${i}].principal`,
        message: 'Principal must be a non-negative number.',
      });
    if (d.accruedInterest !== undefined && !isNonNegFinite(d.accruedInterest))
      issues.push({
        path: `debt[${i}].accruedInterest`,
        message: 'Accrued interest must be a non-negative number.',
      });
    if (!Number.isInteger(d.seniority) || d.seniority < 1)
      issues.push({
        path: `debt[${i}].seniority`,
        message: 'Seniority must be an integer of 1 or more (1 = most senior).',
      });
  });
  cap.preferred.forEach((p, i) => {
    if (!isNonNegFinite(p.invested))
      issues.push({
        path: `preferred[${i}].invested`,
        message: 'Invested must be a non-negative number.',
      });
    if (!isNonNegFinite(p.shares))
      issues.push({
        path: `preferred[${i}].shares`,
        message: 'Shares must be a non-negative number.',
      });
    if (!isNonNegFinite(p.prefMultiple))
      issues.push({
        path: `preferred[${i}].prefMultiple`,
        message: 'Preference multiple must be a non-negative number.',
      });
    if (p.participationCap !== undefined && !isNonNegFinite(p.participationCap))
      issues.push({
        path: `preferred[${i}].participationCap`,
        message: 'Participation cap must be a non-negative number.',
      });
    if (!Number.isInteger(p.seniorityRank) || p.seniorityRank < 1)
      issues.push({
        path: `preferred[${i}].seniorityRank`,
        message: 'Seniority rank must be an integer of 1 or more (1 = most senior).',
      });
  });
  cap.preferred.forEach((p, i) => {
    const d = p.cumulativeDividend;
    if (d && (!isNonNegFinite(d.rate) || !isNonNegFinite(d.years)))
      issues.push({
        path: `preferred[${i}].cumulativeDividend`,
        message: 'Dividend rate and years must be non-negative numbers.',
      });
  });
  (cap.safes ?? []).forEach((x, i) => {
    if (!isNonNegFinite(x.investment))
      issues.push({
        path: `safes[${i}].investment`,
        message: 'Investment must be a non-negative number.',
      });
    if (x.valuationCap !== undefined && !(Number.isFinite(x.valuationCap) && x.valuationCap > 0))
      issues.push({
        path: `safes[${i}].valuationCap`,
        message: 'Valuation cap must be a positive number.',
      });
    if (
      x.seniorityRank !== undefined &&
      (!Number.isInteger(x.seniorityRank) || x.seniorityRank < 1)
    )
      issues.push({
        path: `safes[${i}].seniorityRank`,
        message: 'Seniority rank must be an integer of 1 or more.',
      });
  });
  const f = (cap.safes ?? []).reduce(
    (s, x) => s + (x.valuationCap ? x.investment / x.valuationCap : 0),
    0,
  );
  if (f >= 1)
    issues.push({
      path: 'safes',
      message: 'SAFE purchase amounts must total less than their post-money caps.',
    });
  (cap.notes ?? []).forEach((n, i) => {
    for (const k of ['principal', 'interestRate', 'yearsAccrued'] as const)
      if (!isNonNegFinite(n[k]))
        issues.push({ path: `notes[${i}].${k}`, message: 'Must be a non-negative number.' });
    if (n.valuationCap !== undefined && !(Number.isFinite(n.valuationCap) && n.valuationCap > 0))
      issues.push({
        path: `notes[${i}].valuationCap`,
        message: 'Valuation cap must be a positive number.',
      });
    if (n.repaymentMultiple !== undefined && !isNonNegFinite(n.repaymentMultiple))
      issues.push({
        path: `notes[${i}].repaymentMultiple`,
        message: 'Repayment multiple must be a non-negative number.',
      });
  });
  if (!isNonNegFinite(cap.commonShares))
    issues.push({ path: 'commonShares', message: 'Common shares must be a non-negative number.' });
  if (!isNonNegFinite(cap.optionPoolShares))
    issues.push({
      path: 'optionPoolShares',
      message: 'Option pool must be a non-negative number.',
    });
  if (cap.optionPoolStrike !== undefined && !isNonNegFinite(cap.optionPoolStrike))
    issues.push({
      path: 'optionPoolStrike',
      message: 'Option pool strike must be a non-negative number.',
    });
  return issues;
}

export function validateGrant(grant: Grant): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (!isNonNegFinite(grant.shares))
    issues.push({ path: 'grant.shares', message: 'Shares must be a non-negative number.' });
  if (!isNonNegFinite(grant.strike))
    issues.push({ path: 'grant.strike', message: 'Strike must be a non-negative number.' });
  if (grant.yearsHeld !== undefined && !isNonNegFinite(grant.yearsHeld))
    issues.push({ path: 'grant.yearsHeld', message: 'Years held must be a non-negative number.' });
  if (grant.heldLongTerm && !isNonNegFinite(grant.heldLongTerm.fmvAtAcquisition))
    issues.push({
      path: 'grant.heldLongTerm.fmvAtAcquisition',
      message: 'FMV at acquisition must be a non-negative number.',
    });
  return issues;
}

export function validateTaxProfile(p: TaxProfile): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (p.filingStatus !== 'single' && p.filingStatus !== 'mfj')
    issues.push({ path: 'tax.filingStatus', message: 'Filing status must be single or mfj.' });
  if (!isNonNegFinite(p.wages))
    issues.push({ path: 'tax.wages', message: 'Other income must be a non-negative number.' });
  if (p.state === 'custom') {
    const c = p.customState;
    for (const k of ['ordinaryRate', 'capitalGainsRate'] as const) {
      const v = c?.[k] ?? 0;
      if (!Number.isFinite(v) || v < 0 || v > 1)
        issues.push({ path: `tax.customState.${k}`, message: 'Rate must be between 0 and 1.' });
    }
  }
  return issues;
}

export class InvalidInputError extends RangeError {
  readonly issues: ValidationIssue[];
  constructor(issues: ValidationIssue[]) {
    super(`Invalid input: ${issues.map((i) => `${i.path}: ${i.message}`).join('; ')}`);
    this.name = 'InvalidInputError';
    this.issues = issues;
  }
}

export function assertValid(issues: ValidationIssue[]): void {
  if (issues.length > 0) throw new InvalidInputError(issues);
}
