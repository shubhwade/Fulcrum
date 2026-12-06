import type { TaxParams } from './types';

/**
 * Documented default tax assumptions: simplified US federal, single filer, top
 * brackets (2025 law). They are illustrative estimates, NOT tax advice.
 *
 * - ordinaryRate 37%: top federal ordinary-income bracket.
 * - ltcgRate 20%: top federal long-term capital-gains bracket.
 * - niitRate 3.8%: Net Investment Income Tax on investment gains at high income.
 * - amtRate 28%: upper AMT bracket.
 * - amtExemption $88,100: 2025 single-filer exemption; the phase-out is NOT modelled.
 * - stateRate 0%: no state tax unless you set one.
 * - payrollRate 2.35%: Medicare 1.45% + additional Medicare 0.9%. Social Security is
 *   assumed already capped by salary, so it is excluded.
 */
export const DEFAULT_TAX_PARAMS: Readonly<TaxParams> = Object.freeze({
  ordinaryRate: 0.37,
  ltcgRate: 0.2,
  niitRate: 0.038,
  amtRate: 0.28,
  amtExemption: 88_100,
  stateRate: 0,
  payrollRate: 0.0235,
});

export const TAX_DISCLAIMER =
  'Tax figures are simplified, parameterised estimates for illustration only. They are not tax, legal or financial advice. Consult a qualified professional.';
