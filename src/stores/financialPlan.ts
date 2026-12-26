import { computed } from 'nanostores';
import {
  DEFAULTS,
  createPersistentInputs,
  sanitizeInputs,
  type FinancialInputs,
  type InputKey,
} from './storage';
import {
  EMERGENCY_FUND,
  FEE_DRAG_PER_POINT,
  HIGH_RATE_DEBT_PCT,
  HOUSEHOLD,
  MEDICARE,
  MULTIPLIER_SOURCES,
  DEFAULT_RETIREMENT_AGE,
  PRE_MEDICARE_MONTHLY,
  SOCIAL_SECURITY,
  ssClaimFactor,
  SPENDING_DECLINE_PER_YEAR,
  TAKE_HOME_SEED,
  curveRatePct,
} from './parameters';
import { contributionPath, projectAccumulation, projectSchedule } from './compound';
import { minBelowInterest, simulatePayoff, type Debt, type PayoffOrder } from './debt';

export type { FinancialInputs, Debt, PayoffOrder };

/** Steps of the "next best dollar" sequence (canonical §12), in order. */
export type OrderStepId =
  'starter' | 'match' | 'highRateDebt' | 'fullBuffer' | 'retirement' | 'otherGoals';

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
  seedRatio: number; // smart-default multiplier, sourced in parameters.ts MULTIPLIER_SOURCES (S2.6)
}

const CATEGORY_FIELDS: readonly Omit<SpendingCategory, 'seedRatio'>[] = [
  {
    key: 'housing',
    label: 'Housing',
    retKey: 'retHousing',
    fields: ['rent', 'propTax', 'utilities', 'internet', 'phone'],
  },
  {
    key: 'transport',
    label: 'Transport',
    retKey: 'retTransport',
    fields: ['carPayment', 'carIns', 'gas', 'carMaint', 'metro'],
  },
  {
    key: 'food',
    label: 'Groceries',
    retKey: 'retGroceries',
    fields: ['groceries', 'household'],
  },
  {
    key: 'health',
    label: 'Healthcare from 65 (Medicare)',
    retKey: 'retHealth',
    fields: ['healthIns'],
  },
  { key: 'child', label: 'Childcare', retKey: 'retChild', fields: ['childcare'] },
  { key: 'ins', label: 'Insurance', retKey: 'retIns', fields: ['otherIns'] },
  { key: 'debt', label: 'Debt Payments', retKey: 'retDebt', fields: ['debtMin'] },
  {
    key: 'ent',
    label: 'Travel & entertainment',
    retKey: 'retEnt',
    fields: ['ent', 'travel', 'hobbies'],
  },
  { key: 'dining', label: 'Dining Out', retKey: 'retDining', fields: ['dining'] },
  {
    key: 'personal',
    label: 'Personal',
    retKey: 'retPersonal',
    fields: ['personal', 'clothes', 'gifts', 'dev'],
  },
  {
    key: 'misc',
    label: 'Other spending',
    retKey: 'retMisc',
    fields: ['tech', 'homeImp', 'subscriptions', 'misc', 'banking'],
  },
];
const SPENDING_CATEGORIES: readonly SpendingCategory[] = CATEGORY_FIELDS.map((cat) => ({
  ...cat,
  seedRatio: MULTIPLIER_SOURCES[cat.key].ratio, // sourced in parameters.ts (S2.6)
}));

const sumFields = (i: FinancialInputs, fields: readonly InputKey[]): number =>
  fields.reduce((acc, f) => acc + (i[f] as number), 0);

// Ratio-1 categories carry today's figure exactly; scaled ones round to whole dollars.
const seedValue = (today: number, ratio: number): number =>
  ratio === 1 ? today : Math.round(today * ratio);

const hasSpending = (i: FinancialInputs): boolean =>
  SPENDING_CATEGORIES.some((cat) => sumFields(i, cat.fields) > 0);

// Everything set aside from take-home pay: the Investments and Savings buckets (Stage 4.2 split
// emergency, 529 and short-term goals into Savings). The employer match is not part of take-home.
const investFromTakeHome = (i: FinancialInputs): number =>
  i.k401 + i.ira + i.hsa + i.taxable + i.lifeIns + i.emergency + i.edu529 + i.shortTermGoals;

// A Quick Start deposit survives itemization only when explicitly retained separately.
const quickFromPay = (i: FinancialInputs): number =>
  retirementContribution(i) > 0 || i.hasModifiedContrib ? i.quickDeposit : i.monthlyContrib;
const savedFromTakeHome = (i: FinancialInputs): number => investFromTakeHome(i) + quickFromPay(i);

// Quick-start seed (canonical §2, Stage 4.1, ratified 2026-12-01). Before any Step 1 spending is
// itemized, a plan with an age treats take-home pay less money saved from it as today's spending
// (the Step 1 budget identity). No age → 0, so a blank plan stays blank (errors.md row 16).
// The user's own spending figure, when given, replaces the take-home guess (2026-12-22).
const unitemizedSpending = (i: FinancialInputs): number => {
  if (i.currentAge <= 0 || hasSpending(i)) return 0;
  return i.monthlySpend > 0 ? i.monthlySpend : Math.max(0, i.takeHomePay - savedFromTakeHome(i));
};

// The listed debts are paid off before retirement (proxy audit Tier 3): the list covers the Step 1
// minimums and the chosen payoff order finishes by the retirement year. Step 2 then suggests $0.
const debtFreeByRetirement = (i: FinancialInputs, currentYear: number): boolean => {
  const open = i.debts.filter((d) => d.balance > 0);
  if (open.length === 0) return false;
  const listMinimums = open.reduce((acc, d) => acc + d.minPayment, 0);
  if (listMinimums < i.debtMin) return false;
  const months = simulatePayoff(
    open,
    i.debtExtra,
    i.debtSnowball ? 'snowball' : 'avalanche'
  ).months;
  return months !== null && currentYear + Math.ceil(months / 12) <= i.retYear;
};

// The suggested retirement amount for one category. The Medicare Part B premium is the health
// floor (S2.7), applied only once the plan has spending, so a blank plan stays blank (row 16).
// With the quick-start seed, the floor is carved out of the same total, the rest lands in Misc, and
// retirement spending equals today's spending exactly.
const suggestedFor = (
  cat: SpendingCategory,
  i: FinancialInputs,
  anySpending: boolean,
  fromTakeHome: number,
  debtFree: boolean
): number => {
  if (cat.retKey === 'retDebt' && debtFree) return 0;
  if (fromTakeHome > 0) {
    const health = Math.min(fromTakeHome, Math.round(MEDICARE.partBMonthly));
    if (cat.retKey === 'retHealth') return health;
    if (cat.retKey === 'retMisc') return seedValue(fromTakeHome - health, TAKE_HOME_SEED.ratio);
    return 0;
  }
  const seeded = seedValue(sumFields(i, cat.fields), cat.seedRatio);
  return cat.retKey === 'retHealth' && anySpending
    ? Math.max(seeded, Math.round(MEDICARE.partBMonthly))
    : seeded;
};

// Contribution seed (canonical §3 note, 2026-12-01): retirement-directed accounts only.
// The Savings bucket (emergency, 529, short-term goals) and cash-value life-insurance premiums
// stay in the Step 1 budget but are not projected as retirement assets (ENG-V-08).
const retirementContribution = (i: FinancialInputs): number =>
  i.k401Payroll + i.k401 + i.employerMatch + i.ira + i.hsa + i.taxable;

// 2. LOGIC: Smart defaults. Two independent guards (ENG-V-09, QA-R-07):
//   - retirement categories are seeded from Step 1 until hasModifiedRetirement;
//   - monthlyContrib is seeded from retirement-directed accounts until hasModifiedContrib.
// Touching a retirement slider never freezes the contribution seed.
inputs.subscribe((raw) => {
  const currentYear = new Date().getFullYear();
  const val = sanitizeInputs(raw, currentYear);

  // R4: once an age is known, retire in the year you turn 65 until the user picks a year.
  if (val.currentAge > 0 && !val.hasSetRetYear) {
    const seeded = currentYear + Math.max(0, DEFAULT_RETIREMENT_AGE - val.currentAge);
    if (val.retYear !== seeded) inputs.setKey('retYear', seeded);
  }

  if (!val.hasModifiedRetirement) {
    const anySpending = hasSpending(val);
    const fromTakeHome = unitemizedSpending(val);
    const debtFree = debtFreeByRetirement(val, currentYear);
    for (const cat of SPENDING_CATEGORIES) {
      inputs.setKey(cat.retKey, suggestedFor(cat, val, anySpending, fromTakeHome, debtFree));
    }
  }

  // Seed monthly contribution — but ONLY until the user takes manual control. errors.md row 7:
  // a value hand-entered in Step 4 sets hasModifiedContrib, after which this sync never clobbers
  // it again. Defaults seed; intent wins.
  const retirementInvest = retirementContribution(val) + val.quickDeposit;
  if (retirementContribution(val) > 0 && !val.hasModifiedContrib) {
    inputs.setKey('monthlyContrib', retirementInvest);
  }
});

// The canonical projection engine (canonical §3) lives in ./compound so the bonus calculator
// and the Welcome demo share it.

// ── Monte Carlo stochastic layer (canonical §10) ────────────────────────────────
// Seeded so identical inputs always produce identical bands and success rate
// (reproducible, testable, no render flicker — canonical §10.3).
const MC_TRIALS = 1000;
const MC_SEED = 0x9e3779b9;
const MC_SEED_RET = 0x85ebca6b;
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
  // Per trial: balance at retirement, and what $1 more a month today (rising by the yearly
  // increase, like the contribution itself) would add to it.
  finalBalances: number[];
  finalPerExtraDollar: number[];
  p10DepletionYear: number | null; // first retirement year the p10 path hits $0; null = downside funds the whole plan (§10.7)
  // Sequence risk (S2.11, RET-25): success split by whether markets lost value over the first
  // five years of retirement (product of the sampled growth factors < 1).
  earlyLossShare: number; // fraction of trials with a market loss over the first five years
  earlyLossSuccess: number | null; // success rate within those trials (null if none)
  earlyGainSuccess: number | null; // success rate within the rest (null if none)
}

// One seeded Monte Carlo over the full lifecycle: stochastic accumulation, then
// stochastic drawdown with sequence-of-returns risk (return applied BEFORE the
// withdrawal each year, so a bad early sequence can permanently impair the plan).
function runMonteCarlo(
  annualReturn: number,
  currentPortfolio: number,
  monthlyByYear: readonly number[], // deposit per month in each year to retirement
  contribGrowth: number,
  yearsToRet: number,
  yearsContributing: number,
  retReturn: number,
  withdrawals: readonly number[], // nominal portfolio draw for retirement years 1..n (index 0 unused)
  currentYear: number
): MonteCarloResult {
  const retDuration = withdrawals.length - 1;
  // Two seeded streams (proxy audit, Sam): saving years and retirement years draw from separate
  // sequences, so changing the length of retirement can never move the projection at retirement.
  const normal = makeNormal(mulberry32(MC_SEED));
  const normalRet = makeNormal(mulberry32(MC_SEED_RET));
  const accumP = lognormalParams(annualReturn, SIGMA_ACCUM);
  const retP = lognormalParams(retReturn, SIGMA_RET);

  const accumByYear: number[][] = Array.from({ length: yearsToRet + 1 }, () => []);
  const retByYear: number[][] = Array.from({ length: retDuration + 1 }, () => []); // index 1..retDuration
  const finalPerExtraDollar: number[] = [];
  let successes = 0;
  const failedInYear: number[] = Array.from({ length: retDuration + 1 }, () => 0);
  let earlyLoss = 0;
  let earlyLossSurvived = 0;
  let earlyGainSurvived = 0;

  for (let t = 0; t < MC_TRIALS; t++) {
    let bal = currentPortfolio;
    let perDollar = 0;
    accumByYear[0].push(bal);
    for (let y = 1; y <= yearsToRet; y++) {
      const growth = Math.exp(accumP.nu + accumP.s * normal()); // sampled annual growth
      bal = bal * growth + monthlyByYear[y - 1] * 12;
      perDollar =
        perDollar * growth + (y <= yearsContributing ? 12 * Math.pow(1 + contribGrowth, y - 1) : 0);
      accumByYear[y].push(bal);
    }
    finalPerExtraDollar.push(perDollar);

    // Drawdown — sequence-of-returns risk: grow, THEN withdraw, each year in order.
    // Record EVERY year (not just until depletion) so the net-worth band shows depleting
    // paths honestly; once a path hits 0 it stays at 0.
    let rbal = bal;
    let survived = true;
    let earlyGrowth = 1;
    for (let y = 1; y <= retDuration; y++) {
      const growth = Math.exp(retP.nu + retP.s * normalRet());
      if (y <= 5) earlyGrowth *= growth;
      // A plan fails only when a withdrawal cannot be paid. A $0 portfolio that is asked for
      // nothing (income covers spending) has not run out (ENG-V-01 follow-up).
      const next = rbal * growth - withdrawals[y];
      if (next < 0) {
        rbal = 0;
        if (survived) failedInYear[y]++;
        survived = false;
      } else {
        rbal = next;
      }
      retByYear[y].push(rbal);
    }
    if (survived) successes++;
    if (earlyGrowth < 1) {
      earlyLoss++;
      if (survived) earlyLossSurvived++;
    } else if (survived) {
      earlyGainSurvived++;
    }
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
  // First retirement year by which more than 10% of trials have run out (the same threshold as
  // the 10th percentile reaching $0, counted from failures so a $0 plan that needs nothing is
  // never reported as depleted).
  let failedSoFar = 0;
  let p10DepletionYear: number | null = null;
  for (let y = 1; y <= retDuration; y++) {
    failedSoFar += failedInYear[y];
    if (failedSoFar > Math.floor(0.1 * MC_TRIALS)) {
      p10DepletionYear = retYearAbs + y - 1; // retirement year y is this calendar year (§2)
      break;
    }
  }

  return {
    successProbability: successes / MC_TRIALS,
    cone,
    medianPortfolio: cone.length ? cone[cone.length - 1].p50 : currentPortfolio,
    netWorthCone: [...cone, ...retCone],
    p75AtRetirement,
    p10DepletionYear,
    finalBalances: accumByYear[yearsToRet],
    finalPerExtraDollar,
    earlyLossShare: earlyLoss / MC_TRIALS,
    earlyLossSuccess: earlyLoss > 0 ? earlyLossSurvived / earlyLoss : null,
    earlyGainSuccess: earlyLoss < MC_TRIALS ? earlyGainSurvived / (MC_TRIALS - earlyLoss) : null,
  };
}

// 3. ENGINE: Financial calculations. A pure function of sanitized inputs, so the lever search below
// can re-run the very same plan with one input changed (proxy-fixes R9).
function computePlan(i: FinancialInputs, currentYear: number) {
  const yearsToRet = Math.max(0, i.retYear - currentYear);
  const inflationMult = Math.pow(1 + i.inflation / 100, yearsToRet);

  // A0. Plan horizon (canonical §1, ratified 2026-12-01, S2.5). With an age entered, retirement
  // lasts from the retirement age to the plan-to age (default 95), never to median life
  // expectancy. Without an age, the stored retDuration applies (default 30 years).
  // Two-person household (canonical §14): active only with a partner and both ages entered. The
  // plan then runs to the YOUNGER partner's plan-to age, so retirementAge is the younger
  // partner's age in your retirement year.
  const ageEntered = i.currentAge > 0;
  const couple = i.hasPartner && ageEntered && i.partnerAge > 0;
  const youngerAge = couple ? Math.min(i.currentAge, i.partnerAge) : i.currentAge;
  const retirementAge = ageEntered ? youngerAge + yearsToRet : null;
  const retDuration =
    retirementAge !== null ? Math.max(1, i.planToAge - retirementAge) : i.retDuration;
  const planToAgeTooLow = retirementAge !== null && i.planToAge <= retirementAge;
  // Retiring before Medicare eligibility leaves a coverage gap to pay for (S2.7, RET-19).
  const yearsBeforeMedicare =
    retirementAge !== null ? Math.max(0, MEDICARE.eligibilityAge - retirementAge) : 0;

  // A. Withdrawal rate (canonical §1, ratified 2026-12-01, S2.1, S2.3): a continuous curve of
  // retirement length, lowered by 0.45 points per 1% of yearly fees. A custom rate is used as is.
  const fee = i.annualFee / 100;
  const withdrawalRate =
    i.withdrawalRate > 0
      ? i.withdrawalRate / 100
      : (curveRatePct(retDuration) - FEE_DRAG_PER_POINT * i.annualFee) / 100;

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
  // Income tax (canonical §2, approved 2026-12-22): each year must bring in spending ÷ (1 − rate), so
  // that tax at the average rate leaves the spending. 0% leaves every figure unchanged.
  const taxGrossUp = 1 / (1 - i.retTaxRate / 100);
  const futureSpending = annualRetSpend * inflationMult;
  const futureAnnualNeed = futureSpending * taxGrossUp;

  // ── Guaranteed income and the portfolio's yearly draw (canonical §2; proxy-fixes R1–R3, R5) ──
  // Retirement year t is paid in calendar year retYear + t − 1. Every amount below is nominal in
  // that year unless named "Real" (retirement-year dollars, the unit of the Number).
  // S2.8: with the reduced-benefit scenario on, Social Security paid in or after the Trustees
  // depletion year is cut to the payable share.
  const cpi = 1 + i.inflation / 100;
  const calYear = (t: number): number => i.retYear + t - 1;
  const ssShareInYear = (year: number): number =>
    i.ssReduced && year >= SOCIAL_SECURITY.depletionYear ? SOCIAL_SECURITY.payableShare : 1;
  const ssShare = (t: number): number => ssShareInYear(calYear(t));

  // R1: each benefit starts in the year its owner reaches their claim age, adjusted by the SSA
  // early/delayed factor. With no age entered the claim age cannot be placed, so the benefit starts
  // in the retirement year at its full amount (the pre-2026-12-02 rule; the screen says so).
  const yourSsStart = ageEntered ? currentYear + (i.ssClaimAge - i.currentAge) : i.retYear;
  const yourSsFactor = ageEntered ? ssClaimFactor(i.ssClaimAge) : 1;
  const partnerSsStart = couple ? currentYear + (i.partnerSsClaimAge - i.partnerAge) : i.retYear;
  const partnerSsFactor = couple ? ssClaimFactor(i.partnerSsClaimAge) : 1;
  // Benefits keep pace with CPI from today, so a benefit's value in retirement-year dollars is
  // today's amount × inflationMult × claim factor.
  const ssRet = i.socialSecurity * inflationMult * yourSsFactor;
  const partnerSsRet = couple ? i.partnerSocialSecurity * inflationMult * partnerSsFactor : 0;

  // Survivor rule (canonical §14, SSA; FAM-15). From the survivor year on, the household keeps the
  // larger benefit and loses the smaller. Who dies first does not change the household figure.
  const olderAge = Math.max(i.currentAge, i.partnerAge);
  const survivorYear =
    i.survivorYear > 0
      ? i.survivorYear
      : currentYear + Math.max(0, HOUSEHOLD.defaultSurvivorAge - olderAge);
  // Each benefit in retirement year t, in retirement-year dollars (before the reduced-benefit share
  // and the CPI growth through retirement). With no partner this is just your benefit.
  const ssParts = (t: number): { yours: number; partner: number } => {
    const year = calYear(t);
    const yours = year >= yourSsStart ? ssRet : 0;
    const partner = couple && year >= partnerSsStart ? partnerSsRet : 0;
    if (!couple || year < survivorYear) return { yours, partner };
    // After the first death only the larger benefit is paid (ties keep yours).
    return partner > yours ? { yours: 0, partner } : { yours, partner: 0 };
  };

  // R2: a pension pays the amount its statement quotes from its start year, flat in dollars, or
  // growing with CPI from that year when it has a cost-of-living raise. It does not grow before.
  const pensionStart =
    ageEntered && i.pensionStartAge > 0
      ? Math.max(i.retYear, currentYear + (i.pensionStartAge - i.currentAge))
      : i.retYear;
  const pensionInYear = (year: number): number =>
    i.pension > 0 && year >= pensionStart
      ? i.pension * (i.pensionCola ? Math.pow(cpi, year - pensionStart) : 1)
      : 0;
  // Its value at its start, in retirement-year dollars (the unit of the Number).
  const pensionReal = i.pension / Math.pow(cpi, pensionStart - i.retYear);
  const otherRet = i.otherIncome * inflationMult; // other income: fixed nominal from retirement

  // R5: health cover before Medicare, per person, while that person is under 65. A typed figure is
  // used as is; until then anyone retiring before 65 gets the suggested marketplace figure.
  const yourRetireAge = ageEntered ? i.currentAge + yearsToRet : null;
  const partnerRetireAge = couple ? i.partnerAge + yearsToRet : null;
  const preMedicareFor = (retireAge: number | null, typed: number) => {
    const gapYears = retireAge === null ? 0 : Math.max(0, MEDICARE.eligibilityAge - retireAge);
    const monthly = i.preMedicareSet ? typed : gapYears > 0 ? PRE_MEDICARE_MONTHLY.low : 0;
    return { gapYears, monthly, suggested: !i.preMedicareSet && gapYears > 0 };
  };
  const preMedicare = {
    you: preMedicareFor(yourRetireAge, i.preMedicareHealth),
    partner: preMedicareFor(partnerRetireAge, i.partnerPreMedicareHealth),
  };
  // Health cost in retirement year t, in retirement-year dollars.
  const healthReal = (t: number): number =>
    taxGrossUp *
    ((t <= preMedicare.you.gapYears ? preMedicare.you.monthly : 0) * 12 * inflationMult +
      (couple && t <= preMedicare.partner.gapYears ? preMedicare.partner.monthly : 0) *
        12 *
        inflationMult);

  // R3: the Number. Steady income = every source at its full value, as if all had started (in
  // retirement-year dollars). The bridge = the income not paid in a given year, plus the health cost before
  // Medicare, summed over the retirement years before each starts (real, undiscounted; Munnell,
  // CRR 2019, the Social Security bridge).
  // If the first death comes at or before retirement, only the larger benefit is ever paid.
  const survivorFirst = couple && survivorYear <= i.retYear;
  const keepPartner = partnerSsRet > ssRet;
  const ssSteadyYours =
    survivorFirst && keepPartner ? 0 : ssRet * ssShareInYear(Math.max(i.retYear, yourSsStart));
  const ssSteadyPartner =
    survivorFirst && !keepPartner
      ? 0
      : partnerSsRet * ssShareInYear(Math.max(i.retYear, partnerSsStart));
  const steadyIncome = ssSteadyYours + ssSteadyPartner + pensionReal + otherRet;
  const futureIncome = steadyIncome;
  const netNeed = Math.max(0, futureAnnualNeed - futureIncome);
  // Math audit 2026-12-22 (findings 1, 2, 8): the bridge is every year's unmet need above the steady
  // draw, in retirement-year dollars. So it also covers flat income losing buying power, a later
  // Social Security cut and a survivor's lost benefit, and never exceeds what a year needs.
  // A level draw L costs L ÷ rate; a year above it costs the difference in full. L is the cheapest
  // level at or above netNeed, so having an income source does not raise the Number (rare exception: math-audit README).
  const yearlyNeed: number[] = [];
  for (let t = 1; t <= retDuration; t++) {
    const ss = ssParts(t);
    const paid =
      (ss.yours + ss.partner) * ssShare(t) +
      (pensionInYear(calYear(t)) + otherRet) / Math.pow(cpi, t - 1);
    yearlyNeed.push(Math.max(0, futureAnnualNeed + healthReal(t) - paid));
  }
  const yearsPaidInFull = Math.floor(1 / withdrawalRate); // beyond this many, a level draw is cheaper
  const byNeed = [...yearlyNeed].sort((a, b) => b - a);
  const level = Math.max(netNeed, byNeed[yearsPaidInFull] ?? 0);
  let bridge =
    (level - netNeed) / withdrawalRate +
    yearlyNeed.reduce((sum, x) => sum + Math.max(0, x - level), 0);
  if (Math.abs(bridge) < 0.005) bridge = 0; // rounding noise
  // Why some years need more, for the copy beside the number.
  const lastYear = calYear(retDuration);
  const ssCutsIn = (own: boolean, start: number): boolean =>
    own &&
    i.ssReduced &&
    Math.max(i.retYear, start) < SOCIAL_SECURITY.depletionYear &&
    lastYear >= SOCIAL_SECURITY.depletionYear;
  const bridgeReasons = {
    fades: cpi > 1 && ((i.pension > 0 && !i.pensionCola) || i.otherIncome > 0),
    ssCut: ssCutsIn(ssRet > 0, yourSsStart) || ssCutsIn(partnerSsRet > 0, partnerSsStart),
    survivor:
      couple &&
      ssRet > 0 &&
      partnerSsRet > 0 &&
      survivorYear > i.retYear &&
      survivorYear <= lastYear,
  };
  // Per-source guaranteed income at its full value in retirement-year dollars, with the year it
  // starts, for the Step 3 chain and the Step 5 table. The rows sum to futureIncome (Pattern 1).
  const incomeRows = [
    ...(couple
      ? [
          {
            label: 'Your Social Security',
            today: i.socialSecurity,
            atRetirement: ssSteadyYours,
            startYear: Math.max(i.retYear, yourSsStart),
          },
          {
            label: "Partner's Social Security",
            today: i.partnerSocialSecurity,
            atRetirement: ssSteadyPartner,
            startYear: Math.max(i.retYear, partnerSsStart),
          },
        ]
      : [
          {
            label: 'Social Security',
            today: i.socialSecurity,
            atRetirement: ssSteadyYours,
            startYear: Math.max(i.retYear, yourSsStart),
          },
        ]),
    { label: 'Pension', today: i.pension, atRetirement: pensionReal, startYear: pensionStart },
    { label: 'Other Income', today: i.otherIncome, atRetirement: otherRet, startYear: i.retYear },
  ];
  const requiredPortfolio = withdrawalRate > 0 ? netNeed / withdrawalRate + bridge : 0;
  const incomeBreakdown = incomeRows.map((row) => ({
    ...row,
    // The portfolio this income replaces at the withdrawal rate (a retirement-year snapshot).
    portfolioOffset: withdrawalRate > 0 ? row.atRetirement / withdrawalRate : 0,
  }));

  // The portfolio's draw for each retirement year, shared by the deterministic path and the
  // Monte Carlo: spending (plus health before Medicare) minus the income paid that year.
  // Spending stays one household figure after the first death (held constant, conservative).
  // Option (canonical §2): spending that declines with age falls 1% a year in real terms.
  const decline = i.spendingDecline ? SPENDING_DECLINE_PER_YEAR : 0;
  const withdrawals: number[] = [0];
  for (let t = 1; t <= retDuration; t++) {
    const grow = Math.pow(cpi, t - 1);
    const spend = futureAnnualNeed * Math.pow(cpi * (1 - decline), t - 1) + healthReal(t) * grow;
    const ss = ssParts(t);
    const income =
      (ss.yours + ss.partner) * ssShare(t) * grow + pensionInYear(calYear(t)) + otherRet;
    withdrawals.push(Math.max(0, spend - income));
  }

  // Household summary for the screens (canonical §14). The income-drop line is in today's dollars:
  // both benefits grow with CPI, so the drop is the smaller benefit at the survivor year's share.
  const survivorShare = ssShareInYear(survivorYear);
  // Each benefit in today's dollars at its claim age.
  const yourToday = i.socialSecurity * yourSsFactor;
  const partnerToday = i.partnerSocialSecurity * partnerSsFactor;
  const lastPlanYear = i.retYear + retDuration - 1;
  const household = {
    active: couple, // a partner is on AND both ages are entered
    needsAges: i.hasPartner && !couple, // partner on, but an age is missing: one-person model runs
    youngerAge: couple ? youngerAge : null,
    olderAge: couple ? olderAge : null,
    partnerStartYear: Math.max(i.retYear, partnerSsStart), // the partner's benefit starts this year
    partnerStartsLater: couple && partnerSsStart > i.retYear,
    survivorYear,
    survivorIsDefault: i.survivorYear === 0,
    olderAgeAtSurvivor: olderAge + (survivorYear - currentYear),
    survivorAtOrBeforeRetirement: couple && survivorYear <= i.retYear,
    survivorAfterPlan: couple && survivorYear > lastPlanYear,
    lastPlanYear,
    benefitsBeforeToday: (yourToday + partnerToday) * survivorShare,
    benefitAfterToday: Math.max(yourToday, partnerToday) * survivorShare,
    incomeDropToday: Math.min(yourToday, partnerToday) * survivorShare,
  };

  // C. Projection — single canonical engine (canonical §3)
  // Returns are net of the yearly investment cost (S2.3): the stated return is before fees.
  const r = i.annualReturn / 100 - fee;
  const g = i.contribIncrease / 100;
  const contribStopYear = i.contribStopYear > 0 ? i.contribStopYear : i.retYear;
  const yearsContributing = Math.max(0, Math.min(yearsToRet, contribStopYear - currentYear));

  // One contribution path, with any planned changes, feeds the reference projection, the
  // simulation and every screen (canonical §3).
  const { monthlyByYear, segments: contribSegments } = contributionPath(
    i.monthlyContrib,
    g,
    i.contribPhases,
    cpi,
    currentYear,
    yearsToRet,
    yearsContributing
  );
  const everContributes = i.monthlyContrib > 0 || monthlyByYear.some((x) => x > 0);

  const expectedSeries = projectSchedule(r, i.currentPortfolio, monthlyByYear);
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

  // Realistic ~60/40 retirement return (canonical §4, ratified 2026-06-07), before fees, then
  // net of the yearly cost.
  const retirementReturnRate = Math.max(0.04, (i.annualReturn / 100) * 0.85) - fee;
  let portfolioAtRetirement = projectedPortfolio;
  for (let yearOffset = 1; yearOffset <= retDuration; yearOffset++) {
    let netWorth = portfolioAtRetirement * (1 + retirementReturnRate);
    netWorth = Math.max(0, netWorth - withdrawals[yearOffset]);
    netWorthData.push({ year: i.retYear + yearOffset, netWorth, phase: 'Retirement' });
    portfolioAtRetirement = netWorth;
  }

  // F. Step 1 buckets (Sethi's Conscious Spending Plan: Fixed Costs / Investments / Savings /
  // Guilt-Free Spending, canonical §12, FAM-21) and the per-category breakdown. Budget identity:
  // totalAllocated = currentFixed + currentInvestFromTakeHome + currentSavings + currentGuiltFree.
  // The employer match is invested for the user but is not part of take-home pay, so it is
  // reported on its own (employerMatchMonthly).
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
  const provisional = quickFromPay(i);
  const fromDeposits = i.k401 + i.ira + i.hsa + i.taxable + provisional;
  const currentInvestFromTakeHome = fromDeposits + i.lifeIns;
  const currentInvest = currentInvestFromTakeHome + i.employerMatch + i.k401Payroll;
  const currentSavings = i.emergency + i.edu529 + i.shortTermGoals;
  const employerMatchMonthly = i.employerMatch;
  const retirementContribMonthly = retirementContribution(i) + provisional;
  const otherSavingsMonthly = currentSavings + i.lifeIns;
  // Retirement savings rate (canonical §12): every retirement contribution over pay. Paycheck and
  // employer dollars never reach take-home pay, so they join the base as well as the top. A gross
  // figure, when entered and possible, replaces that base. The budget buckets are not affected.
  const payPlusContributions = i.takeHomePay + i.k401Payroll + i.employerMatch;
  const grossTooLow = i.grossPay > 0 && i.grossPay < i.takeHomePay + i.k401Payroll;
  const useGross = i.grossPay > 0 && !grossTooLow;
  const rateBase = useGross ? i.grossPay : payPlusContributions;
  const savingsRate = {
    pct: i.takeHomePay > 0 || useGross ? (100 * retirementContribMonthly) / rateBase : null,
    saved: retirementContribMonthly,
    base: rateBase,
    basis: useGross ? ('gross' as const) : ('takeHomePlus' as const),
    grossTooLow,
  };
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
  // The Safety Net's extra debt payment comes out of take-home pay too (proxy audit Tier 3).
  const totalAllocated =
    currentFixed + i.debtExtra + currentInvestFromTakeHome + currentSavings + currentGuiltFree;
  const unallocated = i.takeHomePay - totalAllocated;
  // Pay with no stated purpose. Before a budget is itemized, a spending total the user typed is a
  // purpose too, so it is not reported as unassigned.
  const spendingStated = i.monthlySpend > 0 && !hasSpending(i);
  const unassigned = unallocated - (spendingStated ? i.monthlySpend : 0);

  const anySpending = hasSpending(i);
  const fromTakeHome = unitemizedSpending(i);
  // The quick-start seed is active while the retirement categories still follow it.
  const spendingFromTakeHome = fromTakeHome > 0 && !i.hasModifiedRetirement;
  const categoryBreakdown = SPENDING_CATEGORIES.map((cat) => {
    const todayMonthly = sumFields(i, cat.fields);
    return {
      key: cat.key,
      label:
        spendingFromTakeHome && cat.retKey === 'retMisc'
          ? i.monthlySpend > 0
            ? 'Your spending, not itemized'
            : 'Take-home pay, not itemized'
          : cat.label,
      retKey: cat.retKey,
      todayMonthly,
      suggestedMonthly: suggestedFor(
        cat,
        i,
        anySpending,
        fromTakeHome,
        debtFreeByRetirement(i, currentYear)
      ),
      retirementMonthly: i[cat.retKey],
    };
  });
  const currentMonthlySpend = categoryBreakdown.reduce((acc, c) => acc + c.todayMonthly, 0);

  // I. Safety net (canonical §12, FAM-05 to FAM-09). A guideline from essential expenses (Step 1
  // Fixed Costs). Cash savings sit apart from the portfolio and earn nothing here (cautious).
  const essentialsMonthly = currentFixed;
  const essentialsKnown = essentialsMonthly > 0;
  const starterTarget = Math.max(
    EMERGENCY_FUND.starterFloor,
    EMERGENCY_FUND.starterMonths * essentialsMonthly
  );
  const fullMonths = i.incomeVaries
    ? EMERGENCY_FUND.fullMonthsIncomeVaries
    : EMERGENCY_FUND.fullMonths;
  const fullTarget = essentialsKnown ? fullMonths * essentialsMonthly : null;
  // Months of deposits at the Step 1 emergency contribution; null = not reached at this rate.
  const monthsTo = (target: number): number | null => {
    const remaining = target - i.cashSavings;
    if (remaining <= 0) return 0;
    return i.emergency > 0 ? Math.ceil(remaining / i.emergency) : null;
  };
  const starterMet = i.cashSavings >= starterTarget;
  const fullMet = fullTarget !== null && i.cashSavings >= fullTarget;

  // J. Debt payoff (canonical §13, FAM-10, FAM-11). The debt list is the one source of debt
  // truth: it drives both orders' amortization, the high-rate flag and the checklist step.
  const openDebts = i.debts.filter((d) => d.balance > 0);
  const avalanche = simulatePayoff(openDebts, i.debtExtra, 'avalanche');
  const snowball = simulatePayoff(openDebts, i.debtExtra, 'snowball');
  const highRate = openDebts.filter((d) => d.apr >= HIGH_RATE_DEBT_PCT);
  const highRateDebt = highRate.length > 0;
  const bothPayOff = avalanche.months !== null && snowball.months !== null;
  const debt = {
    debts: openDebts, // entries with a balance, in list order (payoff months follow this order)
    count: openDebts.length,
    totalBalance: openDebts.reduce((acc, d) => acc + d.balance, 0),
    totalMinimums: openDebts.reduce((acc, d) => acc + d.minPayment, 0),
    extra: i.debtExtra,
    order: (i.debtSnowball ? 'snowball' : 'avalanche') as PayoffOrder,
    avalanche,
    snowball,
    // Snowball minus avalanche: dollars of extra interest and months later (null if either
    // never pays off). Avalanche is never worse on interest for a fixed budget.
    snowballExtraInterest: bothPayOff
      ? Math.max(0, (snowball.totalInterest ?? 0) - (avalanche.totalInterest ?? 0))
      : null,
    snowballExtraMonths: bothPayOff ? (snowball.months ?? 0) - (avalanche.months ?? 0) : null,
    // Ids of debts whose minimum does not cover a month of interest (canonical §13).
    minBelowInterestIds: openDebts.filter(minBelowInterest).map((d) => d.id),
    neverPaysOff: avalanche.months === null,
    // FAM-09 flag, from the list: any balance at or above the threshold.
    highRateDebt,
    highRateBalance: highRate.reduce((acc, d) => acc + d.balance, 0),
    highRateTopApr: highRate.reduce((acc, d) => Math.max(acc, d.apr), 0),
    // "about": ignores payments and monthly compounding (canonical §12, §13)
    highRateYearlyInterest: highRate.reduce((acc, d) => acc + (d.balance * d.apr) / 100, 0),
  };

  // K. Life insurance estimate (proxy-fixes R8): a simplified DIME need (Debt, Income, Mortgage,
  // Education; Life Happens / LIMRA), less savings already in place. An estimate, not advice.
  const lifeIncome = i.lifeIncomeYears * i.takeHomePay * 12;
  const lifeGross = debt.totalBalance + lifeIncome + i.lifeMortgage + i.lifeEducation;
  const lifeSaved = i.currentPortfolio + i.cashSavings;
  const lifeInsurance = {
    debts: debt.totalBalance,
    income: lifeIncome,
    mortgage: i.lifeMortgage,
    education: i.lifeEducation,
    saved: lifeSaved,
    need: Math.max(0, lifeGross - lifeSaved),
  };

  // "Next best dollar" (canonical §12 table): done is true, false, or null when the app cannot
  // tell. The highRateDebt step reads the debt list (§13).
  const orderOfOperations: { id: OrderStepId; done: boolean | null }[] = [
    { id: 'starter', done: starterMet },
    { id: 'match', done: null },
    { id: 'highRateDebt', done: openDebts.length === 0 ? null : !highRateDebt },
    { id: 'fullBuffer', done: essentialsKnown ? fullMet : null },
    { id: 'retirement', done: null },
    { id: 'otherGoals', done: null },
  ];
  const nextStep: OrderStepId = orderOfOperations.find((s) => s.done === false)?.id ?? 'retirement';
  const safetyNet = {
    essentialsMonthly,
    essentialsKnown,
    cashSavings: i.cashSavings,
    monthlyDeposit: i.emergency,
    starterTarget,
    fullMonths,
    fullTarget,
    monthsToStarter: monthsTo(starterTarget),
    monthsToFull: fullTarget !== null ? monthsTo(fullTarget) : null,
    starterMet,
    fullMet,
    // Share of the next unmet target, 0 to 1, for the progress bar.
    progress: Math.min(
      1,
      i.cashSavings / (starterMet && fullTarget !== null ? fullTarget : starterTarget)
    ),
    orderOfOperations,
    nextStep,
  };

  // G. Monte Carlo (canonical §10) — the real probability layer. Seeded, so the same
  // plan always yields the same success rate and percentile cone. The deterministic
  // projectedPortfolio above remains the mean/expected path (canonical §5, LOCKED);
  // the MC adds the distribution around it and the retirement-survival probability.
  const mc = runMonteCarlo(
    r,
    i.currentPortfolio,
    monthlyByYear,
    g,
    yearsToRet,
    yearsContributing,
    retirementReturnRate,
    withdrawals,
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
    // Math audit 2026-12-22 (finding 5): solved on the simulated paths themselves. Each trial needs
    // (number − balance) ÷ (growth of $1 a month) more. The median reaches the number once half of
    // the trials do, so the answer is the 500th smallest of those amounts.
    const needed = mc.finalBalances
      .map((bal, t) => (requiredPortfolio - bal) / mc.finalPerExtraDollar[t])
      .sort((a, b) => a - b);
    const mustReach = needed.length - Math.floor(0.5 * needed.length);
    monthlyShortfall = Math.max(0, needed[mustReach - 1]);
  }
  // ENG-V-06: with no contributing years left, no monthly amount can close a shortfall. False
  // only when there is a shortfall and contributions have ended (the UI then names the levers
  // that remain: a later retirement year or lower spending).
  const gapClosableByContributions = !(medianGap < 0 && yearsContributing === 0);

  const planReady = annualRetSpend > 0;
  // ENG-V-01: a Required Portfolio of $0 can come from a flat pension that covers only the first
  // years of retirement. Since the 2026-12-22 bridge counts every year's need this should not occur;
  // the flag stays as a guard.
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
    // Return label (canonical §2 note): the input is an average year; after fees, the typical
    // (median) simulated path compounds at the lognormal median growth below.
    netAverageReturn: r,
    typicalCompoundReturn:
      (1 + r) / Math.sqrt(1 + (SIGMA_ACCUM * SIGMA_ACCUM) / ((1 + r) * (1 + r))) - 1,
    // Horizon (S2.5) and model settings the screens describe
    retDuration,
    retirementAge, // null until the user enters an age; with a partner, the YOUNGER one's age
    yourRetirementAge: ageEntered ? i.currentAge + yearsToRet : null,
    planToAgeTooLow,
    yearsBeforeMedicare,
    usingFallbackHorizon: !ageEntered,
    household, // two-person household and survivor case (canonical §14)
    ssReducedShare: i.ssReduced ? ssShare(1) : 1,
    healthBelowMedicareFloor: annualRetSpend > 0 && i.retHealth < MEDICARE.partBMonthly,
    futureSpending, // retirement spending in retirement-year dollars, before tax is added
    futureAnnualNeed, // the same plus income tax: what income and savings must supply
    taxPerYearToday: annualRetSpend * (taxGrossUp - 1),
    futureIncome, // SS + pension + other at their retirement-year value (canonical §2)
    netNeed, // max(0, futureAnnualNeed − futureIncome): the steady draw once all income has started
    bridgeReasons, // which effects besides late starts and health raise some years' draw
    bridge, // R3: income not yet paid + health before Medicare, over the years before each starts
    preMedicare, // R5: per person, gap years and the monthly figure used (suggested or typed)
    ssStart: {
      you: Math.max(i.retYear, yourSsStart),
      partner: Math.max(i.retYear, partnerSsStart),
    },
    ssClaimFactor: { you: yourSsFactor, partner: partnerSsFactor },
    pensionStartYear: pensionStart,
    claimAgePlaced: ageEntered, // false: no age, so Social Security is counted from retirement
    incomeBreakdown, // per source: today, retirement-year value, portfolio offset
    // Has the user entered a retirement-spend target yet? The single source of the "is the plan
    // ready to summarize?" predicate, so Step 4 and Step 5 don't each recompute it (Pattern 1).
    planReady,
    // Quick start (canonical §2, Stage 4.1): retirement spending is seeded from take-home pay
    // because no Step 1 spending is itemized yet. Screens label the result "a rough first look".
    spendingFromTakeHome,
    spendingIsGuess: spendingFromTakeHome && i.monthlySpend === 0, // no spending figure entered yet
    requiredPortfolio,
    projectedPortfolio,
    gap,
    monthlyShortfall,
    gapClosableByContributions,
    incomeCoversOnlyEarlyYears,
    // Step 1 buckets (budget identity above)
    currentFixed,
    currentInvest, // investments from take-home plus the employer match
    provisional,
    fromDeposits,
    currentInvestFromTakeHome, // investments paid from take-home pay (excludes the match)
    employerMatchMonthly,
    outsideTakeHomeMonthly: i.employerMatch + i.k401Payroll, // invested, not part of take-home
    retirementContribMonthly, // payroll 401(k) + 401(k) + match + IRA + HSA + taxable: the seed
    savingsRate, // every retirement contribution over pay, paycheck and match included (§12)
    otherSavingsMonthly, // Savings bucket + life insurance: in the budget, not projected
    currentSavings, // Sethi's Savings bucket: emergency + 529 + short-term goals
    currentGuiltFree,
    totalAllocated,
    unallocated,
    spendingStated, // a typed spending total stands in for an itemized budget
    unassigned, // pay with no stated purpose, after that total
    // The 11 retirement categories, today vs retirement (one mapping, read by Step 2 and Step 5)
    categoryBreakdown,
    currentMonthlySpend, // Fixed Costs + Guilt-Free Spending, monthly
    safetyNet, // emergency fund and order of operations (canonical §12)
    debt, // debt list, both payoff orders, high-rate flag (canonical §13)
    lifeInsurance, // R8: simplified DIME estimate, less savings
    netWorthData,
    yearsContributing,
    monthlyByYear, // deposit per month in each year to retirement, in that year's dollars
    contribSegments, // the same path as year ranges, for display
    everContributes, // money goes in now or later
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
    earlyLossShare: mc.earlyLossShare,
    earlyLossSuccess: mc.earlyLossSuccess,
    earlyGainSuccess: mc.earlyGainSuccess,
    resultsValid,
  };
}

type Plan = ReturnType<typeof computePlan>;

// R9: the realistic levers, each found by re-running the same engine with one change. Only the
// odds are read from each run, so every lever is judged by the same measure as the headline.
const LEVER_TARGET = 0.8; // a lever "works" when it lifts the odds to 80% (inside the 75–90% zone)
const MAX_EXTRA_YEARS = 8;
const SPEND_CUT = 0.1;
const RET_KEYS: readonly RetKey[] = SPENDING_CATEGORIES.map((c) => c.retKey);

function computeLevers(i: FinancialInputs, currentYear: number, plan: Plan) {
  const live =
    plan.planReady && plan.resultsValid && (i.currentPortfolio > 0 || plan.everContributes);
  if (!live || plan.successProbability >= LEVER_TARGET) return null;
  const oddsWith = (change: Partial<FinancialInputs>): number =>
    computePlan({ ...i, ...change }, currentYear).successProbability;

  // Smallest extra working years (1..8) that reach the target, by bisection (odds rise with years).
  // If even 8 years fall short, report what 8 years would do.
  const at = (n: number) => oddsWith({ retYear: i.retYear + n, hasSetRetYear: true });
  const atMax = at(MAX_EXTRA_YEARS);
  let years = MAX_EXTRA_YEARS;
  if (atMax >= LEVER_TARGET) {
    let lo = 1;
    let hi = MAX_EXTRA_YEARS;
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      if (at(mid) >= LEVER_TARGET) hi = mid;
      else lo = mid + 1;
    }
    years = lo;
  }
  const retireLater = {
    years,
    age: plan.yourRetirementAge !== null ? plan.yourRetirementAge + years : null,
    year: i.retYear + years,
    odds: years === MAX_EXTRA_YEARS ? atMax : at(years),
    reaches: atMax >= LEVER_TARGET,
  };

  // Only someone who has not reached their claim age can still choose to wait (math audit 2026-12-22,
  // finding 3). Each person is moved only if they can.
  const youCanWait =
    plan.claimAgePlaced && i.socialSecurity > 0 && i.ssClaimAge < 70 && i.currentAge < i.ssClaimAge;
  const partnerCanWait =
    plan.household.active &&
    i.partnerSocialSecurity > 0 &&
    i.partnerSsClaimAge < 70 &&
    i.partnerAge < i.partnerSsClaimAge;
  const claimAt70 =
    youCanWait || partnerCanWait
      ? {
          who: youCanWait && partnerCanWait ? 'both' : youCanWait ? 'you' : 'partner',
          odds: oddsWith({
            ...(youCanWait ? { ssClaimAge: 70 } : {}),
            ...(partnerCanWait ? { partnerSsClaimAge: 70 } : {}),
          }),
        }
      : null;

  const trimmed: Partial<FinancialInputs> = { hasModifiedRetirement: true };
  for (const k of RET_KEYS) trimmed[k] = Math.round(i[k] * (1 - SPEND_CUT));
  const spendLess = {
    monthly: Math.round((plan.retirementMonthlySpend * SPEND_CUT) / 10) * 10,
    odds: oddsWith(trimmed),
  };

  return { target: LEVER_TARGET, retireLater, claimAt70, spendLess };
}

export const results = computed(inputs, (raw) => {
  const currentYear = new Date().getFullYear();
  // Defensive pass (ENG-40, QA-R-06): merge DEFAULTS under whatever the map holds, replace any
  // non-finite or wrongly typed value with its default, and clamp numbers to the input schema.
  // The engine can then never throw or emit NaN, even after a cross-tab clear.
  const i = sanitizeInputs(raw ?? DEFAULTS, currentYear);
  const plan = computePlan(i, currentYear);
  // Arithmetic ceiling only. Unassigned dollars are never proof of affordability.
  const contributionFits = plan.monthlyShortfall <= Math.max(0, plan.unassigned);
  const reviewSpending = hasSpending(i) && plan.unallocated > 0;
  const funding = fundingFor(plan, i.monthlyContrib);
  const estimatedLifestyle =
    i.monthlySpend > 0
      ? i.monthlySpend
      : Math.max(0, i.takeHomePay - savedFromTakeHome(i) - i.debtExtra);
  const reserve =
    reviewSpending && !i.hasModifiedRetirement && i.currentAge > 0
      ? Math.max(0, estimatedLifestyle - plan.retirementMonthlySpend)
      : 0;
  const fundingGap = funding.shortfall;
  return {
    ...plan,
    needsFundingReview:
      i.employerUnknown ||
      !spendingAccounted(i, plan.unassigned) ||
      reviewSpending ||
      funding.extra > 0 ||
      funding.shortfall > 0 ||
      funding.reduction > 0,
    reviewSpending,
    funding,
    estimatedLifestyle,
    reserve,
    fundingGap,
    levers: computeLevers(i, currentYear, plan),
    contributionFits,
  };
});

// Spending is accounted for when it is itemized, or when a typed total and the listed saving use up
// deposited pay to the dollar.
const spendingAccounted = (i: FinancialInputs, unassigned: number): boolean =>
  hasSpending(i) || (i.monthlySpend > 0 && Math.abs(unassigned) < 0.5);

// A positive remainder has no confirmed purpose. Do not promise it is available.
// Count a dollar only once. Reductions do not release money until its source is changed.
function fundingFor(plan: Plan, amount: number) {
  const change = amount - plan.retirementContribMonthly;
  const extra = Math.max(0, change);
  return {
    extra,
    reduction: Math.max(0, -change),
    shortfall: Math.max(0, extra - plan.unassigned),
    unresolved: Math.min(extra, Math.max(0, plan.unassigned)),
  };
}

/** A read-only comparison. Bypass automatic category seeding so only investing changes. */
export function compareInvesting(amount: number) {
  const year = new Date().getFullYear();
  const i = sanitizeInputs(inputs.get(), year);
  if (!Number.isFinite(amount) || amount < 0 || amount > 10_000_000) return null;
  const preview = computePlan({ ...i, monthlyContrib: amount }, year);
  if (!preview.resultsValid || !preview.planReady || preview.planToAgeTooLow) return null;
  return {
    median: preview.medianPortfolio / preview.inflationMult,
    needsFundingReview:
      i.employerUnknown ||
      results.get().reviewSpending ||
      !spendingAccounted(i, results.get().unassigned) ||
      amount !== results.get().retirementContribMonthly ||
      results.get().unassigned < 0,
    probability: preview.successProbability,
    spending: preview.retirementMonthlySpend,
    change: amount - i.monthlyContrib,
    funding: fundingFor(results.get(), amount),
  };
}

/** Each Social Security benefit's effect: the same plan re-run with that benefit at $0. */
export function socialSecurityImpact() {
  const year = new Date().getFullYear();
  const i = sanitizeInputs(inputs.get(), year);
  const plan = computePlan(i, year);
  if (!plan.planReady || !plan.resultsValid) return [];
  const people = [
    { who: 'you' as const, key: 'socialSecurity' as const, claimAge: i.ssClaimAge },
    {
      who: 'partner' as const,
      key: 'partnerSocialSecurity' as const,
      claimAge: i.partnerSsClaimAge,
    },
  ];
  return people
    .filter((p) => i[p.key] > 0 && (p.who === 'you' || plan.household.active))
    .map((p) => {
      const without = computePlan({ ...i, [p.key]: 0 }, year);
      const startYear = plan.ssStart[p.who];
      const mine = i[p.key] * plan.ssClaimFactor[p.who];
      const other = p.who === 'you' ? 'partner' : 'you';
      const theirs =
        (other === 'you' ? i.socialSecurity : i.partnerSocialSecurity) * plan.ssClaimFactor[other];
      return {
        who: p.who,
        claimAge: p.claimAge,
        yearly: mine,
        startYear,
        yearsBeforeStart: startYear - i.retYear,
        endsEarly:
          plan.household.active && mine <= theirs && plan.household.survivorYear <= startYear,
        numberDrop: (without.requiredPortfolio - plan.requiredPortfolio) / plan.inflationMult,
        oddsWith: plan.successProbability,
        oddsWithout: without.successProbability,
      };
    });
}

/** Compare the exact retirement spending edit without saving or changing other inputs. */
export function reserveOutcome() {
  const { reserve } = results.get();
  if (reserve <= 0) return null;
  const year = new Date().getFullYear();
  const i = sanitizeInputs(inputs.get(), year);
  const plan = computePlan(
    { ...i, retMisc: i.retMisc + reserve, hasModifiedRetirement: true },
    year
  );
  return plan.planReady && plan.resultsValid && !plan.planToAgeTooLow
    ? plan.successProbability
    : null;
}

export type AccountKey = 'k401Payroll' | 'employerMatch' | 'k401' | 'ira' | 'hsa' | 'taxable';
/** Apply one confirmed account change atomically. Preserve any separate projection override. */
export function applySource(key: AccountKey, value: number, keepDeposit: boolean) {
  const next = {
    ...inputs.get(),
    [key]: value,
    quickDeposit: keepDeposit ? results.get().provisional : 0,
  };
  if (!next.hasModifiedContrib)
    next.monthlyContrib = retirementContribution(next) + next.quickDeposit;
  if (!retirementContribution(next) && !next.hasModifiedContrib) next.quickDeposit = 0;
  inputs.set(next);
}

/** Fixed spending scenarios for each contribution. Only the local snapshot changes. */
export function spendingSensitivity(amount: number, snapshot = inputs.get()) {
  const r = results.get();
  if (!r.reviewSpending || !Number.isFinite(amount) || amount < 0 || amount > 10_000_000) return [];
  const year = new Date().getFullYear();
  const listed = {
    ...sanitizeInputs(snapshot, year),
    monthlyContrib: amount,
    hasModifiedRetirement: true,
  };
  for (const c of r.categoryBreakdown) listed[c.retKey] = c.suggestedMonthly;
  const cost = r.categoryBreakdown.reduce((sum, c) => sum + c.suggestedMonthly, 0);
  const extra = r.estimatedLifestyle - cost;
  const scenarios = [{ label: 'Based on listed bills', extra: 0 }];
  if (extra > 0.005) scenarios.push({ label: 'Allow for missing bills', extra });
  return scenarios.flatMap(({ label, extra }) => {
    const model = computePlan({ ...listed, retMisc: listed.retMisc + extra }, year);
    if (!model.resultsValid || !model.planReady || model.planToAgeTooLow) return [];
    return [
      { label, spending: model.retirementMonthlySpend, probability: model.successProbability },
    ];
  });
}
