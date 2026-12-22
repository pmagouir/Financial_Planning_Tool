import { useStore } from '@nanostores/react';
import { inputs, results } from '../../stores/financialPlan';
import { SAVINGS_GUIDELINE } from '../../stores/parameters';
import { formatCurrency, formatPercent } from './format';

// The one display of the retirement savings rate (canonical §12). The figure comes from
// results.savingsRate, so Step 1, Quick Start and the Summary can never disagree.
export const rateText = (pct: number | null): string => (pct === null ? '—' : formatPercent(pct));

/** What the rate counts, what it is divided by, and how to read it. */
export function SavingsRateNote({ guideline = false }: { guideline?: boolean }) {
  const i = useStore(inputs);
  const { savingsRate: rate } = useStore(results);
  if (rate.pct === null) return <>Enter your pay to see your savings rate.</>;
  return (
    <>
      {formatCurrency(rate.saved)} ÷ {formatCurrency(rate.base)} a month.{' '}
      {rate.basis === 'gross'
        ? 'Paycheck, employer and bank contributions, as a share of gross pay.'
        : 'Paycheck, employer and bank contributions, as a share of take-home pay plus paycheck and employer contributions. Taxes are left out, so this runs higher than a rate based on gross pay.'}
      {i.employerUnknown && ' Unknown employer money is not counted.'}
      {rate.grossTooLow &&
        ' Your gross pay is less than your take-home pay plus paycheck contributions, so it is not used. Check that all three are monthly.'}
      {guideline && (
        <>
          {' '}
          For context, {SAVINGS_GUIDELINE.source} calls about {SAVINGS_GUIDELINE.pct}% of income,
          employer money included, appropriate for many people. Your own target depends on your age
          and savings.
        </>
      )}
    </>
  );
}
