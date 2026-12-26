import { afterEach, describe, expect, it } from 'vitest';
import {
  inputs,
  results,
  compareInvesting,
  applySource,
  reserveOutcome,
  spendingSensitivity,
} from './financialPlan';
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
describe('Source decisions and spending context', () => {
  it('keeps an independent deposit through match, override, import and reset', () => {
    inputs.set({ ...example, rent: 1700 });
    applySource('k401Payroll', 175, true);
    applySource('employerMatch', 85, true);
    expect(inputs.get().monthlyContrib).toBe(760);
    expect(results.get().unallocated).toBe(2800);
    setMonthlyContribution(920);
    const backup = exportPlan();
    inputs.set({ ...DEFAULTS });
    expect(importPlan(backup).ok).toBe(true);
    restoreStep1Contribution();
    expect(inputs.get().monthlyContrib).toBe(760);
    expect(results.get().fromDeposits).toBe(500);
    applySource('k401Payroll', 0, true);
    applySource('employerMatch', 0, true);
    expect(inputs.get().monthlyContrib).toBe(500);
  });
  it('replaces rather than duplicates an itemized deposit', () => {
    inputs.set({ ...example, rent: 1700 });
    applySource('taxable', 500, false);
    expect(results.get()).toMatchObject({ fromDeposits: 500, provisional: 0, unallocated: 2800 });
  });
  it('checks the two spending paths without mutating the plan', () => {
    inputs.set({ ...example, rent: 1400 });
    const before = { ...inputs.get() };
    const odds = reserveOutcome();
    expect(inputs.get()).toEqual(before);
    expect(odds).not.toBeNull();
    inputs.set({
      ...before,
      hasModifiedRetirement: true,
      retMisc: before.retMisc + results.get().reserve,
    });
    expect(results.get().successProbability).toBe(odds);
    expect(compareInvesting(550)?.needsFundingReview).toBe(true);
  });
  it('distinguishes an unfunded preview from the balanced saved plan', () => {
    inputs.set({ ...example, taxable: 500, rent: 4500 });
    expect(results.get().needsFundingReview).toBe(false);
    expect(compareInvesting(700)?.needsFundingReview).toBe(true);
    setMonthlyContribution(700);
    expect(compareInvesting(500)?.needsFundingReview).toBe(false);
  });
});

describe('Spending sensitivity', () => {
  it('matches both actual budget routes at both investment levels without writing', () => {
    inputs.set({
      ...example,
      rent: 1485,
      takeHomePay: 3975,
      monthlyContrib: 265,
      currentAge: 34,
      retYear: year + 31,
      currentPortfolio: 43500,
    });
    const before = { ...inputs.get() };
    const saved = spendingSensitivity(265),
      preview = spendingSensitivity(525);
    expect(inputs.get()).toEqual(before);
    expect(saved.map((x) => x.spending)).toEqual([1688, 3710]);
    expect(preview[0].probability).toBe(compareInvesting(525)?.probability);
    expect(saved[1].probability).toBe(reserveOutcome());
    inputs.set({
      ...before,
      hasModifiedRetirement: true,
      retMisc: before.retMisc + results.get().reserve,
    });
    expect(preview[1].probability).toBe(compareInvesting(525)?.probability);
    expect(spendingSensitivity(525)).toEqual(preview);
    setMonthlyContribution(525);
    expect(spendingSensitivity(525)).toEqual(preview);
    restoreStep1Contribution();
    expect(spendingSensitivity(265)).toEqual(saved);
  });
  it('keeps contributions outside deposited pay out of both spending bases', () => {
    inputs.set({
      ...example,
      rent: 1300,
      taxable: 300,
      employerMatch: 175,
      k401Payroll: 325,
      monthlyContrib: 800,
    });
    expect(spendingSensitivity(950)[1].spending).toBe(4700);
    expect(spendingSensitivity(-1)).toEqual([]);
    inputs.setKey('rent', 4700);
    expect(spendingSensitivity(950)).toEqual([]);
  });
});

it('a typed spending total counts as a purpose for pay, so nothing is called unassigned', () => {
  inputs.set({
    ...DEFAULTS,
    currentAge: 40,
    takeHomePay: 5500,
    monthlySpend: 4500,
    monthlyContrib: 1000,
    currentPortfolio: 100_000,
  });
  expect(results.get().unassigned).toBe(0);
  expect(results.get().needsFundingReview).toBe(false);
  // Pay that is neither spent nor saved, or spending above pay, still needs a look.
  inputs.setKey('takeHomePay', 6500);
  expect(results.get().unassigned).toBe(1000);
  expect(results.get().needsFundingReview).toBe(true);
  inputs.setKey('takeHomePay', 5000);
  expect(results.get().needsFundingReview).toBe(true);
  // Once bills are itemized, the budget decides again.
  inputs.set({ ...inputs.get(), takeHomePay: 5500, rent: 2000 });
  expect(results.get().unassigned).toBe(2500);
  expect(results.get().needsFundingReview).toBe(true);
});
