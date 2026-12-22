import { useEffect, useState } from 'react';
import { useStore } from '@nanostores/react';
import { inputs, results } from '../stores/financialPlan';
import { MoneyInput } from './ui/MoneyInput';
import { Button } from './ui/Button';
import { formatCurrency, formatLarge, formatMonthly } from './results/format';
import { confidenceZone, successPhrase, riskSummary } from './results/confidence';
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
  const [draftAge, setDraftAge] = useState<string | null>(null);
  const proposedAge = Number(draftAge);
  const invalidAge = draftAge !== null;
  const ageOK =
    ageEntered &&
    /^\d+$/.test(draftAge ?? '') &&
    proposedAge >= i.currentAge &&
    proposedAge < i.planToAge;
  const readOnlyContribution =
    mounted && (res.retirementContribMonthly > res.provisional || i.hasModifiedContrib);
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
    prompt = ageOK
      ? 'Confirm your new retirement age to update the estimate.'
      : 'Enter a whole retirement age from ' +
        i.currentAge +
        ' to ' +
        (i.planToAge - 1) +
        '. Your previous plan is unchanged.';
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
          Replace the sample pay. Blank savings count as zero. Confirm retirement age edits. Your
          inputs stay saved in this browser.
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
          label={
            readOnlyContribution
              ? 'Saved monthly investment total (read-only)'
              : 'Saved or invested each month'
          }
          readOnly={readOnlyContribution}
          placeholder="e.g. 500"
          helperText={
            readOnlyContribution
              ? 'Includes payroll and employer funding when entered. Review sources in Current Reality and edit the saved total in Investment Path.'
              : 'How much of your deposited pay goes toward retirement? Add payroll and employer contributions in the full budget.'
          }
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
        <div className="space-y-2">
          <label htmlFor="retirement-age-edit" className="block text-sm font-medium">
            Retire at age
          </label>
          <input
            id="retirement-age-edit"
            className="fintech-input w-full"
            type="text"
            inputMode="numeric"
            aria-invalid={invalidAge && !ageOK}
            aria-describedby="retirement-age-hint"
            placeholder={String(DEFAULT_RETIREMENT_AGE)}
            disabled={!ageEntered}
            value={draftAge ?? (ageEntered ? String(retireAge) : '')}
            onChange={(event) => setDraftAge(event.target.value)}
          />
          <p id="retirement-age-hint" className="text-sm text-text-secondary">
            {ageEntered
              ? 'Saved age: ' + retireAge + '. Changes require confirmation.'
              : 'Enter your current age first.'}
          </p>
          {invalidAge && (
            <div className="flex flex-wrap gap-2">
              <Button
                disabled={!ageOK}
                onClick={() => {
                  if (ageOK) {
                    setRetirementYear(CURRENT_YEAR + proposedAge - i.currentAge);
                    setDraftAge(null);
                  }
                }}
              >
                Confirm age {ageOK ? proposedAge : ''}
              </Button>
              <Button variant="ghost" onClick={() => setDraftAge(null)}>
                Keep saved age
              </Button>
            </div>
          )}
        </div>
      </div>

      <div aria-live="polite" className="mt-6 max-w-3xl mx-auto">
        {ageEntered && !prompt && missingSavings && (
          <Button variant="ghost" type="button" onClick={() => setZeroConfirmed(true)}>
            Use $0 for both savings amounts
          </Button>
        )}
        {prompt && <p className="text-center text-sm text-text-secondary">{prompt}</p>}

        {ageEntered && !invalidAge && (showEstimate || res.reviewSpending) && (
          <div
            className="rounded-xl border border-overlay/10 p-4 space-y-2"
            aria-label="Monthly investment sources"
            role="group"
          >
            <h3 className="font-semibold">
              Monthly investing · {formatMonthly(res.retirementContribMonthly)} from listed sources
            </h3>
            <div className="grid gap-3 sm:grid-cols-2 text-sm">
              <p>
                From deposited pay
                <br />
                <strong>{formatMonthly(res.fromDeposits)}</strong>
              </p>
              <p>
                Outside deposited pay
                <br />
                <strong>{formatMonthly(res.outsideTakeHomeMonthly)}</strong> (
                {formatCurrency(i.k401Payroll)} payroll + {formatCurrency(i.employerMatch)} employer
                match)
              </p>
            </div>
            <p className="text-sm">
              {res.unallocated < 0
                ? formatMonthly(-res.unallocated) + ' over budget.'
                : res.unallocated === 0
                  ? '$0/mo left to allocate.'
                  : formatMonthly(res.unallocated) +
                    ' unassigned. Check missing bills before using it.'}
            </p>
            {res.funding.extra > 0 && (
              <p>
                Projection uses {formatMonthly(i.monthlyContrib)}. Verify the extra{' '}
                {formatMonthly(res.funding.extra)}.
                {res.funding.shortfall > 0 &&
                  ' Shortfall if paid from deposits: ' + formatMonthly(res.funding.shortfall) + '.'}
              </p>
            )}
            {res.funding.reduction > 0 && (
              <p>
                Projection uses {formatMonthly(i.monthlyContrib)}. A lower projection does not free
                cash until you change the budget.
              </p>
            )}
          </div>
        )}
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
                note={`In today's dollars. About ${formatLarge(res.medianPortfolio)} in ${i.retYear} dollars at ${i.inflation}% inflation. The middle result of 1,000 simulations.`}
              />
              <Figure
                label={`${res.needsFundingReview ? 'Provisional · ' : ''}Money lasts to ${i.planToAge}`}
                value={odds.odds}
                note={`${odds.pct} coverage. ${riskSummary(res.successProbability)}${res.needsFundingReview ? ' Check bills and funding first.' : ''}`}
                color={res.needsFundingReview ? 'var(--c-ink)' : zone.textColor}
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
