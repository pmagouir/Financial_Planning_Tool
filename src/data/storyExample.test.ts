import { afterEach, describe, expect, it } from 'vitest';
import { inputs, results } from '../stores/financialPlan';
import { resetPlan } from '../stores/planData';
import {
  EXAMPLE,
  PLAN_ROWS,
  SAVINGS_PATH,
  SHIFT,
  SPEND_VIEWS,
  WITHDRAWAL_PCT,
  YEARS_OF_NEED,
} from './storyExample';

// The Welcome story prints fixed figures. These tests run the example through the live engine, so a
// change to a formula or a default cannot leave the story telling a different number.
const YEAR = new Date().getFullYear();

function run(change: { spend?: number; save?: number; retireAt?: number } = {}) {
  resetPlan();
  const p = { ...EXAMPLE, ...change };
  inputs.set({
    ...inputs.get(),
    currentAge: p.age,
    takeHomePay: p.takeHome,
    monthlySpend: p.spend,
    monthlyContrib: p.save,
    currentPortfolio: p.saved,
    retYear: YEAR + p.retireAt - p.age,
    hasSetRetYear: true,
  });
  const r = results.get();
  const today = (n: number) => Math.round(n / r.inflationMult);
  return { r, number: today(r.requiredPortfolio), savings: today(r.medianPortfolio) };
}

afterEach(() => resetPlan());

describe('Welcome story: every figure matches the engine', () => {
  it('uses the default Social Security amount and plan-to age', () => {
    const { r } = run();
    expect(inputs.get().socialSecurity).toBe(EXAMPLE.socialSecurity);
    expect(inputs.get().planToAge).toBe(EXAMPLE.planTo);
    expect(r.retirementAge).toBe(EXAMPLE.retireAt);
    expect(r.withdrawalRate * (r.withdrawalRate < 1 ? 100 : 1)).toBeCloseTo(WITHDRAWAL_PCT, 2);
  });

  it('chapter 1: Social Security covers whole months, so each tree is one color', () => {
    expect(EXAMPLE.socialSecurity % EXAMPLE.spend).toBe(0);
  });

  it.each(SPEND_VIEWS)('chapter 2: $spend a month', (view) => {
    const { r, number } = run({ spend: view.spend });
    expect(number).toBe(view.number);
    expect(r.annualRetSpend - EXAMPLE.socialSecurity).toBeCloseTo(view.need, 6);
    expect(number / view.need).toBeCloseTo(YEARS_OF_NEED, 2);
  });

  it('chapter 3: the range and the middle line', () => {
    const { r } = run();
    const path = r.mcCone.map((c, k) =>
      [c.p10, c.p50, c.p90].map((v) => Math.round(v / 1.03 ** k))
    );
    expect(path).toEqual(SAVINGS_PATH);
  });

  it('chapter 4: the plan so far, the $300 move, and working to 70', () => {
    const cases = [{}, { spend: SHIFT.spend, save: SHIFT.save }, SHIFT];
    cases.forEach((change, k) => {
      const { r, number, savings } = run(change);
      expect({ number, savings, lasts: Math.round(r.successProbability * 1000) }).toEqual({
        number: PLAN_ROWS[k].number,
        savings: PLAN_ROWS[k].savings,
        lasts: PLAN_ROWS[k].lasts,
      });
    });
    // The $300 comes out of spending and goes into saving, so the budget still balances.
    expect(SHIFT.spend + SHIFT.save).toBe(EXAMPLE.takeHome);
  });
});
