const usd0 = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});
const usd2 = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const int = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

/** $1,234,567 (no cents). */
export const formatUSD = (n: number): string => usd0.format(Math.round(n));
/** $1,234,567.89 */
export const formatUSDCents = (n: number): string => usd2.format(n);
export const formatInt = (n: number): string => int.format(n);
/** Drop insignificant trailing zeros after a decimal point: "12.50" -> "12.5", "120" stays. */
const trimZeros = (text: string): string =>
  text.includes('.') ? text.replace(/\.?0+$/, '') : text;

export const formatPct = (rate: number, digits = 1): string =>
  `${trimZeros((rate * 100).toFixed(digits))}%`;

/** Compact money: $950K, $12.5M, $1.2B. */
export function formatCompactUSD(n: number): string {
  const a = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  const fmt = (v: number, suffix: string): string => {
    const digits = v >= 100 ? 0 : v >= 10 ? 1 : 2;
    return `${sign}$${trimZeros(v.toFixed(digits))}${suffix}`;
  };
  if (a >= 1e12) return fmt(a / 1e12, 'T');
  if (a >= 1e9) return fmt(a / 1e9, 'B');
  if (a >= 1e6) return fmt(a / 1e6, 'M');
  if (a >= 1e3) return fmt(a / 1e3, 'K');
  return `${sign}$${a.toFixed(0)}`;
}

/** Price per share: $0.0123 / $4.00 */
export function formatPrice(n: number): string {
  return n !== 0 && Math.abs(n) < 0.1 ? `$${n.toPrecision(3)}` : formatUSDCents(n);
}

/**
 * Parse human-entered numbers: "1,500,000", "$1.5m", "20k", "2.5B", "  42 ".
 * Returns null when the text is not a number.
 */
export function parseHumanNumber(text: string): number | null {
  const t = text
    .trim()
    .toLowerCase()
    .replace(/[$,\s_]/g, '');
  if (t === '') return null;
  const m = /^(-?\d*\.?\d+)(k|m|mm|b|bn|t)?$/.exec(t);
  if (!m) return null;
  const base = Number(m[1]);
  if (!Number.isFinite(base)) return null;
  const mult: Record<string, number> = { k: 1e3, m: 1e6, mm: 1e6, b: 1e9, bn: 1e9, t: 1e12 };
  return base * (m[2] ? (mult[m[2]] ?? 1) : 1);
}
