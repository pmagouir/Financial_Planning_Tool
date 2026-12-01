import { computed } from 'nanostores';
import {
  DEFAULTS,
  createPersistentInputs,
  sanitizeInputs,
  type FinancialInputs,
  type InputKey,
} from './storage';

export type { FinancialInputs };

// 1. STATE: All inputs, persisted to localStorage so a refresh never wipes progress (errors.md
// row 3). Every stored value is decoded in try/catch and validated against the input schema at
// load; a bad value falls back to its default and is listed by planData.lastLoadRepairs().
export const inputs = createPersistentInputs();

// ── Spending categories: ONE mapping from Step 1 fields to the 11 retirement categories ──────
// The smart-default seed and the exported per-category breakdown both read this table, so Step 2
// and Step 5 can never re-sum a category differently (errors.md rows 22/32). Every Step 1 spending
// field (Fixed Costs + Guilt-Free Spending) lands in exactly one category. Banking fees join Misc
// (2026-12-01): they continue in retirement and were previously counted in no category, so the
// Step 2 "today" total did not reconcile with Step 1.
type RetKey =
  | 'retHousing'
  | 'retTransport'
  | 'retGroceries'
  | 'retHealth'
  | 'retChild'
  | 'retIns'
  | 'retDebt'
  | 'retEnt'
  | 'retDining'
  | 'retPersonal'
  | 'retMisc';

interface SpendingCategory {
  key: string;
  label: string;
  retKey: RetKey;
  fields: readonly InputKey[];
  seedRatio: number; // smart-default multiplier from today's spending (canonical §2 seeding)
}

const SPENDING_CATEGORIES: readonly SpendingCategory[] = [
  {
    key: 'housing',
    label: 'Housing',
    retKey: 'retHousing',
    fields: ['rent', 'propTax', 'utilities', 'internet', 'phone'],
    seedRatio: 1,
  },
  {
    key: 'transport',
    label: 'Transport',
    retKey: 'retTransport',
    fields: ['carPayment', 'carIns', 'gas', 'carMaint', 'metro'],
    seedRatio: 0.5,
  },
  {
    key: 'food',
    label: 'Groceries',
    retKey: 'retGroceries',
    fields: ['groceries', 'household'],
    seedRatio: 1,
  },
  {
    key: 'health',
    label: 'Healthcare',
    retKey: 'retHealth',
    fields: ['healthIns'],
    seedRatio: 1.3,
  },
  { key: 'child', label: 'Childcare', retKey: 'retChild', fields: ['childcare'], seedRatio: 0.1 },
  { key: 'ins', label: 'Insurance', retKey: 'retIns', fields: ['otherIns'], seedRatio: 1.1 },
  { key: 'debt', label: 'Debt Payments', retKey: 'retDebt', fields: ['debtMin'], seedRatio: 0.2 },
  {
    key: 'ent',
    label: 'Entertainment',
    retKey: 'retEnt',
    fields: ['ent', 'travel', 'hobbies'],
    seedRatio: 1.2,
  },
  { key: 'dining', label: 'Dining Out', retKey: 'retDining', fields: ['dining'], seedRatio: 0.7 },
  {
    key: 'personal',
    label: 'Personal',
    retKey: 'retPersonal',
    fields: ['personal', 'clothes', 'gifts', 'dev'],
    seedRatio: 1,
  },
  {
    key: 'misc',
    label: 'Misc',
    retKey: 'retMisc',
    fields: ['tech', 'homeImp', 'subscriptions', 'misc', 'banking'],
    seedRatio: 0.8,
  },
];

const sumFields = (i: FinancialInputs, fields: readonly InputKey[]): number =>
  fields.reduce((acc, f) => acc + (i[f] as number), 0);

// Ratio-1 categories carry today's figure exactly; scaled ones round to whole dollars.
const seedValue = (today: number, ratio: number): number =>
  ratio === 1 ? today : Math.round(today * ratio);

// Contribution seed (canonical §3 note, 2026-12-01): retirement-directed accounts only.
// Emergency savings, 529 deposits and life-insurance premiums stay in the Step 1 Investments
// bucket but are not projected as retirement assets (ENG-V-08).
const retirementContribution = (i: FinancialInputs): number =>
  i.k401 + i.employerMatch + i.ira + i.hsa + i.taxable;

// 2. LOGIC: Smart defaults. Two independent guards (ENG-V-09, QA-R-07):
//   - retirement categories are seeded from Step 1 until hasModifiedRetirement;
//   - monthlyContrib is seeded from retirement-directed accounts until hasModifiedContrib.
// Touching a retirement slider never freezes the contribution seed.
inputs.subscribe((raw) => {
  const val = sanitizeInputs(raw, new Date().getFullYear());

  if (!val.hasModifiedRetirement) {
    for (const cat of SPENDING_CATEGORIES) {
      inputs.setKey(cat.retKey, seedValue(sumFields(val, cat.fields), cat.seedRatio));
    }
  }

  // Seed monthly contribution — but ONLY until the user takes manual control. errors.md row 7:
  // a value hand-entered in Step 4 sets hasModifiedContrib, after which this sync never clobbers
  // it again. Defaults seed; intent wins.
  const retirementInvest = retirementContribution(val);
  if (retirementInvest > 0 && !val.hasModifiedContrib) {
    inputs.setKey('monthlyContrib', retirementInvest);
  }
});

// ── Canonical projection engine (canonical §3, ratified 2026-06-06) ──────────────
// THE single projection in the app. Every screen reads from this — no component
// recomputes a projection (errors.md row 2).
//
// Month-by-month simulation at the EFFECTIVE monthly rate m = (1+annualRate)^(1/12) − 1,
// so (1+m)^12 = 1+annualRate exactly and the displayed annual return stays honest.
// Contributions post end-of-month, step up by contribGrowth once per year, and stop
// after `yearsContributing` years. Returns end-of-year balances; index 0 = today,
// length = yearsToRet + 1.
//
// Validated in WolframAlpha 2026-06-06: PV $100k, $1,000/mo, g 3%, r 7%, 25 yr →
// lump $542,743.26, contributions $1,031,790.90, total $1,574,534.16 (canonical §5).
function projectAccumulation(
  annualRate: number, // decimal, e.g. 0.07
  currentPortfolio: number,
  monthlyContrib: number,
  contribGrowth: number, // decimal, e.g. 0.03
  yearsToRet: number,
  yearsContributing: number
): number[] {
  const m = Math.pow(1 + annualRate, 1 / 12) - 1;
  const contributingMonths = yearsContributing * 12;
  const series: number[] = [currentPortfolio];
  let balance = currentPortfolio;
  let globalMonth = 0;

  for (let year = 1; year <= yearsToRet; year++) {
    for (let monthInYear = 0; monthInYear < 12; monthInYear++) {
      globalMonth += 1;
      balance *= 1 + m; // grow one month
      if (globalMonth <= contributingMonths) {
        // end-of-month contribution
        const stepUps = Math.floor((globalMonth - 1) / 12);
        balance += monthlyContrib * Math.pow(1 + contribGrowth, stepUps);
      }
    }
    series.push(balance);
  }
  return series;
}

// ── Monte Carlo stochastic layer (canonical §10) ────────────────────────────────
// Seeded so identical inputs always produce identical bands and success rate
// (reproducible, testable, no render flicker — canonical §10.3).
const MC_TRIALS = 1000;
const MC_SEED = 0x9e3779b9;
const SIGMA_ACCUM = 0.16; // canonical §10.2 (S&P long-run σ, trimmed)
const SIGMA_RET = 0.1; // canonical §10.2 (60/40 σ)

// mulberry32 — small deterministic PRNG, uniform [0,1).
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Standard normal via Box–Muller from a uniform generator.
function makeNormal(rand: () => number): () => number {
  return function () {
    let u1 = rand();
    const u2 = rand();
    if (u1 < 1e-12) u1 = 1e-12;
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  };
}

// Lognormal annual gross-return params, moment-matched to arithmetic mean (1+mu)
// and volatility sigma so E[G]=1+mu, Var[G]=sigma^2 exactly (canonical §10.1).
function lognormalParams(mu: number, sigma: number): { nu: number; s: number } {
  const M = 1 + mu;
  const s2 = Math.log(1 + (sigma * sigma) / (M * M));
  return { nu: Math.log(M) - s2 / 2, s: Math.sqrt(s2) };
}

interface PercentilePoint {
  year: number;
  p10: number;
  p50: number;
  p90: number;
}
interface MonteCarloResult {
  successProbability: number; // fraction of trials surviving the full retirement
  cone: PercentilePoint[]; // accumulation percentile bands (Step 4)
  medianPortfolio: number; // p50 balance at retirement
  netWorthCone: PercentilePoint[]; // FULL lifecycle bands incl. drawdown (Step 5 — shows depletion)
  p75AtRetirement: number; // upside cue: "1 in 4 outcomes reach retirement above this" (§10.7)
  p10DepletionYear: number | null; // first retirement year the p10 path hits $0; null = downside funds the whole plan (§10.7)
}

// One seeded Monte Carlo over the full lifecycle: stochastic accumulation, then
// stochastic drawdown with sequence-of-returns risk (return applied BEFORE the
// withdrawal each year, so a bad early sequence can permanently impair the plan).
function runMonteCarlo(
  annualReturn: number,
  currentPortfolio: number,
  monthlyContrib: number,
  contribGrowth: number,
  yearsToRet: number,
  yearsContributing: number,
  retReturn: number,
  retDuration: number,
  inflatingNet: number,
  flatIncome: number,
  inflation: number,
  currentYear: number
): MonteCarloResult {
  const rand = mulberry32(MC_SEED);
  const normal = makeNormal(rand);
  const accumP = lognormalParams(annualReturn, SIGMA_ACCUM);
  const retP = lognormalParams(retReturn, SIGMA_RET);
  const annualContrib = monthlyContrib * 12;

  const accumByYear: number[][] = Array.from({ length: yearsToRet + 1 }, () => []);
  const retByYear: number[][] = Array.from({ length: retDuration + 1 }, () => []); // index 1..retDuration
  let successes = 0;

  for (let t = 0; t < MC_TRIALS; t++) {
    let bal = currentPortfolio;
    accumByYear[0].push(bal);
    for (let y = 1; y <= yearsToRet; y++) {
      bal *= Math.exp(accumP.nu + accumP.s * normal()); // sampled annual growth
      if (y <= yearsContributing) bal += annualContrib * Math.pow(1 + contribGrowth, y - 1);
      accumByYear[y].push(bal);
    }

    // Drawdown — sequence-of-returns risk: grow, THEN withdraw, each year in order.
    // Record EVERY year (not just until depletion) so the net-worth band shows depleting
    // paths honestly; once a path hits 0 it stays at 0.
    let rbal = bal;
    let survived = true;
    for (let y = 1; y <= retDuration; y++) {
      // SS-adjusted spending grows with CPI; the flat (non-COLA) pension/other is then netted off.
      const withdrawal = Math.max(0, inflatingNet * Math.pow(1 + inflation, y - 1) - flatIncome);
      rbal = rbal * Math.exp(retP.nu + retP.s * normal()) - withdrawal;
      if (rbal <= 0) {
        rbal = 0;
        survived = false;
      }
      retByYear[y].push(rbal);
    }
    if (survived) successes++;
  }

  const pct = (sorted: number[], p: number) =>
    sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
  const band = (arr: number[], year: number): PercentilePoint => {
    const s = arr.slice().sort((a, b) => a - b);
    return { year, p10: pct(s, 0.1), p50: pct(s, 0.5), p90: pct(s, 0.9) };
  };
  const cone = accumByYear.map((arr, idx) => band(arr, currentYear + idx));
  const retYearAbs = currentYear + yearsToRet;
  const retCone: PercentilePoint[] = [];
  for (let y = 1; y <= retDuration; y++) retCone.push(band(retByYear[y], retYearAbs + y));

  // §10.7 display quantities. Upside cue: the 75th percentile at retirement ("1 in 4 outcomes
  // end above this"). Capability statement: the first retirement year the p10 path is exhausted —
  // because a depleted path stays at $0, p10 > 0 at a year means fewer than 10% of trials have
  // run out by then, so "9 in 10 stay funded through {year − 1}" is exact.
  const finalAccumSorted = accumByYear[yearsToRet].slice().sort((a, b) => a - b);
  const p75AtRetirement = pct(finalAccumSorted, 0.75);
  const p10DepletionYear = retCone.find((p) => p.p10 <= 0)?.year ?? null;

  return {
    successProbability: successes / MC_TRIALS,
    cone,
    medianPortfolio: cone.length ? cone[cone.length - 1].p50 : currentPortfolio,
    netWorthCone: [...cone, ...retCone],
    p75AtRetirement,
    p10DepletionYear,
  };
}

// 3. ENGINE: Financial calculations
export const results = computed(inputs, (raw) => {
  const currentYear = new Date().getFullYear();
  // Defensive pass (ENG-40, QA-R-06): merge DEFAULTS under whatever the map holds, replace any
  // non-finite or wrongly typed value with its default, and clamp numbers to the input schema.
  // The engine can then never throw or emit NaN, even after a cross-tab clear.
  const i = sanitizeInputs(raw ?? DEFAULTS, currentYear);
  const yearsToRet = Math.max(0, i.retYear - currentYear);
  const inflationMult = Math.pow(1 + i.inflation / 100, yearsToRet);

  // A. Withdrawal rate (Trinity Study — canonical §1). Every branch below (incl. the final
  // else) assigns, so no dead initial value — the bracket fully determines the rate.
  let withdrawalRate: number;
  if (i.withdrawalRate > 0) {
    withdrawalRate = i.withdrawalRate / 100;
  } else if (i.retDuration >= 35) {
    withdrawalRate = 0.035;
  } else if (i.retDuration >= 25) {
    withdrawalRate = 0.04;
  } else if (i.retDuration >= 15) {
    withdrawalRate = 0.045;
  } else {
    withdrawalRate = 0.05;
  }

  // B. The Number (canonical §2)
  const annualRetSpend =
    (i.retHousing +
      i.retTransport +
      i.retGroceries +
      i.retHealth +
      i.retChild +
      i.retIns +
      i.retDebt +
      i.retEnt +
      i.retDining +
      i.retPersonal +
      i.retMisc) *
    12;
  const futureAnnualNeed = annualRetSpend * inflationMult;
  const futureIncome = (i.socialSecurity + i.pension + i.otherIncome) * inflationMult;
  const netNeed = Math.max(0, futureAnnualNeed - futureIncome);
  const requiredPortfolio = withdrawalRate > 0 ? netNeed / withdrawalRate : 0;

  // Row 9 (canonical §2): SS keeps pace with CPI (COLA); pension + other are FIXED NOMINAL
  // (no COLA — a deliberately conservative default). So during retirement the portfolio's draw
  // grows faster than CPI as the pension's real value erodes. `inflatingNet` (spending − SS)
  // grows with CPI; `flatIncome` (pension + other) is held flat. At t=1 the draw equals netNeed.
  const ssRet = i.socialSecurity * inflationMult; // COLA'd
  const flatIncome = (i.pension + i.otherIncome) * inflationMult; // fixed nominal in retirement
  const inflatingNet = Math.max(0, futureAnnualNeed - ssRet);

  // C. Projection — single canonical engine (canonical §3)
  const r = i.annualReturn / 100;
  const g = i.contribIncrease / 100;
  const contribStopYear = i.contribStopYear > 0 ? i.contribStopYear : i.retYear;
  const yearsContributing = Math.max(0, Math.min(yearsToRet, contribStopYear - currentYear));

  const expectedSeries = projectAccumulation(
    r,
    i.currentPortfolio,
    i.monthlyContrib,
    g,
    yearsToRet,
    yearsContributing
  );
  // Deterministic MEAN path — the engine's compounding result. Retained (canonical §5 LOCKED,
  // single-engine guard), but NOT the headline: the user-facing "projected" number is the MC
  // median below (mean > median for right-skewed returns — errors.md row 13).
  const projectedPortfolio = expectedSeries[expectedSeries.length - 1];
  const gap = projectedPortfolio - requiredPortfolio;
  // D. Gap solver moved below — it now closes the MEDIAN gap (needs the Monte Carlo result).

  // E. Net worth series — accumulation reuses the canonical engine (so it ends exactly
  // at projectedPortfolio), then the post-retirement drawdown (canonical §4).
  const netWorthData: { year: number; netWorth: number; phase: string }[] = expectedSeries.map(
    (netWorth, idx) => ({
      year: currentYear + idx,
      netWorth,
      phase: 'Pre-Retirement',
    })
  );

  const retirementReturnRate = Math.max(0.04, r * 0.85); // realistic ~60/40 retirement return (canonical §4, ratified 2026-06-07)
  let portfolioAtRetirement = projectedPortfolio;
  for (let yearOffset = 1; yearOffset <= i.retDuration; yearOffset++) {
    let netWorth = portfolioAtRetirement * (1 + retirementReturnRate);
    // Per-year net draw: SS-adjusted spending grows with CPI, flat (non-COLA) income netted off (§2, row 9).
    const annualWithdrawalInflated = Math.max(
      0,
      inflatingNet * Math.pow(1 + i.inflation / 100, yearOffset - 1) - flatIncome
    );
    netWorth = Math.max(0, netWorth - annualWithdrawalInflated);
    netWorthData.push({ year: i.retYear + yearOffset, netWorth, phase: 'Retirement' });
    portfolioAtRetirement = netWorth;
  }

  // F. Step 1 buckets (Sethi: Fixed Costs / Investments / Guilt-Free Spending) and the
  // per-category breakdown. Budget identity: totalAllocated = currentFixed +
  // currentInvestFromTakeHome + currentGuiltFree. The employer match is invested for the user
  // but is not part of take-home pay, so it is reported on its own (employerMatchMonthly).
  const currentFixed =
    i.rent +
    i.propTax +
    i.utilities +
    i.internet +
    i.phone +
    i.carPayment +
    i.carIns +
    i.gas +
    i.carMaint +
    i.metro +
    i.groceries +
    i.household +
    i.healthIns +
    i.otherIns +
    i.debtMin +
    i.childcare +
    i.banking;
  const currentInvest =
    i.k401 + i.employerMatch + i.ira + i.hsa + i.taxable + i.emergency + i.edu529 + i.lifeIns;
  const currentInvestFromTakeHome =
    i.k401 + i.ira + i.hsa + i.taxable + i.emergency + i.edu529 + i.lifeIns;
  const employerMatchMonthly = i.employerMatch;
  const retirementContribMonthly = retirementContribution(i);
  const otherSavingsMonthly = i.emergency + i.edu529 + i.lifeIns;
  const currentGuiltFree =
    i.dining +
    i.ent +
    i.travel +
    i.hobbies +
    i.personal +
    i.clothes +
    i.gifts +
    i.dev +
    i.tech +
    i.homeImp +
    i.subscriptions +
    i.misc;
  const totalAllocated = currentFixed + currentInvestFromTakeHome + currentGuiltFree;
  const unallocated = i.takeHomePay - totalAllocated;

  const categoryBreakdown = SPENDING_CATEGORIES.map((cat) => {
    const todayMonthly = sumFields(i, cat.fields);
    return {
      key: cat.key,
      label: cat.label,
      retKey: cat.retKey,
      todayMonthly,
      suggestedMonthly: seedValue(todayMonthly, cat.seedRatio),
      retirementMonthly: i[cat.retKey],
    };
  });
  const currentMonthlySpend = categoryBreakdown.reduce((acc, c) => acc + c.todayMonthly, 0);

  // G. Monte Carlo (canonical §10) — the real probability layer. Seeded, so the same
  // plan always yields the same success rate and percentile cone. The deterministic
  // projectedPortfolio above remains the mean/expected path (canonical §5, LOCKED);
  // the MC adds the distribution around it and the retirement-survival probability.
  const mc = runMonteCarlo(
    r,
    i.currentPortfolio,
    i.monthlyContrib,
    g,
    yearsToRet,
    yearsContributing,
    retirementReturnRate,
    i.retDuration,
    inflatingNet,
    flatIncome,
    i.inflation / 100,
    currentYear
  );

  // H. Starter-habit illustration (Step 3 education): what a $100/month automatic investment,
  // started now and held to retirement, grows to — at the user's own return assumption, computed
  // by the SAME canonical engine (no step-up, no principal). Lives here, not in the component
  // (Pattern 1), so it can never diverge from the projection it teaches about.
  const starterSeries = projectAccumulation(r, 0, 100, 0, yearsToRet, yearsToRet);
  const starter100FV = starterSeries[starterSeries.length - 1];

  // ── Headline projection = the MC MEDIAN (the typical outcome the user should plan around).
  // Every user-facing "projected / surplus / progress / additional-needed" number reads from
  // the median so it matches the net-worth chart and the success rate — one number, one story
  // (Pattern 1; errors.md row 13). The deterministic mean (projectedPortfolio/gap) is retained
  // above as the engine value but is no longer headlined.
  const medianGap = mc.medianPortfolio - requiredPortfolio;

  // D. Gap solver — additional monthly contribution to lift the MEDIAN outcome to the target.
  let monthlyShortfall = 0;
  if (medianGap < 0 && yearsContributing > 0) {
    const m = Math.pow(1 + r, 1 / 12) - 1;
    const monthsToRet = yearsToRet * 12;
    const contributingMonths = yearsContributing * 12;
    let factorSum = 0;
    for (let k = 1; k <= contributingMonths; k++) factorSum += Math.pow(1 + m, monthsToRet - k);
    if (factorSum > 0) monthlyShortfall = Math.abs(medianGap) / factorSum;
  }
  // ENG-V-06: with no contributing years left, no monthly amount can close a shortfall. False
  // only when there is a shortfall and contributions have ended (the UI then names the levers
  // that remain: a later retirement year or lower spending).
  const gapClosableByContributions = !(medianGap < 0 && yearsContributing === 0);

  const planReady = annualRetSpend > 0;
  // ENG-V-01: a Required Portfolio of $0 can come from a flat pension that covers only the first
  // years of retirement. When the simulation still fails the plan often, the UI must warn.
  const incomeCoversOnlyEarlyYears =
    requiredPortfolio === 0 && planReady && mc.successProbability < 0.75;

  // ENG-40: every headline number must be finite before a screen shows it.
  const resultsValid = [
    inflationMult,
    withdrawalRate,
    annualRetSpend,
    futureAnnualNeed,
    requiredPortfolio,
    projectedPortfolio,
    monthlyShortfall,
    mc.successProbability,
    mc.medianPortfolio,
    medianGap,
    mc.p75AtRetirement,
    starter100FV,
    totalAllocated,
    currentMonthlySpend,
  ].every((x) => Number.isFinite(x));

  return {
    inflationMult,
    withdrawalRate,
    yearsToRet,
    annualRetSpend,
    retirementMonthlySpend: annualRetSpend / 12,
    futureAnnualNeed,
    futureIncome, // SS + pension + other at their retirement-year value (canonical §2)
    netNeed, // max(0, futureAnnualNeed − futureIncome): what the portfolio funds in year 1
    // Has the user entered a retirement-spend target yet? The single source of the "is the plan
    // ready to summarize?" predicate, so Step 4 and Step 5 don't each recompute it (Pattern 1).
    planReady,
    requiredPortfolio,
    projectedPortfolio,
    gap,
    monthlyShortfall,
    gapClosableByContributions,
    incomeCoversOnlyEarlyYears,
    // Step 1 buckets (budget identity above)
    currentFixed,
    currentInvest, // all eight investment lines incl. employer match
    currentInvestFromTakeHome, // investments paid from take-home pay (excludes the match)
    employerMatchMonthly,
    retirementContribMonthly, // 401(k) + match + IRA + HSA + taxable: the contribution seed
    otherSavingsMonthly, // emergency + 529 + life insurance: in the budget, not projected
    currentGuiltFree,
    totalAllocated,
    unallocated,
    // The 11 retirement categories, today vs retirement (one mapping, read by Step 2 and Step 5)
    categoryBreakdown,
    currentMonthlySpend, // Fixed Costs + Guilt-Free Spending, monthly
    netWorthData,
    yearsContributing,
    starter100FV,
    // Monte Carlo (canonical §10) — the median is the headline projection
    successProbability: mc.successProbability,
    mcCone: mc.cone,
    medianPortfolio: mc.medianPortfolio,
    medianGap,
    mcNetWorthCone: mc.netWorthCone,
    // §10.7 confidence-zone display quantities
    p75AtRetirement: mc.p75AtRetirement,
    p10DepletionYear: mc.p10DepletionYear,
    resultsValid,
  };
});
