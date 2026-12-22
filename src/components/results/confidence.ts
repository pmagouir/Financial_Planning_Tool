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
      message: 'At or above the top of the 75–90% reference range. Future returns can differ.',
    };
  }
  if (successPct >= 75) {
    return {
      tone: 'healthy',
      label: 'Healthy zone',
      color: 'var(--c-money)',
      textColor: 'var(--c-money-text)',
      message:
        'Within the 75–90% reference range. Remember to revisit and adjust the plan as life changes.',
    };
  }
  if (successPct >= 60) {
    return {
      tone: 'below',
      label: 'Below the reference range',
      color: 'var(--c-warn)',
      textColor: 'var(--c-warn-text)',
      message: 'Below the 75–90% reference range. Compare spending and retirement dates.',
    };
  }
  return {
    tone: 'fragile',
    label: 'Needs attention',
    color: 'var(--c-danger)',
    textColor: 'var(--c-danger-text)',
    message: 'Below the 75–90% reference range. Review your expenses and retirement date.',
  };
}

// Keep the same denominator throughout. A finite sample does not imply certainty.
export function successPhrase(p: number): { odds: string; pct: string } {
  if (!Number.isFinite(p) || p < 0 || p > 1) return { odds: '—', pct: '—' };
  const tenths = Math.round(p * 1000);
  const pct = tenths === 1000 ? '>99.9%' : tenths === 0 ? '<0.1%' : tenths / 10 + '%';
  const odds =
    p > 0.99
      ? 'more than 99 in 100'
      : p < 0.01
        ? 'fewer than 1 in 100'
        : 'about ' + Math.round(tenths / 10) + ' in 100';
  return { odds, pct };
}

export function simulationLabel(p: number) {
  const { odds, pct } = successPhrase(p);
  return odds + ' (' + pct + ')';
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
    ? `Even in a rough market at the 10th percentile, your money lasts all ${retDuration} years, through ${lastYear}.`
    : `A rough market at the 10th percentile runs short around ${p10DepletionYear}; about 90 in 100 futures stay funded through ${p10DepletionYear - 1}.`;
}

// The model reports 1,000 paths. Derive both counts from one rounded numerator.
export function riskSummary(p: number): string {
  if (!Number.isFinite(p) || p < 0 || p > 1)
    return 'Check your inputs before interpreting this estimate.';
  const n = Math.round(p * 1000);
  const distance =
    n < 750
      ? ' The coverage rate is ' +
        (750 - n) / 10 +
        ' percentage ' +
        (750 - n === 10 ? 'point' : 'points') +
        ' below the lower end.'
      : '';
  return (
    n.toLocaleString('en-US') +
    ' of 1,000 simulations lasted through retirement. ' +
    (1000 - n).toLocaleString('en-US') +
    ' ran short. The planner uses 75–90% as a reference range.' +
    distance +
    (n === 1000 || n === 0 ? ' Actual outcomes can differ.' : '')
  );
}
