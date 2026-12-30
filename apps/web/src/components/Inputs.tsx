'use client';

import {
  type CapTable,
  type DebtTranche,
  type Grant,
  type GrantType,
  type PreferredSeries,
  type TaxProfile,
  type StateId,
  type ConvertibleNote,
  type Safe,
  STATE_PRESETS,
  FEDERAL_2026,
} from '@fulcrum/engine';
import type { ReactNode } from 'react';
import { MAX_ROWS, type DealInputs, type RoundInputs } from '@/lib/scenario';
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
    <section className="border-t border-line pt-6" aria-labelledby={`card-${step}`}>
      <h3
        id={`card-${step}`}
        className="mb-7 flex items-baseline gap-3 text-[1.05rem] font-semibold tracking-tight text-text"
      >
        <span className="mono tabular text-xs text-accent" aria-hidden="true">
          {String(step).padStart(2, '0')}
        </span>
        {title}
      </h3>
      {children}
    </section>
  );
}

export function GrantInputs({ grant, onChange }: { grant: Grant; onChange: (g: Grant) => void }) {
  return (
    <Card title="Your grant" step={1}>
      <div className="space-y-6">
        <Segmented
          label="Type"
          options={GRANT_TYPES}
          value={grant.type}
          onChange={(type) =>
            onChange({ ...grant, type, strike: type === 'RSU' ? 0 : grant.strike })
          }
        />
        <div className="grid grid-cols-2 gap-x-6 gap-y-6">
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
      <div className="grid grid-cols-2 gap-x-6 gap-y-6">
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
            className="col-span-2 border border-dashed border-line-2 py-2.5 text-sm text-muted hover:text-text"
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
      <p className="mt-5 text-xs leading-relaxed text-muted">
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
      <span className="label mb-2 block">{label}</span>
      <select
        className="w-full border-b border-line-2 bg-transparent pb-2 text-lg font-medium tracking-tight text-text outline-none focus:border-accent"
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
      <span className="label mb-2 block">{label}</span>
      <input
        className="w-full border-b border-line-2 bg-transparent pb-2 text-lg font-medium tracking-tight text-text outline-none focus:border-accent"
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

function Fieldset({
  legend,
  children,
  onRemove,
}: {
  legend: string;
  children: ReactNode;
  onRemove?: () => void;
}) {
  return (
    <fieldset className="border border-line p-4 sm:p-5">
      <legend className="label px-2 text-text">{legend}</legend>
      <div className="grid grid-cols-2 gap-x-6 gap-y-6">{children}</div>
      {onRemove && (
        <div className="mt-3 text-right">
          <RemoveButton label={`Remove ${legend}`} onClick={onRemove} />
        </div>
      )}
    </fieldset>
  );
}

function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      className="mono w-full border border-dashed border-line-2 py-2.5 text-xs tracking-widest text-muted uppercase hover:text-text"
      onClick={onClick}
    >
      + {label}
    </button>
  );
}

function Check({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  children: ReactNode;
}) {
  return (
    <label className="col-span-2 flex items-start gap-2.5 text-sm text-text">
      <input
        type="checkbox"
        className="mt-0.5 h-4 w-4 accent-[var(--accent)]"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span>{children}</span>
    </label>
  );
}

const STATE_OPTIONS: { value: StateId; label: string }[] = [
  ...Object.values(STATE_PRESETS).map((s) => ({ value: s.id, label: s.name })),
  { value: 'custom', label: 'Custom rates' },
];

export function TaxInputs({
  tax,
  onChange,
}: {
  tax: TaxProfile;
  onChange: (t: TaxProfile) => void;
}) {
  const preset = tax.state === 'custom' ? null : STATE_PRESETS[tax.state];
  return (
    <Card title="Your taxes" step={3}>
      <div className="space-y-7">
        <Segmented
          label="Filing status"
          options={[
            { value: 'single', label: 'Single' },
            { value: 'mfj', label: 'Married, joint' },
          ]}
          value={tax.filingStatus}
          onChange={(filingStatus) => onChange({ ...tax, filingStatus })}
        />
        <div className="grid grid-cols-2 gap-x-6 gap-y-7">
          <NumberField
            label="Salary & other income"
            kind="money"
            value={tax.wages}
            onChange={(wages) => onChange({ ...tax, wages })}
            hint="Stacks under the exit income"
          />
          <label className="block">
            <span className="label mb-2 block">State</span>
            <select
              className="w-full border-b border-line-2 bg-transparent pb-2 text-lg font-medium tracking-tight text-text outline-none focus:border-accent"
              value={tax.state}
              onChange={(e) => {
                const state =
                  STATE_OPTIONS.find((o) => o.value === e.target.value)?.value ?? 'none';
                onChange(
                  state === 'custom'
                    ? {
                        ...tax,
                        state,
                        customState: tax.customState ?? {
                          ordinaryRate: 0.05,
                          capitalGainsRate: 0.05,
                          qsbsConforms: true,
                        },
                      }
                    : { ...tax, state },
                );
              }}
            >
              {STATE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          {tax.state === 'custom' && tax.customState && (
            <>
              <NumberField
                label="State rate · income"
                kind="percent"
                max={1}
                value={tax.customState.ordinaryRate}
                onChange={(ordinaryRate) =>
                  onChange({
                    ...tax,
                    customState: {
                      ...(tax.customState ?? { capitalGainsRate: 0, qsbsConforms: true }),
                      ordinaryRate,
                    },
                  })
                }
              />
              <NumberField
                label="State rate · gains"
                kind="percent"
                max={1}
                value={tax.customState.capitalGainsRate}
                onChange={(capitalGainsRate) =>
                  onChange({
                    ...tax,
                    customState: {
                      ...(tax.customState ?? { ordinaryRate: 0, qsbsConforms: true }),
                      capitalGainsRate,
                    },
                  })
                }
              />
              <Check
                checked={tax.customState.qsbsConforms}
                onChange={(qsbsConforms) =>
                  onChange({
                    ...tax,
                    customState: {
                      ...(tax.customState ?? { ordinaryRate: 0, capitalGainsRate: 0 }),
                      qsbsConforms,
                    },
                  })
                }
              >
                State follows the federal QSBS exclusion
              </Check>
            </>
          )}
        </div>
        <p className="text-xs leading-relaxed text-muted">
          Tax year {FEDERAL_2026.year} federal brackets, standard deduction, AMT, NIIT and payroll.
          {preset ? ` ${preset.note}` : ''}
        </p>
      </div>
    </Card>
  );
}

export function AdvancedTerms({
  cap,
  grant,
  deal,
  round,
  onCap,
  onGrant,
  onDeal,
  onRound,
}: {
  cap: CapTable;
  grant: Grant;
  deal: DealInputs;
  round: RoundInputs;
  onCap: (c: CapTable) => void;
  onGrant: (g: Grant) => void;
  onDeal: (d: DealInputs) => void;
  onRound: (r: RoundInputs) => void;
}) {
  const setSeries = (i: number, patch: Partial<PreferredSeries>): void =>
    onCap({ ...cap, preferred: cap.preferred.map((s, k) => (k === i ? { ...s, ...patch } : s)) });
  const replaceSeries = (i: number, next: PreferredSeries): void =>
    onCap({ ...cap, preferred: cap.preferred.map((s, k) => (k === i ? next : s)) });
  const setDebt = (i: number, patch: Partial<DebtTranche>): void =>
    onCap({ ...cap, debt: cap.debt.map((d, k) => (k === i ? { ...d, ...patch } : d)) });
  const safes = cap.safes ?? [];
  const notes = cap.notes ?? [];
  // The engine ranks a SAFE with the most junior preferred unless told otherwise.
  const juniorRank = Math.max(1, ...cap.preferred.map((s) => s.seniorityRank));
  const setSafe = (i: number, patch: Partial<Safe>): void =>
    onCap({ ...cap, safes: safes.map((x, k) => (k === i ? { ...x, ...patch } : x)) });
  const setNote = (i: number, patch: Partial<ConvertibleNote>): void =>
    onCap({ ...cap, notes: notes.map((x, k) => (k === i ? { ...x, ...patch } : x)) });

  return (
    <div className="border-b border-line">
      <Disclosure title="Investor terms" meta="preferences · dividends · caps">
        <div className="space-y-5">
          {cap.preferred.map((s, i) => (
            <Fieldset
              key={i}
              legend={s.name || `Series ${i + 1}`}
              onRemove={() => onCap({ ...cap, preferred: cap.preferred.filter((_, k) => k !== i) })}
            >
              <TextField label="Name" value={s.name} onChange={(name) => setSeries(i, { name })} />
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
              <div />
              <Check
                checked={s.participating}
                onChange={(on) => {
                  const { participationCap: _c, ...rest } = s;
                  replaceSeries(i, { ...rest, participating: on });
                }}
              >
                <Term term="participating">Participating</Term>
              </Check>
              {s.participating && (
                <>
                  <Check
                    checked={s.participationCap !== undefined}
                    onChange={(on) => {
                      if (on) setSeries(i, { participationCap: 3 });
                      else {
                        const { participationCap: _c, ...rest } = s;
                        replaceSeries(i, rest);
                      }
                    }}
                  >
                    Capped participation
                  </Check>
                  {s.participationCap !== undefined && (
                    <NumberField
                      label="Cap (total return ×)"
                      kind="multiple"
                      max={100}
                      value={s.participationCap}
                      onChange={(participationCap) => setSeries(i, { participationCap })}
                    />
                  )}
                </>
              )}
              <Check
                checked={s.cumulativeDividend !== undefined}
                onChange={(on) => {
                  if (on)
                    setSeries(i, {
                      cumulativeDividend: { rate: 0.08, years: 3, compounding: false },
                    });
                  else {
                    const { cumulativeDividend: _d, ...rest } = s;
                    replaceSeries(i, rest);
                  }
                }}
              >
                <Term term="cumulative dividend">Cumulative dividend</Term> added to the preference
              </Check>
              {s.cumulativeDividend && (
                <>
                  <NumberField
                    label="Dividend rate"
                    kind="percent"
                    max={1}
                    value={s.cumulativeDividend.rate}
                    onChange={(rate) =>
                      setSeries(i, {
                        cumulativeDividend: { ...(s.cumulativeDividend ?? { years: 0 }), rate },
                      })
                    }
                  />
                  <NumberField
                    label="Years accrued"
                    value={s.cumulativeDividend.years}
                    onChange={(years) =>
                      setSeries(i, {
                        cumulativeDividend: { ...(s.cumulativeDividend ?? { rate: 0 }), years },
                      })
                    }
                  />
                  <Check
                    checked={s.cumulativeDividend.compounding ?? false}
                    onChange={(compounding) =>
                      setSeries(i, {
                        cumulativeDividend: {
                          ...(s.cumulativeDividend ?? { rate: 0, years: 0 }),
                          compounding,
                        },
                      })
                    }
                  >
                    Compounding annually
                  </Check>
                </>
              )}
            </Fieldset>
          ))}
          {cap.preferred.length < MAX_ROWS && (
            <AddButton
              label="Add a series"
              onClick={() =>
                onCap({
                  ...cap,
                  preferred: [...cap.preferred, newSeries(cap.preferred.length + 1)],
                })
              }
            />
          )}
        </div>
      </Disclosure>

      <Disclosure title="SAFEs & notes" meta="convert or cash out">
        <div className="space-y-5">
          {safes.map((x, i) => (
            <Fieldset
              key={`s${i}`}
              legend={x.name || `SAFE ${i + 1}`}
              onRemove={() => onCap({ ...cap, safes: safes.filter((_, k) => k !== i) })}
            >
              <TextField label="Name" value={x.name} onChange={(name) => setSafe(i, { name })} />
              <NumberField
                label="Investment"
                kind="money"
                value={x.investment}
                onChange={(investment) => setSafe(i, { investment })}
              />
              <NumberField
                label={<Term term="SAFE">Post-money cap</Term>}
                kind="money"
                min={1}
                value={x.valuationCap ?? 0}
                onChange={(valuationCap) => setSafe(i, { valuationCap })}
              />
              <RankSelect
                label="Ranks with preferred"
                value={x.seniorityRank ?? juniorRank}
                onChange={(seniorityRank) => setSafe(i, { seniorityRank })}
              />
            </Fieldset>
          ))}
          {notes.map((x, i) => (
            <Fieldset
              key={`n${i}`}
              legend={x.name || `Note ${i + 1}`}
              onRemove={() => onCap({ ...cap, notes: notes.filter((_, k) => k !== i) })}
            >
              <TextField label="Name" value={x.name} onChange={(name) => setNote(i, { name })} />
              <NumberField
                label="Principal"
                kind="money"
                value={x.principal}
                onChange={(principal) => setNote(i, { principal })}
              />
              <NumberField
                label="Interest (simple)"
                kind="percent"
                max={1}
                value={x.interestRate}
                onChange={(interestRate) => setNote(i, { interestRate })}
              />
              <NumberField
                label="Years accrued"
                value={x.yearsAccrued}
                onChange={(yearsAccrued) => setNote(i, { yearsAccrued })}
              />
              <NumberField
                label={<Term term="convertible note">Pre-money cap</Term>}
                kind="money"
                min={1}
                value={x.valuationCap ?? 0}
                onChange={(valuationCap) => setNote(i, { valuationCap })}
              />
              <NumberField
                label="Repayment multiple"
                kind="multiple"
                max={10}
                value={x.repaymentMultiple ?? 1}
                onChange={(repaymentMultiple) => setNote(i, { repaymentMultiple })}
              />
            </Fieldset>
          ))}
          <div className="grid grid-cols-2 gap-3">
            {safes.length < MAX_ROWS && (
              <AddButton
                label="SAFE"
                onClick={() =>
                  onCap({
                    ...cap,
                    safes: [
                      ...safes,
                      {
                        name: `SAFE ${safes.length + 1}`,
                        investment: 1_000_000,
                        valuationCap: 20_000_000,
                      },
                    ],
                  })
                }
              />
            )}
            {notes.length < MAX_ROWS && (
              <AddButton
                label="Note"
                onClick={() =>
                  onCap({
                    ...cap,
                    notes: [
                      ...notes,
                      {
                        name: `Note ${notes.length + 1}`,
                        principal: 1_000_000,
                        interestRate: 0.06,
                        yearsAccrued: 1,
                        valuationCap: 15_000_000,
                      },
                    ],
                  })
                }
              />
            )}
          </div>
          <p className="text-xs leading-relaxed text-muted">
            SAFEs follow the YC post-money liquidity terms and rank with preferred; notes rank
            behind debt and ahead of preferred, taking the greater of repayment or conversion at
            their cap.
          </p>
        </div>
      </Disclosure>

      <Disclosure title="Debt" meta="paid before equity">
        <div className="space-y-5">
          {cap.debt.map((d, i) => (
            <Fieldset
              key={i}
              legend={d.name || `Debt ${i + 1}`}
              onRemove={() => onCap({ ...cap, debt: cap.debt.filter((_, k) => k !== i) })}
            >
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
            </Fieldset>
          ))}
          {cap.debt.length < MAX_ROWS && (
            <AddButton
              label="Add debt"
              onClick={() =>
                onCap({
                  ...cap,
                  debt: [
                    ...cap.debt,
                    { name: `Loan ${cap.debt.length + 1}`, principal: 1_000_000, seniority: 1 },
                  ],
                })
              }
            />
          )}
        </div>
      </Disclosure>

      <Disclosure title="Holding & QSBS" meta="exercised early · §1202">
        <div className="grid grid-cols-2 gap-x-6 gap-y-6">
          <NumberField
            label="Average pool strike"
            kind="money"
            precise
            value={cap.optionPoolStrike ?? 0}
            onChange={(optionPoolStrike) => onCap({ ...cap, optionPoolStrike })}
            hint="0 treats the pool as fully diluted"
          />
          <div />
          <Check
            checked={grant.heldLongTerm !== undefined}
            onChange={(on) => {
              if (on)
                onGrant({
                  ...grant,
                  heldLongTerm: { fmvAtAcquisition: grant.strike },
                  yearsHeld: grant.yearsHeld ?? 5,
                });
              else {
                const { heldLongTerm: _h, yearsHeld: _y, qsbs: _q, ...rest } = grant;
                onGrant(rest);
              }
            }}
          >
            I already {grant.type === 'RSU' ? 'vested' : 'exercised'} and hold these shares
            <span className="block text-xs text-muted">
              {grant.type === 'ISO'
                ? 'AMT may apply in the exercise year; a sale within a year is disqualifying.'
                : 'Gain after acquisition is a capital gain.'}
            </span>
          </Check>
          {grant.heldLongTerm && (
            <>
              <NumberField
                label={`Share value when ${grant.type === 'RSU' ? 'vested' : 'exercised'}`}
                kind="money"
                precise
                value={grant.heldLongTerm.fmvAtAcquisition}
                onChange={(fmvAtAcquisition) =>
                  onGrant({ ...grant, heldLongTerm: { fmvAtAcquisition } })
                }
              />
              <NumberField
                label="Years held at exit"
                max={50}
                value={grant.yearsHeld ?? 5}
                onChange={(yearsHeld) => onGrant({ ...grant, yearsHeld })}
              />
              <Check
                checked={grant.qsbs?.eligible ?? false}
                onChange={(eligible) =>
                  onGrant({
                    ...grant,
                    qsbs: {
                      eligible,
                      issuedAfterJuly4_2025: grant.qsbs?.issuedAfterJuly4_2025 ?? false,
                    },
                  })
                }
              >
                <Term term="QSBS">QSBS</Term>-eligible stock (§1202)
              </Check>
              {grant.qsbs?.eligible && (
                <Check
                  checked={grant.qsbs.issuedAfterJuly4_2025}
                  onChange={(issuedAfterJuly4_2025) =>
                    onGrant({ ...grant, qsbs: { eligible: true, issuedAfterJuly4_2025 } })
                  }
                >
                  Acquired after 4 July 2025 (50/75/100% tiers, $15M cap)
                </Check>
              )}
            </>
          )}
        </div>
      </Disclosure>

      <Disclosure title="Next round" meta="dilution before exit">
        <div className="grid grid-cols-2 gap-x-6 gap-y-6">
          <Check checked={round.enabled} onChange={(enabled) => onRound({ ...round, enabled })}>
            Raise a priced round before the exit
            <span className="block text-xs text-muted">
              Pre-money includes the pool top-up and converting SAFEs/notes; the new series joins
              the waterfall.
            </span>
          </Check>
          {round.enabled && (
            <>
              <TextField
                label="Round name"
                value={round.name}
                onChange={(name) => onRound({ ...round, name })}
              />
              <div />
              <NumberField
                label="Pre-money valuation"
                kind="money"
                min={1}
                value={round.preMoney}
                onChange={(preMoney) => onRound({ ...round, preMoney })}
              />
              <NumberField
                label="Amount raised"
                kind="money"
                value={round.raise}
                onChange={(raise) => onRound({ ...round, raise })}
              />
              <NumberField
                label="Unissued pool after round"
                kind="percent"
                max={0.5}
                value={round.targetUnissuedPool}
                onChange={(targetUnissuedPool) => onRound({ ...round, targetUnissuedPool })}
                hint="The option-pool shuffle"
              />
            </>
          )}
        </div>
      </Disclosure>

      <Disclosure title="Deal terms" meta="cash · fees · escrow">
        <div className="grid grid-cols-2 gap-x-6 gap-y-6">
          <NumberField
            label="Cash on balance sheet"
            kind="money"
            value={deal.cash}
            onChange={(cash) => onDeal({ ...deal, cash })}
          />
          <NumberField
            label="Transaction fees"
            kind="money"
            value={deal.transactionFees}
            onChange={(transactionFees) => onDeal({ ...deal, transactionFees })}
          />
          <NumberField
            label={<Term term="escrow">Escrow holdback</Term>}
            kind="percent"
            max={1}
            value={deal.escrowRate}
            onChange={(escrowRate) => onDeal({ ...deal, escrowRate })}
          />
        </div>
        <p className="mt-5 text-xs leading-relaxed text-muted">
          Proceeds = headline + cash − fees. Escrow is held back from equity holders pro rata and
          paid later, if at all.
        </p>
      </Disclosure>
    </div>
  );
}
