<p align="center">
  <a href="https://fulccrum.vercel.app">
    <img src="docs/assets/banner.jpg" alt="Fulcrum: what you actually net, after everything" width="100%" />
  </a>
</p>

<p align="center">
  <a href="https://github.com/shubhwade/fulcrum/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/shubhwade/fulcrum/ci.yml?style=flat-square&label=CI&labelColor=0c1a38&color=9cb4ff" /></a>
  <a href="https://github.com/shubhwade/fulcrum/releases"><img alt="Latest release" src="https://img.shields.io/github/v/release/shubhwade/fulcrum?style=flat-square&labelColor=0c1a38&color=9cb4ff" /></a>
  <img alt="Dependencies" src="https://img.shields.io/badge/engine%20dependencies-0-9cb4ff?style=flat-square&labelColor=0c1a38" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-9cb4ff?style=flat-square&labelColor=0c1a38&logo=typescript&logoColor=white" />
  <img alt="Tax year" src="https://img.shields.io/badge/tax%20year-2026-9cb4ff?style=flat-square&labelColor=0c1a38" />
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-9cb4ff?style=flat-square&labelColor=0c1a38" /></a>
  <a href="https://github.com/shubhwade/fulcrum/stargazers"><img alt="GitHub stars" src="https://img.shields.io/github/stars/shubhwade/fulcrum?style=flat-square&labelColor=0c1a38&color=9cb4ff" /></a>
</p>

<p align="center">
  <a href="https://fulccrum.vercel.app"><strong>Live app</strong></a> ·
  <a href="https://fulccrum.vercel.app/docs"><strong>Documentation</strong></a> ·
  <a href="packages/engine/README.md"><strong>Engine API</strong></a> ·
  <a href="#accuracy"><strong>Accuracy</strong></a>
</p>

---

**Fulcrum** answers one question for anyone holding equity or debt in a private company:

> **At a given exit value, after the debt, the preference stack, and taxes, what do I actually net?**

It is a capital-stack outcome engine (`@fulcrum/engine`, pure TypeScript, zero dependencies) and a free,
no-login calculator built on it. Everything is computed in your browser. Your scenario lives in the link after
the `#`, which browsers never send to a server.

> [!NOTE]
> Fulcrum is a planning tool, not financial, legal or tax advice. Your company's documents and your full tax
> position always win.

<p align="center">
  <img src="docs/assets/hero.jpg" alt="Hero: the engine, live" width="100%" />
</p>

## Contents

- [What it computes](#what-it-computes)
- [Screenshots](#screenshots)
- [Quick start](#quick-start)
- [Engine API](#engine-api)
- [Examples](#examples)
- [Accuracy](#accuracy)
- [Project structure](#project-structure)
- [Deploy and analytics](#deploy-and-analytics)
- [Privacy](#privacy)
- [Contributing](#contributing)
- [License](#license)

## What it computes

| Area                     | What Fulcrum models                                                                                                                                                                                                                                                                                      |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Waterfall**            | Debt by seniority (pari passu within a level), convertible notes, preferred by rank with multiples, participation and caps, cumulative dividends, SAFEs, common and options net of strike. Each series takes the greater of its preference or its as-converted value, solved **exactly** (no iteration). |
| **Breakpoints**          | Every exit value where behaviour changes: a tranche is repaid, a preference is covered, options come into the money, a cap binds, a series converts.                                                                                                                                                     |
| **SAFEs & notes**        | YC post-money SAFE liquidity terms (cash-out vs conversion at cap ÷ liquidity capitalization, closed form) and capped notes with repayment multiples.                                                                                                                                                    |
| **Financing rounds**     | A future priced round before the exit: option-pool shuffle, SAFE/note conversion at cap or discount, shadow series, dilution. Solved **exactly**.                                                                                                                                                        |
| **Tax, 2026**            | IRS Rev. Proc. 2025-32 brackets stacked on your salary, capital-gain stacking, Form 6251 AMT with the 50% exemption phase-out, NIIT, Social Security, Medicare and Additional Medicare, QSBS (§1202, pre/post July 2025), state presets with non-conformity.                                             |
| **Outcome range**        | Lognormal exit uncertainty evaluated at deterministic quantiles: expected net, P10/P50/P90, chance of receiving nothing.                                                                                                                                                                                 |
| **Deal terms & returns** | Headline + cash − fees, escrow holdbacks, MOIC, IRR, XIRR.                                                                                                                                                                                                                                               |
| **Fixed income**         | YTM, current yield, Macaulay/modified duration, convexity, DV01, accrued interest (30/360, ACT/365, ACT/360).                                                                                                                                                                                            |

## Screenshots

| Calculator                                                    | Documentation                                                        |
| ------------------------------------------------------------- | -------------------------------------------------------------------- |
| <img src="docs/assets/calculator.jpg" alt="The calculator" /> | <img src="docs/assets/docs.jpg" alt="The tax model documentation" /> |

## Quick start

Requirements: **Node 22+** and **pnpm 10** (`npm install -g pnpm@10`).

```bash
git clone https://github.com/shubhwade/fulcrum.git
```

```bash
cd fulcrum
```

```bash
pnpm install
```

```bash
pnpm dev
```

Open http://localhost:3000. On Windows PowerShell 5, run the commands one at a time (it does not support `&&`).

| Script           | What it does                                             |
| ---------------- | -------------------------------------------------------- |
| `pnpm dev`       | Run the web app with hot reload                          |
| `pnpm test`      | Engine golden, property and tax tests, plus web tests    |
| `pnpm typecheck` | Strict TypeScript across the monorepo                    |
| `pnpm lint`      | ESLint (typescript-eslint strict + Next.js)              |
| `pnpm build`     | Build the engine (ESM + CJS + types) and the static site |
| `pnpm verify`    | Everything CI runs                                       |

## Engine API

Each [release](https://github.com/shubhwade/fulcrum/releases) carries the packed engine. Install it by its address:

```bash
npm install https://github.com/shubhwade/fulcrum/releases/download/v0.2.0/fulcrum-engine-0.2.0.tgz
```

It is not on the npm registry, so `npm install @fulcrum/engine` does not work.

```ts
import {
  runWaterfall,
  computeBreakpoints,
  grantOutcome,
  applyFinancing,
  exitDistribution,
} from '@fulcrum/engine';

const cap = {
  debt: [{ name: 'Senior loan', principal: 10e6, seniority: 1 }],
  preferred: [
    {
      name: 'Series A',
      invested: 20e6,
      shares: 5e6,
      prefMultiple: 1,
      participating: false,
      seniorityRank: 1,
    },
  ],
  commonShares: 5e6,
  optionPoolShares: 1e6,
};

runWaterfall(cap, 100e6).payouts; // every holder, to the cent
computeBreakpoints(cap); // [$10M, $30M, $54M] and what changes at each
grantOutcome(cap, { type: 'ISO', shares: 1e5, strike: 1 }, 100e6, {
  filingStatus: 'single',
  wages: 200e3,
  state: 'CA',
}); // 2026 tax, net
applyFinancing(cap, { name: 'Series B', preMoney: 80e6, raise: 20e6, targetUnissuedPool: 0.1 });
exitDistribution(
  cap,
  { type: 'ISO', shares: 1e5, strike: 1 },
  { filingStatus: 'single', wages: 200e3, state: 'none' },
  { median: 100e6, sigma: 0.7 },
);
```

The full reference is in [`packages/engine/README.md`](packages/engine/README.md) and the
[docs](https://fulccrum.vercel.app/docs/api).

## Examples

[`examples/`](examples) has three short scripts: who gets what in a sale, an option grant after tax, and what a
new round does to existing holders. After `pnpm install`, run one with `pnpm --dir examples sale`.

## Accuracy

Correctness is the product, so it is checked three ways:

- **Hand-computed golden cases, to the cent.** For example, at a $100M exit: debt $10,000,000.00, Series A
  $40,909,090.91, common $40,909,090.91, options $8,181,818.18. Breakpoints land exactly on $10M, $30M and $54M.
- **An independent tax reference.** The tests hold a
  [second implementation](packages/engine/test/reference/tax2026.ts) of federal income tax, AMT and NIIT, written
  from the statute and Form 6251. Both must agree on 5,000 random taxpayers in every run.
- **Property-based tests** (fast-check) over thousands of random cap tables with SAFEs, notes and dividends:
  allocations always sum exactly to the exit, payouts never fall as the exit rises, a 1× non-participating holder
  never exceeds max(preference, as-converted), and payouts are linear between breakpoints.

Every tax figure is sourced: see [Tax model · Sources](https://fulccrum.vercel.app/docs/tax#sources).

## Project structure

```
apps/web          Next.js 16 (static export) + React 19 + Tailwind 4 + Framer Motion + Recharts
packages/engine   @fulcrum/engine: pure TypeScript, zero dependencies
examples          runnable scripts that use the engine
packages/brand    the single product-name constant (rename the product in one place)
docs/assets       logo, banner and screenshots
```

## Deploy and analytics

The site is a static export, deployed on Vercel at **https://fulccrum.vercel.app**.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fshubhwade%2Ffulcrum)

- **Visitors and page views:** Vercel dashboard → project `fulcrum` → **Analytics** (Vercel Web Analytics,
  cookieless).
- **Repository traffic:** GitHub → **Insights → Traffic** (views, clones, referrers).

## Privacy

- All calculation happens in the browser; there is no backend and no database.
- Your scenario is stored only in the URL fragment (`#s=…`), which browsers never send to servers.
- Analytics is anonymous and cookieless, and the fragment is stripped from every event, so your inputs are
  never sent anywhere.

## Contributing

Bug reports, sources for tax rules and pull requests are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md).
Report security problems privately, as described in [SECURITY.md](SECURITY.md). Changes are listed in the
[changelog](CHANGELOG.md).

## License

[MIT](LICENSE) © Fulcrum contributors. "Fulcrum" is a working name pending trademark clearance; it lives in
[`packages/brand`](packages/brand/src/index.ts).
