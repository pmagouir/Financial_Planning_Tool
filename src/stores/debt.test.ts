import { describe, it, expect, beforeEach } from 'vitest';
import { PAYOFF_CAP_MONTHS, minBelowInterest, payoffPriority, simulatePayoff } from './debt';
import { inputs, results } from './financialPlan';
import { DEFAULTS } from './storage';

// Debt payoff (canonical §13, FAM-10). Reference values were hand-checked 2026-12-02 with an
// independent decimal implementation and month 1 by hand; they are LOCKED.

const REF = [
  { id: 'card', name: 'Card', balance: 3000, apr: 24, minPayment: 90 },
  { id: 'car', name: 'Car loan', balance: 8000, apr: 6, minPayment: 200 },
  { id: 'store', name: 'Store card', balance: 1000, apr: 18, minPayment: 40 },
];

describe('three-debt reference (canonical §13)', () => {
  it('highest rate first: card, store, car; debt-free in month 25, $1,217.20 interest', () => {
    const r = simulatePayoff(REF, 200, 'avalanche');
    expect(r.priority).toEqual([0, 2, 1]);
    expect(r.months).toBe(25);
    expect(r.payoffMonths).toEqual([12, 25, 14]);
    expect(r.totalInterest).toBeCloseTo(1217.2, 2);
  });

  it('smallest balance first: store, card, car; debt-free in month 26, $1,267.24 interest', () => {
    const r = simulatePayoff(REF, 200, 'snowball');
    expect(r.priority).toEqual([2, 0, 1]);
    expect(r.months).toBe(26);
    expect(r.payoffMonths).toEqual([14, 26, 5]);
    expect(r.totalInterest).toBeCloseTo(1267.24, 2);
  });

  it('month 1 by hand: $115 interest across the three debts', () => {
    // One month only: a payment large enough to close everything after month 1's interest.
    const r = simulatePayoff(REF, 12_115, 'avalanche');
    expect(r.months).toBe(1);
    expect(r.totalInterest).toBeCloseTo(115, 10); // 60 + 40 + 15
  });

  it('with no extra, the rollover alone pays all three off in month 46', () => {
    for (const order of ['avalanche', 'snowball'] as const) {
      const r = simulatePayoff(REF, 0, order);
      expect(r.months).toBe(46);
      expect(r.totalInterest).toBeCloseTo(3035.52, 2);
    }
  });
});

describe('rollover', () => {
  it("a paid-off debt's minimum moves to the next target", () => {
    const zero = (id: string, balance: number) => ({
      id,
      name: id,
      balance,
      apr: 0,
      minPayment: 50,
    });
    // A closes in month 2; from month 3 B gets 100 a month: 900 left → month 11 (alone: 20).
    const r = simulatePayoff([zero('a', 100), zero('b', 1000)], 0, 'snowball');
    expect(r.payoffMonths).toEqual([2, 11]);
    expect(simulatePayoff([zero('b', 1000)], 0, 'snowball').months).toBe(20);
  });

  it('a payoff that leaves money over in a month spills to the next target that month', () => {
    const r = simulatePayoff(
      [
        { id: 'a', name: 'A', balance: 100, apr: 0, minPayment: 10 },
        { id: 'b', name: 'B', balance: 1000, apr: 0, minPayment: 10 },
      ],
      500,
      'snowball'
    );
    // Month 1: 520 paid → A closes (100) and B gets 420 → B = 580; month 2: 520 → 60; month 3.
    expect(r.payoffMonths).toEqual([1, 3]);
    expect(r.totalInterest).toBe(0);
  });
});

describe('minimums below interest', () => {
  const D = { id: 'x', name: 'X', balance: 10000, apr: 24, minPayment: 150 };

  it('is flagged when the minimum does not cover a month of interest', () => {
    expect(minBelowInterest(D)).toBe(true);
    expect(minBelowInterest({ ...D, minPayment: 201 })).toBe(false);
  });

  it('never pays off: capped at 600 months and reported null, never a number', () => {
    const r = simulatePayoff([D], 0, 'avalanche');
    expect(PAYOFF_CAP_MONTHS).toBe(600);
    expect(r.months).toBeNull();
    expect(r.totalInterest).toBeNull();
    expect(r.payoffMonths).toEqual([null]);
  });

  it('$100 extra closes it in month 82 with $10,318.98 interest', () => {
    const r = simulatePayoff([D], 100, 'avalanche');
    expect(r.months).toBe(82);
    expect(r.totalInterest).toBeCloseTo(10318.98, 2);
  });
});

describe('edge cases', () => {
  it('zero debts: 0 months, $0 interest', () => {
    expect(simulatePayoff([], 300, 'avalanche')).toEqual({
      order: 'avalanche',
      months: 0,
      totalInterest: 0,
      payoffMonths: [],
      priority: [],
    });
  });

  it('ties: rate ties go to the smaller balance, balance ties to the higher rate, then list order', () => {
    const t = [
      { id: 'a', name: 'A', balance: 500, apr: 10, minPayment: 0 },
      { id: 'b', name: 'B', balance: 300, apr: 10, minPayment: 0 },
      { id: 'c', name: 'C', balance: 300, apr: 20, minPayment: 0 },
    ];
    expect(payoffPriority(t, 'avalanche')).toEqual([2, 1, 0]);
    expect(payoffPriority(t, 'snowball')).toEqual([2, 1, 0]);
  });
});

describe('results.debt (engine wiring)', () => {
  beforeEach(() => inputs.set({ ...DEFAULTS }));
  const d = () => results.get().debt;

  it('defaults: no debts, highest rate first, no flag', () => {
    expect(d().count).toBe(0);
    expect(d().order).toBe('avalanche');
    expect(d().highRateDebt).toBe(false);
    expect(d().avalanche.months).toBe(0);
    expect(d().snowballExtraInterest).toBe(0);
  });

  it('the reference: snowball costs $50.05 more and finishes 1 month later', () => {
    inputs.setKey('debts', REF);
    inputs.setKey('debtExtra', 200);
    expect(d().totalBalance).toBe(12000);
    expect(d().totalMinimums).toBe(330);
    expect(d().snowballExtraInterest).toBeCloseTo(50.0461, 4);
    expect(d().snowballExtraMonths).toBe(1);
    inputs.setKey('debtSnowball', true);
    expect(d().order).toBe('snowball');
  });

  it('debts with no balance are left out of the run', () => {
    inputs.setKey('debts', [
      ...REF,
      { id: 'z', name: 'Paid', balance: 0, apr: 30, minPayment: 50 },
    ]);
    inputs.setKey('debtExtra', 200);
    expect(d().count).toBe(3);
    expect(d().avalanche.months).toBe(25);
  });

  it('a debt that never pays off: both orders null and the difference null', () => {
    inputs.setKey('debts', [{ id: 'x', name: 'X', balance: 10000, apr: 24, minPayment: 150 }]);
    expect(d().neverPaysOff).toBe(true);
    expect(d().minBelowInterestIds).toEqual(['x']);
    expect(d().snowballExtraInterest).toBeNull();
    expect(d().snowballExtraMonths).toBeNull();
    expect(results.get().resultsValid).toBe(true);
  });
});
