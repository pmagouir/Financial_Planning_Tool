import { useStore } from '@nanostores/react';
import { inputs, results } from '../../stores/financialPlan';
import { formatLarge } from './format';
import { confidenceZone, successPhrase } from './confidence';

// A compact, always-visible readout that rides in the sticky page header, so the three numbers
// that matter stay in view while the user scrolls and edits: what they need, where their path
// typically lands, and the odds it lasts. Reads the single engine (Pattern 1); computes nothing
// beyond the today's-dollars conversion the Summary already uses.

export function PlanTracker() {
  const i = useStore(inputs);
  const res = useStore(results);
  if (!res.planReady || !res.resultsValid) return null;

  const inflMult = res.inflationMult || 1;
  const hasData = i.currentPortfolio > 0 || i.monthlyContrib > 0;
  // Color follows the one verdict (the odds zone), not the median-vs-number gap (R7).
  const zone = confidenceZone(res.successProbability * 100);
  const odds = successPhrase(res.successProbability).pct;

  const items = [
    {
      label: 'Your number',
      value: formatLarge(res.requiredPortfolio / inflMult),
      color: 'var(--c-ink)',
    },
    {
      label: 'Projection',
      value: hasData ? formatLarge(res.medianPortfolio / inflMult) : '—',
      color: 'var(--c-ink)',
    },
    {
      label: res.needsFundingReview ? 'Provisional odds' : 'Odds it lasts',
      value: hasData ? odds : '—',
      color: hasData
        ? res.needsFundingReview
          ? 'var(--c-ink)'
          : zone.textColor
        : 'var(--c-muted)',
    },
  ];

  return (
    <div
      role="status"
      aria-live="off"
      aria-label="Plan tracker, in today's dollars"
      className="px-4 pb-3 sm:px-8 max-w-6xl mx-auto"
    >
      <dl className="grid grid-cols-3 gap-3 sm:flex sm:gap-8">
        {items.map((it) => (
          <div key={it.label} className="min-w-0">
            <dt className="text-xs font-medium text-text-secondary">{it.label}</dt>
            <dd
              className="m-0 text-base sm:text-lg font-semibold"
              style={{
                fontFamily: 'var(--font-mono)',
                fontVariantNumeric: 'tabular-nums',
                color: it.color,
              }}
            >
              {it.value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
