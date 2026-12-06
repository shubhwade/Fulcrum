'use client';

import {
  accruedInterest,
  bondPrice,
  currentYield,
  macaulayDuration,
  modifiedDuration,
  ytm,
  type DayCount,
} from '@fulcrum/engine';
import { useMemo, type ReactNode } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatPct, formatUSDCents } from '@/lib/format';
import type { BondInputs } from '@/lib/scenario';
import { NumberField } from './NumberField';
import { Segmented } from './Segmented';
import { Term } from './Term';

const FREQS = [
  { value: '1', label: 'Annual' },
  { value: '2', label: 'Semi' },
  { value: '4', label: 'Quarterly' },
  { value: '12', label: 'Monthly' },
] as const;
const DAY_COUNTS: readonly DayCount[] = ['30/360', 'ACT/365', 'ACT/360'];

type Result =
  | {
      ok: true;
      y: number;
      cy: number;
      modDur: number;
      macDur: number;
      accrued: number | null;
      accruedError: string | null;
    }
  | { ok: false; error: string };

function Stat({ label, value, hint }: { label: ReactNode; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-4">
      <p className="text-xs font-medium text-muted">{label}</p>
      <p className="tabular mt-1 text-2xl font-semibold tracking-tight text-text">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function FixedIncomePanel({
  bond,
  onChange,
}: {
  bond: BondInputs;
  onChange: (b: BondInputs) => void;
}) {
  const set = (patch: Partial<BondInputs>): void => onChange({ ...bond, ...patch });
  const years = bond.periods / bond.freq;

  const result = useMemo((): Result => {
    try {
      const y = ytm(bond.price, bond.face, bond.couponRate, bond.periods, bond.freq);
      let accrued: number | null = null;
      let accruedError: string | null = null;
      try {
        accrued = accruedInterest({
          face: bond.face,
          couponRate: bond.couponRate,
          lastCouponDate: bond.lastCouponDate,
          settlementDate: bond.settlementDate,
          dayCount: bond.dayCount,
        });
      } catch (e) {
        accruedError = e instanceof Error ? e.message : 'Invalid dates.';
      }
      return {
        ok: true,
        y,
        cy: currentYield(bond.price, bond.face, bond.couponRate),
        modDur: modifiedDuration(y, bond.face, bond.couponRate, bond.periods, bond.freq),
        macDur: macaulayDuration(y, bond.face, bond.couponRate, bond.periods, bond.freq),
        accrued,
        accruedError,
      };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : 'Invalid inputs.' };
    }
  }, [bond]);

  const curve = useMemo(() => {
    if (!result.ok) return [];
    const top = Math.max(0.02, result.y * 2, bond.couponRate * 2);
    return Array.from({ length: 41 }, (_, i) => {
      const yy = (top * i) / 40;
      return {
        y: yy * 100,
        price: bondPrice(yy, bond.face, bond.couponRate, bond.periods, bond.freq),
      };
    });
  }, [result, bond]);

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-6">
      <section className="card space-y-4 p-4 sm:p-5" aria-labelledby="bond-h">
        <h2 id="bond-h" className="text-sm font-semibold text-text">
          Bond or note
        </h2>
        <div className="grid grid-cols-2 gap-3">
          <NumberField
            label="Clean price"
            kind="plain"
            value={bond.price}
            onChange={(price) => set({ price })}
            hint={`per ${bond.face} face`}
          />
          <NumberField
            label="Face value"
            kind="plain"
            value={bond.face}
            onChange={(face) => set({ face: Math.max(face, 1e-9) })}
          />
          <NumberField
            label="Coupon rate"
            kind="percent"
            max={1}
            value={bond.couponRate}
            onChange={(couponRate) => set({ couponRate })}
          />
          <NumberField
            label="Years to maturity"
            kind="plain"
            value={years}
            onChange={(yrs) => set({ periods: Math.max(1, Math.round(yrs * bond.freq)) })}
            hint={`${bond.periods} coupon periods`}
          />
        </div>
        <Segmented
          label="Coupon frequency"
          options={FREQS}
          value={String(bond.freq) as (typeof FREQS)[number]['value']}
          onChange={(v) => {
            const freq = Number(v) as BondInputs['freq'];
            set({ freq, periods: Math.max(1, Math.round(years * freq)) });
          }}
        />
        <fieldset className="rounded-xl border border-border p-3">
          <legend className="px-1 text-xs font-semibold text-text">
            <Term term="accrued interest">Accrued interest</Term>
          </legend>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-muted">Last coupon date</span>
              <input
                type="date"
                className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-text"
                value={bond.lastCouponDate}
                onChange={(e) => set({ lastCouponDate: e.target.value })}
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-muted">Settlement date</span>
              <input
                type="date"
                className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-text"
                value={bond.settlementDate}
                onChange={(e) => set({ settlementDate: e.target.value })}
              />
            </label>
            <label className="col-span-2 block">
              <span className="mb-1.5 block text-xs font-medium text-muted">Day count</span>
              <select
                className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-text"
                value={bond.dayCount}
                onChange={(e) =>
                  set({ dayCount: DAY_COUNTS.find((d) => d === e.target.value) ?? '30/360' })
                }
              >
                <option value="30/360">30/360 (US bond basis)</option>
                <option value="ACT/365">Actual/365</option>
                <option value="ACT/360">Actual/360</option>
              </select>
            </label>
          </div>
        </fieldset>
        <p className="text-xs text-muted">
          Assumes a plain fixed-coupon bond priced on a coupon date, with yields compounded at the
          coupon frequency.
        </p>
      </section>

      <section className="space-y-5" aria-labelledby="bond-results" aria-live="polite">
        <h2 id="bond-results" className="sr-only">
          Bond results
        </h2>
        {result.ok ? (
          <>
            <div className="card relative overflow-hidden p-5 sm:p-7">
              <p className="text-sm font-medium text-muted">
                <Term term="ytm">Yield to maturity</Term>
              </p>
              <p className="tabular mt-1 text-5xl font-semibold tracking-tight text-accent sm:text-6xl">
                {formatPct(result.y, 3)}
              </p>
              <p className="mt-2 text-sm text-muted">
                Buying at {bond.price} and holding to maturity, with coupons reinvested at the same
                rate.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Stat
                label={<Term term="current yield">Current yield</Term>}
                value={formatPct(result.cy, 3)}
              />
              <Stat
                label={<Term term="duration">Modified duration</Term>}
                value={`${result.modDur.toFixed(3)} yrs`}
                hint={`Macaulay ${result.macDur.toFixed(3)} yrs`}
              />
              <Stat
                label="Accrued interest"
                value={result.accrued !== null ? formatUSDCents(result.accrued) : 'n/a'}
                {...(result.accruedError
                  ? { hint: result.accruedError }
                  : { hint: `per ${bond.face} face · ${bond.dayCount}` })}
              />
              <Stat
                label="Dirty price"
                value={result.accrued !== null ? (bond.price + result.accrued).toFixed(4) : 'n/a'}
                hint="clean price + accrued"
              />
            </div>
            <figure className="card p-4 sm:p-5">
              <figcaption className="mb-2 text-sm font-medium text-text">Price vs yield</figcaption>
              <div className="h-56" aria-hidden="true">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={curve}
                    margin={{ top: 8, right: 12, bottom: 0, left: 0 }}
                    accessibilityLayer={false}
                  >
                    <CartesianGrid vertical={false} stroke="var(--border)" strokeOpacity={0.6} />
                    <XAxis
                      dataKey="y"
                      type="number"
                      domain={['dataMin', 'dataMax']}
                      tickFormatter={(v: number) => `${v.toFixed(1)}%`}
                      tick={{ fill: 'var(--muted)', fontSize: 11 }}
                      tickLine={false}
                      axisLine={{ stroke: 'var(--border)' }}
                    />
                    <YAxis
                      tickFormatter={(v: number) => v.toFixed(0)}
                      tick={{ fill: 'var(--muted)', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      width={40}
                      domain={['auto', 'auto']}
                    />
                    <Tooltip
                      cursor={{ stroke: 'var(--muted)' }}
                      content={({ active, payload }) =>
                        active && payload?.[0] ? (
                          <div className="tabular rounded-xl border border-border bg-surface-2 p-2 text-xs text-text shadow-xl">
                            Yield {Number(payload[0].payload.y).toFixed(2)}% → price{' '}
                            {Number(payload[0].payload.price).toFixed(2)}
                          </div>
                        ) : null
                      }
                    />
                    <Line
                      type="monotone"
                      dataKey="price"
                      stroke="var(--options)"
                      strokeWidth={2}
                      dot={false}
                      isAnimationActive={false}
                    />
                    <ReferenceDot
                      x={result.y * 100}
                      y={bond.price}
                      r={5}
                      fill="var(--you)"
                      stroke="var(--surface)"
                      strokeWidth={2}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <p className="mt-2 text-xs text-muted">
                The dot is your bond. The steeper the curve, the more price moves when yields
                change.
              </p>
            </figure>
          </>
        ) : (
          <p role="alert" className="card p-5 text-danger">
            {result.error}
          </p>
        )}
      </section>
    </div>
  );
}
