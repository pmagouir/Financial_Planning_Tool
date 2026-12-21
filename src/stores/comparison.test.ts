import { afterEach, describe, expect, it } from 'vitest';
import { inputs, results, compareInvesting } from './financialPlan';
import { DEFAULTS } from './storage';
import { setMonthlyContribution, setRetirementYear } from './planData';

const year = new Date().getFullYear();
const example = {
  ...DEFAULTS,
  currentAge: 35,
  retYear: year + 30,
  hasSetRetYear: true,
  monthlyContrib: 500,
  currentPortfolio: 100000,
};
afterEach(() => {
  inputs.set({ ...DEFAULTS });
});

describe('Plan comparisons', () => {
  it('previews one change and leaves the saved plan intact', () => {
    inputs.set({ ...example });
    const before = { ...inputs.get() };
    const original = results.get();
    const trial = compareInvesting(1505);
    expect(inputs.get()).toEqual(before);
    expect(trial?.spending).toBe(4500);
    expect(trial?.probability).toBeGreaterThan(original.successProbability);
    setMonthlyContribution(1505);
    expect(results.get().requiredPortfolio).toBe(original.requiredPortfolio);
    expect(results.get().successProbability).toBe(trial?.probability);
  });
  it('rejects invalid previews and past dates', () => {
    inputs.set({ ...example });
    for (const n of [-1, NaN, Infinity, 10000001]) expect(compareInvesting(n)).toBeNull();
    setRetirementYear(year - 5);
    expect(inputs.get().retYear).toBe(year + 30);
  });
  it('asks for review when only the first expense is present', () => {
    for (const patch of [{ rent: 1 }, { rent: 1500 }, { groceries: 400 }]) {
      inputs.set({ ...example, ...patch });
      expect(results.get().reviewSpending).toBe(true);
    }
    inputs.set({ ...example, rent: 4500, taxable: 500 });
    expect(results.get().reviewSpending).toBe(false);
    setMonthlyContribution(1505);
    expect(results.get().fundingGap).toBe(1005);
  });
  it('keeps paycheck deductions and employer matching outside take-home pay', () => {
    for (const patch of [{ k401Payroll: 500 }, { employerMatch: 500 }]) {
      inputs.set({ ...example, monthlyContrib: 0, ...patch });
      expect(results.get().retirementMonthlySpend).toBe(5000);
    }
  });
});
