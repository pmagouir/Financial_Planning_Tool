import { afterEach, describe, expect, it } from 'vitest';
import { inputs, results, compareInvesting } from './financialPlan';
import { DEFAULTS } from './storage';
import {
  setMonthlyContribution,
  setRetirementYear,
  exportPlan,
  importPlan,
  restoreStep1Contribution,
} from './planData';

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

describe('Household funding reconciliation', () => {
  it('deducts Quick Start investing once, keeps unknown funding separate from a real gap', () => {
    inputs.set({ ...example, rent: 1500 });
    expect(results.get().unallocated).toBe(3000);
    expect(results.get().currentInvestFromTakeHome).toBe(500);
    expect(compareInvesting(1505)?.funding).toMatchObject({
      extra: 1005,
      shortfall: 0,
      unresolved: 1005,
    });
    inputs.setKey('rent', 4500);
    expect(compareInvesting(1505)?.funding.shortfall).toBe(1005);
    setMonthlyContribution(1505);
    expect(results.get().fundingGap).toBe(1005);
    const backup = exportPlan();
    inputs.set({ ...DEFAULTS });
    expect(importPlan(backup).ok).toBe(true);
    expect(results.get().fundingGap).toBe(1005);
    restoreStep1Contribution();
    expect(inputs.get().monthlyContrib).toBe(500);
    expect(results.get().unallocated).toBe(0);
  });
  it('separates payroll, match and deposits', () => {
    inputs.set({ ...example, rent: 1500, taxable: 300, k401Payroll: 150, employerMatch: 50 });
    expect(results.get()).toMatchObject({
      retirementContribMonthly: 500,
      unallocated: 3200,
      fromDeposits: 300,
      provisional: 0,
    });
    expect(compareInvesting(250)?.funding.reduction).toBe(250);
    expect(compareInvesting(4000)?.funding).toMatchObject({ shortfall: 300, unresolved: 3200 });
  });
  it('leaves legacy overrides unverified instead of assuming they are funded', () => {
    expect(
      importPlan(
        JSON.stringify({
          schemaVersion: 7,
          inputs: { currentAge: 38, monthlyContrib: 750, hasModifiedContrib: true },
        })
      ).ok
    ).toBe(true);
    expect(results.get().funding.unresolved).toBe(750);
  });
});

it('keeps rent-only and unfunded projections provisional', () => {
  inputs.set({ ...example, rent: 1200 });
  expect(results.get().needsFundingReview).toBe(true);
  inputs.set({ ...example, rent: 4500, taxable: 500 });
  expect(results.get().needsFundingReview).toBe(false);
  setMonthlyContribution(900);
  expect(results.get().needsFundingReview).toBe(true);
  restoreStep1Contribution();
  expect(results.get().needsFundingReview).toBe(false);
});
