// Pure compounding helpers (no store). The single projection engine (canonical §3) plus the
// year-by-year schedule the Welcome demo and the Compound Calculator display, so no component
// carries its own growth formula (Pattern 1, errors.md rows 2 and 24).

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
export function projectAccumulation(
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

export interface ScheduleRow {
  year: number;
  principal: number; // starting balance plus everything contributed so far
  interest: number; // growth so far
  total: number;
}

/** Year-end balances for a fixed monthly contribution, end-of-month, at a true annual rate. */
export function compoundSchedule(
  initial: number,
  monthly: number,
  annualRate: number, // decimal, e.g. 0.07
  years: number
): ScheduleRow[] {
  const series = projectAccumulation(annualRate, initial, monthly, 0, years, years);
  return series.map((total, year) => {
    const principal = initial + monthly * 12 * year;
    return { year, principal, interest: total - principal, total };
  });
}
