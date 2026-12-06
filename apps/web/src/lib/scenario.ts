import {
  DEFAULT_TAX_PARAMS,
  validateCapTable,
  validateGrant,
  validateTaxParams,
  type CapTable,
  type DayCount,
  type DebtTranche,
  type Grant,
  type GrantType,
  type PreferredSeries,
  type TaxParams,
} from '@fulcrum/engine';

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

export interface Scenario {
  v: 1;
  tab: Tab;
  grant: Grant;
  cap: CapTable;
  exit: number;
  tax: TaxParams;
  bond: BondInputs;
}

export const DEFAULT_SCENARIO: Scenario = {
  v: 1,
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
  },
  exit: 120_000_000,
  tax: { ...DEFAULT_TAX_PARAMS },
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

const GRANT_TYPES: readonly GrantType[] = ['ISO', 'NSO', 'RSU'];
const DAY_COUNTS: readonly DayCount[] = ['30/360', 'ACT/365', 'ACT/360'];
const MAX_ROWS = 12;

function parseGrant(x: unknown, d: Grant): Grant {
  if (!isObj(x)) return d;
  const g: Grant = {
    type: oneOf(x.type, GRANT_TYPES, d.type),
    shares: num(x.shares, d.shares),
    strike: num(x.strike, d.strike),
  };
  if (isObj(x.heldLongTerm))
    g.heldLongTerm = { fmvAtAcquisition: num(x.heldLongTerm.fmvAtAcquisition, 0) };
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
  return p;
}

function parseCap(x: unknown, d: CapTable): CapTable {
  if (!isObj(x)) return d;
  const cap: CapTable = {
    debt: Array.isArray(x.debt)
      ? x.debt
          .slice(0, MAX_ROWS)
          .map(parseDebt)
          .filter((v): v is DebtTranche => v !== null)
      : d.debt,
    preferred: Array.isArray(x.preferred)
      ? x.preferred
          .slice(0, MAX_ROWS)
          .map(parseSeries)
          .filter((v): v is PreferredSeries => v !== null)
      : d.preferred,
    commonShares: num(x.commonShares, d.commonShares),
    optionPoolShares: num(x.optionPoolShares, d.optionPoolShares),
  };
  cap.optionPoolStrike = num(x.optionPoolStrike, d.optionPoolStrike ?? 0);
  return cap;
}

function parseTax(x: unknown, d: TaxParams): TaxParams {
  if (!isObj(x)) return d;
  return {
    ordinaryRate: num(x.ordinaryRate, d.ordinaryRate),
    ltcgRate: num(x.ltcgRate, d.ltcgRate),
    niitRate: num(x.niitRate, d.niitRate),
    amtRate: num(x.amtRate, d.amtRate),
    amtExemption: num(x.amtExemption, d.amtExemption),
    stateRate: num(x.stateRate, d.stateRate),
    payrollRate: num(x.payrollRate, d.payrollRate),
  };
}

function parseBond(x: unknown, d: BondInputs): BondInputs {
  if (!isObj(x)) return d;
  return {
    price: num(x.price, d.price),
    face: num(x.face, d.face),
    couponRate: num(x.couponRate, d.couponRate),
    periods: num(x.periods, d.periods),
    freq: oneOf(x.freq, [1, 2, 4, 12] as const, d.freq),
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
  if (!isObj(raw) || raw.v !== 1)
    return { ok: false, reason: 'The link is from an unsupported version.' };
  const scenario: Scenario = {
    v: 1,
    tab: oneOf(raw.tab, ['equity', 'fixed'] as const, base.tab),
    grant: parseGrant(raw.grant, base.grant),
    cap: parseCap(raw.cap, base.cap),
    exit: Math.max(0, num(raw.exit, base.exit)),
    tax: parseTax(raw.tax, base.tax),
    bond: parseBond(raw.bond, base.bond),
  };
  const issues = [
    ...validateCapTable(scenario.cap),
    ...validateGrant(scenario.grant),
    ...validateTaxParams(scenario.tax),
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
