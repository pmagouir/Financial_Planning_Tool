// Dated model parameters (standard S2.9). Every statutory, indexed or research-derived figure the
// engine or the copy uses lives here, with its source and the date it was last checked. Review
// each November, when Medicare premiums, the Social Security COLA and the Trustees Report update.
// Canonical: studio/.learn/canonical.md §1, §2, §11. Evidence: studio/research/01 and 02.

export const PARAMS_REVIEWED = '2026-12-01';

/**
 * Withdrawal-rate curve (canonical §1, ratified 2026-12-01, S2.1). Anchor points for an
 * inflation-adjusted, balanced (40–60% stock) portfolio at about 90% historical/forward success,
 * linearly interpolated, flat outside 15–50 years. Sources: Morningstar (2025) 30 yr 3.9%,
 * 35 yr 3.5%, 40 yr 3.3%, 20 yr "more than 5%"; Bengen (1994, 1996) 4% at 30 yr, 3–3.5% lasting
 * 50+ yr; Blanchett (2007), Pfau (2012) 20 yr 5.1–5.5%. The 15- and 50-year points carry the
 * least evidence (research 01, F2 and F5).
 */
export const WITHDRAWAL_CURVE: readonly (readonly [years: number, ratePct: number])[] = [
  [15, 6.0],
  [20, 5.0],
  [25, 4.4],
  [30, 4.0],
  [35, 3.5],
  [40, 3.3],
  [50, 3.0],
];

/** Default safe withdrawal rate (percent) for a retirement of `years`, before fees. */
export function curveRatePct(years: number): number {
  const pts = WITHDRAWAL_CURVE;
  if (!(years > pts[0][0])) return pts[0][1];
  const last = pts[pts.length - 1];
  if (years >= last[0]) return last[1];
  for (let k = 1; k < pts.length; k++) {
    const [y1, r1] = pts[k];
    if (years <= y1) {
      const [y0, r0] = pts[k - 1];
      return r0 + ((r1 - r0) * (years - y0)) / (y1 - y0);
    }
  }
  return last[1];
}

/**
 * Fees (canonical §1, §3; ratified 2026-12-01, S2.3). A 1% yearly cost lowers the safe starting
 * rate by about 0.4 (Kitces 2010) to 0.5 points (Pye 2001); the midpoint is used. The default cost
 * is a low-cost index-fund level, near FIRECalc's 0.18% default (research 04, E57b).
 */
export const FEE_DRAG_PER_POINT = 0.45;
export const DEFAULT_FEE_PCT = 0.2;

/**
 * Inflation (canonical §2; ratified 2026-12-01, S2.4): the app keeps 3% as a cautious default,
 * above current forecasts. Forecasts: Philadelphia Fed Survey of Professional Forecasters 10-year
 * CPI 2.49% (2026–2035); Social Security Trustees intermediate CPI-W 2.40% (2026 report).
 */
export const INFLATION = {
  defaultPct: 3.0,
  spf10YearPct: 2.49,
  trusteesPct: 2.4,
  asOf: 2026,
} as const;

/** Medicare (canonical §11, S2.7). CMS standard Part B premium and eligibility age. */
export const MEDICARE = {
  eligibilityAge: 65,
  partBMonthly: 202.9,
  partBYear: 2026,
  partBMonthlyNext: 209.4,
  partBYearNext: 2027,
} as const;

/**
 * Retirement savings guideline (canonical §12; research 03, F23, E34g, E35b), shown as attributed
 * context and never as a grade. T. Rowe Price: 15% of income a year, including employer
 * contributions, is appropriate for many people. Fidelity's milestones also assume 15% with match.
 */
export const SAVINGS_GUIDELINE = {
  pct: 15,
  source: 'T. Rowe Price',
  url: 'https://www.troweprice.com/en/us/insights/youre-age-35-50-or-60-how-much-saved-for-retirement',
} as const;

/**
 * Income tax in retirement (canonical §2, approved 2026-12-22): average federal and state tax as a
 * share of all retirement income, Social Security included. Chen and Munnell (December 2020), Center
 * for Retirement Research, Issue in Brief 20-16, Table 3: lower three-fifths of lifetime earners
 * 0–0.2%, fourth fifth 1.9%, top fifth 11.3%, top 5% 16.4%, all households 5.7%.
 */
export const RETIREMENT_TAX = {
  choices: [
    { pct: 0, label: 'Little or none' },
    { pct: 6, label: 'Some' },
    { pct: 11, label: 'A meaningful share' },
  ],
  maxPct: 40,
  sample: '1,907',
  source: 'Chen and Munnell, Center for Retirement Research, 2020',
  url: 'https://crr.bc.edu/wp-content/uploads/2020/12/IB_20-16_.pdf',
} as const;

/** Pre-Medicare coverage cost: ACA marketplace premiums at ages 62–65 (2025 averages). */
export const PRE_MEDICARE_MONTHLY = { low: 800, high: 1200, year: 2025 } as const;

/** Long-term care: listed as an unmodeled risk (Morningstar 2025, citing boomer incidence). */
export const LONG_TERM_CARE = { incidencePct: 43, averageCost: 242_373 } as const;

/**
 * Social Security (canonical §2, S2.8). The 2026 Trustees Report projects the combined trust
 * funds depleted in 2034, after which about 83% of scheduled benefits are payable.
 */
export const SOCIAL_SECURITY = {
  trusteesReportYear: 2026,
  depletionYear: 2034,
  payableShare: 0.83,
  statementUrl: 'https://www.ssa.gov/myaccount/',
} as const;

/**
 * Claiming age (proxy-fixes R1). Full retirement age is 67 for anyone born in 1960 or later. Before
 * it, the benefit falls 5/9 of 1% a month for the first 36 months and 5/12 of 1% a month beyond;
 * after it, delayed retirement credits add 8% a year up to 70. Sources: SSA, "Benefit reduction for
 * early retirement" (ssa.gov/oact/quickcalc/earlyretire.html) and "Delayed retirement credits"
 * (ssa.gov/benefits/retirement/planner/delayret.html).
 */
export const SS_CLAIM = {
  fullRetirementAge: 67,
  earliest: 62,
  latest: 70,
  defaultAge: 67,
} as const;

/** Share of the full-retirement-age benefit paid when claiming at `age` (whole years). */
export function ssClaimFactor(age: number): number {
  const a = Math.min(SS_CLAIM.latest, Math.max(SS_CLAIM.earliest, Math.round(age)));
  const months = (a - SS_CLAIM.fullRetirementAge) * 12;
  if (months >= 0) return 1 + (0.08 / 12) * months;
  const early = -months;
  return 1 - Math.min(36, early) * (5 / 9 / 100) - Math.max(0, early - 36) * (5 / 12 / 100);
}

/** Default retirement age once the user's age is known (proxy-fixes R4: an app default). */
export const DEFAULT_RETIREMENT_AGE = 65;

/** Plan horizon (canonical §1, S2.5). Default plan-to age and the fallback with no age entered. */
export const HORIZON = {
  defaultPlanToAge: 95,
  fallbackYears: 30,
  // SSA 2023 period life table: chance a 65-year-old reaches 95 (research 01, F20).
  survivalTo95Pct: { men: 8.0, women: 14.4, eitherOfCouple: 21.3 },
} as const;

/**
 * Two-person household (canonical §14, FAM-14, FAM-15). The default survivor year is the year the
 * older partner turns 85: an app assumption for illustration, not a life expectancy. Context from
 * the SSA 2023 period table (research 01, F20): life expectancy at 65 is 18.1 years (men) and 20.7
 * (women); either partner of a 65-year-old couple reaches 90 with 50.6% probability. The spousal
 * benefit (up to 50% of the worker's full-retirement-age benefit, 32.5% if claimed at 62; SSA,
 * research 03, F12) is noted in copy and not computed. Programs disagree on a survivor's spending
 * (62.5% vs 80% of the couple's; research 04, F5), so spending is held constant.
 */
export const HOUSEHOLD = {
  defaultSurvivorAge: 85,
  lifeExpectancyAt65: { men: 18.1, women: 20.7 },
  survivalTo90EitherOfCouplePct: 50.6,
  spousalMaxPct: 50,
  spousalAt62Pct: 32.5,
} as const;

/**
 * Retirement-spending multipliers (canonical §2 seeding, S2.6). Ratios of BLS Consumer Expenditure
 * 2022 means, ages 65–74 vs 55–64 (Table 1300). Where the app departs from the data it says why.
 */
export const MULTIPLIER_SOURCES: Record<string, { ratio: number; basis: string }> = {
  housing: { ratio: 1.0, basis: 'BLS 0.87; kept at 1.0 as a cautious choice' },
  transport: { ratio: 0.7, basis: 'BLS 0.70' },
  food: { ratio: 1.0, basis: 'BLS 0.88; kept at 1.0 as a cautious choice' },
  health: { ratio: 1.3, basis: 'BLS health insurance 1.30 (all health 1.11)' },
  child: { ratio: 0.1, basis: 'App assumption: few retirees pay for childcare' },
  ins: { ratio: 1.1, basis: 'App assumption: no comparable BLS row' },
  debt: { ratio: 0.2, basis: 'App assumption; BLS mortgage interest 0.62, lower if paid off' },
  ent: { ratio: 0.86, basis: 'BLS 0.86' },
  dining: { ratio: 0.7, basis: 'BLS 0.77; app uses 0.7' },
  personal: { ratio: 1.0, basis: 'App assumption: no comparable BLS row' },
  misc: { ratio: 0.8, basis: 'BLS 0.80' },
};

/**
 * Quick-start spending seed (canonical §2, RATIFIED 2026-12-01 by the owner, Stage 4.1). Before
 * Step 1 is itemized, today's spending is take-home pay less the monthly amount saved or invested
 * from it (the quick start's fourth answer, stored as monthlyContrib; the Step 1 budget identity),
 * and it carries into retirement unchanged. Ratio 1.0, not a replacement ratio: seeding from actual
 * spending beats a flat ratio and default cuts should be modest (research 01, F17: Blanchett 2014
 * citing Ameriks, Caplin and Leahy; expected drop 11.3%, recalled drop 4.6%). A monthly spending
 * figure typed in the quick start replaces the take-home guess (owner approved 2026-12-22).
 */
export const TAKE_HOME_SEED = {
  ratio: 1.0,
  basis: 'Spending continuity (research 01, F17); budget identity: take-home less monthly saving',
} as const;

/** Spending that declines with age (option, off by default): Blanchett (2014), −0.96%/yr real. */
export const SPENDING_DECLINE_PER_YEAR = 0.01;

/**
 * Emergency fund (canonical §12, Stage 4.2, FAM-05/06). A guideline: the CFPB says the right
 * amount depends on the person's situation and gives no months figure (research 03, E12b).
 * Starter = max($2,000, half a month of essentials); full = 3 months, 6 if income varies.
 * Sources: Vanguard (2025) emergency-savings study, n = 12,443 (E16b, E16c) and its guide (E15a,
 * E15b); JPMorgan Chase Institute (2019) cash-buffer study (E14a, E14e); FINRA NFCS 2024 data:
 * 36% say their income varies (E7j).
 */
export const EMERGENCY_FUND = {
  starterFloor: 2000,
  starterMonths: 0.5,
  fullMonths: 3,
  fullMonthsIncomeVaries: 6,
  vanguardYear: 2025,
} as const;

/**
 * Credit-card APR reference (canonical §12; research 03, F4, E28b). Federal Reserve G.19
 * Consumer Credit release (November 2026): average APR on accounts assessed interest, August
 * 2026. Refresh from each release. Stage 4.3 (debt payoff) reuses this figure.
 */
export const CARD_APR = {
  assessedInterestPct: 22.36,
  allAccountsPct: 21.19,
  asOf: 'August 2026',
  source: 'Federal Reserve G.19 Consumer Credit',
  url: 'https://www.federalreserve.gov/releases/g19/current/',
} as const;

/**
 * High-rate debt threshold for the order of operations and the card-debt flag (canonical §12,
 * FAM-08/09): the low end of the Bogleheads "about 8–10%" band (research 03, F7, F9, E22b, E49a).
 * Debt at or above this rate is paid down before investing beyond the employer match.
 */
export const HIGH_RATE_DEBT_PCT = 8;

/**
 * Safe-bond yield for the pay-down-or-invest comparison (canonical §13, FAM-11; research 03, F9,
 * E49a, E49b). Paying a debt early earns its rate with no market risk, so it is compared with a
 * safe bond, never the plan's expected stock return. J.P. Morgan 2027 Long-Term Capital Market
 * Assumptions, US intermediate Treasuries (research 01, F11). Refresh with each annual edition.
 */
export const SAFE_BOND_YIELD = {
  pct: 4.6,
  asOf: 'October 2026',
  source: 'J.P. Morgan 2027 Long-Term Capital Market Assumptions, US intermediate Treasuries',
} as const;

// ── Insurance and estate checklist (Stage 4.5, canonical §15). Facts for copy only: the checklist
// prices nothing and recommends no product (research 03, F1 and anti-features). ──

/**
 * Disability risk (FAM-17): SSA Office of the Chief Actuary, Actuarial Note 2025.6, 2025 Trustees
 * intermediate assumptions. An insured worker who is 20 in 2025 has a 24% chance of becoming
 * disabled before normal retirement age (men and women alike) and a 13% chance of dying before it.
 * SSA's definition is strict: unable to do any substantial gainful activity for 12 months or more.
 */
export const DISABILITY_RISK = {
  disabledBeforeNraPct: 24,
  diesBeforeNraPct: 13,
  workerAge: 20,
  cohortYear: 2025,
  source: 'Social Security Administration, Actuarial Note 2025.6',
  url: 'https://www.ssa.gov/oact/NOTES/ran6/an2025-6.pdf',
} as const;

/**
 * Estate-document prevalence (FAM-18): Pew Research Center survey of 8,750 U.S. adults,
 * September 2–8, 2025, published November 2025. Question: whether they have "a will that describes
 * what to do with their assets and belongings after they die" (32%); a living will or advance
 * directive for when they cannot make their own medical decisions (31%). Other surveys with other
 * wording report 24% to 46%; Pew is used with its question stated (research 03, open questions).
 */
export const ESTATE_DOCS_PREVALENCE = {
  willPct: 32,
  directivePct: 31,
  sampleSize: 8750,
  surveyed: 'September 2025',
  source: 'Pew Research Center (2025)',
  url: 'https://www.pewresearch.org/social-trends/2025/11/06/experiences-with-estate-planning-and-discussing-end-of-life-preferences/',
} as const;

/**
 * Federal estate tax filing threshold (IRS, "Estate tax" page): $15,000,000 for deaths in 2026
 * ($13,990,000 in 2025). A surviving spouse can elect to use the unused exemption (portability).
 * Shown as reassurance only; the app does not compute estate tax.
 */
export const ESTATE_TAX = {
  filingThreshold: 15_000_000,
  year: 2026,
  priorThreshold: 13_990_000,
  priorYear: 2025,
  source: 'IRS',
  url: 'https://www.irs.gov/businesses/small-businesses-self-employed/estate-tax',
} as const;

/** Life insurance need (FAM-16): Insurance Information Institute (Triple-I), needs approach. */
export const LIFE_INSURANCE_SOURCE = {
  source: 'Insurance Information Institute',
  url: 'https://www.iii.org/article/how-much-life-insurance-do-i-need',
} as const;

/**
 * Umbrella liability (F17): pays after auto and home liability limits are used up; insurers
 * typically want about $250,000 auto and $300,000 homeowners liability underneath (Triple-I).
 */
export const UMBRELLA = {
  typicalAutoLiability: 250_000,
  typicalHomeLiability: 300_000,
  source: 'Insurance Information Institute',
  url: 'https://www.iii.org/article/what-is-an-umbrella-liability-policy',
} as const;
