export type { CapTable, DebtTranche, Grant, GrantType, PreferredSeries, TaxParams } from './types';
export type { ConvertibleNote, Safe } from './convertibles';
export { DEFAULT_TAX_PARAMS, TAX_DISCLAIMER } from './defaults';
export { allocateCents, fromCents, roundMoney, toCents } from './money';
export {
  InvalidInputError,
  validateCapTable,
  validateGrant,
  validateTaxParams,
  type ValidationIssue,
} from './validate';
export {
  runWaterfall,
  type HolderClass,
  type HolderPayout,
  type Tier,
  type TierKind,
  type WaterfallResult,
} from './waterfall';
export type { SeriesDecision } from './model';
export {
  computeBreakpoints,
  type Breakpoint,
  type BreakpointEvent,
  type BreakpointKind,
} from './breakpoints';
export { payoutCurve, type CurvePoint } from './curve';
export { grantOutcome, type GrantOutcome, type TaxEvent, type TaxEventKind } from './grant';
export {
  accruedInterest,
  actualDays,
  bondPrice,
  currentYield,
  days30360,
  macaulayDuration,
  modifiedDuration,
  ytm,
  type AccruedInterestInput,
  type DayCount,
} from './fixedIncome';
