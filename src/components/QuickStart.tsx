import { useEffect, useState } from 'react';
import { useStore } from '@nanostores/react';
import { inputs, results } from '../stores/financialPlan';
import { MoneyInput } from './ui/MoneyInput';
import { Button } from './ui/Button';
import { formatCurrency, formatLarge, formatMonthly } from './results/format';
import { confidenceZone, successPhrase } from './results/confidence';
import { setRetirementYear } from '../stores/planData';
import { DEFAULT_RETIREMENT_AGE } from '../stores/parameters';

const CURRENT_YEAR = new Date().getFullYear();

interface QuickStartProps {
  onStart?: () => void;
}

// Stage 4.1 quick start (spec studio/specs/stage4-household.md §4.1). Five questions write five
// existing plan inputs; the estimate is the main engine's `results`, so the full five steps show
// the same number for the same answers. Until Step 1 is itemized the engine treats take-home pay
// less monthly saving as today's spending (canonical §2, "Quick-start spending seed"). The saving
// answer is written to monthlyContrib without the hasModifiedContrib flag, so itemized Step 1
// investments later replace it.

const figureStyle = {
  fontFamily: 'var(--font-mono)',
  fontVariantNumeric: 'tabular-nums' as const,
  letterSpacing: '-0.02em',
};

function Figure({
  label,
  value,
  note,
  color,
}: {
  label: string;
  value: string;
  note: string;
  color?: string;
}) {
  return (
    <div className="min-w-0">
      <div className="text-xs uppercase tracking-wide text-text-secondary">{label}</div>
      <div
        className="text-2xl font-semibold"
        style={{ ...figureStyle, color: color ?? 'var(--c-ink)' }}
      >
        {value}
      </div>
      <div className="text-xs text-text-secondary leading-snug">{note}</div>
    </div>
  );
}

export function QuickStart({ onStart }: QuickStartProps) {
  const i = useStore(inputs);
  const res = useStore(results);
  // The plan lives in localStorage; render stored values only after mount so the server render
  // and the first client render agree.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const ageEntered = mounted && i.currentAge >= 18;
  const [invalidAge, setInvalidAge] = useState(false);
  const [zeroConfirmed, setZeroConfirmed] = useState(false);
  const missingSavings = !i.currentPortfolio && !i.monthlyContrib && !zeroConfirmed;
  const showEstimate =
    ageEntered &&
    !missingSavings &&
    !invalidAge &&
    !res.reviewSpending &&
    res.planReady &&
    res.resultsValid &&
    !res.planToAgeTooLow;
  const odds = successPhrase(res.successProbability);
  const zone = confidenceZone(res.successProbability * 100);
  const toToday = (nominal: number) => nominal / res.inflationMult;
  const retireAge = res.yourRetirementAge ?? DEFAULT_RETIREMENT_AGE;

  let prompt: string | null = null;
  if (!ageEntered) prompt = 'Enter your age to see your estimate.';
  else if (invalidAge)
    prompt = 'Retirement age must be at least your current age. Check both ages.';
  else if (res.reviewSpending)
    prompt =
      'You’ve started a budget. Review your expenses in the full plan before relying on an estimate.';
  else if (res.planToAgeTooLow)
    prompt = `With the default retirement year of ${i.retYear} you would retire at ${res.retirementAge}, past the plan's age-${i.planToAge} horizon. Set your retirement year in the full plan.`;
  else if (!res.planReady && i.monthlyContrib > i.takeHomePay)
    prompt = 'Monthly saving exceeds your take-home pay. Check both amounts.';
  else if (!res.planReady)
    prompt =
      i.takeHomePay > 0 && i.monthlyContrib >= i.takeHomePay
        ? 'Monthly saving is all of your take-home pay, which leaves nothing to spend. Check both amounts.'
        : 'Enter your monthly take-home pay to see your estimate.';

  return (
    <section
      aria-labelledby="quick-start-heading"
      className="rounded-2xl border border-overlay/10 bg-overlay/[0.02] p-4 sm:p-7"
    >
      <div className="text-center space-y-1 mb-5">
        <div
          className="text-xs font-semibold uppercase tracking-widest"
          style={{ color: 'var(--c-interactive-text)' }}
        >
          Quick start
        </div>
        <h2
          id="quick-start-heading"
          tabIndex={-1}
          className="text-xl font-semibold text-text-primary"
        >
          A first estimate in under a minute
        </h2>
        <p className="text-sm text-text-secondary">
          Five questions. Replace the sample pay. Blank savings count as zero. Your inputs stay
          saved in this browser.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl mx-auto">
        <MoneyInput
          label="Your age"
          currency={false}
          emptyAllowed
          min={18}
          max={100}
          placeholder="e.g. 35"
          helperText="Sets how long your money needs to last."
          value={mounted ? i.currentAge : 0}
          onChange={(value) => inputs.setKey('currentAge', Math.round(value))}
        />
        <MoneyInput
          label="Monthly take-home pay"
          placeholder="e.g. 5,000"
          helperText="After tax: what lands in your bank account each month."
          max={10_000_000}
          value={mounted ? i.takeHomePay : 0}
          onChange={(value) => inputs.setKey('takeHomePay', value)}
        />
        <MoneyInput
          label="Saved or invested each month"
          placeholder="e.g. 500"
          helperText="About how much of that take-home pay you save or invest. $0 is fine."
          max={10_000_000}
          value={mounted ? i.monthlyContrib : 0}
          onChange={(value) => inputs.setKey('monthlyContrib', value)}
        />
        <MoneyInput
          label="Retirement savings today"
          placeholder="e.g. 20,000"
          helperText="401(k), IRA and other investments, added together. Leave out checking and emergency cash."
          max={10_000_000_000}
          value={mounted ? i.currentPortfolio : 0}
          onChange={(value) => inputs.setKey('currentPortfolio', value)}
        />
        <MoneyInput
          label="Retire at age"
          disabled={!ageEntered}
          currency={false}
          emptyAllowed
          min={Math.max(18, i.currentAge)}
          max={Math.max(90, i.currentAge)}
          placeholder={String(DEFAULT_RETIREMENT_AGE)}
          helperText={`Enter your current age first. Leave this blank for age ${DEFAULT_RETIREMENT_AGE} or your current age if older.`}
          value={ageEntered && i.hasSetRetYear ? retireAge : 0}
          onBlur={() => setInvalidAge(false)}
          onChange={(value) => {
            const invalid = value > 0 && (!ageEntered || value < i.currentAge);
            setInvalidAge(invalid);
            if (invalid) return;
            if (value > 0) setRetirementYear(CURRENT_YEAR + Math.round(value) - i.currentAge);
            else inputs.setKey('hasSetRetYear', false);
          }}
        />
      </div>

      <div aria-live="polite" className="mt-6 max-w-3xl mx-auto">
        {ageEntered && !prompt && missingSavings && (
          <Button variant="ghost" type="button" onClick={() => setZeroConfirmed(true)}>
            Use $0 for both savings amounts
          </Button>
        )}
        {prompt && <p className="text-center text-sm text-text-secondary">{prompt}</p>}

        {showEstimate && (
          <div className="rounded-xl border border-overlay/10 bg-overlay/[0.03] p-4 sm:p-5 space-y-4">
            <div>
              <span
                className="inline-block rounded-full px-3 py-0.5 text-xs font-semibold"
                style={{
                  border: '1px solid color-mix(in srgb, var(--c-overlay) 12%, transparent)',
                  background: 'color-mix(in srgb, var(--c-overlay) 5%, transparent)',
                  color: 'var(--c-ink2)',
                }}
              >
                {res.spendingFromTakeHome ? 'A rough first look' : 'From your plan so far'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Figure
                label="Your number"
                value={formatLarge(toToday(res.requiredPortfolio))}
                note={`In today's dollars (about ${formatLarge(res.requiredPortfolio)} in ${i.retYear}).`}
              />
              <Figure
                label={`Your projection at ${retireAge}`}
                value={formatLarge(toToday(res.medianPortfolio))}
                note="Savings at retirement, in today's dollars: the middle of 1,000 simulated markets."
              />
              <Figure
                label={`Money lasts to ${i.planToAge}`}
                value={odds.odds}
                note={`${odds.pct} of simulated futures. ${zone.label}.`}
                color={zone.textColor}
              />
            </div>

            <p className="text-xs text-text-secondary leading-relaxed">
              {res.spendingFromTakeHome
                ? `Assumes you spend ${formatMonthly(res.retirementMonthlySpend)} (take-home pay less what you save) and keep that lifestyle in retirement, `
                : `Uses the spending in your plan (${formatMonthly(res.retirementMonthlySpend)} in retirement, today's dollars), `}
              {i.monthlyContrib > 0
                ? `keep saving ${formatMonthly(i.monthlyContrib)}, `
                : 'add nothing more to savings, '}
              retire in {i.retYear} at {retireAge}, and claim about{' '}
              {formatCurrency(i.socialSecurity)} a year from Social Security at {i.ssClaimAge}.
              Before tax, with a {i.annualReturn}% average yearly return. Treat it as an estimate.
            </p>
          </div>
        )}

        <div className="mt-5 flex flex-col items-center gap-2 text-center">
          {onStart ? (
            <Button variant={showEstimate ? 'primary' : 'ghost'} onClick={onStart}>
              {showEstimate ? 'Refine it in the full plan' : 'Skip to the full plan'}{' '}
              <span aria-hidden="true">→</span>
            </Button>
          ) : (
            <p className="text-sm text-text-secondary">Open Step 1 to build the full plan.</p>
          )}
          <p className="text-xs text-text-secondary max-w-md">
            The full plan replaces each assumption with your own numbers: spending by category,
            where your saving goes, your retirement year and your Social Security estimate.
          </p>
        </div>
      </div>
    </section>
  );
}
