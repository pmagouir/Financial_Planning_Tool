import { useMemo } from 'react';
import { useStore } from '@nanostores/react';
import { inputs, results, socialSecurityImpact } from '../../stores/financialPlan';
import { RETIREMENT_TAX, SS_CLAIM } from '../../stores/parameters';
import { MoneyInput } from '../ui/MoneyInput';
import { formatCurrency, formatLarge, formatPercent } from '../results/format';

const odds = (p: number) => formatPercent(p * 100);

/** What Social Security does to this plan: the same plan run again without each benefit. */
export function SocialSecurityImpact() {
  const i = useStore(inputs);
  const res = useStore(results);
  const impact = useMemo(() => (i ? socialSecurityImpact() : []), [i]);
  if (!res.planReady) return null;
  const partnerMissing = i.hasPartner && !res.household.active;
  return (
    <div
      data-ss-impact
      className="md:col-span-2 rounded-xl border border-overlay/20 p-4 text-sm space-y-2"
    >
      <p className="font-semibold text-text-primary">What Social Security does for this plan</p>
      {impact.length === 0 && !partnerMissing && (
        <p>None is counted. Enter an annual amount to see its effect.</p>
      )}
      {impact.map((x) => {
        const none = x.numberDrop < 1 && x.oddsWith === x.oddsWithout;
        return (
          <p key={x.who}>
            <strong>{x.who === 'you' ? 'Yours' : 'Your partner’s'}</strong> (
            {formatCurrency(x.yearly)} a year from {x.startYear}):{' '}
            {none
              ? x.yearsBeforeStart > 25
                ? `no effect here, because it starts ${x.yearsBeforeStart} years after you retire. Your savings must carry the plan until then.`
                : x.endsEarly
                  ? 'no effect here, because it is the smaller benefit and stops at the first death, before it could help.'
                  : `no effect here. Your odds are ${odds(x.oddsWith)} with or without it, and your number is set by other income and costs.`
              : `lowers your number by ${formatLarge(x.numberDrop)} and moves your odds from ${odds(x.oddsWithout)} to ${odds(x.oddsWith)}.`}
          </p>
        );
      })}
      {partnerMissing && (
        <p style={{ color: 'var(--c-warn-text)' }}>
          <span aria-hidden="true">⚠ </span>
          {i.currentAge > 0
            ? 'Your partner’s Social Security is not counted yet. Enter your partner’s age to add it.'
            : 'Your partner’s Social Security is not counted yet. Enter both ages to add it.'}
        </p>
      )}
      {impact.some((x) => x.claimAge < SS_CLAIM.fullRetirementAge) && (
        <p className="text-text-secondary">
          Amounts are after the reduction for claiming before {SS_CLAIM.fullRetirementAge}.
        </p>
      )}
    </div>
  );
}

/** One question: the share of retirement income that goes to income tax (canonical §2). */
export function RetirementTaxField() {
  const i = useStore(inputs);
  const res = useStore(results);
  return (
    <fieldset
      id="retirement-tax"
      className="md:col-span-2 min-w-0 border-t border-overlay/10 pt-6 space-y-4"
    >
      <legend className="sr-only">Income tax in retirement</legend>
      <div>
        <p className="font-semibold text-text-primary">
          How much of your retirement income will go to income tax?
        </p>
        <p className="mt-1 text-sm text-text-secondary">
          Use your average rate, which is much lower than the top rate you pay. Pick lower if much
          of your savings is Roth, and higher if you have large pre-tax savings or a high-tax state.
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        {RETIREMENT_TAX.choices.map((c) => (
          <button
            key={c.pct}
            type="button"
            aria-pressed={i.retTaxRate === c.pct}
            onClick={() => inputs.setKey('retTaxRate', c.pct)}
            className={`px-4 py-2 rounded-lg font-medium text-left transition-all ${
              i.retTaxRate === c.pct
                ? 'bg-accent-primary-strong text-white shadow-card'
                : 'bg-background-paper text-text-primary hover:bg-background-subtle'
            }`}
          >
            {c.label} ({c.pct}%)
          </button>
        ))}
      </div>
      <MoneyInput
        label="Or type your own rate (%)"
        currency={false}
        min={0}
        max={RETIREMENT_TAX.maxPct}
        value={i.retTaxRate}
        onChange={(value) => inputs.setKey('retTaxRate', value)}
      />
      <p className="text-sm text-text-secondary">
        {i.retTaxRate > 0
          ? `Adds about ${formatCurrency(res.taxPerYearToday)} a year of tax, in today's dollars. `
          : 'Tax is not in your number. '}
        In a study of {RETIREMENT_TAX.sample} retired households, federal and state tax took 2% or
        less of retirement income for the lower four-fifths of lifetime earners, about 11% for the
        top fifth and 16% for the top 5% ({RETIREMENT_TAX.source}).
      </p>
    </fieldset>
  );
}
