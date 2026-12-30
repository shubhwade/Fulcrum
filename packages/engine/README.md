# @fulcrum/engine

Pure, deterministic TypeScript library behind the Fulcrum calculator. It answers: **at a given exit
value, after the debt, the preference stack and taxes, what does each holder actually get?**

- No DOM, no network, no dependencies. Runs in browsers, Node ≥ 18, workers and edge runtimes.
- ESM + CJS builds with full type definitions.
- Correctness first: hand-computed golden tests to the cent, property-based tests, and an independent reference for the tax
  model.

> **Not financial, legal or tax advice.** Tax output is an estimate from a simplified 2026 model.

```bash
npm install https://github.com/shubhwade/fulcrum/releases/download/v0.2.0/fulcrum-engine-0.2.0.tgz
```

The package is attached to each [GitHub release](https://github.com/shubhwade/fulcrum/releases). It is not on
the npm registry.

## Quick start

```ts
import {
  runWaterfall,
  computeBreakpoints,
  grantOutcome,
  DEFAULT_TAX_PROFILE,
  type CapTable,
} from '@fulcrum/engine';

const cap: CapTable = {
  debt: [{ name: 'Senior loan', principal: 10_000_000, seniority: 1 }],
  preferred: [
    {
      name: 'Series A',
      invested: 20_000_000,
      shares: 5_000_000,
      prefMultiple: 1,
      participating: false,
      seniorityRank: 1,
    },
  ],
  commonShares: 5_000_000,
  optionPoolShares: 1_000_000,
};

runWaterfall(cap, 100_000_000).payouts.map((p) => [p.name, p.amount]);
// [['Senior loan', 10000000], ['Series A', 40909090.91], ['Common', 40909090.91], ['Option pool', 8181818.18]]

computeBreakpoints(cap).map((b) => b.exitValue); // [10000000, 30000000, 54000000]

grantOutcome(cap, { type: 'ISO', shares: 100_000, strike: 1 }, 100_000_000, DEFAULT_TAX_PROFILE)
  .netAfterTax;
```

## Model

### Types

| Type              | Fields                                                                                                                                                                                                      |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DebtTranche`     | `name`, `principal`, `seniority` (1 = most senior), `interestRate?` (informational), `accruedInterest?` (added to the claim)                                                                                |
| `PreferredSeries` | `name`, `invested`, `shares` (as-converted, 1:1), `prefMultiple`, `participating`, `participationCap?` (total return as a multiple of `invested`), `seniorityRank` (1 = most senior), `cumulativeDividend?` |
| `CapTable`        | `debt[]`, `preferred[]`, `commonShares`, `optionPoolShares`, `optionPoolStrike?` (default 0 = fully diluted), `safes?`, `notes?`                                                                            |
| `Grant`           | `type: 'ISO' \| 'NSO' \| 'RSU'`, `shares`, `strike`, `heldLongTerm?: { fmvAtAcquisition }`, `yearsHeld?` (default 5), `qsbs?: { eligible, issuedAfterJuly4_2025 }`                                          |
| `TaxProfile`      | `filingStatus` (`'single'` or `'mfj'`), `wages`, `state` (a preset or `'custom'`), `customState?`                                                                                                           |
| `Safe`            | `name`, `investment`, `valuationCap?` (post-money), `discount?`, `seniorityRank?`                                                                                                                           |
| `ConvertibleNote` | `name`, `principal`, `interestRate`, `yearsAccrued`, `valuationCap?` (pre-money), `repaymentMultiple?`                                                                                                      |

### `runWaterfall(capTable, exitValue): WaterfallResult`

1. **Debt** by seniority, pari passu within a seniority (pro rata to claim).
2. **Preferred** by `seniorityRank`, pari passu within a rank (pro rata to preference). Every
   series independently takes the greater of its preference (plus participation if participating,
   up to its cap) or its as-converted common value.
3. **Residual** to common, converted/participating preferred, and options. Options receive
   `price − strike` per option, and only when in the money.

How it's solved: once every preference is covered, each holder's payout is a function of one number,
the common price per share `t`. Summing those payouts gives `E(t)`, the equity needed for common to be
worth `t`. `E(t)` is continuous, piecewise linear and non-decreasing, so it is inverted exactly. Each
series' convert-or-take choice is then self-consistent at that price. There is no iteration and no
tolerance.

Results are reported unrounded (`exact`) and in cents (`amount`, `cents`). The cents are reconciled
with largest-remainder rounding, so payouts always sum **exactly** to `distributed`.
`distributed = exitValue` whenever there is any residual claimant; otherwise the surplus is reported as
`unallocated`.

### `computeBreakpoints(capTable): Breakpoint[]`

Sorted exit values where any holder's behaviour changes. Each comes with events:

- `debt-repaid`
- `preference-covered`
- `common-starts`
- `options-in-the-money`
- `participation-cap`
- `conversion`

Between adjacent breakpoints every payout is linear in the exit value.

### `payoutCurve(capTable, maxExit, samples?): CurvePoint[]`

Payouts per holder from 0 to `maxExit`. The samples include every breakpoint, so the lines drawn through
them are exact. Useful for charts.

### SAFEs, notes and dividends

- `cap.safes`: post-money SAFEs at a liquidity event (YC terms). Each gets the greater of its purchase amount
  or purchase ÷ (cap ÷ liquidity capitalization) shares, solved in closed form (`S = N·f/(1−f)`). They rank with
  preferred (`seniorityRank`, default the most junior preferred rank).
- `cap.notes`: convertible notes, taking the greater of repayment (principal + simple interest, times
  `repaymentMultiple`) or conversion at a pre-money cap. They rank behind all debt and ahead of preferred.
- `preferred[i].cumulativeDividend`: `{ rate, years, compounding? }`, added to the liquidation preference.

### `grantOutcome(capTable, grant, exitValue, profile?): GrantOutcome`

Gross value, exercise cost, income items by year (`acquisition` / `exit`), an incremental tax breakdown per year
and net after tax. Tax uses the **2026 federal model** (IRS Rev. Proc. 2025-32):

- progressive brackets on top of your `wages`, with the standard deduction
- capital-gain stacking at 0 / 15 / 20%
- Form 6251 AMT with the 50% exemption phase-out
- capital losses: netted within the event, then at most $3,000 against ordinary income
- NIIT, Social Security up to the $184,500 wage base, Medicare and the Additional Medicare Tax
- QSBS §1202, for stock issued before and after 4 July 2025
- state presets (`none`, `CA`, `NY`, `NYC`, `MA`, `NJ`) or custom rates

```ts
grantOutcome(
  cap,
  { type: 'ISO', shares: 1e5, strike: 1, heldLongTerm: { fmvAtAcquisition: 2 }, yearsHeld: 5 },
  100e6,
  { filingStatus: 'single', wages: 200_000, state: 'CA' },
);
```

Lower-level pieces are exported too: `incrementalTax(profile, yearIncome)`, `qsbsExclusion(...)`,
`bracketTax(...)`, `FEDERAL_2026` and `STATE_PRESETS`.

### `applyFinancing(capTable, round): FinancingResult`

Prices a future round (`name`, `preMoney`, `raise`, and optionally `targetUnissuedPool`, `existingUnissuedPool`,
terms and discounts) and returns the cap table after it, the price per share, the conversions and the dilution.
Solved exactly. Throws a `RangeError` when the pool and the converting SAFEs and notes would take the whole
pre-money.

### `exitDistribution(capTable, grant, profile, { median, sigma, points? }): DistributionResult`

Net after tax at P10, P50 and P90, the expected net and the chance of receiving nothing, for a lognormal exit value.
Deterministic: it evaluates fixed quantiles instead of random draws.

### Deal terms and returns

`distributableProceeds({ headline, cash, transactionFees })`, `escrowSplit(result, rate)`, `moic`, `irrSimple` and
`xirr` (Excel convention).

### Fixed income

| Function                                                                          | Notes                                                                                                      |
| --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `ytm(price, face, couponRate, periods, freq = 2)`                                 | Nominal annual yield. Newton–Raphson with a bisection fallback; accurate to ~1e-12. Assumes a coupon date. |
| `bondPrice(ytm, face, couponRate, periods, freq)`                                 | Inverse of `ytm`.                                                                                          |
| `currentYield(price, face, couponRate)`                                           | Annual coupon ÷ price.                                                                                     |
| `macaulayDuration(...)`, `modifiedDuration(...)`                                  | In years.                                                                                                  |
| `convexity(...)`, `dv01(...)`                                                     | Years², and the price change for one basis point.                                                          |
| `accruedInterest({ face, couponRate, lastCouponDate, settlementDate, dayCount })` | `dayCount`: `'30/360'` (US bond basis), `'ACT/365'`, `'ACT/360'`. Dates are `YYYY-MM-DD`.                  |

### Validation

`validateCapTable`, `validateGrant` and `validateTaxProfile` return a list of issues. The main
functions throw `InvalidInputError` (a `RangeError` carrying `.issues`) on invalid input.

## License

MIT
