// Confidence-zone framing (canonical §10.7). 75–90% is the healthy zone professional planning
// practice targets (MoneyGuidePro "Confidence Zone"). One source for the verdict, the plain-odds
// phrasing, and the downside statement so the result hero, Step 4, and Step 5 can never disagree.

export type ConfidenceTone = 'above' | 'healthy' | 'below' | 'fragile';

export interface ConfidenceZone {
  tone: ConfidenceTone;
  label: string; // short pill text
  color: string; // accent hex for the tone (canonical §6 palette) — marks, bars, large numerals
  textColor: string; // body-size text on a same-hue tint (canonical §6 lighter-tint rule; ≥4.5:1)
  message: string; // one-line verdict
}

export function confidenceZone(successPct: number): ConfidenceZone {
  if (successPct >= 90) {
    return {
      tone: 'above',
      label: 'Above the zone',
      color: 'var(--c-money)',
      textColor: 'var(--c-money-text)',
      message:
        'Above the 75–90% zone planners target. Sturdy, with possibly room to enjoy a little more today.',
    };
  }
  if (successPct >= 75) {
    return {
      tone: 'healthy',
      label: 'Healthy zone',
      color: 'var(--c-money)',
      textColor: 'var(--c-money-text)',
      message:
        'Inside the 75–90% healthy zone professional planners target, if you revisit and adjust the plan as life changes.',
    };
  }
  if (successPct >= 60) {
    return {
      tone: 'below',
      label: 'Just below',
      color: 'var(--c-warn)',
      textColor: 'var(--c-warn-text)',
      message:
        'Slightly below the 75–90% zone. More contributions or a later retirement would lift it.',
    };
  }
  return {
    tone: 'fragile',
    label: 'Needs attention',
    color: 'var(--c-danger)',
    textColor: 'var(--c-danger-text)',
    message: 'Fragile. More contributions or a later retirement would help.',
  };
}

// Plain-odds phrasing (canonical §10.7). Boldin/Fidelity both show first-timers absorb odds more
// readily than a bare percentage. 1,000 simulated paths cannot show certainty, so a success rate
// strictly between 0 and 1 never reads "10 in 10" or "0 in 10" (ENG-V-05, QA-R-09):
//   p > 0.95  → "more than 95 in 100" / ">95%"
//   p < 0.05  → "fewer than 5 in 100" / "<5%"
//   5% to below 10% → about N in 100 for better precision
//   otherwise → "about N in 10" with N = round(p × 10) held to 1..9, and the whole percent.
export interface SuccessPhrase {
  odds: string;
  pct: string;
}

export function successPhrase(p: number): SuccessPhrase {
  if (!Number.isFinite(p)) return { odds: '—', pct: '—' };
  if (p > 0.95) return { odds: 'more than 95 in 100', pct: '>95%' };
  if (p < 0.05) return { odds: 'fewer than 5 in 100', pct: '<5%' };
  if (p < 0.1) {
    const pct = Math.round(p * 100);
    return { odds: 'about ' + pct + ' in 100', pct: pct + '%' };
  }
  const n = Math.min(9, Math.max(1, Math.round(p * 10)));
  return { odds: `about ${n} in 10`, pct: `${Math.round(p * 100)}%` };
}

/**
 * @deprecated Use successPhrase(res.successProbability). Kept while ResultMoment still reads it.
 * Takes a whole percent (0–100). Returns 10 only at 100 and 0 only at 0.
 */
export function oddsOutOfTen(successPct: number): number {
  if (!Number.isFinite(successPct) || successPct <= 0) return 0;
  if (successPct >= 100) return 10;
  return Math.max(1, Math.min(9, Math.round(successPct / 10)));
}

// Honest-but-reassuring downside (canonical §10.7), reusing the approved Step 4 phrasing.
// p10DepletionYear === null means even the 10th-percentile path funds the whole plan.
export function downsideStatement(
  p10DepletionYear: number | null,
  retDuration: number,
  lastYear: number
): string {
  return p10DepletionYear === null
    ? `Even in a 1-in-10 rough market, your money lasts all ${retDuration} years, through ${lastYear}.`
    : `A 1-in-10 rough market runs short around ${p10DepletionYear}; about 9 in 10 futures stay funded through ${p10DepletionYear - 1}.`;
}
