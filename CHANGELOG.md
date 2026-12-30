# Changelog

The engine follows [semantic versioning](https://semver.org). Before 1.0, a minor version may change the API.

## v0.2.0

### Fixed

- **AMT on large long-term gains was too high.** The 0% and 15% bands are now measured from regular taxable
  income, as Form 6251 lines 20 and 27 require. A $1M gain on a $100k salary (single) now shows $12,830 of AMT
  instead of $13,635.
- **Partly excluded QSBS gains were slightly overtaxed.** The includible part now fills the brackets up to
  24% before the flat 28% rate applies (IRC §1(h)(1)).
- **A short-term loss reduced tax without limit.** Losses now offset gains in the same event first, then at most
  $3,000 of ordinary income (IRC §1211).
- `applyFinancing` returned meaningless prices when converting notes and the pool would take the whole pre-money,
  and slightly wrong ones close to that point. Rounds are now solved exactly, and an impossible round throws.
- Breakpoints up to $100 apart at a $100M exit were merged into one. Only identical ones are merged now.
- `xirr` rejects impossible dates such as 2026-02-31. Bond functions reject invalid terms instead of returning
  `NaN`, and stay accurate for yields next to zero.
- The calculator labelled convertible notes "Other options" in the stack chart, showed the wrong default rank for
  a SAFE, silently ignored a round it could not price, and dropped rows past the twelfth SAFE or note from links.
- A link or input with an extreme bond maturity no longer freezes the page. Opening a damaged link in an open tab
  now says so.
- On phones, code samples stretched the home page and several documentation pages far wider than the screen.
- Link previews pointed at `localhost`. Pages now have the right preview image and canonical address, plus a sitemap.
- The documentation told people to install `@fulcrum/engine` from npm, where it does not exist, and the engine
  README described an old API.

### Added

- An independent reference for federal income tax, AMT and NIIT, compared with the engine on 5,000 random
  taxpayers in every test run.
- Runnable examples, contribution, security and conduct guides, issue templates, CodeQL and monthly dependency updates.
- Each release carries the packed engine, installed and used on Node 18 in CI first.

### Removed

- `FinancingResult.iterations`: rounds are no longer solved by iteration.

## v0.1.0

- The first version: waterfall, breakpoints, SAFEs and notes, financing rounds, 2026 tax, exit ranges, returns,
  fixed income and the browser calculator.
