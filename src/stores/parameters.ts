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

/** Plan horizon (canonical §1, S2.5). Default plan-to age and the fallback with no age entered. */
export const HORIZON = {
  defaultPlanToAge: 95,
  fallbackYears: 30,
  // SSA 2023 period life table: chance a 65-year-old reaches 95 (research 01, F20).
  survivalTo95Pct: { men: 8.0, women: 14.4, eitherOfCouple: 21.3 },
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

/** Spending that declines with age (option, off by default): Blanchett (2014), −0.96%/yr real. */
export const SPENDING_DECLINE_PER_YEAR = 0.01;

// ── Insurance and estate checklist (Stage 4.5, canonical §12). Facts for copy only: the checklist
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
