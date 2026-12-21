import { useState } from 'react';
import { useStore } from '@nanostores/react';
import { inputs, results, compareInvesting } from '../../stores/financialPlan';
import { formatMonthly, formatLarge, formatPercent } from './format';
import { MoneyInput } from '../ui/MoneyInput';
import { setMonthlyContribution, restoreStep1Contribution } from '../../stores/planData';
import { Button } from '../ui/Button';

type Funding = ReturnType<typeof results.get>['funding'];
function FundingMessage({ funding }: { funding: Funding }) {
  return (
    <>
      {funding.extra > 0 && (
        <p>
          <strong>{formatMonthly(funding.extra)} above listed sources.</strong> Identify where this
          money will come from before relying on the projection.
        </p>
      )}
      {funding.shortfall > 0 && (
        <p>
          <strong>Monthly shortfall: {formatMonthly(funding.shortfall)}</strong> if paid from
          deposited pay with the bills entered. Reduce the amount or identify another source.
        </p>
      )}
      {funding.unresolved > 0 && (
        <p>
          {formatMonthly(funding.unresolved)} would use unassigned income. Check missing bills
          first. Affordability is unverified.
        </p>
      )}
      {funding.reduction > 0 && (
        <p>
          The plan is {formatMonthly(funding.reduction)} below listed contributions. Check which
          source would change before counting any savings.
        </p>
      )}
    </>
  );
}

const sourceAmount = (value: number) => (value === 0 ? 'None entered' : formatMonthly(value));
export function FundingNote() {
  const r = useStore(results);
  const i = useStore(inputs);
  return (
    <section
      aria-label="Monthly funding"
      className="rounded-2xl border border-overlay/10 p-5 space-y-3 break-inside-avoid"
    >
      <h2 className="text-xl font-semibold">Where your investment comes from</h2>
      <dl className="grid gap-3 sm:grid-cols-3">
        {(
          [
            ['From deposited pay', r.fromDeposits],
            ['Payroll deductions', i.k401Payroll],
            ['Employer match', i.employerMatch],
          ] as const
        ).map(([label, value]) => (
          <div key={label}>
            <dt className="text-sm text-text-secondary">{label}</dt>
            <dd className="font-semibold">{sourceAmount(value)}</dd>
          </div>
        ))}
      </dl>
      <p>
        Listed retirement sources: <strong>{sourceAmount(r.retirementContribMonthly)}</strong>.
        Saved projection:{' '}
        <strong>{i.monthlyContrib === 0 ? 'No deposits' : formatMonthly(i.monthlyContrib)}</strong>.
        Payroll and match are outside your deposited pay.
      </p>
      {r.provisional > 0 && (
        <p>
          Quick Start counts {formatMonthly(r.provisional)} from deposited pay. Itemizing retirement
          accounts in Current Reality replaces this estimate.
        </p>
      )}
      {r.unallocated > 0 && (
        <p>
          <strong>{formatMonthly(r.unallocated)} unassigned.</strong> Check for missing expenses.
          Until then the retirement outcome is provisional.
        </p>
      )}
      <div role="status">
        <FundingMessage funding={r.funding} />
      </div>
      {i.hasModifiedContrib && (
        <Button variant="ghost" onClick={restoreStep1Contribution}>
          Reset investing to listed sources
        </Button>
      )}
    </section>
  );
}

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
      <p className="text-sm">
        Preview only. Leaving the page discards this comparison. Reports use your saved plan. Saving
        changes the projection only. Update the budget separately.
      </p>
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
      {trial && (
        <div role="status" className="space-y-2">
          <FundingMessage funding={trial.funding} />
        </div>
      )}
      {trial && trial.change > 0 && trial.funding.unresolved > 0 && (
        <p>
          Where would the extra {formatMonthly(trial.change)} come from? Unassigned income may
          already pay for bills.
        </p>
      )}
      <p className="text-sm text-text-secondary">
        The median is the midpoint at retirement. Early losses can still leave you short later.
        Figures are before taxes.
      </p>
      {trial && amount !== null && trial.change !== 0 && (
        <Button
          onClick={() => {
            setMonthlyContribution(amount);
            setAmount(null);
          }}
        >
          Save {formatMonthly(amount)} to my projection
        </Button>
      )}
      {amount !== null && (
        <Button type="button" variant="ghost" onClick={() => setAmount(null)}>
          Discard preview
        </Button>
      )}
    </section>
  );
}
