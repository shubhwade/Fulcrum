import {
  DEFAULT_TAX_PROFILE,
  MAX_EXIT_VALUE,
  validateCapTable,
  validateGrant,
  validateTaxProfile,
  type CapTable,
  type ConvertibleNote,
  type DayCount,
  type DebtTranche,
  type FilingStatus,
  type Grant,
  type GrantType,
  type PreferredSeries,
  type Safe,
  type StateId,
  type TaxProfile,
} from '@fulcrum/engine';

/** Most rows of each kind (debt, series, SAFEs, notes) that a link carries. */
export const MAX_ROWS = 12;
/** Longest bond the calculator accepts, in years. */
export const MAX_BOND_YEARS = 100;

export type Tab = 'equity' | 'fixed';

export interface BondInputs {
  /** Clean price per 100 face. */
  price: number;
  face: number;
  couponRate: number;
  /** Whole coupon periods remaining. */
  periods: number;
  freq: 1 | 2 | 4 | 12;
  lastCouponDate: string;
  settlementDate: string;
  dayCount: DayCount;
}

/** Adjustments from the headline price to distributable proceeds. */
export interface DealInputs {
  cash: number;
  transactionFees: number;
  escrowRate: number;
}

/** A priced round raised before the exit. */
export interface RoundInputs {
  enabled: boolean;
  name: string;
  preMoney: number;
  raise: number;
  targetUnissuedPool: number;
}

export interface Scenario {
  v: 2;
  tab: Tab;
  grant: Grant;
  cap: CapTable;
  /** Headline (enterprise) value. */
  exit: number;
  deal: DealInputs;
  round: RoundInputs;
  tax: TaxProfile;
  bond: BondInputs;
}

export const DEFAULT_SCENARIO: Scenario = {
  v: 2,
  tab: 'equity',
  grant: { type: 'ISO', shares: 50_000, strike: 1 },
  cap: {
    debt: [{ name: 'Venture loan', principal: 5_000_000, seniority: 1 }],
    preferred: [
      {
        name: 'Series A',
        invested: 15_000_000,
        shares: 5_000_000,
        prefMultiple: 1,
        participating: false,
        seniorityRank: 1,
      },
    ],
    commonShares: 8_000_000,
    optionPoolShares: 2_000_000,
    optionPoolStrike: 0,
    safes: [],
    notes: [],
  },
  exit: 120_000_000,
  deal: { cash: 0, transactionFees: 0, escrowRate: 0 },
  round: {
    enabled: false,
    name: 'Series B',
    preMoney: 80_000_000,
    raise: 20_000_000,
    targetUnissuedPool: 0.1,
  },
  tax: { ...DEFAULT_TAX_PROFILE },
  bond: {
    price: 96.5,
    face: 100,
    couponRate: 0.05,
    periods: 10,
    freq: 2,
    lastCouponDate: '2026-09-15',
    settlementDate: '2026-12-06',
    dayCount: '30/360',
  },
};

// ---------- URL (hash) encoding ----------
// The scenario lives in the URL *fragment* (#s=...), which browsers never send to a server.

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64: string): string {
  const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4));
  const bin = atob(b64.replace(/-/g, '+').replace(/_/g, '/') + pad);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function encodeScenario(s: Scenario): string {
  return toBase64Url(JSON.stringify(s));
}

type Obj = Record<string, unknown>;
const isObj = (x: unknown): x is Obj => typeof x === 'object' && x !== null && !Array.isArray(x);
const num = (x: unknown, fallback: number): number =>
  typeof x === 'number' && Number.isFinite(x) ? x : fallback;
const str = (x: unknown, fallback: string, max = 80): string =>
  typeof x === 'string' ? x.slice(0, max) : fallback;
const bool = (x: unknown, fallback: boolean): boolean => (typeof x === 'boolean' ? x : fallback);
function oneOf<T extends string | number>(x: unknown, options: readonly T[], fallback: T): T {
  return options.find((o) => o === x) ?? fallback;
}
function list<T>(x: unknown, parse: (v: unknown, i: number) => T | null, fallback: T[]): T[] {
  if (!Array.isArray(x)) return fallback;
  return x
    .slice(0, MAX_ROWS)
    .map(parse)
    .filter((v): v is T => v !== null);
}

const GRANT_TYPES: readonly GrantType[] = ['ISO', 'NSO', 'RSU'];
const DAY_COUNTS: readonly DayCount[] = ['30/360', 'ACT/365', 'ACT/360'];
const STATES: readonly StateId[] = ['none', 'CA', 'NY', 'NYC', 'MA', 'NJ', 'custom'];
const STATUSES: readonly FilingStatus[] = ['single', 'mfj'];

function parseGrant(x: unknown, d: Grant): Grant {
  if (!isObj(x)) return d;
  const g: Grant = {
    type: oneOf(x.type, GRANT_TYPES, d.type),
    shares: num(x.shares, d.shares),
    strike: num(x.strike, d.strike),
  };
  if (isObj(x.heldLongTerm))
    g.heldLongTerm = { fmvAtAcquisition: num(x.heldLongTerm.fmvAtAcquisition, 0) };
  if (typeof x.yearsHeld === 'number') g.yearsHeld = num(x.yearsHeld, 5);
  if (isObj(x.qsbs))
    g.qsbs = {
      eligible: bool(x.qsbs.eligible, false),
      issuedAfterJuly4_2025: bool(x.qsbs.issuedAfterJuly4_2025, false),
    };
  return g;
}

function parseDebt(x: unknown, i: number): DebtTranche | null {
  if (!isObj(x)) return null;
  const d: DebtTranche = {
    name: str(x.name, `Debt ${i + 1}`),
    principal: num(x.principal, 0),
    seniority: num(x.seniority, 1),
  };
  if (typeof x.interestRate === 'number') d.interestRate = num(x.interestRate, 0);
  if (typeof x.accruedInterest === 'number') d.accruedInterest = num(x.accruedInterest, 0);
  return d;
}

function parseSeries(x: unknown, i: number): PreferredSeries | null {
  if (!isObj(x)) return null;
  const p: PreferredSeries = {
    name: str(x.name, `Series ${i + 1}`),
    invested: num(x.invested, 0),
    shares: num(x.shares, 0),
    prefMultiple: num(x.prefMultiple, 1),
    participating: bool(x.participating, false),
    seniorityRank: num(x.seniorityRank, 1),
  };
  if (typeof x.participationCap === 'number') p.participationCap = num(x.participationCap, 0);
  if (isObj(x.cumulativeDividend))
    p.cumulativeDividend = {
      rate: num(x.cumulativeDividend.rate, 0),
      years: num(x.cumulativeDividend.years, 0),
      compounding: bool(x.cumulativeDividend.compounding, false),
    };
  return p;
}

function parseSafe(x: unknown, i: number): Safe | null {
  if (!isObj(x)) return null;
  const s: Safe = { name: str(x.name, `SAFE ${i + 1}`), investment: num(x.investment, 0) };
  if (typeof x.valuationCap === 'number') s.valuationCap = num(x.valuationCap, 1);
  if (typeof x.discount === 'number') s.discount = num(x.discount, 0);
  if (typeof x.seniorityRank === 'number') s.seniorityRank = num(x.seniorityRank, 1);
  return s;
}

function parseNote(x: unknown, i: number): ConvertibleNote | null {
  if (!isObj(x)) return null;
  const n: ConvertibleNote = {
    name: str(x.name, `Note ${i + 1}`),
    principal: num(x.principal, 0),
    interestRate: num(x.interestRate, 0),
    yearsAccrued: num(x.yearsAccrued, 0),
  };
  if (typeof x.valuationCap === 'number') n.valuationCap = num(x.valuationCap, 1);
  if (typeof x.repaymentMultiple === 'number') n.repaymentMultiple = num(x.repaymentMultiple, 1);
  return n;
}

function parseCap(x: unknown, d: CapTable): CapTable {
  if (!isObj(x)) return d;
  return {
    debt: list(x.debt, parseDebt, d.debt),
    preferred: list(x.preferred, parseSeries, d.preferred),
    commonShares: num(x.commonShares, d.commonShares),
    optionPoolShares: num(x.optionPoolShares, d.optionPoolShares),
    optionPoolStrike: num(x.optionPoolStrike, d.optionPoolStrike ?? 0),
    safes: list(x.safes, parseSafe, []),
    notes: list(x.notes, parseNote, []),
  };
}

function parseTax(x: unknown, d: TaxProfile): TaxProfile {
  if (!isObj(x)) return d;
  const t: TaxProfile = {
    filingStatus: oneOf(x.filingStatus, STATUSES, d.filingStatus),
    wages: num(x.wages, d.wages),
    state: oneOf(x.state, STATES, d.state),
  };
  if (isObj(x.customState))
    t.customState = {
      ordinaryRate: num(x.customState.ordinaryRate, 0),
      capitalGainsRate: num(x.customState.capitalGainsRate, 0),
      qsbsConforms: bool(x.customState.qsbsConforms, true),
    };
  return t;
}

function parseDeal(x: unknown, d: DealInputs): DealInputs {
  if (!isObj(x)) return d;
  return {
    cash: Math.max(0, num(x.cash, d.cash)),
    transactionFees: Math.max(0, num(x.transactionFees, d.transactionFees)),
    escrowRate: Math.min(1, Math.max(0, num(x.escrowRate, d.escrowRate))),
  };
}

function parseRound(x: unknown, d: RoundInputs): RoundInputs {
  if (!isObj(x)) return d;
  return {
    enabled: bool(x.enabled, d.enabled),
    name: str(x.name, d.name, 40),
    preMoney: Math.max(1, num(x.preMoney, d.preMoney)),
    raise: Math.max(0, num(x.raise, d.raise)),
    targetUnissuedPool: Math.min(0.5, Math.max(0, num(x.targetUnissuedPool, d.targetUnissuedPool))),
  };
}

function parseBond(x: unknown, d: BondInputs): BondInputs {
  if (!isObj(x)) return d;
  const freq = oneOf(x.freq, [1, 2, 4, 12] as const, d.freq);
  const periods = Math.round(num(x.periods, d.periods));
  return {
    price: num(x.price, d.price),
    face: num(x.face, d.face),
    couponRate: num(x.couponRate, d.couponRate),
    periods: Math.min(MAX_BOND_YEARS * freq, Math.max(1, periods)),
    freq,
    lastCouponDate: str(x.lastCouponDate, d.lastCouponDate, 10),
    settlementDate: str(x.settlementDate, d.settlementDate, 10),
    dayCount: oneOf(x.dayCount, DAY_COUNTS, d.dayCount),
  };
}

export type DecodeResult = { ok: true; scenario: Scenario } | { ok: false; reason: string };

/** Decode and validate a scenario. Anything unknown or invalid is rejected, never trusted. */
export function decodeScenario(encoded: string, base: Scenario = DEFAULT_SCENARIO): DecodeResult {
  let raw: unknown;
  try {
    raw = JSON.parse(fromBase64Url(encoded));
  } catch {
    return { ok: false, reason: 'The link is malformed.' };
  }
  if (!isObj(raw) || raw.v !== 2)
    return { ok: false, reason: 'The link is from an older or unsupported version.' };
  const scenario: Scenario = {
    v: 2,
    tab: oneOf(raw.tab, ['equity', 'fixed'] as const, base.tab),
    grant: parseGrant(raw.grant, base.grant),
    cap: parseCap(raw.cap, base.cap),
    exit: Math.min(MAX_EXIT_VALUE, Math.max(0, num(raw.exit, base.exit))),
    deal: parseDeal(raw.deal, base.deal),
    round: parseRound(raw.round, base.round),
    tax: parseTax(raw.tax, base.tax),
    bond: parseBond(raw.bond, base.bond),
  };
  const issues = [
    ...validateCapTable(scenario.cap),
    ...validateGrant(scenario.grant),
    ...validateTaxProfile(scenario.tax),
  ];
  if (issues.length > 0)
    return { ok: false, reason: `The link contains invalid values (${issues[0]?.path}).` };
  return { ok: true, scenario };
}

export const HASH_KEY = 's';

export function scenarioFromHash(hash: string): DecodeResult | null {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const s = params.get(HASH_KEY);
  return s ? decodeScenario(s) : null;
}

export function hashForScenario(s: Scenario): string {
  return `#${HASH_KEY}=${encodeScenario(s)}`;
}
