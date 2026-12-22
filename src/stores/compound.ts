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
  const monthlyByYear = Array.from({ length: Math.max(0, yearsToRet) }, (_, y) =>
    y < yearsContributing ? monthlyContrib * Math.pow(1 + contribGrowth, y) : 0
  );
  return projectSchedule(annualRate, currentPortfolio, monthlyByYear);
}

/**
 * The same engine for any contribution path: `monthlyByYear[k]` is the monthly deposit, in that
 * year's dollars, during year k + 1. Returns end-of-year balances; index 0 = today.
 */
export function projectSchedule(
  annualRate: number,
  currentPortfolio: number,
  monthlyByYear: readonly number[]
): number[] {
  const m = Math.pow(1 + annualRate, 1 / 12) - 1;
  const series: number[] = [currentPortfolio];
  let balance = currentPortfolio;
  for (const monthly of monthlyByYear) {
    for (let month = 0; month < 12; month++) {
      balance *= 1 + m; // grow one month
      balance += monthly; // end-of-month contribution
    }
    series.push(balance);
  }
  return series;
}

/** A planned change in saving (canonical §3): from January of `year`, save `monthly`. */
export interface ContribPhase {
  id: string;
  year: number;
  monthly: number; // today's dollars
}

export interface ContribSegment {
  from: number; // first calendar year
  to: number; // last calendar year, inclusive
  monthly: number;
  phaseId: string | null; // null = the current contribution, with its yearly increase
}

/**
 * Monthly deposit for each year to retirement, in that year's dollars (canonical §3). Before the
 * first change: today's contribution, stepped up by `growth` a year. From a change on: its amount
 * in today's dollars, raised with inflation. The latest change that has started applies. Years at
 * or after the stop year are 0. `segments` lists the same path for display.
 */
export function contributionPath(
  monthly: number,
  growth: number,
  phases: readonly ContribPhase[],
  cpi: number, // 1 + inflation
  currentYear: number,
  yearsToRet: number,
  yearsContributing: number
): { monthlyByYear: number[]; segments: ContribSegment[] } {
  const ordered = [...phases].sort((a, b) => a.year - b.year);
  const monthlyByYear: number[] = [];
  const segments: ContribSegment[] = [];
  for (let k = 0; k < yearsToRet; k++) {
    if (k >= yearsContributing) {
      monthlyByYear.push(0);
      continue;
    }
    const year = currentYear + k;
    const phase = ordered.filter((p) => p.year <= year).pop() ?? null;
    monthlyByYear.push(
      phase ? phase.monthly * Math.pow(cpi, k) : monthly * Math.pow(1 + growth, k)
    );
    const open = segments[segments.length - 1];
    if (open && open.phaseId === (phase?.id ?? null)) open.to = year;
    else
      segments.push({
        from: year,
        to: year,
        monthly: phase ? phase.monthly : monthly,
        phaseId: phase?.id ?? null,
      });
  }
  return { monthlyByYear, segments };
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
