import { useStore } from '@nanostores/react';
import { inputs, results } from '../../stores/financialPlan';
import { HIGH_RATE_DEBT_PCT } from '../../stores/parameters';
import { formatCurrency, formatPercent } from '../results/format';

// FAM-09 (canonical §12): whenever card debt at or above the threshold is entered, say before any
// investment projection that paying the card earns a guaranteed return equal to its APR. Shared by
// the Safety Net step and Step 4; Stage 4.3 (debt payoff) reuses it. Renders nothing otherwise.
export function CardDebtFlag() {
  const i = useStore(inputs);
  const { safetyNet: s } = useStore(results);
  if (!s.highRateCardDebt) return null;
  return (
    <div
      data-flag="card-debt"
      className="rounded-xl px-4 py-3 sm:px-5 sm:py-4"
      style={{
        border: '1px solid rgba(245,158,11,0.3)',
        background: 'rgba(245,158,11,0.08)',
      }}
    >
      <p className="text-sm font-semibold" style={{ color: '#fbbf24' }}>
        <span aria-hidden="true">⚠ </span>
        Card debt at {formatPercent(s.cardApr, 2)} APR comes before investing
      </p>
      <p className="mt-1.5 text-sm text-slate-300">
        You entered <span className="font-mono">{formatCurrency(s.cardDebt)}</span> on credit cards.
        Paying it down earns a guaranteed return equal to its APR, about{' '}
        <span className="font-mono">{formatCurrency(s.cardYearlyInterest)}</span> a year in interest
        at this balance. The {formatPercent(i.annualReturn, 2)} investment return this plan assumes
        is an average, and any year can fall short of it. Debt at about {HIGH_RATE_DEBT_PCT}% or
        more usually goes first, after any employer match.
      </p>
    </div>
  );
}
