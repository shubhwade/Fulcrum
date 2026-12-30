/**
 * Fixed-income helpers for plain-vanilla fixed-coupon bonds/notes.
 *
 * Conventions:
 * - Yields are nominal annual rates compounded `freq` times a year (bond-equivalent
 *   yield when freq = 2), as decimals.
 * - Prices and face are in the same unit (e.g. price 98.5 per face 100, or 985 per 1000).
 * - `periods` is the number of whole coupon periods remaining; the price is assumed to be
 *   on a coupon date (no fractional first period).
 */

import { dayNumber, parseDate } from './dates';

export type DayCount = '30/360' | 'ACT/365' | 'ACT/360';

function assertPositive(name: string, v: number): void {
  if (!Number.isFinite(v) || v <= 0) throw new RangeError(`${name} must be a positive number.`);
}

function assertBond(
  yieldRate: number,
  face: number,
  couponRate: number,
  periods: number,
  freq: number,
): void {
  assertPositive('face', face);
  assertPositive('freq', freq);
  if (!Number.isInteger(periods) || periods < 1)
    throw new RangeError('periods must be a positive integer.');
  if (!Number.isFinite(couponRate) || couponRate < 0)
    throw new RangeError('couponRate must be non-negative.');
  if (!Number.isFinite(yieldRate) || yieldRate <= -freq)
    throw new RangeError('yield must be a number above -100% per coupon period.');
}

function priceAt(y: number, face: number, couponRate: number, periods: number, freq: number) {
  const c = (face * couponRate) / freq;
  const r = y / freq;
  if (r === 0) return c * periods + face;
  // 1 - (1 + r)^-periods, computed without cancellation when r is close to zero.
  const annuity = -Math.expm1(-periods * Math.log1p(r));
  return (c * annuity) / r + face * (1 - annuity);
}

/** Price of a bond from its yield. */
export function bondPrice(
  ytmRate: number,
  face: number,
  couponRate: number,
  periods: number,
  freq: number,
): number {
  assertBond(ytmRate, face, couponRate, periods, freq);
  return priceAt(ytmRate, face, couponRate, periods, freq);
}

/**
 * Yield to maturity, solved numerically (Newton-Raphson with a bracketing bisection
 * fallback). Returns the nominal annual yield as a decimal. Accurate to ~1e-12.
 */
export function ytm(
  price: number,
  face: number,
  couponRate: number,
  periods: number,
  freq = 2,
): number {
  assertPositive('price', price);
  assertBond(0, face, couponRate, periods, freq);

  const f = (y: number): number => priceAt(y, face, couponRate, periods, freq) - price;
  // Price is strictly decreasing in yield. Bracket: per-period rate in (-0.99, large].
  let lo = -0.99 * freq;
  let hi = 1;
  while (f(hi) > 0 && hi < 1e6) hi *= 2;
  if (f(lo) < 0 || f(hi) > 0) throw new RangeError('No yield reproduces this price.');

  let y = couponRate > 0 ? couponRate : 0.05;
  for (let i = 0; i < 100; i++) {
    const fy = f(y);
    if (Math.abs(fy) < 1e-12 * Math.max(1, price)) return y;
    if (fy > 0) lo = y;
    else hi = y;
    const h = 1e-7;
    const deriv = (f(y + h) - f(y - h)) / (2 * h);
    let next = deriv !== 0 ? y - fy / deriv : NaN;
    if (!Number.isFinite(next) || next <= lo || next >= hi) next = (lo + hi) / 2;
    if (Math.abs(next - y) < 1e-15) return next;
    y = next;
  }
  return y;
}

/** Annual coupon / clean price. */
export function currentYield(price: number, face: number, couponRate: number): number {
  assertPositive('price', price);
  return (face * couponRate) / price;
}

/** Macaulay duration in years. */
export function macaulayDuration(
  ytmRate: number,
  face: number,
  couponRate: number,
  periods: number,
  freq = 2,
): number {
  assertBond(ytmRate, face, couponRate, periods, freq);
  const c = (face * couponRate) / freq;
  const r = ytmRate / freq;
  let pv = 0;
  let weighted = 0;
  for (let k = 1; k <= periods; k++) {
    const cf = k === periods ? c + face : c;
    const d = cf / Math.pow(1 + r, k);
    pv += d;
    weighted += (k / freq) * d;
  }
  return weighted / pv;
}

/** Modified duration in years: Macaulay / (1 + y/freq). */
export function modifiedDuration(
  ytmRate: number,
  face: number,
  couponRate: number,
  periods: number,
  freq = 2,
): number {
  return macaulayDuration(ytmRate, face, couponRate, periods, freq) / (1 + ytmRate / freq);
}

/** Convexity in years² (per-period convexity / freq²), on the yield's compounding basis. */
export function convexity(
  ytmRate: number,
  face: number,
  couponRate: number,
  periods: number,
  freq = 2,
): number {
  assertBond(ytmRate, face, couponRate, periods, freq);
  const c = (face * couponRate) / freq;
  const r = ytmRate / freq;
  let pv = 0;
  let acc = 0;
  for (let k = 1; k <= periods; k++) {
    const cf = k === periods ? c + face : c;
    const d = cf / Math.pow(1 + r, k);
    pv += d;
    acc += k * (k + 1) * d;
  }
  return acc / (pv * Math.pow(1 + r, 2) * freq * freq);
}

/** Price change for a one-basis-point fall in yield (dollar value of an 01), per `face`. */
export function dv01(
  ytmRate: number,
  face: number,
  couponRate: number,
  periods: number,
  freq = 2,
): number {
  return (
    bondPrice(ytmRate - 0.00005, face, couponRate, periods, freq) -
    bondPrice(ytmRate + 0.00005, face, couponRate, periods, freq)
  );
}

/** Actual days between two YYYY-MM-DD dates (UTC, no time zone effects). */
export function actualDays(start: string, end: string): number {
  return dayNumber(end) - dayNumber(start);
}

/** 30/360 US (bond basis) day count: D1=31 -> 30; D2=31 -> 30 when D1 >= 30. */
export function days30360(start: string, end: string): number {
  const a = parseDate(start);
  const b = parseDate(end);
  const d1 = a.d === 31 ? 30 : a.d;
  const d2 = b.d === 31 && d1 >= 30 ? 30 : b.d;
  return 360 * (b.y - a.y) + 30 * (b.m - a.m) + (d2 - d1);
}

export interface AccruedInterestInput {
  face: number;
  couponRate: number;
  /** Last coupon date (YYYY-MM-DD). */
  lastCouponDate: string;
  /** Settlement date (YYYY-MM-DD). */
  settlementDate: string;
  dayCount: DayCount;
}

/** Interest accrued from the last coupon date to settlement under the chosen day count. */
export function accruedInterest(input: AccruedInterestInput): number {
  const { face, couponRate, lastCouponDate, settlementDate, dayCount } = input;
  const annual = face * couponRate;
  let yearFraction: number;
  switch (dayCount) {
    case '30/360':
      yearFraction = days30360(lastCouponDate, settlementDate) / 360;
      break;
    case 'ACT/365':
      yearFraction = actualDays(lastCouponDate, settlementDate) / 365;
      break;
    case 'ACT/360':
      yearFraction = actualDays(lastCouponDate, settlementDate) / 360;
      break;
  }
  if (yearFraction < 0) throw new RangeError('settlementDate must be on or after lastCouponDate.');
  return annual * yearFraction;
}
