# Fulcrum

> Working name, pending trademark clearance. The display name lives in one constant:
> [`packages/brand/src/index.ts`](packages/brand/src/index.ts).

A capital-stack outcome engine with a free, no-login, browser-only calculator. It answers one
question: **at a given exit value, after the debt, the preference stack, and taxes, what do I actually
net?** Nothing leaves your browser.

## Layout

```
apps/web          Next.js (App Router) + React + Tailwind calculator
packages/engine   Pure TypeScript calculation library (no DOM, no network)
packages/brand    The single brand/name constant
```

## Requirements

- Node 22 (`.nvmrc`)
- pnpm 10

## Run

```bash
pnpm install
pnpm dev        # web app on http://localhost:3000
pnpm test       # all unit + property tests
pnpm typecheck
pnpm lint
pnpm build
```
