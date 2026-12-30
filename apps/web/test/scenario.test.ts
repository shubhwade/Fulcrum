import { MAX_EXIT_VALUE } from '@fulcrum/engine';
import { describe, expect, it } from 'vitest';
import { formatCompactUSD, parseHumanNumber } from '../src/lib/format';
import {
  DEFAULT_SCENARIO,
  MAX_BOND_YEARS,
  decodeScenario,
  encodeScenario,
  hashForScenario,
  scenarioFromHash,
} from '../src/lib/scenario';

describe('scenario URL encoding', () => {
  it('round-trips the default scenario', () => {
    const r = decodeScenario(encodeScenario(DEFAULT_SCENARIO));
    expect(r).toEqual({ ok: true, scenario: DEFAULT_SCENARIO });
  });

  it('round-trips through the hash, including optional fields and unicode names', () => {
    const s = structuredClone(DEFAULT_SCENARIO);
    s.grant = { type: 'NSO', shares: 1234, strike: 0.25, heldLongTerm: { fmvAtAcquisition: 3 } };
    s.cap.preferred.push({
      name: 'Série B ✨',
      invested: 1,
      shares: 2,
      prefMultiple: 1.5,
      participating: true,
      participationCap: 3,
      seniorityRank: 1,
    });
    s.tab = 'fixed';
    s.grant.yearsHeld = 4;
    s.grant.qsbs = { eligible: true, issuedAfterJuly4_2025: true };
    s.cap.safes = [{ name: 'Seed', investment: 500_000, valuationCap: 8_000_000 }];
    s.cap.notes = [
      {
        name: 'Bridge',
        principal: 250_000,
        interestRate: 0.06,
        yearsAccrued: 1,
        valuationCap: 9_000_000,
      },
    ];
    s.tax = {
      filingStatus: 'mfj',
      wages: 350_000,
      state: 'custom',
      customState: { ordinaryRate: 0.05, capitalGainsRate: 0.07, qsbsConforms: false },
    };
    s.deal = { cash: 2_000_000, transactionFees: 1_500_000, escrowRate: 0.1 };
    const r = scenarioFromHash(hashForScenario(s));
    expect(r).toEqual({ ok: true, scenario: s });
  });

  it('rejects links from the previous scenario version', () => {
    const old = { ...DEFAULT_SCENARIO, v: 1 };
    expect(decodeScenario(encodeScenario(old as unknown as typeof DEFAULT_SCENARIO)).ok).toBe(
      false,
    );
  });

  it('rejects garbage and invalid values', () => {
    expect(decodeScenario('%%%').ok).toBe(false);
    const bad = structuredClone(DEFAULT_SCENARIO);
    bad.cap.commonShares = -5;
    expect(decodeScenario(encodeScenario(bad)).ok).toBe(false);
  });

  it('keeps absurd values in a link from freezing the page', () => {
    const s = structuredClone(DEFAULT_SCENARIO);
    s.exit = 1e300;
    s.bond.periods = 1e12;
    const r = decodeScenario(encodeScenario(s));
    expect(r.ok && r.scenario.exit).toBe(MAX_EXIT_VALUE);
    expect(r.ok && r.scenario.bond.periods).toBe(MAX_BOND_YEARS * s.bond.freq);
  });

  it('returns null when there is no scenario in the hash', () => {
    expect(scenarioFromHash('')).toBeNull();
  });
});

describe('formatting', () => {
  it('parses human numbers', () => {
    expect(parseHumanNumber('$1.5m')).toBe(1_500_000);
    expect(parseHumanNumber('20k')).toBe(20_000);
    expect(parseHumanNumber('1,234')).toBe(1234);
    expect(parseHumanNumber('2.5B')).toBe(2_500_000_000);
    expect(parseHumanNumber('abc')).toBeNull();
  });
  it('formats compact money', () => {
    expect(formatCompactUSD(120_000_000)).toBe('$120M');
    expect(formatCompactUSD(12_500_000)).toBe('$12.5M');
    expect(formatCompactUSD(950_000)).toBe('$950K');
    expect(formatCompactUSD(1_250_000_000)).toBe('$1.25B');
  });
});
