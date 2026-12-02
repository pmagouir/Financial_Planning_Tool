import { useStore } from '@nanostores/react';
import { inputs, results } from '../../stores/financialPlan';
import { HOUSEHOLD, SS_CLAIM } from '../../stores/parameters';
import { MoneyInput } from '../ui/MoneyInput';
import { RangeSlider } from '../ui/RangeSlider';
import { Button } from '../ui/Button';
import { formatCurrency } from '../results/format';

const CURRENT_YEAR = new Date().getFullYear();

// Two-person household and survivor case (canonical §14, FAM-14, FAM-15). Every figure shown here
// comes from results.household; this component only collects the partner's inputs.
export function HouseholdFields() {
  const i = useStore(inputs);
  const res = useStore(results);
  const h = res.household;

  return (
    <div className="w-full min-w-0 md:col-span-2 border-t border-overlay/10 pt-6">
      <label className="flex min-h-6 items-start gap-3 text-sm text-text-primary">
        <input
          type="checkbox"
          className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--c-interactive-fill)]"
          checked={i.hasPartner}
          onChange={(e) => inputs.setKey('hasPartner', e.target.checked)}
        />
        <span>
          Plan for two people
          <span className="block text-text-secondary">
            A couple has two lives and two Social Security benefits. When the first partner dies,
            one benefit stops. Spending stays one household figure.
          </span>
        </span>
      </label>

      {i.hasPartner && (
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <MoneyInput
            label="Your partner's age today"
            currency={false}
            emptyAllowed
            min={18}
            max={100}
            placeholder="e.g. 38"
            helperText={
              h.needsAges
                ? 'Enter both ages to plan for two people. Until then the plan models one person.'
                : `The plan runs until the younger of you, now ${h.youngerAge}, reaches the plan-to age.`
            }
            value={i.partnerAge}
            onChange={(value) => inputs.setKey('partnerAge', Math.round(value))}
          />
          <MoneyInput
            label="Partner's annual Social Security"
            helperText={`Today's dollars, before tax, from their own Social Security Statement. A spouse can qualify for a spousal benefit of up to ${HOUSEHOLD.spousalMaxPct}% of the other's full benefit (${HOUSEHOLD.spousalAt62Pct}% if claimed at 62). The app does not compute it, so if their statement or SSA shows a larger spousal amount, enter that.`}
            value={i.partnerSocialSecurity}
            onChange={(value) => inputs.setKey('partnerSocialSecurity', value)}
          />
          <RangeSlider
            label="Your partner claims at"
            value={i.partnerSsClaimAge}
            onChange={(value) => inputs.setKey('partnerSsClaimAge', Math.round(value))}
            min={SS_CLAIM.earliest}
            max={SS_CLAIM.latest}
            step={1}
            formatValue={(val) => `age ${Math.round(val)}`}
            helperText={
              h.active
                ? `Pays ${Math.round(res.ssClaimFactor.partner * 100)}% of their full benefit, from ${h.partnerStartYear}. Pay they earn after you retire is left out, which is cautious.`
                : 'Enter both ages to place this.'
            }
          />
          <div className="w-full min-w-0">
            <RangeSlider
              label="Year of the first death"
              value={h.survivorYear}
              onChange={(value) => inputs.setKey('survivorYear', Math.round(value))}
              min={CURRENT_YEAR}
              max={CURRENT_YEAR + 70}
              step={1}
              formatValue={(val) => Math.round(val).toString()}
              helperText={
                h.survivorIsDefault
                  ? `Default: the year the older of you turns ${HOUSEHOLD.defaultSurvivorAge}. This is an illustration for planning. Life expectancy at 65 is about ${Math.round(65 + HOUSEHOLD.lifeExpectancyAt65.men)} for men and ${Math.round(65 + HOUSEHOLD.lifeExpectancyAt65.women)} for women, and in about half of couples one partner reaches 90 (SSA 2023 period table).`
                  : 'Your chosen year. Move it to see how the timing changes the plan.'
              }
            />
            {!h.survivorIsDefault && (
              <Button
                variant="ghost"
                className="mt-3 text-sm"
                onClick={() => inputs.setKey('survivorYear', 0)}
              >
                Use the default year
              </Button>
            )}
          </div>
        </div>
      )}

      {h.active && (
        <div className="mt-6 space-y-2 text-sm" role="status">
          <p className="text-text-primary">
            {i.partnerSocialSecurity === 0 || i.socialSecurity === 0
              ? 'Add both Social Security estimates to see the income drop at the first death.'
              : h.survivorAfterPlan
                ? `A first death in ${h.survivorYear} comes after your plan ends in ${h.lastPlanYear}, so both benefits are paid for the whole plan.`
                : h.survivorAtOrBeforeRetirement
                  ? `With the first death in ${h.survivorYear}, at or before your retirement, the plan starts with one benefit: ${formatCurrency(h.benefitAfterToday)} a year in today's dollars.`
                  : `In ${h.survivorYear}, when the older of you would be ${h.olderAgeAtSurvivor}, household Social Security falls from ${formatCurrency(h.benefitsBeforeToday)} to ${formatCurrency(h.benefitAfterToday)} a year in today's dollars. The smaller benefit, ${formatCurrency(h.incomeDropToday)}, stops.`}
          </p>
          <p className="text-text-secondary">
            The survivor keeps the larger of the two benefits (Social Security Administration).
            Spending stays the same after the first death. Programs disagree on how much a survivor
            needs, and housing rarely halves, so holding it level is the cautious choice.
            {h.survivorAfterPlan ? '' : ' Your success odds include the drop.'}
          </p>
        </div>
      )}
    </div>
  );
}
