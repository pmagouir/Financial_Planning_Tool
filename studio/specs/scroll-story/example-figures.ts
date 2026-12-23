// Every figure for the example person in storyboard.md, read from the app's own engine.
// Run from the repo root:
//   npx esbuild studio/specs/scroll-story/example-figures.ts --bundle --platform=node --format=esm --outfile=/tmp/ex.mjs --log-level=error && node /tmp/ex.mjs
import { inputs, results } from '../../../src/stores/financialPlan';

const year = new Date().getFullYear();
const base = { ...inputs.get() };
const person = {
  currentAge: 40, takeHomePay: 5500, monthlySpend: 4500, monthlyContrib: 1000,
  currentPortfolio: 100_000, retYear: year + 27, hasSetRetYear: true,
};
const usd = (n: number) => '$' + Math.round(n).toLocaleString('en-US');

function run(label: string, change: object = {}) {
  inputs.set({ ...base, ...person, ...change });
  const r = results.get();
  const t = (n: number) => n / r.inflationMult;
  console.log(`\n${label}`);
  console.log({
    retireAt: r.retirementAge, years: r.retDuration, ratePct: +(r.withdrawalRate * (r.withdrawalRate < 1 ? 100 : 1)).toFixed(3),
    spendYear: usd(r.annualRetSpend), number: usd(t(r.requiredPortfolio)),
    median: usd(t(r.medianPortfolio)), success: r.successProbability, ready: r.planReady && r.resultsValid,
  });
  return r;
}

const r = run('Chapters 1 to 3. The example');
const at67 = r.mcCone[r.mcCone.length - 1];
console.log('at 67, today\'s dollars:', {
  roughMarket: usd(at67.p10 / r.inflationMult), middle: usd(at67.p50 / r.inflationMult),
  strongMarket: usd(at67.p90 / r.inflationMult),
  yearsOfBlocks: +(r.requiredPortfolio / r.inflationMult / 36_000).toFixed(2),
  bridge: r.bridge,
});
// Chapter 3 curve: today's dollars, every third year.
console.table(r.mcCone.filter((_, k) => k % 3 === 0).map((c, k) => {
  const d = Math.pow(1.03, k * 3);
  return { age: 40 + k * 3, rough: Math.round(c.p10 / d), middle: Math.round(c.p50 / d), strong: Math.round(c.p90 / d) };
}));

run('Chapter 2, spend $4,000', { monthlySpend: 4000 });
run('Chapter 2, spend $5,000', { monthlySpend: 5000 });
const shift = { monthlySpend: 4200, monthlyContrib: 1300 };
run('Chapter 4, move $300 from spending to saving', shift);
run('Chapter 4, work to 70', { retYear: year + 30 });
run('Chapter 4, both', { ...shift, retYear: year + 30 });
run('Not used: save $300 more and spend the same', { monthlyContrib: 1300 });
run('Not used: both, work to 69', { ...shift, retYear: year + 29 });
