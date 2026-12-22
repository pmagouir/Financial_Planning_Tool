// Runs the app's real engine over cases.json and writes engine.json. No formulas live here.
import { readFileSync, writeFileSync } from 'node:fs';
import { inputs, results } from '../../../src/stores/financialPlan';
import { DEFAULTS } from '../../../src/stores/storage';
import { compoundSchedule } from '../../../src/stores/compound';

const dir = process.argv[2];
if (process.argv[3] === '--defaults') {
  // retYear and similar app defaults, so the spec's readers see every input spelled out.
  writeFileSync(`${dir}/defaults.json`, JSON.stringify(DEFAULTS, null, 1));
  process.exit(0);
}
const file = JSON.parse(readFileSync(`${dir}/cases.json`, 'utf8'));
const RealDate = Date;
const setYear = (year: number) => {
  class Fixed extends RealDate {
    constructor() {
      super(year, 6, 1);
    }
  }
  globalThis.Date = Fixed as DateConstructor;
};

const RET = ['retHousing','retTransport','retGroceries','retHealth','retChild','retIns','retDebt','retEnt','retDining','retPersonal','retMisc'] as const; // prettier-ignore
const plans = file.plans.map((c: { id: string; currentYear: number; inputs: object }) => {
  setYear(c.currentYear);
  inputs.set({ ...DEFAULTS });
  inputs.set({ ...DEFAULTS, ...c.inputs });
  const i = inputs.get();
  const r = results.get();
  const pay = (o: typeof r.debt.avalanche) => ({ months: o.months, interest: o.totalInterest });
  return {
    id: c.id,
    seeded: { retYear: i.retYear, monthlyContrib: i.monthlyContrib, ...Object.fromEntries(RET.map((k) => [k, i[k]])) }, // prettier-ignore
    number: {
      yearsToRetirement: r.yearsToRet, inflationMultiple: r.inflationMult, retirementLength: r.retDuration,
      withdrawalRate: r.withdrawalRate, spendPerYear: r.annualRetSpend, need: r.futureAnnualNeed,
      income: r.futureIncome, netNeed: r.netNeed, bridge: r.bridge, required: r.requiredPortfolio,
    }, // prettier-ignore
    projection: {
      projected: r.projectedPortfolio, gap: r.gap, starter100: r.starter100FV,
      typicalCompoundReturn: r.typicalCompoundReturn, contributions: r.monthlyByYear,
      referenceSeries: r.netWorthData.map((d) => d.netWorth),
    }, // prettier-ignore
    simulation: {
      success: r.successProbability, median: r.medianPortfolio, p75: r.p75AtRetirement,
      p10Depletion: r.p10DepletionYear, earlyLossShare: r.earlyLossShare,
      earlyLossSuccess: r.earlyLossSuccess, earlyGainSuccess: r.earlyGainSuccess,
      medianGap: r.medianGap, extraMonthly: r.monthlyShortfall,
      cone10: r.mcNetWorthCone.map((p) => p.p10), cone50: r.mcNetWorthCone.map((p) => p.p50),
      cone90: r.mcNetWorthCone.map((p) => p.p90),
    }, // prettier-ignore
    budget: {
      fixed: r.currentFixed, fromDeposits: r.fromDeposits, investFromPay: r.currentInvestFromTakeHome,
      savings: r.currentSavings, guiltFree: r.currentGuiltFree, allocated: r.totalAllocated,
      unallocated: r.unallocated, contributionsTotal: r.retirementContribMonthly,
      savingsRate: r.savingsRate.pct, lifestyle: r.estimatedLifestyle, starter: r.safetyNet.starterTarget,
      full: r.safetyNet.fullTarget, monthsToStarter: r.safetyNet.monthsToStarter,
      monthsToFull: r.safetyNet.monthsToFull, lifeInsurance: r.lifeInsurance.need,
    }, // prettier-ignore
    debt: { avalanche: pay(r.debt.avalanche), snowball: pay(r.debt.snowball) },
    levers: r.levers && {
      retireLaterYears: r.levers.retireLater.years, retireLaterSuccess: r.levers.retireLater.odds,
      claimAt70Success: r.levers.claimAt70?.odds ?? null, spendLessSuccess: r.levers.spendLess.odds,
    }, // prettier-ignore
  };
});
const calculator = file.calculator.map((c: Record<string, number>) => ({
  id: c.id,
  balances: compoundSchedule(c.initial, c.monthly, c.rate, c.years).map((x) => x.total),
}));
writeFileSync(`${dir}/engine.json`, JSON.stringify({ plans, calculator }));
console.log(plans.length, 'plans written');
