// The example person in the Welcome story. Every calculated figure here comes from the app's engine
// and is recomputed by storyExample.test.ts, which fails if the story and the tool disagree
// (errors.md Pattern 1). Dollars are today's dollars, before income tax.
// Storyboard and sources: studio/specs/scroll-story.md.

export const EXAMPLE = {
  age: 40,
  retireAt: 67,
  planTo: 95,
  takeHome: 5500,
  spend: 4500,
  save: 1000,
  saved: 100_000,
  socialSecurity: 18_000,
} as const;

export interface SpendView {
  spend: number;
  /** What savings must cover each year, after Social Security. */
  need: number;
  number: number;
}

/** Chapter 2. The number at three levels of monthly spending. */
export const SPEND_VIEWS: readonly SpendView[] = [
  { spend: 4000, need: 30_000, number: 737_101 },
  { spend: 4500, need: 36_000, number: 884_521 },
  { spend: 5000, need: 42_000, number: 1_031_941 },
];

/** Years of need in the number (number ÷ need), the same at every spending level. */
export const YEARS_OF_NEED = 24.57;
/** First-year withdrawal rate in percent, after the yearly cost. */
export const WITHDRAWAL_PCT = 4.07;

export interface PlanRow {
  label: string;
  number: number;
  savings: number;
  /** Simulations out of 1,000 that last to the plan-to age. */
  lasts: number;
}

/** Chapter 4. The same plan, then two changes to it. */
export const PLAN_ROWS: readonly PlanRow[] = [
  { label: 'The plan so far', number: 884_521, savings: 655_284, lasts: 437 },
  { label: 'Move $300 a month to saving', number: 796_069, savings: 789_065, lasts: 630 },
  { label: 'And work to 70', number: 751_740, savings: 916_925, lasts: 759 },
];
export const SHIFT = { spend: 4200, save: 1300, retireAt: 70 } as const;

/** Chapter 3. Savings by age, 40 to 67: 1-in-10 rough market, middle, 1-in-10 strong market. */
export const SAVINGS_PATH: readonly (readonly [rough: number, middle: number, strong: number])[] = [
  [100000, 100000, 100000],
  [97153, 114494, 135361],
  [101568, 128818, 162600],
  [108598, 143445, 189378],
  [115282, 161284, 221207],
  [122057, 176873, 252423],
  [133862, 192762, 280649],
  [143372, 209416, 310675],
  [152382, 223926, 339493],
  [159474, 240691, 377139],
  [166337, 259943, 409348],
  [175846, 277411, 447180],
  [193301, 300103, 497614],
  [202712, 320623, 539624],
  [213337, 347141, 580842],
  [222579, 372965, 628414],
  [233267, 389452, 674189],
  [246249, 402225, 736345],
  [254266, 420266, 769625],
  [264289, 449687, 845814],
  [267184, 478744, 903335],
  [281079, 494597, 935657],
  [292373, 530936, 1014503],
  [304946, 558303, 1064039],
  [308987, 574236, 1127888],
  [318038, 594477, 1197229],
  [320483, 623755, 1257074],
  [338290, 655284, 1338511],
];

/** Average retired-worker benefit, October 2026 (SSA; studio/research/02, anchor E41a). */
export const AVERAGE_SS_MONTHLY = 2092;
