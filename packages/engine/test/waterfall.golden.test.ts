/**
 * Golden test, computed by hand.
 *
 * Cap table: $10M senior debt; Series A $20M invested, 1x non-participating, 5M shares;
 * 5M common; 1M options (strike 0, i.e. fully diluted). Fully diluted shares = 11M.
 *
 * - Exit $25M (below preference): debt 10M; A takes all 15M left (its as-converted value
 *   would be 15M x 5/11 = 6.82M, worse); common and options get 0.
 * - Exit $30M (breakpoint: preference fully covered): debt 10M; A 20M; common 0.
 * - Exit $40M: debt 10M; A 20M; residual 10M over 6M common+option shares = $1.6667/share
 *   -> common 8,333,333.33, options 1,666,666.67 (cents reconciled to sum exactly).
 * - Exit $50M (just below conversion): A takes 20M (as-converted would be 5/11 x 40M =
 *   18.18M); residual 20M over 6M shares = $3.3333 -> common 16,666,666.67, options
 *   3,333,333.33.
 * - Exit $54M (breakpoint: conversion). A converts when 5M x P >= 20M, i.e. P = $4, with
 *   equity = 11M x 4 = 44M, so exit = 54M. Indifferent: A 20M, common 20M, options 4M.
 * - Exit $100M (well above): A converts; equity 90M over 11M shares = $8.181818/share
 *   -> A 40,909,090.91; common 40,909,090.91; options 8,181,818.18; debt 10M.
 */
import { describe, expect, it } from 'vitest';
import { computeBreakpoints, runWaterfall } from '../src';
import { golden } from './fixtures';

const amounts = (exit: number): Record<string, number> =>
  Object.fromEntries(runWaterfall(golden, exit).payouts.map((p) => [p.id, p.amount]));

describe('golden waterfall (to the cent)', () => {
  it('pays only debt below the debt claim', () => {
    expect(amounts(8_000_000)).toEqual({
      'debt:0': 8_000_000,
      'preferred:0': 0,
      common: 0,
      options: 0,
    });
  });

  it('exit below the preference: preferred takes everything after debt', () => {
    const r = runWaterfall(golden, 25_000_000);
    expect(amounts(25_000_000)).toEqual({
      'debt:0': 10_000_000,
      'preferred:0': 15_000_000,
      common: 0,
      options: 0,
    });
    expect(r.payouts[1]?.decision).toBe('preference');
    expect(r.pricePerShare).toBe(0);
  });

  it('at the preference breakpoint ($30M)', () => {
    expect(amounts(30_000_000)).toEqual({
      'debt:0': 10_000_000,
      'preferred:0': 20_000_000,
      common: 0,
      options: 0,
    });
  });

  it('between breakpoints ($40M) reconciles cents exactly', () => {
    expect(amounts(40_000_000)).toEqual({
      'debt:0': 10_000_000,
      'preferred:0': 20_000_000,
      common: 8_333_333.33,
      options: 1_666_666.67,
    });
  });

  it('just below conversion ($50M): preferred still prefers its preference', () => {
    expect(amounts(50_000_000)).toEqual({
      'debt:0': 10_000_000,
      'preferred:0': 20_000_000,
      common: 16_666_666.67,
      options: 3_333_333.33,
    });
  });

  it('at the conversion breakpoint ($54M)', () => {
    const r = runWaterfall(golden, 54_000_000);
    expect(r.pricePerShare).toBeCloseTo(4, 12);
    expect(amounts(54_000_000)).toEqual({
      'debt:0': 10_000_000,
      'preferred:0': 20_000_000,
      common: 20_000_000,
      options: 4_000_000,
    });
  });

  it('well above: preferred converts ($100M)', () => {
    const r = runWaterfall(golden, 100_000_000);
    expect(r.payouts[1]?.decision).toBe('convert');
    expect(r.pricePerShare).toBeCloseTo(90 / 11, 12);
    expect(amounts(100_000_000)).toEqual({
      'debt:0': 10_000_000,
      'preferred:0': 40_909_090.91,
      common: 40_909_090.91,
      options: 8_181_818.18,
    });
    expect(r.distributed).toBe(100_000_000);
  });

  it('breakpoints are exactly $10M, $30M and $54M', () => {
    const bps = computeBreakpoints(golden);
    expect(bps.map((b) => b.exitValue)).toEqual([10_000_000, 30_000_000, 54_000_000]);
    expect(bps[0]?.events.map((e) => e.kind)).toEqual(['debt-repaid']);
    expect(bps[1]?.events.map((e) => e.kind)).toEqual(['preference-covered', 'common-starts']);
    expect(bps[2]?.events.map((e) => e.kind)).toEqual(['conversion']);
  });

  it('treats negative exits as zero', () => {
    expect(runWaterfall(golden, -5).distributed).toBe(0);
  });
});
