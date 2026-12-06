# @fulcrum/engine

Pure, deterministic TypeScript library behind the Fulcrum calculator. It answers: **at a given exit
value, after the debt, the preference stack and taxes, what does each holder actually get?**

- No DOM, no network, no dependencies. Runs in browsers, Node ≥ 18, workers and edge runtimes.
- ESM + CJS builds with full type definitions.
- Correctness first: hand-computed golden tests to the cent, plus property-based tests.

> **Not financial, legal or tax advice.** Tax output is a simplified, parameterised estimate.

```bash
npm install @fulcrum/engine
```

## Quick start

```ts
import {
  runWaterfall,
  computeBreakpoints,
  grantOutcome,
  DEFAULT_TAX_PARAMS,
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

grantOutcome(cap, { type: 'ISO', shares: 100_000, strike: 1 }, 100_000_000, DEFAULT_TAX_PARAMS)
  .netAfterTax;
```

## Model

### Types

| Type                      | Fields                                                                                                                                                                               |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `DebtTranche`             | `name`, `principal`, `seniority` (1 = most senior), `interestRate?` (informational), `accruedInterest?` (added to the claim)                                                         |
| `PreferredSeries`         | `name`, `invested`, `shares` (as-converted, 1:1), `prefMultiple`, `participating`, `participationCap?` (total return as a multiple of `invested`), `seniorityRank` (1 = most senior) |
| `CapTable`                | `debt[]`, `preferred[]`, `commonShares`, `optionPoolShares`, `optionPoolStrike?` (default 0 = fully diluted)                                                                         |
| `Grant`                   | `type: 'ISO' \| 'NSO' \| 'RSU'`, `shares`, `strike`, `heldLongTerm?: { fmvAtAcquisition }`                                                                                           |
| `TaxParams`               | `ordinaryRate`, `ltcgRate`, `niitRate`, `amtRate`, `amtExemption`, `stateRate`, `payrollRate`                                                                                        |
| `Safe`, `ConvertibleNote` | Types only. Conversion logic is deferred.                                                                                                                                            |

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

### `grantOutcome(capTable, grant, exitValue, taxParams?): GrantOutcome`

Returns gross value, exercise cost, itemised `TaxEvent`s, total tax, net after tax, effective rate,
assumptions and a disclaimer. The grant's shares are assumed to be included in the cap table.

| Grant | At exit (default)                                  | `heldLongTerm`                                                                  |
| ----- | -------------------------------------------------- | ------------------------------------------------------------------------------- |
| RSU   | value taxed as ordinary + payroll                  | vest value ordinary; later gain long-term (+ NIIT)                              |
| NSO   | spread taxed as ordinary + payroll                 | exercise spread ordinary; later gain long-term                                  |
| ISO   | disqualifying: spread ordinary, no payroll, no AMT | qualifying: gain over strike long-term; AMT estimate on bargain above exemption |

`DEFAULT_TAX_PARAMS` uses simplified US federal top brackets (2025, single filer):

- ordinary income: 37%
- long-term capital gains: 20%
- NIIT: 3.8%
- AMT: 28%, with an $88,100 exemption (no phase-out modelled)
- state: 0%
- payroll (Medicare incl. additional Medicare): 2.35%

### Fixed income

| Function                                                                          | Notes                                                                                                      |
| --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `ytm(price, face, couponRate, periods, freq = 2)`                                 | Nominal annual yield. Newton–Raphson with a bisection fallback; accurate to ~1e-12. Assumes a coupon date. |
| `bondPrice(ytm, face, couponRate, periods, freq)`                                 | Inverse of `ytm`.                                                                                          |
| `currentYield(price, face, couponRate)`                                           | Annual coupon ÷ price.                                                                                     |
| `macaulayDuration(...)`, `modifiedDuration(...)`                                  | In years.                                                                                                  |
| `accruedInterest({ face, couponRate, lastCouponDate, settlementDate, dayCount })` | `dayCount`: `'30/360'` (US bond basis), `'ACT/365'`, `'ACT/360'`. Dates are `YYYY-MM-DD`.                  |

### Validation

`validateCapTable`, `validateGrant` and `validateTaxParams` return a list of issues. The main
functions throw `InvalidInputError` (a `RangeError` carrying `.issues`) on invalid input.

## Licence

MIT
