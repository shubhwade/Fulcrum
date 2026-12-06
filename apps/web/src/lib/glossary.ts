export const GLOSSARY = {
  'liquidation preference':
    'What investors get back first when the company is sold, before common shareholders see anything. A "1x" preference means they get their money back once; "2x" means twice.',
  participating:
    'Participating preferred takes its preference AND then also shares in what is left alongside common. A cap limits its total return.',
  'as-converted':
    "What an investor's preferred shares would be worth if converted to common. Non-participating investors pick whichever is higher: their preference or this.",
  breakpoint:
    'An exit value where the rules change for someone: a loan is fully repaid, a preference is covered, options come into the money or an investor converts to common.',
  AMT: 'Alternative Minimum Tax: a parallel US tax calculation with fewer deductions and a 26/28% rate. Exercising ISOs and holding the shares adds the gap between value and strike to it; large capital gains can trigger it too.',
  'cumulative dividend':
    'A dividend that accrues every year whether or not it is paid, and is owed to the investor at a sale on top of their preference.',
  SAFE: 'Simple Agreement for Future Equity. At a sale before it converts, a post-money SAFE gets the greater of its money back or the shares its valuation cap implies.',
  'convertible note':
    'A loan that converts into shares. At a sale it is repaid (sometimes at a multiple) or converts at its cap, whichever is worth more.',
  QSBS: 'Qualified Small Business Stock (IRC §1202): gains on qualifying startup stock held long enough are partly or fully excluded from federal tax, up to a per-company cap.',
  escrow:
    'Part of the sale price held back after closing to cover claims against the seller. Usually paid out within 12 to 24 months, but not guaranteed.',
  strike: 'The price per share you pay to exercise a stock option.',
  'option pool':
    'Shares set aside for employee stock options. Options are only worth something when the share price is above their strike.',
  seniority: 'Order of repayment. Rank 1 is paid first; equal ranks share pro rata.',
  ytm: 'Yield to maturity: the single annual return that makes all future coupons and the face value, discounted, equal the price you pay today.',
  duration:
    'Modified duration: roughly the % change in price for a 1 percentage-point change in yield.',
  'accrued interest':
    'Interest earned since the last coupon date. A buyer pays it to the seller on top of the quoted (clean) price.',
  'current yield': 'Annual coupon divided by the price. Ignores any gain or loss at maturity.',
} as const;

export type GlossaryTerm = keyof typeof GLOSSARY;
