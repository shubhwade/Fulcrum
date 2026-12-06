import type { CapTable, Grant, TaxParams } from './types';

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
  if (grant.heldLongTerm && !isNonNegFinite(grant.heldLongTerm.fmvAtAcquisition))
    issues.push({
      path: 'grant.heldLongTerm.fmvAtAcquisition',
      message: 'FMV at acquisition must be a non-negative number.',
    });
  return issues;
}

export function validateTaxParams(tax: TaxParams): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  for (const key of [
    'ordinaryRate',
    'ltcgRate',
    'niitRate',
    'amtRate',
    'stateRate',
    'payrollRate',
  ] as const) {
    const v = tax[key];
    if (!Number.isFinite(v) || v < 0 || v > 1)
      issues.push({ path: `tax.${key}`, message: 'Rate must be between 0 and 1.' });
  }
  if (!isNonNegFinite(tax.amtExemption))
    issues.push({
      path: 'tax.amtExemption',
      message: 'AMT exemption must be a non-negative number.',
    });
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
