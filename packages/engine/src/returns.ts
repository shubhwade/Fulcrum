/** Investment returns: multiple on invested capital and (X)IRR. */

export interface CashFlow {
  /** YYYY-MM-DD */
  date: string;
  /** Negative for money in, positive for money out. */
  amount: number;
}

/** Money multiple: proceeds / invested. */
export function moic(invested: number, proceeds: number): number {
  return invested > 0 ? proceeds / invested : 0;
}

/** Annualised return for a single investment held `years`: (proceeds / invested)^(1/years) - 1. */
export function irrSimple(invested: number, proceeds: number, years: number): number {
  if (invested <= 0 || years <= 0) return 0;
  if (proceeds <= 0) return -1;
  return Math.pow(proceeds / invested, 1 / years) - 1;
}

const DAY = 86_400_000;
const toDays = (d: string): number => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d);
  if (!m) throw new RangeError(`Invalid date "${d}"; expected YYYY-MM-DD.`);
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / DAY;
};

/**
 * XIRR (Excel convention: actual/365 from the first flow). Newton–Raphson with bisection
 * fallback. Returns null when the flows have no sign change.
 */
export function xirr(flows: CashFlow[]): number | null {
  if (flows.length < 2) return null;
  if (!flows.some((f) => f.amount < 0) || !flows.some((f) => f.amount > 0)) return null;
  const t0 = Math.min(...flows.map((f) => toDays(f.date)));
  const ts = flows.map((f) => ({ t: (toDays(f.date) - t0) / 365, a: f.amount }));
  const npv = (r: number): number => ts.reduce((s, x) => s + x.a / Math.pow(1 + r, x.t), 0);
  let lo = -0.9999;
  let hi = 10;
  while (npv(hi) > 0 && hi < 1e6) hi *= 2;
  if (Math.sign(npv(lo)) === Math.sign(npv(hi))) return null;
  let r = 0.1;
  for (let i = 0; i < 200; i++) {
    const v = npv(r);
    if (Math.abs(v) < 1e-9) return r;
    if (Math.sign(v) === Math.sign(npv(lo))) lo = r;
    else hi = r;
    const h = 1e-7;
    const d = (npv(r + h) - npv(r - h)) / (2 * h);
    let next = d !== 0 ? r - v / d : NaN;
    if (!Number.isFinite(next) || next <= lo || next >= hi) next = (lo + hi) / 2;
    if (Math.abs(next - r) < 1e-14) return next;
    r = next;
  }
  return r;
}
