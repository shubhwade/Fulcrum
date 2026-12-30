interface YMD {
  y: number;
  m: number;
  d: number;
}

/** Parse a YYYY-MM-DD calendar date, rejecting impossible ones such as 2026-02-31. */
export function parseDate(s: string): YMD {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!match) throw new RangeError(`Invalid date "${s}"; expected YYYY-MM-DD.`);
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const back = new Date(Date.UTC(y, m - 1, d));
  if (back.getUTCFullYear() !== y || back.getUTCMonth() !== m - 1 || back.getUTCDate() !== d)
    throw new RangeError(`Invalid calendar date "${s}".`);
  return { y, m, d };
}

/** Whole days since 1970-01-01 (UTC, so there are no time zone effects). */
export function dayNumber(s: string): number {
  const { y, m, d } = parseDate(s);
  return Date.UTC(y, m - 1, d) / 86_400_000;
}
