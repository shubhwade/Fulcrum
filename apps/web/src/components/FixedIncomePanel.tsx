'use client';

import {
  accruedInterest,
  bondPrice,
  convexity,
  dv01,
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
import { formatPct } from '@/lib/format';
import { MAX_BOND_YEARS, type BondInputs } from '@/lib/scenario';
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
      cvx: number;
      dv: number;
      accrued: number | null;
      accruedError: string | null;
    }
  | { ok: false; error: string };

function Stat({ label, value, hint }: { label: ReactNode; value: string; hint?: string }) {
  return (
    <div className="border-t border-line pt-4">
      <p className="label">{label}</p>
      <p className="figure tabular mt-3 text-3xl text-text sm:text-4xl">{value}</p>
      {hint && <p className="mono mt-2 text-xs text-muted">{hint}</p>}
    </div>
  );
}

const fieldCls =
  'w-full border-b border-line-2 bg-transparent pb-2 text-lg font-medium tracking-tight text-text outline-none focus:border-accent';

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
        cvx: convexity(y, bond.face, bond.couponRate, bond.periods, bond.freq),
        dv: dv01(y, bond.face, bond.couponRate, bond.periods, bond.freq),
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
    <div className="grid gap-14 grid-cols-1 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-20">
      <div className="space-y-7">
        <div className="grid grid-cols-2 gap-x-6 gap-y-7">
          <NumberField
            label="Clean price"
            value={bond.price}
            onChange={(price) => set({ price })}
            hint={`per ${bond.face} face`}
          />
          <NumberField
            label="Face value"
            value={bond.face}
            onChange={(face) => set({ face: Math.max(face, 1e-9) })}
          />
          <NumberField
            label="Coupon"
            kind="percent"
            max={1}
            value={bond.couponRate}
            onChange={(couponRate) => set({ couponRate })}
          />
          <NumberField
            label="Years to maturity"
            max={MAX_BOND_YEARS}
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
        <fieldset className="border border-line p-5">
          <legend className="label px-2 text-text">
            <Term term="accrued interest">Accrued interest</Term>
          </legend>
          <div className="grid grid-cols-2 gap-x-6 gap-y-6">
            <label className="block">
              <span className="label mb-2 block">Last coupon</span>
              <input
                type="date"
                className={fieldCls}
                value={bond.lastCouponDate}
                onChange={(e) => set({ lastCouponDate: e.target.value })}
              />
            </label>
            <label className="block">
              <span className="label mb-2 block">Settlement</span>
              <input
                type="date"
                className={fieldCls}
                value={bond.settlementDate}
                onChange={(e) => set({ settlementDate: e.target.value })}
              />
            </label>
            <label className="col-span-2 block">
              <span className="label mb-2 block">Day count</span>
              <select
                className={fieldCls}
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
        <p className="text-xs leading-relaxed text-muted">
          Plain fixed-coupon bond priced on a coupon date; yields compound at the coupon frequency.
        </p>
      </div>

      <div aria-live="polite">
        {result.ok ? (
          <>
            <p className="label">
              <Term term="ytm">Yield to maturity</Term>
            </p>
            <p className="figure tabular mt-3 text-[clamp(4rem,10vw,8.5rem)] text-accent">
              {formatPct(result.y, 3)}
            </p>
            <p className="mt-3 max-w-xl text-muted">
              Buying at {bond.price} and holding to maturity, with coupons reinvested at the same
              rate.
            </p>
            <div className="mt-12 grid grid-cols-2 gap-x-8 gap-y-10 lg:grid-cols-3">
              <Stat
                label={<Term term="current yield">Current yield</Term>}
                value={formatPct(result.cy, 3)}
              />
              <Stat
                label={<Term term="duration">Mod. duration</Term>}
                value={`${result.modDur.toFixed(3)}`}
                hint={`years · Macaulay ${result.macDur.toFixed(3)}`}
              />
              <Stat
                label="Accrued"
                value={result.accrued !== null ? result.accrued.toFixed(4) : 'n/a'}
                hint={result.accruedError ?? `per ${bond.face} · ${bond.dayCount}`}
              />
              <Stat
                label="Dirty price"
                value={result.accrued !== null ? (bond.price + result.accrued).toFixed(4) : 'n/a'}
                hint="clean + accrued"
              />
              <Stat label="Convexity" value={result.cvx.toFixed(3)} hint="years²" />
              <Stat
                label="DV01"
                value={result.dv.toFixed(4)}
                hint={`per ${bond.face} face, per 1bp`}
              />
            </div>
            <figure className="paper mt-14 border border-line p-5 sm:p-7">
              <figcaption className="label mb-4 flex justify-between">
                <span>Price vs yield</span>
                <span className="text-accent">● your bond</span>
              </figcaption>
              <div className="h-60" aria-hidden="true">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={curve}
                    margin={{ top: 8, right: 12, bottom: 0, left: 0 }}
                    accessibilityLayer={false}
                  >
                    <CartesianGrid vertical={false} stroke="var(--line)" />
                    <XAxis
                      dataKey="y"
                      type="number"
                      domain={['dataMin', 'dataMax']}
                      tickFormatter={(v: number) => `${v.toFixed(1)}%`}
                      tick={{ fill: 'var(--muted)', fontSize: 11, fontFamily: 'var(--font-mono)' }}
                      tickLine={false}
                      axisLine={{ stroke: 'var(--line-2)' }}
                    />
                    <YAxis
                      tickFormatter={(v: number) => v.toFixed(0)}
                      tick={{ fill: 'var(--muted)', fontSize: 11, fontFamily: 'var(--font-mono)' }}
                      axisLine={false}
                      tickLine={false}
                      width={40}
                      domain={['auto', 'auto']}
                    />
                    <Tooltip
                      cursor={{ stroke: 'var(--line-2)' }}
                      content={({ active, payload }) =>
                        active && payload?.[0] ? (
                          <div className="mono tabular border border-line-2 bg-panel-2 px-3 py-2 text-xs text-text shadow-2xl">
                            {Number(payload[0].payload.y).toFixed(2)}% →{' '}
                            {Number(payload[0].payload.price).toFixed(2)}
                          </div>
                        ) : null
                      }
                    />
                    <Line
                      type="monotone"
                      dataKey="price"
                      stroke="var(--d1)"
                      strokeWidth={1.8}
                      dot={false}
                      isAnimationActive={false}
                    />
                    <ReferenceDot
                      x={result.y * 100}
                      y={bond.price}
                      r={6}
                      fill="var(--accent)"
                      stroke="var(--bg)"
                      strokeWidth={3}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </figure>
          </>
        ) : (
          <p role="alert" className="text-danger">
            {result.error}
          </p>
        )}
      </div>
    </div>
  );
}
