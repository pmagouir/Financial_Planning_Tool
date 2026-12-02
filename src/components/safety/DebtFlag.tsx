import { useStore } from '@nanostores/react';
import { inputs, results } from '../../stores/financialPlan';
import { HIGH_RATE_DEBT_PCT } from '../../stores/parameters';
import { formatCurrency, formatPercent } from '../results/format';

// FAM-09 (canonical §12, §13): whenever a listed debt is at or above the threshold, say before any
// investment projection that paying it down earns a guaranteed return equal to its APR. Shared by
// the Safety Net step and Step 4. Reads the debt list; renders nothing otherwise.
export function DebtFlag({ here = false }: { here?: boolean }) {
  const i = useStore(inputs);
  const { debt: d } = useStore(results);
  if (!d.highRateDebt) return null;
  return (
    <div
      data-flag="high-rate-debt"
      className="rounded-xl px-4 py-3 sm:px-5 sm:py-4"
      style={{
        border: '1px solid color-mix(in srgb, var(--c-warn) 30%, transparent)',
        background: 'color-mix(in srgb, var(--c-warn) 8%, transparent)',
      }}
    >
      <p className="text-sm font-semibold" style={{ color: 'var(--c-warn-text)' }}>
        <span aria-hidden="true">⚠ </span>
        Debt at {formatPercent(d.highRateTopApr, 2)} APR comes before investing
      </p>
      <p className="mt-1.5 text-sm text-text-strong">
        You listed <span className="font-mono">{formatCurrency(d.highRateBalance)}</span> of debt at{' '}
        {HIGH_RATE_DEBT_PCT}% or more{here ? ' below' : ' on the Safety Net step'}. Paying it down
        earns a guaranteed return equal to its APR, about{' '}
        <span className="font-mono">{formatCurrency(d.highRateYearlyInterest)}</span> a year in
        interest at these balances. The {formatPercent(i.annualReturn, 2)} investment return this
        plan assumes is an average, and any year can fall short of it. Debt at about{' '}
        {HIGH_RATE_DEBT_PCT}% or more usually goes first, after any employer match.
      </p>
    </div>
  );
}
