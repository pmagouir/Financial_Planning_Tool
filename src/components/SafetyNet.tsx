import { useStore } from '@nanostores/react';
import { inputs, results } from '../stores/financialPlan';
import { EMERGENCY_FUND } from '../stores/parameters';
import { FintechCard } from './ui/FintechCard';
import { MoneyInput } from './ui/MoneyInput';
import { Button } from './ui/Button';
import { formatCurrency, formatMonthly } from './results/format';
import { CardDebtFlag } from './safety/CardDebtFlag';
import { NextDollarChecklist } from './safety/NextDollarChecklist';

// The Safety Net step (Stage 4.2, canonical §12, FAM-05 to FAM-09): an emergency-fund target
// from Step 1 fixed costs, months to reach it from the Step 1 emergency deposit, the "next best
// dollar" checklist, and the card-debt flag. Every number comes from results.safetyNet.

function monthsText(months: number | null, met: boolean, deposit: number): string {
  if (met) return 'Reached';
  if (months === null) return 'Add a monthly emergency amount in Step 1 to see when';
  const years = months >= 24 ? ` (about ${Math.round((months / 12) * 10) / 10} years)` : '';
  return `In ${months} ${months === 1 ? 'month' : 'months'}${years} at ${formatMonthly(deposit)}`;
}

function Target({
  label,
  amount,
  when,
  note,
  testId,
}: {
  label: string;
  amount: string;
  when: string;
  note: string;
  testId: string;
}) {
  return (
    <div className="min-w-0 rounded-lg border border-white/10 p-4">
      <p className="text-xs font-medium uppercase tracking-widest text-text-secondary">{label}</p>
      <p data-target={testId} className="mt-1 font-mono text-2xl font-semibold text-white">
        {amount}
      </p>
      <p className="mt-1 text-sm text-text-primary">{when}</p>
      <p className="mt-1 text-xs text-text-secondary">{note}</p>
    </div>
  );
}

interface SafetyNetProps {
  onNext?: () => void;
}

export function SafetyNet({ onNext }: SafetyNetProps) {
  const i = useStore(inputs);
  const { safetyNet: s } = useStore(results);
  const pct = Math.round(s.progress * 100);
  const nextGoal = s.starterMet && s.fullTarget !== null ? 'full' : 'starter';

  return (
    <div className="space-y-8">
      <FintechCard variant="success">
        <h2 className="text-lg font-semibold text-text-primary">Your emergency fund</h2>
        <p className="mt-1 text-sm text-text-secondary">
          Cash you can reach quickly for a job loss, a car repair or a medical bill. This is a
          guideline: the CFPB says the right amount “depends on your situation.” Many experts
          suggest a small starter fund first, then a few months of essential costs.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          <MoneyInput
            label="Cash Savings Today"
            helperText="Checking and savings you could use in an emergency. It is kept apart from your retirement portfolio."
            value={i.cashSavings}
            onChange={(value) => inputs.setKey('cashSavings', value)}
          />
          <div className="space-y-2 text-sm">
            <p className="text-text-secondary">
              Essential costs from Step 1:{' '}
              <span className="font-mono font-semibold text-text-primary">
                {formatMonthly(s.essentialsMonthly)}
              </span>
            </p>
            <p className="text-text-secondary">
              Monthly emergency deposit from Step 1:{' '}
              <span className="font-mono font-semibold text-text-primary">
                {formatMonthly(s.monthlyDeposit)}
              </span>
            </p>
            <label className="flex min-h-6 items-start gap-3 pt-1 text-text-primary">
              <input
                type="checkbox"
                className="mt-0.5 h-5 w-5 shrink-0 accent-[#2563eb]"
                checked={i.incomeVaries}
                onChange={(e) => inputs.setKey('incomeVaries', e.target.checked)}
              />
              <span>My income varies from month to month</span>
            </label>
            <p className="text-xs text-text-secondary">
              Pay that swings, such as commission, tips or freelance work, calls for a bigger
              cushion, so the full target moves from {EMERGENCY_FUND.fullMonths} to{' '}
              {EMERGENCY_FUND.fullMonthsIncomeVaries} months of essential costs.
            </p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          <Target
            testId="starter"
            label="Starter fund"
            amount={formatCurrency(s.starterTarget)}
            when={monthsText(s.monthsToStarter, s.starterMet, s.monthlyDeposit)}
            note="The larger of $2,000 or half a month of essential costs."
          />
          <Target
            testId="full"
            label={`Full fund: ${s.fullMonths} months`}
            amount={s.fullTarget !== null ? formatCurrency(s.fullTarget) : 'Needs Step 1'}
            when={
              s.fullTarget !== null
                ? monthsText(s.monthsToFull, s.fullMet, s.monthlyDeposit)
                : 'Enter your fixed costs in Step 1 to see this target'
            }
            note={`${s.fullMonths} months of essential costs (Step 1 fixed costs).`}
          />
        </div>

        <div className="mt-5">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span id="ef-progress-label" className="text-text-secondary">
              Progress to the {nextGoal} fund
            </span>
            <span className="font-mono text-text-primary">{pct}%</span>
          </div>
          <div
            role="progressbar"
            aria-labelledby="ef-progress-label"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
            className="mt-2 h-2.5 overflow-hidden rounded-full border border-white/10 bg-background"
          >
            <div
              className="h-full rounded-full"
              style={{ width: `${pct}%`, background: '#10b981', transition: 'width 0.4s ease' }}
            />
          </div>
        </div>

        <p className="mt-4 text-xs text-text-secondary">
          Targets follow Vanguard ({EMERGENCY_FUND.vanguardYear}): at least $2,000 or half a month
          of expenses, then three to six months. The JPMorgan Chase Institute found that families
          with uneven income need a larger buffer. Months assume no interest on the cash.
        </p>
      </FintechCard>

      <FintechCard variant="warning">
        <h2 className="text-lg font-semibold text-text-primary">Credit-card debt</h2>
        <p className="mt-1 text-sm text-text-secondary">
          A balance you carry from month to month. Leave it at 0 if you pay cards in full.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          <MoneyInput
            label="Card Balance"
            helperText="Total carried across all cards"
            value={i.cardDebt}
            onChange={(value) => inputs.setKey('cardDebt', value)}
          />
          <MoneyInput
            label="Card APR (%)"
            helperText="From your statement. Starts at the national average for cards charged interest."
            currency={false}
            max={60}
            value={i.cardApr}
            onChange={(value) => inputs.setKey('cardApr', value)}
          />
        </div>
        <div className="mt-4">
          <CardDebtFlag />
        </div>
      </FintechCard>

      <FintechCard>
        <NextDollarChecklist />
      </FintechCard>

      {onNext && (
        <div className="flex justify-end">
          <Button onClick={onNext} className="group mt-2">
            Next Step
            <span
              aria-hidden="true"
              className="transition-transform duration-200 group-hover:translate-x-0.5"
            >
              →
            </span>
          </Button>
        </div>
      )}
    </div>
  );
}
