export const GLOSSARY = {
  'liquidation preference':
    'What investors get back first when the company is sold, before common shareholders see anything. A "1x" preference means they get their money back once; "2x" means twice.',
  participating:
    'Participating preferred takes its preference AND then also shares in what is left alongside common. A cap limits its total return.',
  'as-converted':
    "What an investor's preferred shares would be worth if converted to common. Non-participating investors pick whichever is higher: their preference or this.",
  breakpoint:
    'An exit value where the rules change for someone: a loan is fully repaid, a preference is covered, options come into the money or an investor converts to common.',
  AMT: 'Alternative Minimum Tax: a parallel US tax calculation. Exercising ISOs and holding the shares can trigger it, on the gap between the share value and your strike.',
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
