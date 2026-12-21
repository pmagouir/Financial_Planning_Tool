import { useState } from 'react';
import { useStore } from '@nanostores/react';
import { inputs, results, compareInvesting } from '../../stores/financialPlan';
import { formatMonthly, formatLarge, formatPercent } from './format';
import { MoneyInput } from '../ui/MoneyInput';
import { Button } from '../ui/Button';

export function PlanComparison() {
  const i = useStore(inputs);
  const r = useStore(results);
  const [amount, setAmount] = useState<number | null>(null);
  const trial = amount === null ? null : compareInvesting(amount);
  const median = r.medianPortfolio / r.inflationMult;
  const fixed = formatMonthly(r.retirementMonthlySpend);
  return (
    <section
      aria-labelledby="compare-title"
      className="print:hidden mb-6 rounded-2xl border border-overlay/10 bg-overlay/[0.02] p-5 space-y-3"
    >
      <h2 id="compare-title" className="text-xl font-semibold">
        What if I invested more or less?
      </h2>
      <p>
        Try a different amount without saving it. Retirement spending stays at{' '}
        <strong>{fixed}</strong> in today’s dollars. Everything else stays the same.
      </p>
      {r.fundingGap > 0 && (
        <p role="status">
          Your plan includes {formatMonthly(r.fundingGap)} beyond the sources in your budget. Check
          payroll deductions, employer contributions and expenses.
        </p>
      )}
      <MoneyInput
        label="Monthly investing to compare"
        value={amount ?? i.monthlyContrib}
        max={10000000}
        onChange={setAmount}
      />
      <div className="grid gap-3 sm:grid-cols-2" aria-live="polite">
        {[
          {
            label: 'Saved plan',
            value: i.monthlyContrib,
            balance: median,
            odds: r.successProbability,
          },
          ...(trial && amount !== null
            ? [
                {
                  label: 'Preview only',
                  value: amount,
                  balance: trial.median,
                  odds: trial.probability,
                },
              ]
            : []),
        ].map((row) => (
          <div key={row.label} className="rounded-xl border border-overlay/10 p-4">
            <h3 className="font-semibold">
              {row.label} · {formatMonthly(row.value)}
            </h3>
            <p className="text-2xl font-bold mt-2">{formatLarge(row.balance)}</p>
            <p className="text-sm">Median savings at retirement</p>
            <p className="mt-2">
              {formatPercent(row.odds * 100)} of simulated paths cover the full {r.retDuration}{' '}
              years of retirement.
            </p>
          </div>
        ))}
      </div>
      {trial && trial.change > 0 && (
        <p>
          Where would the extra {formatMonthly(trial.change)} come from? Unassigned income may
          already pay for bills.
        </p>
      )}
      <p className="text-sm text-text-secondary">
        The median is the midpoint at retirement. Early losses can still leave you short later.
        Figures are before taxes.
      </p>
      {amount !== null && (
        <Button type="button" variant="ghost" onClick={() => setAmount(null)}>
          Discard preview
        </Button>
      )}
    </section>
  );
}
