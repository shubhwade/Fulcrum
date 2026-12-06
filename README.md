# Fulcrum

> **Working name, pending trademark clearance.** The display name lives in one constant,
> [`packages/brand/src/index.ts`](packages/brand/src/index.ts); change it there and the UI and page
> metadata follow. The npm scope `@fulcrum/*` is the only other place the name appears: rename it with a
> find-and-replace on `@fulcrum/`.

Fulcrum answers one question for anyone holding equity or debt in a company:

> **At a given exit value, after the debt, the preference stack and taxes, what do I actually net?**

The MVP is a free, no-login calculator that runs only in your browser:

- Nothing you type is sent anywhere.
- The scenario lives in the link's `#fragment`, which browsers never send to a server.
- There are no cookies, no storage, no accounts and no backend.

The site is editorial, with an animated ASCII cascade in the hero, and hands you the instrument:

- **Capabilities (01):** a numbered index of six live, engine-computed figures: waterfall & breakpoints, SAFEs &
  notes, 2026 tax, QSBS, investor returns and fixed income.
- **The instrument (02):** your grant, a minimal cap table and your tax profile (filing status, salary, state).
  Advanced terms cover preferences, dividends, caps, SAFEs, notes, debt, holding period, QSBS and deal terms
  (cash, fees, escrow). A capital-stack column and a gross-to-net bridge re-flow as you drag the exit, and
  breakpoints light up as you cross them.
- **Methodology (03), fixed income (04), open source (05)**, plus a full **docs site** at `/docs` covering method,
  sources, API and accuracy.

Design: "Ink & Banker's Blue". Near-black pages and deep banker's-blue panels with real texture (paper
grain and engraved guilloche lines), bone-white type, a serif display face (Newsreader) and mono `//` labels.
Charts are monochrome blue-grey by seniority, with one soft blue accent reserved for you.

**Not financial, legal or tax advice.** Outputs are estimates from simplified models.

## What's inside

```
apps/web          Next.js 16 (App Router, static export) + React 19 + Tailwind 4 + Framer Motion + Recharts
packages/engine   @fulcrum/engine: pure TypeScript calc library (no DOM, no network), npm-publish-ready
packages/brand    @fulcrum/brand: the single product-name constant
```

### Features

- **Equity outcome**
  - Your grant (ISO, NSO or RSU), a minimal cap table and an exit value, with defaults so an answer shows
    immediately.
  - Advanced terms sit behind disclosures: multiple series, preference multiples, participation and caps,
    seniority, debt, option-pool strike, long-term holding and every tax rate.
- **The answer first:** "You'd net $X", counting up, then the cascade, a tier-by-tier table to the cent,
  the tax detail, and a payouts-across-every-exit chart.
- **Motion that explains:** water-like springs, compositor-friendly stream animation, and inputs memoised
  so dragging stays smooth. `prefers-reduced-motion` swaps the cascade for a static Recharts chart.
- **Fixed income:** YTM, current yield, Macaulay and modified duration, accrued interest (30/360,
  ACT/365, ACT/360), dirty price and a price/yield curve.
- **Shareable:** every input is encoded in the URL fragment and restored on load. Malformed links fall
  back safely.
- **Accessible and mobile-first:**
  - keyboard tabs, radio groups and slider (with spoken values)
  - announced breakpoints and hover/focus/tap glossary definitions
  - automated axe checks pass in both themes
- **Themes:** dark and light, with "Aurora" data colours validated for colour-vision deficiency and contrast.

## Requirements

- Node 22 (see `.nvmrc`)
- pnpm 10 (`corepack enable` picks up the pinned version)

## Run

```bash
pnpm install
pnpm dev          # http://localhost:3000
pnpm test         # engine golden + property tests, web tests
pnpm typecheck
pnpm lint
pnpm build        # builds the engine (dist/) and the static site (apps/web/out)
pnpm verify       # everything CI runs
```

## Engine API (summary)

Full documentation is in [`packages/engine/README.md`](packages/engine/README.md).

```ts
import {
  runWaterfall, // (capTable, exitValue) -> payouts per holder, tiers, price per share
  computeBreakpoints, // (capTable) -> exit values where any holder's behaviour changes
  payoutCurve, // (capTable, maxExit) -> chart-ready samples incl. every breakpoint
  grantOutcome, // (capTable, grant, exitValue, taxParams) -> gross, exercise cost, tax events, net
  DEFAULT_TAX_PARAMS, // documented, editable US-federal estimates
  ytm,
  bondPrice,
  currentYield,
  macaulayDuration,
  modifiedDuration,
  accruedInterest,
} from '@fulcrum/engine';
```

### How correctness is checked

- **Golden test, by hand, to the cent.** The cap table is a $10M senior loan, a Series A ($20M invested,
  1x non-participating, 5M shares), 5M common and a 1M option pool. Exits tested: $8M, $25M, $30M, $40M,
  $50M, $54M (the conversion point) and $100M. Breakpoints are exactly $10M, $30M and $54M.
- **Property tests (fast-check):**
  - allocations sum exactly (in cents) to the exit
  - no payout ever falls as the exit rises
  - a 1x non-participating holder never gets more than max(preference, as-converted)
  - payouts are linear between consecutive breakpoints
- **Other cases:** participation caps and their conversion points, pari passu tranches, option strikes,
  and validation.
- **Fixed income:** YTM of par, zero-coupon and textbook bonds within 1e-6; duration against closed
  forms; each day-count convention.

### Publishing the engine (not done yet)

```bash
cd packages/engine
pnpm publish --access public --dry-run   # runs typecheck, tests and build via prepublishOnly
```

The in-repo `exports` point at the TypeScript source for zero-build development. `publishConfig`
rewrites them to the built `dist/` (ESM + CJS + `.d.ts`) at pack time.

## Deploy

The site is a fully static export, so any static host works. A `vercel.json` is included:

- builds `apps/web/out`
- sends a strict `Referrer-Policy` and other security headers

It has **not** been deployed. To deploy, import the repository in Vercel and keep the project root at the
repository root, or run `vercel deploy` with the Vercel CLI.

## CI

`.github/workflows/ci.yml` runs on every push and pull request: typecheck, lint, format check, tests and
build.

## Scope (MVP non-goals)

- user accounts or a database
- multi-company portfolios
- real-time market data
- multi-currency
- SAFE and convertible-note conversion **in a priced round** (they are handled at a liquidity event)

## Licence

MIT. See [LICENSE](LICENSE).
