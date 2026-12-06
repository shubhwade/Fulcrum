/**
 * Types for SAFEs and convertible notes.
 *
 * NOTE: conversion logic is intentionally DEFERRED (out of MVP scope). These types exist
 * so data can be modelled and round-tripped now; the waterfall does not yet consume them.
 * Convert them to a `PreferredSeries` manually if you need them in an outcome today.
 */
export interface Safe {
  name: string;
  investment: number;
  /** Post-money valuation cap. */
  valuationCap?: number;
  /** Discount as a decimal, e.g. 0.2 for 20%. */
  discount?: number;
  postMoney: boolean;
}

export interface ConvertibleNote {
  name: string;
  principal: number;
  interestRate: number;
  /** ISO date YYYY-MM-DD. */
  issueDate: string;
  /** ISO date YYYY-MM-DD. */
  maturityDate: string;
  valuationCap?: number;
  discount?: number;
}
