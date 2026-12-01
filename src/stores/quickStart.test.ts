import { describe, it, expect, beforeEach } from 'vitest';
import { inputs, results } from './financialPlan';

// Stage 4.1 quick start (canonical §2, "Quick-start spending seed"). The Welcome quick start writes
// three existing inputs — currentAge, takeHomePay, currentPortfolio — and reads `results`. These
// tests prove it is the main engine, not a second one: the same inputs entered through the full
// flow give the same number.
const CURRENT_YEAR = new Date().getFullYear();
const BASE = { ...inputs.get() }; // real defaults, fee included

beforeEach(() => {
  localStorage.clear();
  inputs.set({ ...BASE });
});

const RET_KEYS = [
  'retHousing',
  'retTransport',
  'retGroceries',
  'retHealth',
  'retChild',
  'retIns',
  'retDebt',
  'retEnt',
  'retDining',
  'retPersonal',
  'retMisc',
] as const;

// Exactly what the Welcome quick start does.
function quickStart(age: number, takeHome: number, savings: number) {
  inputs.setKey('currentAge', age);
  inputs.setKey('takeHomePay', takeHome);
  inputs.setKey('currentPortfolio', savings);
}

// The headline numbers every screen reads.
const headline = () => {
  const r = results.get();
  return {
    annualRetSpend: r.annualRetSpend,
    withdrawalRate: r.withdrawalRate,
    requiredPortfolio: r.requiredPortfolio,
    medianPortfolio: r.medianPortfolio,
    successProbability: r.successProbability,
    monthlyShortfall: r.monthlyShortfall,
    retirementAge: r.retirementAge,
  };
};

describe('4.1 quick start: reference value (canonical §2, hand-checked)', () => {
  it('age 35, $5,000/mo take-home, $20,000 saved, 23 years out → $1,261,261.26 today', () => {
    inputs.setKey('retYear', CURRENT_YEAR + 23);
    quickStart(35, 5000, 20000);
    const r = results.get();
    expect(r.spendingFromTakeHome).toBe(true);
    expect(r.planReady).toBe(true);
    expect(r.annualRetSpend).toBe(60000); // spending = take-home exactly
    expect(r.retirementAge).toBe(58);
    expect(r.retDuration).toBe(37);
    expect(r.withdrawalRate).toBeCloseTo(0.0333, 10); // 3.42% curve − 0.45 × 0.2% fee
    expect(r.requiredPortfolio / r.inflationMult).toBeCloseTo(1_261_261.26, 1);
    expect(r.resultsValid).toBe(true);
  });

  it('the Medicare floor is carved out of take-home, not added on top', () => {
    quickStart(40, 4000, 0);
    const i = inputs.get();
    expect(i.retHealth).toBe(203);
    expect(i.retMisc).toBe(3797);
    expect(results.get().healthBelowMedicareFloor).toBe(false);
    const label = results.get().categoryBreakdown.find((c) => c.retKey === 'retMisc')?.label;
    expect(label).toBe('Take-home pay, not itemized');
  });
});

describe('4.1 quick start: same inputs in the full flow give the same number', () => {
  it('entering the three values in full-flow order (Step 1 → Step 3 → Step 4) matches', () => {
    quickStart(35, 6200, 48000);
    const fromQuickStart = headline();

    inputs.set({ ...BASE });
    inputs.setKey('takeHomePay', 6200); // Step 1
    inputs.setKey('currentAge', 35); // Step 3
    inputs.setKey('currentPortfolio', 48000); // Step 4
    expect(headline()).toEqual(fromQuickStart);
  });

  it('typing the same retirement spending into Step 2 by hand gives the same number', () => {
    quickStart(42, 5500, 75000);
    const fromQuickStart = headline();

    inputs.set({ ...BASE });
    inputs.setKey('currentAge', 42);
    inputs.setKey('currentPortfolio', 75000);
    inputs.setKey('hasModifiedRetirement', true); // a Step 2 slider edit stops all seeding
    for (const k of RET_KEYS) inputs.setKey(k, 0);
    inputs.setKey('retHealth', 203);
    inputs.setKey('retMisc', 5500 - 203);
    expect(headline()).toEqual(fromQuickStart);
  });
});

describe('4.1 quick start: guards', () => {
  it('a blank plan stays blank: no age means no seed (errors.md row 16)', () => {
    const r = results.get();
    expect(inputs.get().takeHomePay).toBeGreaterThan(0); // the default take-home alone...
    expect(r.spendingFromTakeHome).toBe(false); // ...never seeds spending
    expect(r.annualRetSpend).toBe(0);
    expect(r.planReady).toBe(false);
  });

  it('itemizing any Step 1 spending replaces the seed with the category seed', () => {
    quickStart(35, 5000, 20000);
    inputs.setKey('rent', 1500);
    const r = results.get();
    expect(r.spendingFromTakeHome).toBe(false);
    expect(inputs.get().retMisc).toBe(0);
    expect(inputs.get().retHousing).toBe(1500);
    expect(r.annualRetSpend).toBe((1500 + 203) * 12); // rent + Medicare floor
  });

  it('money invested from take-home is not counted as spending (budget identity)', () => {
    quickStart(35, 5000, 0);
    inputs.setKey('ira', 500);
    expect(results.get().annualRetSpend).toBe(4500 * 12);
  });

  it('a Step 2 edit freezes the retirement categories', () => {
    quickStart(35, 5000, 0);
    inputs.setKey('hasModifiedRetirement', true);
    inputs.setKey('takeHomePay', 9000);
    expect(results.get().annualRetSpend).toBe(60000);
    expect(results.get().spendingFromTakeHome).toBe(false);
  });

  it('$0 take-home with an age gives no plan, not a $0 "success"', () => {
    quickStart(35, 0, 10000);
    expect(results.get().planReady).toBe(false);
  });
});
