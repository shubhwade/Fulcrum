'use client';

import {
  DEFAULT_TAX_PARAMS,
  type CapTable,
  type DebtTranche,
  type Grant,
  type GrantType,
  type PreferredSeries,
  type TaxParams,
} from '@fulcrum/engine';
import type { ReactNode } from 'react';
import { Disclosure } from './Disclosure';
import { NumberField } from './NumberField';
import { Segmented } from './Segmented';
import { Term } from './Term';

const GRANT_TYPES = [
  { value: 'ISO', label: 'ISO' },
  { value: 'NSO', label: 'NSO' },
  { value: 'RSU', label: 'RSU' },
] as const satisfies readonly { value: GrantType; label: string }[];

function Card({ title, children, step }: { title: string; children: ReactNode; step: number }) {
  return (
    <section className="card p-4 sm:p-5" aria-labelledby={`card-${step}`}>
      <h2
        id={`card-${step}`}
        className="mb-4 flex items-center gap-2.5 text-sm font-semibold text-text"
      >
        <span
          className="tabular grid h-6 w-6 place-items-center rounded-full bg-accent-soft text-xs text-accent"
          aria-hidden="true"
        >
          {step}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

export function GrantInputs({ grant, onChange }: { grant: Grant; onChange: (g: Grant) => void }) {
  return (
    <Card title="Your grant" step={1}>
      <div className="space-y-4">
        <Segmented
          label="Type"
          options={GRANT_TYPES}
          value={grant.type}
          onChange={(type) =>
            onChange({ ...grant, type, strike: type === 'RSU' ? 0 : grant.strike })
          }
        />
        <div className="grid grid-cols-2 gap-3">
          <NumberField
            label="Shares"
            kind="shares"
            value={grant.shares}
            onChange={(shares) => onChange({ ...grant, shares })}
          />
          {grant.type !== 'RSU' && (
            <NumberField
              label={<Term term="strike">Strike price</Term>}
              kind="money"
              precise
              value={grant.strike}
              onChange={(strike) => onChange({ ...grant, strike })}
            />
          )}
        </div>
      </div>
    </Card>
  );
}

export function CompanyInputs({
  cap,
  onChange,
}: {
  cap: CapTable;
  onChange: (c: CapTable) => void;
}) {
  const first = cap.preferred[0];
  const setFirst = (patch: Partial<PreferredSeries>): void => {
    if (!first) return;
    onChange({ ...cap, preferred: [{ ...first, ...patch }, ...cap.preferred.slice(1)] });
  };
  return (
    <Card title="The company" step={2}>
      <div className="grid grid-cols-2 gap-3">
        {first ? (
          <>
            <NumberField
              label="Investors put in"
              kind="money"
              value={first.invested}
              onChange={(invested) => setFirst({ invested })}
            />
            <NumberField
              label="Investor shares"
              kind="shares"
              value={first.shares}
              onChange={(shares) => setFirst({ shares })}
            />
          </>
        ) : (
          <button
            type="button"
            className="col-span-2 rounded-xl border border-dashed border-border py-2.5 text-sm text-muted hover:text-text"
            onClick={() => onChange({ ...cap, preferred: [newSeries(1)] })}
          >
            + Add an investor round
          </button>
        )}
        <NumberField
          label="Common shares"
          kind="shares"
          value={cap.commonShares}
          onChange={(commonShares) => onChange({ ...cap, commonShares })}
        />
        <NumberField
          label={<Term term="option pool">Option pool</Term>}
          kind="shares"
          value={cap.optionPoolShares}
          onChange={(optionPoolShares) => onChange({ ...cap, optionPoolShares })}
        />
      </div>
      <p className="mt-3 text-xs text-muted">
        {cap.preferred.length > 1
          ? `Showing ${first?.name}. ${cap.preferred.length - 1} more series in Advanced terms.`
          : 'Defaults: 1x non-participating preference. Your grant counts inside common or the pool.'}
      </p>
    </Card>
  );
}

function newSeries(n: number): PreferredSeries {
  return {
    name: `Series ${String.fromCharCode(64 + Math.min(26, n))}`,
    invested: 10_000_000,
    shares: 2_000_000,
    prefMultiple: 1,
    participating: false,
    seniorityRank: 1,
  };
}

function RankSelect({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium tracking-wide text-muted">{label}</span>
      <select
        className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-[0.95rem] text-text"
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      >
        {[1, 2, 3, 4, 5, 6].map((r) => (
          <option key={r} value={r}>
            {r === 1 ? '1 (most senior)' : r}
          </option>
        ))}
      </select>
    </label>
  );
}

function TextField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium tracking-wide text-muted">{label}</span>
      <input
        className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-[0.95rem] text-text"
        value={value}
        maxLength={40}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

function RemoveButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="rounded-lg px-2 py-1 text-xs text-muted hover:text-danger"
    >
      Remove
    </button>
  );
}

export function AdvancedTerms({
  cap,
  grant,
  tax,
  onCap,
  onGrant,
  onTax,
}: {
  cap: CapTable;
  grant: Grant;
  tax: TaxParams;
  onCap: (c: CapTable) => void;
  onGrant: (g: Grant) => void;
  onTax: (t: TaxParams) => void;
}) {
  const setSeries = (i: number, patch: Partial<PreferredSeries>): void =>
    onCap({ ...cap, preferred: cap.preferred.map((s, k) => (k === i ? { ...s, ...patch } : s)) });
  const setDebt = (i: number, patch: Partial<DebtTranche>): void =>
    onCap({ ...cap, debt: cap.debt.map((d, k) => (k === i ? { ...d, ...patch } : d)) });

  return (
    <div className="space-y-3">
      <Disclosure
        title="Investor terms"
        subtitle="Liquidation preferences, participation, caps, extra series"
      >
        <div className="space-y-4">
          {cap.preferred.map((s, i) => (
            <fieldset key={i} className="rounded-xl border border-border p-3">
              <legend className="px-1 text-xs font-semibold text-text">
                {s.name || `Series ${i + 1}`}
              </legend>
              <div className="grid grid-cols-2 gap-3">
                <TextField
                  label="Name"
                  value={s.name}
                  onChange={(name) => setSeries(i, { name })}
                />
                <RankSelect
                  label="Seniority rank"
                  value={s.seniorityRank}
                  onChange={(seniorityRank) => setSeries(i, { seniorityRank })}
                />
                <NumberField
                  label="Invested"
                  kind="money"
                  value={s.invested}
                  onChange={(invested) => setSeries(i, { invested })}
                />
                <NumberField
                  label="Shares (as converted)"
                  kind="shares"
                  value={s.shares}
                  onChange={(shares) => setSeries(i, { shares })}
                />
                <NumberField
                  label={<Term term="liquidation preference">Preference</Term>}
                  kind="multiple"
                  max={20}
                  value={s.prefMultiple}
                  onChange={(prefMultiple) => setSeries(i, { prefMultiple })}
                />
                <label className="flex items-end gap-2 pb-2.5 text-sm text-text">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-[var(--accent)]"
                    checked={s.participating}
                    onChange={(e) => {
                      const { participationCap: _drop, ...rest } = s;
                      onCap({
                        ...cap,
                        preferred: cap.preferred.map((x, k) =>
                          k === i ? { ...rest, participating: e.target.checked } : x,
                        ),
                      });
                    }}
                  />
                  <Term term="participating">Participating</Term>
                </label>
                {s.participating && (
                  <div className="col-span-2 grid grid-cols-2 items-end gap-3">
                    <label className="flex items-center gap-2 pb-2.5 text-sm text-text">
                      <input
                        type="checkbox"
                        className="h-4 w-4 accent-[var(--accent)]"
                        checked={s.participationCap !== undefined}
                        onChange={(e) => {
                          if (e.target.checked) setSeries(i, { participationCap: 3 });
                          else {
                            const { participationCap: _drop, ...rest } = s;
                            onCap({
                              ...cap,
                              preferred: cap.preferred.map((x, k) => (k === i ? rest : x)),
                            });
                          }
                        }}
                      />
                      Capped
                    </label>
                    {s.participationCap !== undefined && (
                      <NumberField
                        label="Cap (total return ×)"
                        kind="multiple"
                        max={100}
                        value={s.participationCap}
                        onChange={(participationCap) => setSeries(i, { participationCap })}
                      />
                    )}
                  </div>
                )}
              </div>
              <div className="mt-2 text-right">
                <RemoveButton
                  label={`Remove ${s.name}`}
                  onClick={() =>
                    onCap({ ...cap, preferred: cap.preferred.filter((_, k) => k !== i) })
                  }
                />
              </div>
            </fieldset>
          ))}
          {cap.preferred.length < 12 && (
            <button
              type="button"
              className="w-full rounded-xl border border-dashed border-border py-2.5 text-sm text-muted hover:text-text"
              onClick={() =>
                onCap({
                  ...cap,
                  preferred: [...cap.preferred, newSeries(cap.preferred.length + 1)],
                })
              }
            >
              + Add a series
            </button>
          )}
        </div>
      </Disclosure>

      <Disclosure title="Debt" subtitle="Loans and notes repaid before any equity">
        <div className="space-y-4">
          {cap.debt.map((d, i) => (
            <fieldset key={i} className="rounded-xl border border-border p-3">
              <legend className="px-1 text-xs font-semibold text-text">
                {d.name || `Debt ${i + 1}`}
              </legend>
              <div className="grid grid-cols-2 gap-3">
                <TextField label="Name" value={d.name} onChange={(name) => setDebt(i, { name })} />
                <RankSelect
                  label="Seniority"
                  value={d.seniority}
                  onChange={(seniority) => setDebt(i, { seniority })}
                />
                <NumberField
                  label="Principal"
                  kind="money"
                  value={d.principal}
                  onChange={(principal) => setDebt(i, { principal })}
                />
                <NumberField
                  label="Accrued interest"
                  kind="money"
                  value={d.accruedInterest ?? 0}
                  onChange={(accruedInterest) => setDebt(i, { accruedInterest })}
                />
              </div>
              <div className="mt-2 text-right">
                <RemoveButton
                  label={`Remove ${d.name}`}
                  onClick={() => onCap({ ...cap, debt: cap.debt.filter((_, k) => k !== i) })}
                />
              </div>
            </fieldset>
          ))}
          {cap.debt.length < 12 && (
            <button
              type="button"
              className="w-full rounded-xl border border-dashed border-border py-2.5 text-sm text-muted hover:text-text"
              onClick={() =>
                onCap({
                  ...cap,
                  debt: [
                    ...cap.debt,
                    { name: `Loan ${cap.debt.length + 1}`, principal: 1_000_000, seniority: 1 },
                  ],
                })
              }
            >
              + Add debt
            </button>
          )}
        </div>
      </Disclosure>

      <Disclosure
        title="Options & holding"
        subtitle="Pool strike, early exercise, long-term holding"
      >
        <div className="grid grid-cols-2 gap-3">
          <NumberField
            label="Average pool strike"
            kind="money"
            precise
            value={cap.optionPoolStrike ?? 0}
            onChange={(optionPoolStrike) => onCap({ ...cap, optionPoolStrike })}
            hint="0 treats the pool as fully diluted"
          />
          <div />
          <label className="col-span-2 flex items-start gap-2 text-sm text-text">
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 accent-[var(--accent)]"
              checked={grant.heldLongTerm !== undefined}
              onChange={(e) => {
                if (e.target.checked)
                  onGrant({ ...grant, heldLongTerm: { fmvAtAcquisition: grant.strike } });
                else {
                  const { heldLongTerm: _drop, ...rest } = grant;
                  onGrant(rest);
                }
              }}
            />
            <span>
              I already {grant.type === 'RSU' ? 'vested' : 'exercised'} and held these shares for
              over a year
              <span className="block text-xs text-muted">
                {grant.type === 'ISO'
                  ? 'Qualifying disposition: long-term gains, but AMT may apply at exercise.'
                  : 'Gain after acquisition is taxed as a long-term capital gain.'}
              </span>
            </span>
          </label>
          {grant.heldLongTerm && (
            <NumberField
              label={`Share value when ${grant.type === 'RSU' ? 'vested' : 'exercised'}`}
              kind="money"
              precise
              value={grant.heldLongTerm.fmvAtAcquisition}
              onChange={(fmvAtAcquisition) =>
                onGrant({ ...grant, heldLongTerm: { fmvAtAcquisition } })
              }
            />
          )}
        </div>
      </Disclosure>

      <Disclosure title="Tax assumptions" subtitle="Simplified US federal estimates you can change">
        <div className="grid grid-cols-2 gap-3">
          <NumberField
            label="Ordinary income rate"
            kind="percent"
            max={1}
            value={tax.ordinaryRate}
            onChange={(ordinaryRate) => onTax({ ...tax, ordinaryRate })}
          />
          <NumberField
            label="Long-term gains rate"
            kind="percent"
            max={1}
            value={tax.ltcgRate}
            onChange={(ltcgRate) => onTax({ ...tax, ltcgRate })}
          />
          <NumberField
            label="Net investment income tax"
            kind="percent"
            max={1}
            value={tax.niitRate}
            onChange={(niitRate) => onTax({ ...tax, niitRate })}
          />
          <NumberField
            label="State / local rate"
            kind="percent"
            max={1}
            value={tax.stateRate}
            onChange={(stateRate) => onTax({ ...tax, stateRate })}
          />
          <NumberField
            label={
              <>
                <Term term="AMT">AMT</Term> rate
              </>
            }
            kind="percent"
            max={1}
            value={tax.amtRate}
            onChange={(amtRate) => onTax({ ...tax, amtRate })}
          />
          <NumberField
            label="AMT exemption"
            kind="money"
            value={tax.amtExemption}
            onChange={(amtExemption) => onTax({ ...tax, amtExemption })}
          />
          <NumberField
            label="Payroll (Medicare)"
            kind="percent"
            max={1}
            value={tax.payrollRate}
            onChange={(payrollRate) => onTax({ ...tax, payrollRate })}
          />
          <div className="flex items-end">
            <button
              type="button"
              className="rounded-lg px-2 py-2.5 text-xs text-muted underline hover:text-text"
              onClick={() => onTax({ ...DEFAULT_TAX_PARAMS })}
            >
              Reset to defaults
            </button>
          </div>
        </div>
        <p className="mt-3 text-xs text-muted">
          Defaults: top 2025 federal brackets, single filer, no state tax. AMT phase-out, credits
          and Social Security are not modelled.
        </p>
      </Disclosure>
    </div>
  );
}
