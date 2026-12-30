# Contributing

You need Node 22 or newer and pnpm 10 (`npm install -g pnpm@10`).

```bash
git clone https://github.com/shubhwade/fulcrum.git
cd fulcrum
pnpm install
pnpm dev
```

Before opening a pull request, run everything CI checks except the package install test:

```bash
pnpm verify
```

`pnpm format` fixes formatting. On Windows, Git may check files out with CRLF line endings; `.gitattributes`
keeps them as LF.

The engine's property tests check the same generated cases on every run. After changing the engine, explore new
ones a few times with `pnpm --dir packages/engine test:random`. If one fails, fix the cause and add the reported
case as a normal test.

## Rules of the road

- Every bug fix gets a regression test.
- A change to a formula or a tax figure cites its source and includes a **hand-computed** expected value.
- Federal tax changes go into `packages/engine/src/tax.ts` and, written separately, into
  `packages/engine/test/reference/tax2026.ts`. Do not copy code between them: the reference is only useful
  while it is independent.
- Invalid input throws. The engine never returns `NaN` or guesses.
- The engine stays free of runtime dependencies, DOM and network access.
- Update `CHANGELOG.md`.

## Layout

| Folder            | What it holds                                               |
| ----------------- | ----------------------------------------------------------- |
| `packages/engine` | The calculation library, `@fulcrum/engine`                  |
| `packages/brand`  | The product name and tagline                                |
| `apps/web`        | The calculator and documentation site (Next.js static site) |
| `examples`        | Scripts that use the engine                                 |

## Releasing (maintainers)

1. Bump `version` in `packages/engine/package.json` and `ENGINE_VERSION` in `apps/web/src/lib/site.ts`, update
   the install command in both READMEs and add the version to `CHANGELOG.md`.
2. Merge, and wait for CI to pass.
3. Create a GitHub release with the new tag, such as `v0.2.0`. The Release workflow checks that the tag
   matches the version, runs the tests and attaches the package.
