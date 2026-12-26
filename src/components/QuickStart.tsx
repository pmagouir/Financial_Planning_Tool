import { useEffect, useState } from 'react';
import { useStore } from '@nanostores/react';
import { inputs, results, applySource } from '../stores/financialPlan';
import { MoneyInput } from './ui/MoneyInput';
import { EmployerStatus } from './results/PlanComparison';
import { Button } from './ui/Button';
import { formatCurrency, formatLarge, formatMonthly } from './results/format';
import { SavingsRateNote, rateText } from './results/SavingsRate';
import { confidenceZone, successPhrase, riskSummary } from './results/confidence';
import { setRetirementYear } from '../stores/planData';
import { DEFAULT_RETIREMENT_AGE } from '../stores/parameters';

const CURRENT_YEAR = new Date().getFullYear();

interface QuickStartProps {
  onStart?: () => void;
}

// Keep payroll and employer funding separate from the bank-funded spending seed.
function updateBank(value: number) {
  const plan = inputs.get();
  if (plan.hasModifiedContrib || plan.ira || plan.k401 || plan.hsa || plan.taxable) return;
  const outside = plan.k401Payroll + plan.employerMatch;
  inputs.set({ ...plan, quickDeposit: outside ? value : 0, monthlyContrib: value + outside });
}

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

  // Auto-reveal saved amounts after hydration. A manual collapse changes only visibility.
  const [savingsChoice, setSavingsChoice] = useState<boolean | null>(null);
  const savedOther = mounted ? res.currentSavings : 0;
  const showOther = savingsChoice ?? savedOther > 0;
  const ageEntered = mounted && i.currentAge >= 18;
  const [draftAge, setDraftAge] = useState<string | null>(null);
  const proposedAge = Number(draftAge);
  // Someone who already chose a retirement age confirms a change to it. On a first visit the age
  // simply applies when they leave the field.
  const [confirmAge] = useState(() => inputs.get().hasSetRetYear);
  const [leftAge, setLeftAge] = useState(false);
  const invalidAge = draftAge !== null && (confirmAge || leftAge);
  const ageOK =
    ageEntered &&
    /^\d+$/.test(draftAge ?? '') &&
    proposedAge >= i.currentAge &&
    proposedAge < i.planToAge;
  const commitFirstAge = () => {
    if (confirmAge || draftAge === null) return;
    if (ageOK) setRetirementYear(CURRENT_YEAR + proposedAge - i.currentAge);
    if (ageOK || draftAge.trim() === '') setDraftAge(null);
    else setLeftAge(true);
  };
  const readOnlyContribution =
    mounted && (i.k401 > 0 || i.ira > 0 || i.hsa > 0 || i.taxable > 0 || i.hasModifiedContrib);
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

  const afterSavings = i.takeHomePay - res.fromDeposits - res.otherSavingsMonthly;
  let prompt: string | null = null;
  if (!ageEntered) prompt = 'Enter your age to see your estimate.';
  else if (invalidAge)
    prompt = ageOK
      ? 'Confirm your new retirement age to update the estimate.'
      : 'Enter a whole retirement age from ' +
        i.currentAge +
        ' to ' +
        (i.planToAge - 1) +
        (confirmAge ? '. Your previous plan is unchanged.' : '.');
  else if (res.reviewSpending)
    prompt =
      'You’ve started a budget. Review your expenses in the full plan before relying on an estimate.';
  else if (res.planToAgeTooLow)
    prompt = `With the default retirement year of ${i.retYear} you would retire at ${res.retirementAge}, past the plan's age-${i.planToAge} horizon. Set your retirement year in the full plan.`;
  else if (!res.planReady)
    prompt =
      i.takeHomePay <= 0
        ? 'Enter your monthly take-home pay to see your estimate.'
        : afterSavings < 0
          ? 'Bank transfers and savings exceed your deposited pay. Check the amounts.'
          : 'Your savings leave nothing for bills. Check your deposits and transfers.';

  // @container: the field columns follow the form's width, not the window's, because the sidebar
  // takes 256px of the window.
  return (
    <section
      aria-labelledby="quick-start-heading"
      className="@container rounded-2xl border border-overlay/10 bg-overlay/[0.02] p-4 sm:p-7"
    >
      <div className="text-center space-y-1 mb-5">
        <h2
          id="quick-start-heading"
          tabIndex={-1}
          className="text-2xl sm:text-3xl font-semibold text-text-primary"
        >
          Your first retirement estimate
        </h2>
        <p className="text-text-primary">
          Now use your own numbers. They save in this browser, and nothing you type leaves it.
        </p>
      </div>
      <div className="grid grid-cols-1 @lg:grid-cols-2 gap-4 max-w-2xl mx-auto">
        <details className="@lg:col-span-2 rounded-xl border border-overlay/20 p-4 text-sm">
          <summary className="cursor-pointer font-semibold min-h-6">
            Not paid monthly, or self-employed?
          </summary>
          <div className="mt-3 space-y-3">
            <p className="font-semibold">
              Convert each person’s pay, deductions and employer contributions to monthly amounts.
            </p>
            <dl className="grid gap-x-6 gap-y-1 @lg:grid-cols-2">
              {[
                ['Weekly', '× 52 ÷ 12'],
                ['Every two weeks', '× 26 ÷ 12'],
                ['Twice a month', '× 2'],
                ['Monthly', 'No change'],
              ].map(([frequency, factor]) => (
                <div key={frequency} className="flex flex-wrap justify-between gap-x-2">
                  <dt>{frequency}</dt>
                  <dd className="font-semibold tabular-nums">{factor}</dd>
                </div>
              ))}
            </dl>
            <p>
              <strong>Self-employed?</strong> Average the last 12 months after business expenses and
              taxes. Include the money you later transfer to savings. Count transfers between your
              own accounts only once.
            </p>
          </div>
        </details>
        <MoneyInput
          label="Your age"
          currency={false}
          emptyAllowed
          min={18}
          max={100}
          placeholder="e.g. 35"
          helperText="Sets how long your money needs to last. For couples, this first estimate uses one age and one Social Security benefit. Add your partner in the full plan."
          value={mounted ? i.currentAge : 0}
          onChange={(value) => inputs.setKey('currentAge', Math.round(value))}
        />
        <MoneyInput
          label="Monthly take-home pay deposited"
          placeholder="e.g. 5,000"
          helperText="Replace the sample with your monthly total. For couples, add both partners’ pay. Sum deposits across checking and savings after taxes, insurance and payroll deductions. Include split deposits. Exclude employer contributions."
          max={10_000_000}
          value={mounted ? i.takeHomePay : 0}
          onChange={(value) => inputs.setKey('takeHomePay', value)}
        />
        <div className="@lg:col-span-2">
          {mounted && res.currentMonthlySpend > 0 ? (
            <p className="text-sm text-text-secondary">
              Your budget lists {formatMonthly(res.currentMonthlySpend)} of spending. Edit it in
              Current Reality.
            </p>
          ) : (
            <MoneyInput
              label="About how much do you spend a month?"
              placeholder="e.g. 4,200"
              helperText="Your monthly total for housing, food, childcare, debt payments, travel and fun. For couples, include both partners’ spending. Leave out savings and investing. This drives your number more than anything else, so a rough figure beats a blank."
              max={10_000_000}
              value={mounted ? i.monthlySpend : 0}
              onChange={(value) => inputs.setKey('monthlySpend', value)}
            />
          )}
        </div>
        {readOnlyContribution ? (
          <div className="@lg:col-span-2">
            <MoneyInput
              label="Saved monthly investment total (read-only)"
              readOnly
              helperText="Your plan has itemized accounts or a custom projection. Edit accounts in Current Reality and the projection in Investment Path."
              value={i.monthlyContrib}
              onChange={() => {}}
            />
          </div>
        ) : (
          <fieldset className="@lg:col-span-2 min-w-0 space-y-3">
            <legend className="font-semibold">Retirement contributions per month</legend>
            <p className="text-sm text-text-secondary">
              For couples, add both partners’ amounts on each line. Count each dollar once. Convert
              both paycheck deductions and employer amounts to monthly dollars using the same pay
              schedule. Use $0 if none.
            </p>
            <div className="grid gap-4 @lg:grid-cols-3">
              <MoneyInput
                label="From your bank account"
                placeholder="e.g. 200"
                helperText="Only what you transfer after payday, such as a transfer to an IRA. Exclude paycheck deductions."
                max={10000000}
                value={mounted ? res.provisional : 0}
                onChange={updateBank}
              />
              <MoneyInput
                label="From your paycheck"
                placeholder="e.g. 400"
                helperText="Your own 401(k), 403(b) or similar deductions, including Roth. Already taken out before deposit."
                max={10000000}
                value={mounted ? i.k401Payroll : 0}
                onChange={(v) => applySource('k401Payroll', v, true)}
              />
              <MoneyInput
                label="From your employer"
                placeholder="e.g. 150"
                helperText="Confirmed match or employer contributions only. Use dollars, not a percentage."
                max={10000000}
                value={mounted ? i.employerMatch : 0}
                onChange={(v) => applySource('employerMatch', v, true)}
              />
            </div>
          </fieldset>
        )}
        <div className="@lg:col-span-2">
          <EmployerStatus checked={mounted && i.employerUnknown} />
          {readOnlyContribution && (
            <p className="text-sm">Review employer dollars under Investments in Current Reality.</p>
          )}
        </div>
        <div className="@lg:col-span-2 min-w-0 rounded-xl border border-overlay/20">
          <button
            type="button"
            className="flex w-full items-center justify-between gap-3 p-4 text-left rounded-xl hover:bg-overlay/5"
            aria-expanded={showOther}
            aria-controls="quick-other-savings"
            onClick={() => setSavingsChoice(!showOther)}
          >
            <span>
              <span className="block font-semibold">
                Emergency fund, other goals or 529 savings?
              </span>
              <span className="block text-sm text-text-secondary mt-1">
                {savedOther > 0
                  ? formatMonthly(savedOther) +
                    ' counted even when closed. Edit amounts to change the total.'
                  : 'Skip if none. Open to subtract new monthly savings, including split deposits, from spending.'}
              </span>
            </span>
            <span aria-hidden="true" className="text-xl">
              {showOther ? '−' : '+'}
            </span>
          </button>
          <fieldset
            id="quick-other-savings"
            hidden={!showOther}
            className="min-w-0 space-y-3 px-4 pb-4"
          >
            <legend className="sr-only">Other monthly savings from deposited pay</legend>
            <p className="text-sm text-text-secondary">
              These reduce assumed spending without increasing retirement investments. Enter new
              savings each month, including direct deposits to savings. Leave out balances and money
              for routine bills.
            </p>
            <div className="grid gap-4 @lg:grid-cols-3">
              <MoneyInput
                label="Emergency fund"
                helperText="Set aside for unexpected costs."
                max={10000000}
                value={mounted ? i.emergency : 0}
                onChange={(v) => inputs.setKey('emergency', v)}
              />
              <MoneyInput
                label="Other goals"
                helperText="For example, a down payment or car."
                max={10000000}
                value={mounted ? i.shortTermGoals : 0}
                onChange={(v) => inputs.setKey('shortTermGoals', v)}
              />
              <MoneyInput
                label="529 education savings"
                helperText="Contributions to education accounts."
                max={10000000}
                value={mounted ? i.edu529 : 0}
                onChange={(v) => inputs.setKey('edu529', v)}
              />
            </div>
          </fieldset>
        </div>
        <MoneyInput
          label="Retirement savings today"
          placeholder="e.g. 20,000"
          helperText="401(k), IRA and other investments, added together. For couples, include both partners’ accounts. Leave out checking and emergency cash."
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
            onChange={(event) => {
              setDraftAge(event.target.value);
              setLeftAge(false);
            }}
            onBlur={commitFirstAge}
            onKeyDown={(event) => event.key === 'Enter' && commitFirstAge()}
          />
          <p id="retirement-age-hint" className="text-sm text-text-secondary">
            {ageEntered
              ? confirmAge
                ? 'Saved age: ' + retireAge + '. Changes require confirmation.'
                : 'Starts at ' + DEFAULT_RETIREMENT_AGE + '. Change it to the age you have in mind.'
              : 'Enter your current age first.'}
          </p>
          {confirmAge && invalidAge && (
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
        {mounted && (
          <div className="rounded-xl border border-overlay/20 p-4 text-sm space-y-2 mb-4">
            <p>
              <strong>
                {i.employerUnknown
                  ? 'Known retirement contributions only'
                  : 'Retirement each month'}
              </strong>
              <br />
              {formatCurrency(res.fromDeposits)} from bank + {formatCurrency(i.k401Payroll)} from
              paycheck + {formatCurrency(i.employerMatch)} from employer ={' '}
              <strong>{formatMonthly(res.retirementContribMonthly)}</strong>
            </p>
            <p>
              <strong>
                Retirement savings rate:{' '}
                <span data-savings-rate>{rateText(res.savingsRate.pct)}</span>
              </strong>
              <br />
              <SavingsRateNote />
            </p>
            <p>
              <strong>Available for bills and spending</strong>
              <br />
              {formatCurrency(i.takeHomePay)} deposited − {formatCurrency(res.fromDeposits)} from
              bank for retirement − {formatCurrency(res.otherSavingsMonthly)} other savings
              {i.lifeIns > 0 && ' including life insurance'} ={' '}
              <strong>{formatMonthly(afterSavings)}</strong>
            </p>
            {i.monthlySpend > 0 && res.currentMonthlySpend === 0 && (
              <p data-spend-check>
                {afterSavings - i.monthlySpend >= 0.5
                  ? `You spend ${formatMonthly(i.monthlySpend)}, which leaves ${formatMonthly(afterSavings - i.monthlySpend)} unaccounted for. It is not counted as spending or saving. If you save it, add it above.`
                  : afterSavings - i.monthlySpend <= -0.5
                    ? `You spend ${formatMonthly(i.monthlySpend)}, which is ${formatMonthly(i.monthlySpend - afterSavings)} more than is available. Check your pay, savings and spending.`
                    : `Your ${formatMonthly(i.monthlySpend)} of spending accounts for all of it.`}
              </p>
            )}
            {i.employerUnknown && (
              <p>
                <strong>Employer funding incomplete.</strong> The estimate excludes unknown amounts.
                Confirm them with payroll before relying on it.
              </p>
            )}
            {(!res.fromDeposits || !i.k401Payroll || !i.employerMatch || !i.currentPortfolio) && (
              <p>
                <strong>Check missing amounts.</strong> Blank amounts count as $0. If any amount is
                unknown, this estimate is incomplete. Check your pay stub or business records and
                retirement account before relying on it.
              </p>
            )}
          </div>
        )}
        {ageEntered && !prompt && missingSavings && (
          <Button variant="ghost" type="button" onClick={() => setZeroConfirmed(true)}>
            Use $0 for savings and contributions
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
            <div className="grid gap-3 @lg:grid-cols-2 text-sm">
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
            {/* A typed spending total has its own check, above. */}
            <p className="text-sm" hidden={res.spendingStated}>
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

            <p data-spend-basis className="text-sm">
              {res.spendingIsGuess ? (
                <>
                  <strong>
                    Assumes you spend {formatMonthly(res.retirementMonthlySpend)}, now and in
                    retirement.
                  </strong>{' '}
                  That is all the pay you did not list as savings. Enter what you spend above for a
                  better number.
                </>
              ) : (
                <>
                  <strong>
                    Based on spending {formatMonthly(res.retirementMonthlySpend)} in retirement
                  </strong>
                  {res.spendingFromTakeHome
                    ? ', the same as today. In Retirement Design you can decide what goes away, such as childcare or a mortgage, and what grows, such as travel.'
                    : ', from your plan.'}
                </>
              )}
            </p>

            <div className="grid grid-cols-1 @lg:grid-cols-3 gap-4">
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
                ? `Assumes you spend ${formatMonthly(res.retirementMonthlySpend)} ${res.spendingIsGuess ? '(deposited pay less retirement transfers and other savings) ' : ''}and keep that lifestyle in retirement, `
                : `Uses the spending in your plan (${formatMonthly(res.retirementMonthlySpend)} in retirement, today's dollars), `}
              {i.monthlyContrib > 0
                ? `keep saving ${formatMonthly(i.monthlyContrib)}${i.contribPhases.length > 0 ? ' until your planned changes in saving' : ''}, `
                : 'add nothing more to savings, '}
              retire in {i.retYear} at {retireAge}, and claim about{' '}
              {formatCurrency(i.socialSecurity)} a year from Social Security at {i.ssClaimAge}.{' '}
              {i.retTaxRate > 0
                ? `Includes income tax at ${i.retTaxRate}% of retirement income, `
                : 'Leaves out income tax in retirement, which you can add under Your Number, '}
              with a {i.annualReturn}% average yearly return. Treat it as an estimate.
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
