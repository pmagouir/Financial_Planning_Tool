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
  SOCIAL_SECURITY,
  SPENDING_DECLINE_PER_YEAR,
  TAKE_HOME_SEED,
  curveRatePct,
} from './parameters';
import { projectAccumulation } from './compound';
import { minBelowInterest, simulatePayoff, type Debt, type PayoffOrder } from './debt';

export type { FinancialInputs, Debt, PayoffOrder };

/** Steps of the "next best dollar" sequence (canonical §12), in order. */
export type OrderStepId =
  | 'starter'
  | 'match'
  | 'highRateDebt'
  | 'fullBuffer'
  | 'retirement'
  | 'otherGoals';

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
    label: 'Healthcare',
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
    label: 'Misc',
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

// Money saved from take-home pay. Once any Step 1 investment line is itemized, those lines; before
// that, the monthly contribution (the quick start's fourth answer, or a Step 4 entry).
const savedFromTakeHome = (i: FinancialInputs): number =>
  investFromTakeHome(i) + i.employerMatch > 0 ? investFromTakeHome(i) : i.monthlyContrib;

// Quick-start seed (canonical §2, Stage 4.1, ratified 2026-12-01). Before any Step 1 spending is
// itemized, a plan with an age treats take-home pay less money saved from it as today's spending
// (the Step 1 budget identity). No age → 0, so a blank plan stays blank (errors.md row 16).
const unitemizedSpending = (i: FinancialInputs): number =>
  i.currentAge > 0 && !hasSpending(i) ? Math.max(0, i.takeHomePay - savedFromTakeHome(i)) : 0;

// The suggested retirement amount for one category. The Medicare Part B premium is the health
// floor (S2.7), applied only once the plan has spending, so a blank plan stays blank (row 16).
// With the quick-start seed, the floor is carved out of the same total, the rest lands in Misc, and
// retirement spending equals today's spending exactly.
const suggestedFor = (
  cat: SpendingCategory,
  i: FinancialInputs,
  anySpending: boolean,
  fromTakeHome: number
): number => {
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
  i.k401 + i.employerMatch + i.ira + i.hsa + i.taxable;

// 2. LOGIC: Smart defaults. Two independent guards (ENG-V-09, QA-R-07):
//   - retirement categories are seeded from Step 1 until hasModifiedRetirement;
//   - monthlyContrib is seeded from retirement-directed accounts until hasModifiedContrib.
// Touching a retirement slider never freezes the contribution seed.
inputs.subscribe((raw) => {
  const val = sanitizeInputs(raw, new Date().getFullYear());

  if (!val.hasModifiedRetirement) {
    const anySpending = hasSpending(val);
    const fromTakeHome = unitemizedSpending(val);
    for (const cat of SPENDING_CATEGORIES) {
      inputs.setKey(cat.retKey, suggestedFor(cat, val, anySpending, fromTakeHome));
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

// The canonical projection engine (canonical §3) lives in ./compound so the bonus calculator
// and the Welcome demo share it.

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
  monthlyContrib: number,
  contribGrowth: number,
  yearsToRet: number,
  yearsContributing: number,
  retReturn: number,
  withdrawals: readonly number[], // nominal portfolio draw for retirement years 1..n (index 0 unused)
  currentYear: number
): MonteCarloResult {
  const retDuration = withdrawals.length - 1;
  const rand = mulberry32(MC_SEED);
  const normal = makeNormal(rand);
  const accumP = lognormalParams(annualReturn, SIGMA_ACCUM);
  const retP = lognormalParams(retReturn, SIGMA_RET);
  const annualContrib = monthlyContrib * 12;

  const accumByYear: number[][] = Array.from({ length: yearsToRet + 1 }, () => []);
  const retByYear: number[][] = Array.from({ length: retDuration + 1 }, () => []); // index 1..retDuration
  let successes = 0;
  const failedInYear: number[] = Array.from({ length: retDuration + 1 }, () => 0);
  let earlyLoss = 0;
  let earlyLossSurvived = 0;
  let earlyGainSurvived = 0;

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
    let earlyGrowth = 1;
    for (let y = 1; y <= retDuration; y++) {
      const growth = Math.exp(retP.nu + retP.s * normal());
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
      p10DepletionYear = retYearAbs + y;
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
    earlyLossShare: earlyLoss / MC_TRIALS,
    earlyLossSuccess: earlyLoss > 0 ? earlyLossSurvived / earlyLoss : null,
    earlyGainSuccess: earlyLoss < MC_TRIALS ? earlyGainSurvived / (MC_TRIALS - earlyLoss) : null,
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
  const futureAnnualNeed = annualRetSpend * inflationMult;

  // Row 9 (canonical §2): SS keeps pace with CPI (COLA); pension + other are FIXED NOMINAL
  // (no COLA — a deliberately conservative default). So during retirement the portfolio's draw
  // grows faster than CPI as the pension's real value erodes.
  // S2.8: with the reduced-benefit scenario on, Social Security paid in or after the Trustees
  // depletion year is cut to the payable share. Retirement year t is paid in calendar year
  // retYear + t − 1.
  const ssShare = (t: number): number =>
    i.ssReduced && i.retYear + t - 1 >= SOCIAL_SECURITY.depletionYear
      ? SOCIAL_SECURITY.payableShare
      : 1;
  const ssRet = i.socialSecurity * inflationMult; // scheduled, at its retirement-year value

  // Survivor rule (canonical §14, SSA; FAM-15). Your benefit starts in your retirement year, the
  // partner's in the later of that year and theirs. From the survivor year on, the household keeps
  // the larger benefit and loses the smaller. Who dies first does not change the household figure.
  const partnerSsRet = i.partnerSocialSecurity * inflationMult;
  const partnerStart = Math.max(i.retYear, i.partnerRetYear > 0 ? i.partnerRetYear : i.retYear);
  const olderAge = Math.max(i.currentAge, i.partnerAge);
  const survivorYear =
    i.survivorYear > 0
      ? i.survivorYear
      : currentYear + Math.max(0, HOUSEHOLD.defaultSurvivorAge - olderAge);
  // Each benefit's share of household Social Security in retirement year t, at its
  // retirement-year value (before the reduced-benefit share and the CPI growth through
  // retirement). With no partner this is just your benefit.
  const ssParts = (t: number): { yours: number; partner: number } => {
    if (!couple) return { yours: ssRet, partner: 0 };
    const year = i.retYear + t - 1;
    const partner = year >= partnerStart ? partnerSsRet : 0;
    if (year < survivorYear) return { yours: ssRet, partner };
    // After the first death only the larger benefit is paid (ties keep yours).
    return partner > ssRet ? { yours: 0, partner } : { yours: ssRet, partner: 0 };
  };
  const ssIncome = (t: number): number => {
    const p = ssParts(t);
    return (p.yours + p.partner) * ssShare(t);
  };
  const ssYear1 = ssParts(1);

  const futureIncome = ssIncome(1) + (i.pension + i.otherIncome) * inflationMult;
  const netNeed = Math.max(0, futureAnnualNeed - futureIncome);
  // Per-source guaranteed income at its retirement-year value, for the Step 5 table. Social
  // Security carries the reduced-benefit share and the survivor rule, so the rows sum to
  // futureIncome (Pattern 1).
  const incomeRows = [
    ...(couple
      ? [
          {
            label: 'Your Social Security',
            today: i.socialSecurity,
            atRetirement: ssYear1.yours * ssShare(1),
          },
          {
            label: "Partner's Social Security",
            today: i.partnerSocialSecurity,
            atRetirement: ssYear1.partner * ssShare(1),
          },
        ]
      : [
          {
            label: 'Social Security',
            today: i.socialSecurity,
            atRetirement: ssYear1.yours * ssShare(1),
          },
        ]),
    { label: 'Pension', today: i.pension, atRetirement: i.pension * inflationMult },
    { label: 'Other Income', today: i.otherIncome, atRetirement: i.otherIncome * inflationMult },
  ];
  const requiredPortfolio = withdrawalRate > 0 ? netNeed / withdrawalRate : 0;
  const incomeBreakdown = incomeRows.map((row) => ({
    ...row,
    // The portfolio this income replaces at the withdrawal rate (a retirement-year snapshot).
    portfolioOffset: withdrawalRate > 0 ? row.atRetirement / withdrawalRate : 0,
  }));

  // The portfolio's draw for each retirement year, shared by the deterministic path and the
  // Monte Carlo: spending minus Social Security grows with CPI; flat income is netted off.
  // At t = 1 the draw equals netNeed. Household Social Security follows the survivor rule (§14);
  // spending stays one household figure after the first death (held constant, conservative).
  // Options (canonical §2, 2026-12-01): a pension with a cost-of-living raise grows with CPI
  // like Social Security; spending that declines with age falls 1% a year in real terms. With both
  // off this is the 2026-06-07 formula.
  const pensionRet = i.pension * inflationMult;
  const otherRet = i.otherIncome * inflationMult;
  const decline = i.spendingDecline ? SPENDING_DECLINE_PER_YEAR : 0;
  const cpi = 1 + i.inflation / 100;
  const withdrawals: number[] = [0];
  for (let t = 1; t <= retDuration; t++) {
    const spend = futureAnnualNeed * Math.pow(cpi * (1 - decline), t - 1);
    const indexed = (ssIncome(t) + (i.pensionCola ? pensionRet : 0)) * Math.pow(cpi, t - 1);
    const flat = (i.pensionCola ? 0 : pensionRet) + otherRet;
    withdrawals.push(Math.max(0, spend - indexed - flat));
  }

  // Household summary for the screens (canonical §14). The income-drop line is in today's dollars:
  // both benefits grow with CPI, so the drop is the smaller benefit at the survivor year's share.
  const survivorShare = ssShare(survivorYear - i.retYear + 1);
  const lastPlanYear = i.retYear + retDuration - 1;
  const household = {
    active: couple, // a partner is on AND both ages are entered
    needsAges: i.hasPartner && !couple, // partner on, but an age is missing: one-person model runs
    youngerAge: couple ? youngerAge : null,
    olderAge: couple ? olderAge : null,
    partnerStartYear: partnerStart, // the partner's benefit starts this calendar year
    partnerStartsLater: couple && partnerStart > i.retYear,
    survivorYear,
    survivorIsDefault: i.survivorYear === 0,
    olderAgeAtSurvivor: olderAge + (survivorYear - currentYear),
    survivorAtOrBeforeRetirement: couple && survivorYear <= i.retYear,
    survivorAfterPlan: couple && survivorYear > lastPlanYear,
    lastPlanYear,
    benefitsBeforeToday: (i.socialSecurity + i.partnerSocialSecurity) * survivorShare,
    benefitAfterToday: Math.max(i.socialSecurity, i.partnerSocialSecurity) * survivorShare,
    incomeDropToday: Math.min(i.socialSecurity, i.partnerSocialSecurity) * survivorShare,
  };

  // C. Projection — single canonical engine (canonical §3)
  // Returns are net of the yearly investment cost (S2.3): the stated return is before fees.
  const r = i.annualReturn / 100 - fee;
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
  const currentInvestFromTakeHome = i.k401 + i.ira + i.hsa + i.taxable + i.lifeIns;
  const currentInvest = currentInvestFromTakeHome + i.employerMatch;
  const currentSavings = i.emergency + i.edu529 + i.shortTermGoals;
  const employerMatchMonthly = i.employerMatch;
  const retirementContribMonthly = retirementContribution(i);
  const otherSavingsMonthly = currentSavings + i.lifeIns;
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
  const totalAllocated =
    currentFixed + currentInvestFromTakeHome + currentSavings + currentGuiltFree;
  const unallocated = i.takeHomePay - totalAllocated;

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
          ? 'Take-home pay, not itemized'
          : cat.label,
      retKey: cat.retKey,
      todayMonthly,
      suggestedMonthly: suggestedFor(cat, i, anySpending, fromTakeHome),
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

  // "Next best dollar" (canonical §12 table): done is true, false, or null when the app cannot
  // tell. The highRateDebt step reads the debt list (§13).
  const orderOfOperations: { id: OrderStepId; done: boolean | null }[] = [
    { id: 'starter', done: starterMet },
    { id: 'match', done: null },
    { id: 'highRateDebt', done: !highRateDebt },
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
    i.monthlyContrib,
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
    futureAnnualNeed,
    futureIncome, // SS + pension + other at their retirement-year value (canonical §2)
    netNeed, // max(0, futureAnnualNeed − futureIncome): what the portfolio funds in year 1
    incomeBreakdown, // per source: today, retirement-year value, portfolio offset
    // Has the user entered a retirement-spend target yet? The single source of the "is the plan
    // ready to summarize?" predicate, so Step 4 and Step 5 don't each recompute it (Pattern 1).
    planReady,
    // Quick start (canonical §2, Stage 4.1): retirement spending is seeded from take-home pay
    // because no Step 1 spending is itemized yet. Screens label the result "a rough first look".
    spendingFromTakeHome,
    requiredPortfolio,
    projectedPortfolio,
    gap,
    monthlyShortfall,
    gapClosableByContributions,
    incomeCoversOnlyEarlyYears,
    // Step 1 buckets (budget identity above)
    currentFixed,
    currentInvest, // investments from take-home plus the employer match
    currentInvestFromTakeHome, // investments paid from take-home pay (excludes the match)
    employerMatchMonthly,
    retirementContribMonthly, // 401(k) + match + IRA + HSA + taxable: the contribution seed
    otherSavingsMonthly, // Savings bucket + life insurance: in the budget, not projected
    currentSavings, // Sethi's Savings bucket: emergency + 529 + short-term goals
    currentGuiltFree,
    totalAllocated,
    unallocated,
    // The 11 retirement categories, today vs retirement (one mapping, read by Step 2 and Step 5)
    categoryBreakdown,
    currentMonthlySpend, // Fixed Costs + Guilt-Free Spending, monthly
    safetyNet, // emergency fund and order of operations (canonical §12)
    debt, // debt list, both payoff orders, high-rate flag (canonical §13)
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
    earlyLossShare: mc.earlyLossShare,
    earlyLossSuccess: mc.earlyLossSuccess,
    earlyGainSuccess: mc.earlyGainSuccess,
    resultsValid,
  };
});
