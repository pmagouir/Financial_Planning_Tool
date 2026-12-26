import { simulationLabel } from './confidence';
import { useState, useMemo } from 'react';
import { useStore } from '@nanostores/react';
import { inputs, results, compareInvesting, spendingSensitivity } from '../../stores/financialPlan';
import { formatMonthly, formatLarge } from './format';
import { MoneyInput } from '../ui/MoneyInput';
import { setMonthlyContribution, restoreStep1Contribution } from '../../stores/planData';
import { Button } from '../ui/Button';

type Funding = ReturnType<typeof results.get>['funding'];
function FundingMessage({ funding }: { funding: Funding }) {
  const outside = useStore(results).outsideTakeHomeMonthly;
  return (
    <>
      {funding.shortfall > 0 && (
        <p>
          <strong>Monthly shortfall: {formatMonthly(funding.shortfall)}</strong> if paid from
          deposited pay with the bills entered. Reduce the amount or identify another source.
        </p>
      )}
      {funding.unresolved > 0 && (
        <p>
          {formatMonthly(funding.unresolved)} of the increase depends on unassigned pay. Check
          missing bills before counting on it.
        </p>
      )}
      {funding.reduction > 0 && (
        <p>
          The plan is {formatMonthly(funding.reduction)} below listed contributions. Check which
          source would change before counting any savings.{' '}
          {outside > 0 &&
            'Reducing payroll contributions can change take-home pay and the employer match. Check both before saving. This preview does not free cash.'}
        </p>
      )}
    </>
  );
}

const sourceAmount = (value: number) => (value === 0 ? 'None entered' : formatMonthly(value));
export function EmployerStatus({ checked }: { checked: boolean }) {
  return (
    <label className="flex items-start gap-3 py-2 text-sm cursor-pointer">
      <input
        type="checkbox"
        className="mt-1 h-5 w-5 shrink-0"
        checked={checked}
        onChange={(e) => inputs.setKey('employerUnknown', e.target.checked)}
      />
      <span>
        I don’t know some or all of the employer contribution.
        <span className="block text-text-secondary">
          Enter only confirmed dollars above. Leave blank if none are known. Uncheck once verified.
        </span>
      </span>
    </label>
  );
}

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
            [i.employerUnknown ? 'Confirmed employer amount' : 'Employer match', i.employerMatch],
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
      {i.employerUnknown && (
        <p>
          <strong>Employer funding incomplete.</strong> Unknown amounts are excluded from listed
          sources. Verify with payroll and update Investments in Current Reality.
        </p>
      )}
      {r.provisional > 0 && (
        <p>
          Quick Start counts {formatMonthly(r.provisional)} from deposited pay. When entering an
          account, choose whether this amount is separate or already included.
        </p>
      )}
      {r.unassigned >= 0.5 && (
        <p>
          <strong>{formatMonthly(r.unassigned)} unassigned.</strong> Check for missing bills.
        </p>
      )}
      <div>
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
  const savedCosts = useMemo(() => spendingSensitivity(i.monthlyContrib, i), [i]);
  const previewCosts = useMemo(
    () => (amount === null ? [] : spendingSensitivity(amount, i)),
    [amount, i]
  );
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
        {r.reviewSpending ? (
          <>
            Your plan uses <strong>{fixed}</strong> in retirement. Missing bills can change the
            odds. Compare the same spending assumptions at each investment level, in today’s
            dollars.
          </>
        ) : (
          <>
            Try a different amount without saving it. Retirement spending stays at{' '}
            <strong>{fixed}</strong> in today’s dollars. Everything else stays the same.
          </>
        )}
      </p>
      <p className="text-sm">
        Preview only. Leaving the page discards this comparison. Reports use your saved plan. Saving
        changes the projection only. Update the budget separately.
        {r.contribSegments[1] &&
          ` This amount applies until ${r.contribSegments[1].from}, when your planned change in saving starts.`}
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
            costs: savedCosts,
            provisional: r.needsFundingReview,
          },
          ...(trial && amount !== null
            ? [
                {
                  label: 'Preview only',
                  value: amount,
                  balance: trial.median,
                  odds: trial.probability,
                  costs: previewCosts,
                  provisional: trial.needsFundingReview,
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
            {row.costs.length > 1 ? (
              <div className="mt-3 space-y-3">
                <p className="text-sm font-semibold">
                  Provisional · simulations funding all {r.retDuration} years
                </p>
                {[
                  ...row.costs,
                  ...(row.costs.some((c) => Math.abs(c.spending - r.retirementMonthlySpend) < 0.005)
                    ? []
                    : [
                        {
                          label: 'Custom budget',
                          spending: r.retirementMonthlySpend,
                          probability: row.odds,
                        },
                      ]),
                ].map((c) => (
                  <div key={c.label} className="border-t border-overlay/10 pt-2">
                    <p className="text-sm">
                      {c.label}
                      {Math.abs(c.spending - r.retirementMonthlySpend) < 0.005 ? ' · selected' : ''}
                    </p>
                    <strong>{formatMonthly(c.spending)}</strong>
                    <p>{simulationLabel(c.probability)}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-2">
                {row.provisional && <strong>Provisional · </strong>}
                {simulationLabel(row.odds)} simulated paths cover the full {r.retDuration} years of
                retirement.
              </p>
            )}
          </div>
        ))}
      </div>
      {r.reviewSpending && (
        <p className="text-sm">
          Check your full budget first. Saving uses only the selected spending amount of {fixed}.
        </p>
      )}
      {trial && (
        <div role="status" className="space-y-2">
          <FundingMessage funding={trial.funding} />
        </div>
      )}

      <p className="text-sm text-text-secondary">
        The median is the midpoint at retirement. Early losses can still leave you short later.
        {i.retTaxRate > 0
          ? `Odds include income tax at ${i.retTaxRate}% of retirement income.`
          : 'Income tax is not included. You can add it in Your Number.'}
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
