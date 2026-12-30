import { FEDERAL_2026, STATE_PRESETS } from '@fulcrum/engine';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { demo } from './demo';
import { formatUSD, formatUSDCents } from './format';
import { INSTALL_COMMAND, REPO_URL } from './site';

export interface DocPage {
  slug: string;
  title: string;
  group: 'Start' | 'Method' | 'Reference';
  summary: string;
  body: () => ReactNode;
}

const usd = (n: number): string => `$${n.toLocaleString('en-US')}`;
const pct = (r: number): string => `${+(r * 100).toFixed(3)}%`;

function Callout({ children }: { children: ReactNode }) {
  return (
    <div className="my-6 border-l-2 border-accent bg-panel px-5 py-4 text-sm text-muted">
      {children}
    </div>
  );
}

const brackets = (status: 'single' | 'mfj') => {
  let lo = 0;
  return FEDERAL_2026.brackets[status].map((b) => {
    const row = { from: lo, to: b.upTo, rate: b.rate };
    lo = b.upTo;
    return row;
  });
};

export const DOCS: DocPage[] = [
  {
    slug: 'overview',
    title: 'Overview',
    group: 'Start',
    summary: 'What Fulcrum computes, and what it deliberately does not.',
    body: () => (
      <>
        <p>
          Fulcrum answers one question for anyone holding equity or debt in a private company:{' '}
          <strong>
            at a given exit value, after the debt, the preference stack and taxes, what do I
            actually net?
          </strong>
        </p>
        <p>
          It has two parts: <code>@fulcrum/engine</code>, a pure TypeScript library with no DOM, no
          network and no dependencies, and a browser calculator built on it. Everything runs
          locally. The scenario you build is encoded in the link after the <code>#</code>, which
          browsers never send to a server. The site counts anonymous, cookieless page views (Vercel
          Web Analytics) with the <code>#</code> stripped, so your inputs are never sent.
        </p>
        <h2>What it models</h2>
        <ul>
          <li>Debt tranches by seniority, pari passu within a level, with accrued interest.</li>
          <li>
            Convertible preferred: multiples, seniority ranks, participation with or without caps,
            cumulative dividends.
          </li>
          <li>Post-money SAFEs and convertible notes at a liquidity event.</li>
          <li>Common and an option pool with a strike; your own ISO, NSO or RSU grant.</li>
          <li>Deal terms: balance-sheet cash, transaction fees and escrow holdbacks.</li>
          <li>
            Tax year 2026: federal brackets, capital gains, AMT, NIIT, payroll, QSBS and state
            presets.
          </li>
          <li>
            Investor returns (MOIC, IRR, XIRR) and fixed income (YTM, duration, convexity, DV01,
            accrued interest).
          </li>
        </ul>
        <h2>What it does not</h2>
        <ul>
          <li>Earn-outs, management carve-outs, pay-to-play and ratchets.</li>
          <li>
            Itemised deductions, credits, AMT credit carryforwards, state brackets below the top
            rate.
          </li>
          <li>Multiple currencies or multi-company portfolios.</li>
        </ul>
        <Callout>
          Fulcrum is a planning tool. It is not financial, legal or tax advice. Your company&apos;s
          charter, your deal documents and your full tax position always win.
        </Callout>
      </>
    ),
  },
  {
    slug: 'quick-start',
    title: 'Quick start',
    group: 'Start',
    summary: 'Install the engine and compute a waterfall in five lines.',
    body: () => (
      <>
        <h2>Install</h2>
        <pre>
          <code>{INSTALL_COMMAND}</code>
        </pre>
        <p>
          The engine is published with each <a href={`${REPO_URL}/releases`}>GitHub release</a>. It
          is not on the npm registry, so <code>npm install @fulcrum/engine</code> does not work.
        </p>
        <h2>Run a waterfall</h2>
        <pre>
          <code>{`import { runWaterfall } from '@fulcrum/engine';

const cap = {
  debt: [{ name: 'Senior loan', principal: 10_000_000, seniority: 1 }],
  preferred: [{ name: 'Series A', invested: 20_000_000, shares: 5_000_000,
                prefMultiple: 1, participating: false, seniorityRank: 1 }],
  commonShares: 5_000_000,
  optionPoolShares: 1_000_000,
};

runWaterfall(cap, 100_000_000).payouts.map((p) => [p.name, p.amount]);
// [['Senior loan', 10000000], ['Series A', 40909090.91],
//  ['Common', 40909090.91], ['Option pool', 8181818.18]]`}</code>
        </pre>
        <h2>Your grant, after tax</h2>
        <pre>
          <code>{`import { grantOutcome } from '@fulcrum/engine';

const o = grantOutcome(cap, { type: 'ISO', shares: 100_000, strike: 1 }, 100_000_000, {
  filingStatus: 'single', wages: 200_000, state: 'none',
});
o.netAfterTax; // ${formatUSDCents(demo.grant100.netAfterTax)}`}</code>
        </pre>
        <h2>Run the app</h2>
        <pre>
          <code>{`pnpm install
pnpm dev        # http://localhost:3000
pnpm test       # engine + web tests`}</code>
        </pre>
      </>
    ),
  },
  {
    slug: 'methodology',
    title: 'Methodology',
    group: 'Method',
    summary: 'The principles behind every number.',
    body: () => (
      <>
        <p>Four principles govern the engine.</p>
        <h3>1. Solve, don&apos;t simulate</h3>
        <p>
          Wherever a closed form exists, Fulcrum uses it: the waterfall, SAFE conversion shares and
          breakpoints are exact. Numerical methods (YTM, XIRR) use Newton–Raphson with a bracketing
          bisection fallback, so they always converge.
        </p>
        <h3>2. Money is reconciled to the cent</h3>
        <p>
          Unrounded amounts are kept internally. Reported cents use largest-remainder rounding, so
          the parts always sum exactly to the whole: no penny is created or lost.
        </p>
        <h3>3. Tax is incremental and sourced</h3>
        <p>
          The tax on an event is your year&apos;s tax <em>with</em> the event minus your tax{' '}
          <em>without</em> it, on top of your salary. Every bracket and threshold comes from a cited
          primary source (see <Link href="/docs/tax#sources">Tax model · Sources</Link>), and every
          simplification is listed.
        </p>
        <h3>4. Correctness is tested three ways</h3>
        <p>
          Hand-computed golden cases, an independent reference implementation of the tax model, and
          property-based tests over thousands of random cap tables. See{' '}
          <Link href="/docs/accuracy">Accuracy & testing</Link>.
        </p>
      </>
    ),
  },
  {
    slug: 'waterfall',
    title: 'Waterfall & breakpoints',
    group: 'Method',
    summary: 'How proceeds flow through debt, preferences and common, solved exactly.',
    body: () => (
      <>
        <h2>Order of payment</h2>
        <ol>
          <li>
            <strong>Debt</strong> by <code>seniority</code> (1 = first). Equal seniority shares pro
            rata to claim (principal + accrued interest).
          </li>
          <li>
            <strong>Convertible notes</strong>, behind every debt tranche and ahead of preferred.
          </li>
          <li>
            <strong>Preferred and SAFEs</strong> by <code>seniorityRank</code>; equal ranks share
            pro rata to their claim (multiple × invested + accrued cumulative dividends).
          </li>
          <li>
            <strong>Residual</strong> to common, converted or participating preferred, and
            in-the-money options (net of strike).
          </li>
        </ol>
        <h2>Convert or take</h2>
        <p>
          Once every preference is covered, each holder&apos;s payout depends on a single number:
          the common price per share <code>t</code>.
        </p>
        <table>
          <thead>
            <tr>
              <th>Holder</th>
              <th>Payout at price t</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Common</td>
              <td>shares · t</td>
            </tr>
            <tr>
              <td>Options</td>
              <td>shares · max(t − strike, 0)</td>
            </tr>
            <tr>
              <td>Non-participating preferred, SAFE, note</td>
              <td>max(claim, shares · t)</td>
            </tr>
            <tr>
              <td>Participating, uncapped</td>
              <td>claim + shares · t</td>
            </tr>
            <tr>
              <td>Participating, capped at C</td>
              <td>max(min(claim + shares · t, C), shares · t)</td>
            </tr>
          </tbody>
        </table>
        <p>
          Summing gives <code>E(t)</code>, the equity needed for common to be worth <code>t</code>.
          It is continuous, piecewise linear and non-decreasing, so for any equity value it is
          inverted exactly. Each series picks the better of its two options at that price, which is
          a self-consistent set of conversion decisions. When equity does not cover every
          preference, nobody converts (converting would rank behind an unpaid preference).
        </p>
        <h2 id="breakpoints">Breakpoints</h2>
        <p>
          The kinks of <code>E(t)</code> are where behaviour changes: a tranche is repaid, a
          preference is covered, options come into the money, a cap binds, or a series converts.
          Mapping each kink back to an exit value gives the breakpoints, and between two of them
          every payout is linear. For the golden scenario they are{' '}
          {demo.breakpoints.map((b) => formatUSD(b.exitValue)).join(', ')}.
        </p>
      </>
    ),
  },
  {
    slug: 'safes-notes',
    title: 'SAFEs & convertible notes',
    group: 'Method',
    summary: 'Post-money SAFEs and notes at a liquidity event.',
    body: () => (
      <>
        <h2>Post-money SAFE</h2>
        <p>
          Under the YC post-money SAFE, if the company is sold before the SAFE converts, the holder
          receives the <strong>greater of</strong> its purchase amount (the Cash-Out Amount) or the
          Conversion Amount: purchase ÷ Liquidity Price shares, where Liquidity Price = post-money
          valuation cap ÷ Liquidity Capitalization. It ranks junior to debt and on par with standard
          non-participating preferred, which is exactly a 1× non-participating claim.
        </p>
        <p>
          Liquidity Capitalization includes outstanding stock, options and the converting securities
          themselves. With f = Σ purchase / cap across SAFEs and N shares before conversion, the
          SAFE shares solve S = f(N + S):
        </p>
        <pre>
          <code>
            S_total = N · f / (1 − f) · each SAFE owns purchase / cap of the post-money total
          </code>
        </pre>
        <p>
          A $1M SAFE at a $10M post-money cap on 10M shares converts into 1,111,111.11 shares,
          exactly 10%. It cashes out (1×) below a $10M exit and converts above it.
        </p>
        <h2>Convertible notes</h2>
        <p>
          At a liquidity event a note holder takes the greater of repayment (principal + simple
          interest, times an optional repayment multiple) or conversion at its valuation cap. The
          cap is treated as pre-money: conversion price = cap ÷ fully diluted shares before notes
          and SAFEs convert. Notes rank behind every debt tranche and ahead of preferred.
        </p>
        <Callout>
          Terms vary in practice (MFN clauses, discounts, change-of-control premiums). Check your
          instruments; model anything unusual as a preferred series with the equivalent claim and
          shares.
        </Callout>
      </>
    ),
  },
  {
    slug: 'deal-terms',
    title: 'Deal terms',
    group: 'Method',
    summary: 'From a headline price to distributable proceeds.',
    body: () => (
      <>
        <p>
          The headline price in an acquisition is rarely what the capital stack shares. Fulcrum
          adjusts it first:
        </p>
        <pre>
          <code>distributable = headline + balance-sheet cash − transaction fees</code>
        </pre>
        <p>
          Debt is not netted here: it is repaid inside the waterfall, in order of seniority. An{' '}
          <strong>escrow</strong> (indemnity holdback) is withheld from equity holders pro rata and
          paid later, often 12 to 24 months after close, and only if no claims consume it. Fulcrum
          shows what you receive at close and what is held back.
        </p>
      </>
    ),
  },
  {
    slug: 'tax',
    title: 'Tax model (2026)',
    group: 'Method',
    summary: 'Federal brackets, gains, AMT, NIIT, payroll, QSBS and states, with sources.',
    body: () => (
      <>
        <p>
          All figures are for <strong>tax year {FEDERAL_2026.year}</strong>, from IRS Rev. Proc.
          2025-32 (which includes the amendments of the One Big Beautiful Bill Act). The tax on an
          event is <em>incremental</em>: the tax for the year with the event minus the tax without
          it, using the standard deduction and your other income (salary).
        </p>
        <h2>Ordinary income brackets</h2>
        <table>
          <thead>
            <tr>
              <th>Rate</th>
              <th>Single</th>
              <th>Married filing jointly</th>
            </tr>
          </thead>
          <tbody>
            {brackets('single').map((b, i) => {
              const m = brackets('mfj')[i];
              const fmt = (x: { from: number; to: number }) =>
                Number.isFinite(x.to) ? `${usd(x.from)} – ${usd(x.to)}` : `over ${usd(x.from)}`;
              return (
                <tr key={b.rate}>
                  <td>{pct(b.rate)}</td>
                  <td>{fmt(b)}</td>
                  <td>{m ? fmt(m) : ''}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p>
          Standard deduction: {usd(FEDERAL_2026.standardDeduction.single)} single,{' '}
          {usd(FEDERAL_2026.standardDeduction.mfj)} joint.
        </p>
        <h2>Long-term capital gains</h2>
        <p>
          Gains stack on top of ordinary taxable income (the Qualified Dividends and Capital Gain
          Tax Worksheet method): 0% up to {usd(FEDERAL_2026.ltcg.single.zeroUpTo)} /{' '}
          {usd(FEDERAL_2026.ltcg.mfj.zeroUpTo)}, 15% up to{' '}
          {usd(FEDERAL_2026.ltcg.single.fifteenUpTo)} / {usd(FEDERAL_2026.ltcg.mfj.fifteenUpTo)},
          20% above (single / joint). Short-term gains are ordinary income.
        </p>
        <h2>Alternative minimum tax</h2>
        <p>
          AMTI is your income with no standard deduction, plus adjustments such as the ISO bargain
          element. The exemption is {usd(FEDERAL_2026.amt.exemption.single)} single /{' '}
          {usd(FEDERAL_2026.amt.exemption.mfj)} joint and, from 2026, phases out at{' '}
          <strong>50 cents per dollar</strong> above {usd(FEDERAL_2026.amt.phaseoutStart.single)} /{' '}
          {usd(FEDERAL_2026.amt.phaseoutStart.mfj)}. Rates are 26% up to{' '}
          {usd(FEDERAL_2026.amt.rate26UpTo)} and 28% above, with long-term gains still at their
          preferential rates and their bands measured from regular taxable income (Form 6251 Part
          III). AMT is the excess of this tentative minimum tax over regular tax.
        </p>
        <Callout>
          A large long-term gain can trigger AMT on its own: AMT loses the standard deduction and
          its exemption phases out quickly. Example: a $1M gain on a $100k salary (single) costs
          $176,920 of regular tax, $34,200 of NIIT and $12,830 of AMT.
        </Callout>
        <h2>NIIT and payroll</h2>
        <ul>
          <li>
            Net Investment Income Tax: {pct(FEDERAL_2026.niit.rate)} on the lesser of investment
            income (gains) and MAGI above {usd(FEDERAL_2026.niit.threshold.single)} /{' '}
            {usd(FEDERAL_2026.niit.threshold.mfj)}. Wages are not investment income.
          </li>
          <li>
            Social Security {pct(FEDERAL_2026.socialSecurity.rate)} up to the{' '}
            {usd(FEDERAL_2026.socialSecurity.wageBase)} wage base; Medicare{' '}
            {pct(FEDERAL_2026.medicare.rate)}; Additional Medicare{' '}
            {pct(FEDERAL_2026.medicare.additionalRate)} above{' '}
            {usd(FEDERAL_2026.medicare.additionalThreshold.single)} /{' '}
            {usd(FEDERAL_2026.medicare.additionalThreshold.mfj)}. Applies to RSU and NSO income, not
            to ISO dispositions.
          </li>
        </ul>
        <h2>Equity events</h2>
        <table>
          <thead>
            <tr>
              <th>Grant</th>
              <th>Sold at exit</th>
              <th>Acquired earlier and held</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>RSU</td>
              <td>Value is wages</td>
              <td>Vest value is wages; later gain is capital</td>
            </tr>
            <tr>
              <td>NSO</td>
              <td>Spread is wages</td>
              <td>Exercise spread is wages; later gain is capital</td>
            </tr>
            <tr>
              <td>ISO</td>
              <td>Disqualifying: spread is ordinary income, no payroll, no AMT</td>
              <td>
                Bargain element is an AMT adjustment in the exercise year; a sale after a year is
                long-term on the whole gain over strike (and reverses the AMT adjustment); within a
                year it is disqualifying
              </td>
            </tr>
          </tbody>
        </table>
        <h2 id="qsbs">QSBS (§1202)</h2>
        <p>
          For stock issued <strong>on or before 4 July 2025</strong>: 100% of the gain is excluded
          after five years, up to the greater of $10M or 10× basis per issuer. For stock issued{' '}
          <strong>after</strong>: 50% at three years, 75% at four, 100% at five, up to the greater
          of $15M or 10× basis. The includible part of a partial exclusion fills any room left in
          the brackets up to 24%, and the rest is taxed at 28% (IRC §1(h)(1)). Gain above the cap is
          an ordinary long-term gain.
        </p>
        <h2>Losses</h2>
        <p>
          A loss first offsets gains in the same event. Up to $3,000 of what is left offsets
          ordinary income that year (IRC §1211). The remainder carries forward in real life, but the
          carryforward is not modelled.
        </p>
        <h2>States</h2>
        <p>
          States are applied at their top marginal rate to the event&apos;s income (an approximation
          that overstates tax for smaller amounts).
        </p>
        <table>
          <thead>
            <tr>
              <th>Preset</th>
              <th>Rate</th>
              <th>QSBS</th>
              <th>Notes</th>
            </tr>
          </thead>
          <tbody>
            {Object.values(STATE_PRESETS).map((s) => (
              <tr key={s.id}>
                <td>{s.name}</td>
                <td>{pct(s.ordinaryRate)}</td>
                <td>{s.qsbsConforms ? 'follows' : 'taxes it'}</td>
                <td>{s.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <h2 id="sources">Sources</h2>
        <ul>
          <li>
            <a href="https://www.irs.gov/newsroom/irs-releases-tax-inflation-adjustments-for-tax-year-2026-including-amendments-from-the-one-big-beautiful-bill">
              IRS: tax inflation adjustments for tax year 2026, incl. the One Big Beautiful Bill
            </a>{' '}
            and <a href="https://www.irs.gov/pub/irs-drop/rp-25-32.pdf">Rev. Proc. 2025-32</a>
          </li>
          <li>
            <a href="https://www.ssa.gov/oact/cola/cbb.html">
              SSA: contribution and benefit base ($184,500 for 2026)
            </a>
          </li>
          <li>
            <a href="https://www.irs.gov/taxtopics/tc751">
              IRS Topic 751: Social Security and Medicare withholding rates
            </a>
          </li>
          <li>
            <a href="https://taxnews.ey.com/news/2025-1407-final-tax-reconciliation-bill-expands-small-business-stock-exclusion-under-irc-section-1202">
              EY: reconciliation bill expands the §1202 exclusion
            </a>
          </li>
          <li>
            <a href="https://taxfoundation.org/data/all/state/state-income-tax-rates-2026/">
              Tax Foundation: state income tax rates 2026
            </a>
          </li>
          <li>
            <a href="https://www.ycombinator.com/safe/">Y Combinator: the post-money SAFE</a>
          </li>
        </ul>
      </>
    ),
  },
  {
    slug: 'financing',
    title: 'Financing rounds',
    group: 'Method',
    summary: 'Model a priced round before the exit: price, pool shuffle, conversions, dilution.',
    body: () => (
      <>
        <p>
          <code>applyFinancing(cap, round)</code> prices a new round and returns the post-round cap
          table, which then flows through the waterfall like any other.
        </p>
        <h2>Price</h2>
        <pre>
          <code>price = preMoney ÷ (existing fully diluted + pool top-up + conversion shares)</code>
        </pre>
        <p>
          The pre-money includes the <strong>option-pool shuffle</strong> (unissued options added so
          they equal a target share of the post-money) and the shares SAFEs and notes convert into,
          so new money is not diluted by either. Unissued options dilute the price but are not paid
          at an exit, so they are reported, not added to the waterfall.
        </p>
        <h2>Conversions</h2>
        <ul>
          <li>
            Post-money SAFEs convert at the lower of cap ÷ Company Capitalization (which includes
            the converting securities and the pool top-up) and price × (1 − discount).
          </li>
          <li>
            Notes convert principal + interest at the lower of cap ÷ pre-round fully diluted and
            price × (1 − discount).
          </li>
          <li>Converted instruments become 1× shadow series of the new preferred.</li>
        </ul>
        <p>
          Price, pool top-up and conversion shares depend on each other. Each is piecewise linear in
          the pre-money share count, so they are solved together exactly. If the pool and the
          converting instruments would take the whole pre-money, no price exists and the engine
          throws a <code>RangeError</code>. Example: $40M pre, $10M raise, a 10% post-money pool on
          10M shares gives a $1,428,571 top-up and a $3.50 price; new money still buys exactly 20%.
        </p>
      </>
    ),
  },
  {
    slug: 'outcome-range',
    title: 'Outcome range',
    group: 'Method',
    summary: 'P10 / P50 / P90 and the chance of receiving nothing.',
    body: () => (
      <>
        <p>
          <code>exitDistribution(cap, grant, profile, {'{ median, sigma }'})</code> treats the exit
          value as lognormal (ln exit ~ N(ln median, σ²)), the standard model for firm values:
          always positive, right-skewed.
        </p>
        <p>
          Rather than random Monte Carlo, it evaluates the distribution at evenly spaced probability
          midpoints q<sub>i</sub> = (i + ½) ⁄ n using an inverse normal CDF, so results are
          deterministic and smooth. Because your after-tax net never falls as the exit rises, net
          percentiles are the net at the matching exit percentiles.
        </p>
        <ul>
          <li>
            Expected net after tax and expected exit (median × e<sup>σ²/2</sup>).
          </li>
          <li>P10, P50 and P90 net, with the exits that produce them.</li>
          <li>Probability your net is zero or less (for example, options underwater).</li>
        </ul>
        <p>Typical σ: 0.4 (narrow), 0.7 (moderate), 1.0 (wide).</p>
      </>
    ),
  },
  {
    slug: 'returns',
    title: 'Investor returns',
    group: 'Method',
    summary: 'MOIC, IRR and XIRR.',
    body: () => (
      <>
        <ul>
          <li>
            <code>moic(invested, proceeds)</code>: proceeds ÷ invested.
          </li>
          <li>
            <code>irrSimple(invested, proceeds, years)</code>: (proceeds ÷ invested)^(1/years) − 1,
            for a single investment and a single exit.
          </li>
          <li>
            <code>xirr(flows)</code>: the rate that zeroes the NPV of dated cash flows, Excel
            convention (actual/365 from the first flow). Returns <code>null</code> without a sign
            change.
          </li>
        </ul>
      </>
    ),
  },
  {
    slug: 'fixed-income',
    title: 'Fixed income',
    group: 'Method',
    summary: 'Yield, duration, convexity, DV01 and accrued interest.',
    body: () => (
      <>
        <ul>
          <li>
            Yields are nominal annual rates compounded at the coupon frequency (bond-equivalent for
            semi-annual).
          </li>
          <li>
            Prices assume a coupon date (no fractional first period); clean price + accrued = dirty
            price.
          </li>
          <li>
            <strong>YTM</strong>: Newton–Raphson with bisection fallback, accurate to ~1e-12.
          </li>
          <li>
            <strong>Duration</strong>: Macaulay in years; modified = Macaulay ÷ (1 + y/f).
          </li>
          <li>
            <strong>Convexity</strong>: Σ k(k+1)·PV<sub>k</sub> ÷ (P·(1+y/f)²·f²), in years².
          </li>
          <li>
            <strong>DV01</strong>: price change for a one-basis-point fall in yield, by central
            difference.
          </li>
          <li>
            <strong>Day counts</strong>: 30/360 US (bond basis), ACT/365 and ACT/360.
          </li>
        </ul>
      </>
    ),
  },
  {
    slug: 'api',
    title: 'API reference',
    group: 'Reference',
    summary: 'Every exported function and type.',
    body: () => (
      <>
        <table>
          <thead>
            <tr>
              <th>Function</th>
              <th>Returns</th>
            </tr>
          </thead>
          <tbody>
            {[
              [
                'runWaterfall(cap, exit)',
                'WaterfallResult: payouts (exact + cents), tiers, pricePerShare',
              ],
              [
                'computeBreakpoints(cap)',
                'Breakpoint[]: exit values with the events that occur there',
              ],
              [
                'payoutCurve(cap, maxExit, samples?)',
                'CurvePoint[]: payouts per holder, exact through breakpoints',
              ],
              [
                'convertibleClaims(cap)',
                'ConvertedClaim[]: SAFE and note claims and conversion shares',
              ],
              [
                'grantOutcome(cap, grant, exit, profile?)',
                'GrantOutcome: gross, exercise cost, income by year, tax, net',
              ],
              [
                'incrementalTax(profile, income)',
                'TaxBreakdown: federal, AMT, NIIT, payroll, state',
              ],
              [
                'qsbsExclusion(gain, basis, years, postJuly2025)',
                'QsbsResult: rate, eligible, excluded, includible',
              ],
              [
                'applyFinancing(cap, round)',
                'FinancingResult: post-round cap table, price, conversions, dilution',
              ],
              [
                'exitDistribution(cap, grant, profile, assumption)',
                'DistributionResult: expected net, P10/P50/P90, P(nothing)',
              ],
              ['distributableProceeds(terms)', 'number: headline + cash − fees'],
              ['escrowSplit(result, rate)', 'EscrowSplit[]: at close vs held back, per holder'],
              ['moic · irrSimple · xirr', 'Returns'],
              ['ytm · bondPrice · currentYield', 'Yield and price'],
              ['macaulayDuration · modifiedDuration · convexity · dv01', 'Risk measures'],
              ['accruedInterest · days30360 · actualDays', 'Day counts'],
              ['validateCapTable · validateGrant · validateTaxProfile', 'ValidationIssue[]'],
            ].map(([f, r]) => (
              <tr key={f}>
                <td>
                  <code>{f}</code>
                </td>
                <td>{r}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <h2>Key types</h2>
        <pre>
          <code>{`interface CapTable {
  debt: DebtTranche[];          // { name, principal, seniority, accruedInterest? }
  preferred: PreferredSeries[]; // { name, invested, shares, prefMultiple, participating,
                                //   participationCap?, seniorityRank, cumulativeDividend? }
  commonShares: number;
  optionPoolShares: number;
  optionPoolStrike?: number;
  safes?: Safe[];               // { name, investment, valuationCap?, seniorityRank? }
  notes?: ConvertibleNote[];    // { name, principal, interestRate, yearsAccrued,
                                //   valuationCap?, repaymentMultiple? }
}

interface Grant {
  type: 'ISO' | 'NSO' | 'RSU';
  shares: number;
  strike: number;
  heldLongTerm?: { fmvAtAcquisition: number };
  yearsHeld?: number;
  qsbs?: { eligible: boolean; issuedAfterJuly4_2025: boolean };
}

interface TaxProfile {
  filingStatus: 'single' | 'mfj';
  wages: number;
  state: 'none' | 'CA' | 'NY' | 'NYC' | 'MA' | 'NJ' | 'custom';
  customState?: { ordinaryRate: number; capitalGainsRate: number; qsbsConforms: boolean };
}`}</code>
        </pre>
        <p>
          Invalid input throws <code>InvalidInputError</code> (a <code>RangeError</code> with{' '}
          <code>.issues</code>). Exit values above $10 trillion are rejected so cents stay exact in
          double precision.
        </p>
      </>
    ),
  },
  {
    slug: 'accuracy',
    title: 'Accuracy & testing',
    group: 'Reference',
    summary: 'How the numbers are verified.',
    body: () => (
      <>
        <h2>Golden cases, to the cent</h2>
        <p>
          A $10M senior loan; Series A $20M invested, 1× non-participating, 5M shares; 5M common; a
          1M option pool. Payouts were worked by hand at $8M, $25M, $30M, $40M, $50M, $54M and
          $100M, and breakpoints asserted at exactly $10M, $30M and $54M. At $100M: debt
          $10,000,000.00; Series A $40,909,090.91; common $40,909,090.91; options $8,181,818.18.
        </p>
        <h2>An independent tax reference</h2>
        <p>
          The test suite holds a second implementation of federal income tax, AMT and NIIT, written
          from the statute and Form 6251 with no code or constants shared. Both must agree on 5,000
          random mixes of salary, equity income and gains in every run. Payroll and state tax are
          covered by hand-computed cases.
        </p>
        <h2>Properties, fuzzed</h2>
        <ul>
          <li>Allocations always sum exactly, in cents, to the exit.</li>
          <li>No holder&apos;s payout ever falls as the exit rises.</li>
          <li>
            A 1× non-participating holder never receives more than max(preference, as-converted).
          </li>
          <li>Payouts are linear between consecutive breakpoints.</li>
        </ul>
        <p>
          Random cap tables include debt, up to four preferred series with participation, caps and
          cumulative dividends, SAFEs and notes. Fuzzing found and fixed a precision edge case:
          exits beyond $10 trillion now raise an error instead of silently losing cents.
        </p>
        <h2>Fixed income</h2>
        <p>
          YTM is checked against par, zero-coupon and textbook bonds within 1e-6; duration and
          convexity against closed forms; DV01 against duration × price × 1bp.
        </p>
      </>
    ),
  },
];

export const DOC_GROUPS = ['Start', 'Method', 'Reference'] as const;
export const docBySlug = (slug: string): DocPage | undefined => DOCS.find((d) => d.slug === slug);
