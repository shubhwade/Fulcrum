import type { ConvertibleNote, Safe } from './convertibles';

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
  /**
   * Cumulative dividend that accrues on `invested` and is added to the liquidation
   * preference (e.g. { rate: 0.08, years: 3 }). Non-cumulative dividends are not owed at a
   * liquidation unless declared, so they are not modelled. Undefined = none.
   */
  cumulativeDividend?: { rate: number; years: number; compounding?: boolean };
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
  /** Outstanding post-money SAFEs, treated per the YC post-money SAFE liquidity terms. */
  safes?: Safe[];
  /** Outstanding convertible notes, treated as senior convertible claims at a liquidity event. */
  notes?: ConvertibleNote[];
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
  /**
   * Whole years held before the exit (with `heldLongTerm`): under 1 year the gain is
   * short-term; QSBS tiers use 3 / 4 / 5 years. Default 5.
   */
  yearsHeld?: number;
  /** Qualified Small Business Stock (IRC §1202) eligibility of these shares. */
  qsbs?: { eligible: boolean; issuedAfterJuly4_2025: boolean };
}
