import { describe, it, expect, beforeEach } from 'vitest';
import { inputs, results } from './financialPlan';
import { setMonthlyContribution } from './planData';

// Stage 4.1 quick start (canonical §2, "Quick-start spending seed"). The Welcome quick start writes
// four existing inputs (currentAge, takeHomePay, monthlyContrib, currentPortfolio) and reads `results`. These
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
function quickStart(age: number, takeHome: number, savings: number, saving = 0) {
  inputs.setKey('currentAge', age);
  inputs.setKey('takeHomePay', takeHome);
  inputs.setKey('monthlyContrib', saving);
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
    projectedPortfolio: r.projectedPortfolio,
    retirementAge: r.retirementAge,
  };
};

describe('4.1 quick start: reference value (canonical §2, hand-checked)', () => {
  // Retiring at 58: Social Security starts at 67 and Medicare at 65, so the number adds a bridge
  // (proxy-fixes R1, R3, R5) of 9 × $18,000 + 7 × 12 × $800 = $229,200 in today's dollars.
  it('age 35, $5,000/mo take-home, $500/mo saved, $20,000 saved, retire at 58 → $1,310,281.08 today', () => {
    inputs.setKey('hasSetRetYear', true);
    inputs.setKey('retYear', CURRENT_YEAR + 23);
    quickStart(35, 5000, 20000, 500);
    const r = results.get();
    expect(r.spendingFromTakeHome).toBe(true);
    expect(r.annualRetSpend).toBe(54000); // (5,000 − 500) × 12
    expect(inputs.get().monthlyContrib).toBe(500); // the projection credits the saving
    expect(inputs.get().hasModifiedContrib).toBe(false);
    expect(r.withdrawalRate).toBeCloseTo(0.0333, 10);
    expect(r.bridge / r.inflationMult).toBeCloseTo(229_200, 6);
    expect(r.requiredPortfolio / r.inflationMult).toBeCloseTo(1_081_081.08 + 229_200, 1);
    expect(r.resultsValid).toBe(true);
  });

  it('saving raises the projection: $500/mo beats $0/mo for the same person', () => {
    quickStart(35, 5000, 20000, 0);
    const none = results.get().projectedPortfolio;
    quickStart(35, 5000, 20000, 500);
    expect(results.get().projectedPortfolio).toBeGreaterThan(none);
  });

  it('with no monthly saving, spending is all of take-home → $1,490,461.26 today', () => {
    inputs.setKey('hasSetRetYear', true);
    inputs.setKey('retYear', CURRENT_YEAR + 23);
    quickStart(35, 5000, 20000);
    const r = results.get();
    expect(r.spendingFromTakeHome).toBe(true);
    expect(r.planReady).toBe(true);
    expect(r.annualRetSpend).toBe(60000); // spending = take-home exactly
    expect(r.retirementAge).toBe(58);
    expect(r.retDuration).toBe(37);
    expect(r.withdrawalRate).toBeCloseTo(0.0333, 10); // 3.42% curve − 0.45 × 0.2% fee
    expect(r.requiredPortfolio / r.inflationMult).toBeCloseTo(1_261_261.26 + 229_200, 1);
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
  it('entering the four values in full-flow order (Step 1 → Step 3 → Step 4) matches', () => {
    quickStart(35, 6200, 48000, 700);
    const fromQuickStart = headline();

    inputs.set({ ...BASE });
    inputs.setKey('takeHomePay', 6200); // Step 1
    inputs.setKey('currentAge', 35); // Step 3
    inputs.setKey('currentPortfolio', 48000); // Step 4
    // A projection override alone no longer funds a contribution from pay.
    inputs.setKey('taxable', 700);
    expect(results.get().fromDeposits).toBe(700);
    expect(headline()).toEqual(fromQuickStart);
  });

  it('typing the same spending into Step 2 and saving into Step 4 by hand gives the same number', () => {
    quickStart(42, 5500, 75000, 400);
    const fromQuickStart = headline();

    inputs.set({ ...BASE });
    inputs.setKey('currentAge', 42);
    inputs.setKey('currentPortfolio', 75000);
    inputs.setKey('hasModifiedContrib', true);
    inputs.setKey('monthlyContrib', 400);
    inputs.setKey('hasModifiedRetirement', true); // a Step 2 slider edit stops all seeding
    for (const k of RET_KEYS) inputs.setKey(k, 0);
    inputs.setKey('retHealth', 203);
    inputs.setKey('retMisc', 5500 - 400 - 203);
    expect(headline()).toEqual(fromQuickStart);
  });

  it('itemizing the same saving in Step 1 (IRA) gives the same number', () => {
    quickStart(38, 5000, 30000, 600);
    const fromQuickStart = headline();

    inputs.set({ ...BASE });
    inputs.setKey('takeHomePay', 5000);
    inputs.setKey('ira', 600); // Step 1 investment line seeds monthlyContrib = 600
    inputs.setKey('currentAge', 38);
    inputs.setKey('currentPortfolio', 30000);
    expect(inputs.get().monthlyContrib).toBe(600);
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

  it('itemizing a Step 1 investment line replaces the quick-start saving', () => {
    quickStart(35, 5000, 0, 900);
    inputs.setKey('ira', 300);
    expect(inputs.get().monthlyContrib).toBe(300);
    expect(results.get().annualRetSpend).toBe(4700 * 12);
  });

  it('saving all of take-home leaves no spending and no plan, not a $0 "success"', () => {
    quickStart(35, 5000, 0, 5000);
    expect(results.get().planReady).toBe(false);
    quickStart(35, 5000, 0, 6000);
    expect(results.get().annualRetSpend).toBe(0);
  });

  it('$0 take-home with an age gives no plan, not a $0 "success"', () => {
    quickStart(35, 0, 10000);
    expect(results.get().planReady).toBe(false);
  });
});

describe('stated monthly spending replaces the take-home guess (canonical §2)', () => {
  const today = () => results.get().requiredPortfolio / results.get().inflationMult;

  it('$6,000/mo take-home guesses $1,417,074; stating $4,500/mo gives $956,716', () => {
    quickStart(40, 6000, 200000);
    expect(results.get().spendingIsGuess).toBe(true);
    expect(today()).toBeCloseTo(54_000 / 0.0391 + 36_000, 2);
    inputs.setKey('monthlySpend', 4500);
    expect(results.get().spendingIsGuess).toBe(false);
    expect(results.get().annualRetSpend).toBe(54_000);
    expect(today()).toBeCloseTo(36_000 / 0.0391 + 36_000, 2);
  });

  it('pay and saving no longer move the number once spending is stated', () => {
    quickStart(40, 6000, 200000);
    inputs.setKey('monthlySpend', 4500);
    const before = today();
    inputs.setKey('takeHomePay', 9000);
    inputs.setKey('monthlyContrib', 1500);
    expect(today()).toBeCloseTo(before, 6);
  });

  it('clearing it restores the guess, and a blank plan stays blank', () => {
    inputs.setKey('monthlySpend', 4500);
    expect(results.get().planReady).toBe(false); // no age yet
    quickStart(40, 6000, 0);
    inputs.setKey('monthlySpend', 0);
    expect(results.get().annualRetSpend).toBe(72_000);
  });

  it('itemized Step 1 spending takes over, and the stated total sizes the missing bills', () => {
    quickStart(40, 6000, 0);
    inputs.setKey('monthlySpend', 4500);
    inputs.setKey('rent', 2000);
    const r = results.get();
    expect(r.spendingFromTakeHome).toBe(false);
    expect(r.estimatedLifestyle).toBe(4500);
    expect(r.retirementMonthlySpend + r.reserve).toBeCloseTo(4500, 6);
  });

  it('changing the projected contribution leaves a stated figure editable', () => {
    quickStart(40, 6000, 0);
    inputs.setKey('monthlySpend', 4500);
    setMonthlyContribution(800);
    expect(inputs.get().hasModifiedRetirement).toBe(false);
    inputs.setKey('monthlySpend', 4000);
    expect(results.get().annualRetSpend).toBe(48_000);
  });
});
