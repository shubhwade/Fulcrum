/**
 * Core domain types. All money values are in a single currency unit (e.g. USD) as
 * plain numbers; the engine is currency-agnostic. Share counts are plain numbers.
 */

/** A tranche of debt. Debt is always paid before any equity. */
export interface DebtTranche {
  name: string;
  /** Outstanding principal. */
  principal: number;
  /** 1 = most senior. Tranches with equal seniority are paid pari passu (pro rata to claim). */
  seniority: number;
  /** Informational annual rate (e.g. 0.08). Not used to compute a claim; see `accruedInterest`. */
  interestRate?: number;
  /** Interest accrued and unpaid at exit; added to the claim. Defaults to 0. */
  accruedInterest?: number;
}

/** A series of convertible preferred stock. */
export interface PreferredSeries {
  name: string;
  /** Capital invested in this series. */
  invested: number;
  /** Shares of this series, on an as-converted-to-common basis (1:1 conversion assumed). */
  shares: number;
  /** Liquidation preference multiple, e.g. 1 for 1x. Preference = prefMultiple x invested. */
  prefMultiple: number;
  /** Participating preferred takes its preference AND shares in the residual as if converted. */
  participating: boolean;
  /**
   * Participation cap as a multiple of `invested`, covering the TOTAL return
   * (preference + participation), e.g. 3 for a 3x cap. Undefined = uncapped.
   * Only meaningful when `participating` is true.
   */
  participationCap?: number;
  /** 1 = most senior. Series with equal rank are paid pari passu (pro rata to preference). */
  seniorityRank: number;
}

export interface CapTable {
  debt: DebtTranche[];
  preferred: PreferredSeries[];
  /** Issued common shares (founders, employees with exercised/settled stock, etc). */
  commonShares: number;
  /** Options outstanding in the pool (granted and assumed exercisable at exit). */
  optionPoolShares: number;
  /**
   * Weighted-average strike of the option pool. Options exercise only when the common
   * price per share exceeds this strike, and receive (price - strike) per option.
   * Defaults to 0, i.e. the pool behaves as fully diluted common.
   */
  optionPoolStrike?: number;
}

export type GrantType = 'ISO' | 'NSO' | 'RSU';

/** The user's own equity grant. Its shares are assumed to be INCLUDED in the cap table
 * (in `commonShares` or `optionPoolShares`); the grant is a view onto a slice of it. */
export interface Grant {
  type: GrantType;
  shares: number;
  /** Exercise price per share. Use 0 for RSUs. */
  strike: number;
  /**
   * Set when the shares were acquired (options exercised / RSUs vested) BEFORE the exit
   * and held long enough for long-term capital-gains treatment (and, for ISOs, a
   * qualifying disposition). `fmvAtAcquisition` is the fair market value per share on
   * that date. When omitted, acquisition is assumed to happen at the exit itself
   * (same-day exercise-and-sale / settlement).
   */
  heldLongTerm?: { fmvAtAcquisition: number };
}

/**
 * Simplified tax parameters. These are ESTIMATES for illustration only, not tax
 * advice. Rates are decimals (0.37 = 37%).
 */
export interface TaxParams {
  /** Marginal federal ordinary-income rate. */
  ordinaryRate: number;
  /** Federal long-term capital gains rate. */
  ltcgRate: number;
  /** Net Investment Income Tax applied to capital gains. */
  niitRate: number;
  /** Flat AMT rate applied to the ISO bargain element above `amtExemption`. */
  amtRate: number;
  /** AMT exemption amount (simplified: no phase-out modelled). */
  amtExemption: number;
  /** Flat state/local rate applied to all income and gains. */
  stateRate: number;
  /** Employee payroll tax (Medicare incl. additional Medicare) on wage income (RSU, NSO). */
  payrollRate: number;
}
