import { useId } from 'react';
import { useStore } from '@nanostores/react';
import { inputs, results, type PayoffOrder } from '../../stores/financialPlan';
import { MAX_DEBTS, addDebt, removeDebt, updateDebt } from '../../stores/planData';
import { CARD_APR, HIGH_RATE_DEBT_PCT, SAFE_BOND_YIELD } from '../../stores/parameters';
import { MoneyInput } from '../ui/MoneyInput';
import { Button } from '../ui/Button';
import {
  formatCurrency,
  formatMonthly,
  formatMonthsFromNow,
  formatPercent,
} from '../results/format';

// Debt payoff (Stage 4.3, canonical §13, FAM-10, FAM-11): the debt list, both payoff orders side
// by side, the user's choice, and the pay-down-or-invest note. Every number comes from
// results.debt; the list is written through the planData helpers.

const DEBT_SOURCES = [
  {
    label: 'CFPB, “How to reduce your debt”',
    href: 'https://www.consumerfinance.gov/about-us/blog/how-reduce-your-debt/',
  },
  {
    label: 'Bogleheads wiki, “Paying down loans versus investing”',
    href: 'https://www.bogleheads.org/wiki/Paying_down_loans_versus_investing',
  },
] as const;

const ORDER_COPY: Record<PayoffOrder, { title: string; how: string }> = {
  avalanche: {
    title: 'Highest rate first',
    how: 'Extra money goes to the debt with the highest APR. This pays the least interest.',
  },
  snowball: {
    title: 'Smallest balance first',
    how: 'Extra money goes to the smallest balance. Whole debts close sooner, which keeps many people going.',
  },
};

function monthsText(months: number | null): string {
  if (months === null) return 'Not paid off at these payments';
  if (months === 0) return 'Nothing owed';
  return `${months} ${months === 1 ? 'month' : 'months'} (${formatMonthsFromNow(months)})`;
}

function band(apr: number): string {
  if (apr >= HIGH_RATE_DEBT_PCT) return 'Usually paid down before investing beyond the match.';
  if (apr >= SAFE_BOND_YIELD.pct)
    return 'A closer call. Paying it down still beats the safe-bond yield.';
  return 'Below the safe-bond yield. Many people pay the minimum here and invest the rest.';
}

function DebtRow({ id, index }: { id: string; index: number }) {
  const i = useStore(inputs);
  const nameId = useId();
  const d = i.debts.find((x) => x.id === id);
  if (!d) return null;
  const legend = d.name.trim() || `Debt ${index + 1}`;
  return (
    <fieldset data-debt={id} className="min-w-0 rounded-lg border border-overlay/10 p-4">
      <legend className="px-1 text-sm font-medium text-text-primary">{legend}</legend>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="min-w-0">
          <label htmlFor={nameId} className="mb-1.5 block text-sm font-medium text-text-secondary">
            Name
          </label>
          <input
            id={nameId}
            type="text"
            autoComplete="off"
            maxLength={60}
            value={d.name}
            onChange={(e) => updateDebt(id, { name: e.target.value })}
            className="fintech-input w-full min-w-0 px-3"
          />
        </div>
        <MoneyInput
          label="Balance"
          value={d.balance}
          onChange={(value) => updateDebt(id, { balance: value })}
        />
        <MoneyInput
          label="APR (%)"
          currency={false}
          max={60}
          value={d.apr}
          onChange={(value) => updateDebt(id, { apr: value })}
        />
        <MoneyInput
          label="Minimum payment"
          value={d.minPayment}
          onChange={(value) => updateDebt(id, { minPayment: value })}
        />
      </div>
      <div className="mt-3 flex justify-end">
        <Button variant="ghost" onClick={() => removeDebt(id)} aria-label={`Remove ${legend}`}>
          Remove
        </Button>
      </div>
    </fieldset>
  );
}

export function DebtPayoff() {
  const i = useStore(inputs);
  const { debt: d } = useStore(results);
  const nameById = new Map(d.debts.map((x) => [x.id, x.name.trim() || 'A debt']));
  const chosen = d.order === 'snowball' ? d.snowball : d.avalanche;
  const startMonth = formatMonthsFromNow(0);
  const orderId = useId();

  return (
    <div>
      <h2 className="text-lg font-semibold text-text-primary">Debt payoff</h2>
      <p className="mt-1 text-sm text-text-secondary">
        List each debt you carry from month to month, such as credit cards, a car loan or a personal
        loan. Leave the list empty if you have none. Everything stays in this browser.
      </p>

      <div className="mt-4 space-y-4">
        {i.debts.map((x, idx) => (
          <DebtRow key={x.id} id={x.id} index={idx} />
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button variant="ghost" onClick={() => addDebt()} disabled={i.debts.length >= MAX_DEBTS}>
          + Add a debt
        </Button>
        <p className="text-xs text-text-secondary">
          A new debt starts at {formatPercent(CARD_APR.assessedInterestPct, 2)}, the average card
          APR on accounts charged interest ({CARD_APR.source}, {CARD_APR.asOf}). Use the rate on
          your statement.
        </p>
      </div>

      {d.count > 0 && (
        <>
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            <MoneyInput
              label="Extra Each Month"
              helperText="On top of every minimum. When a debt is paid off, its minimum joins this amount."
              value={i.debtExtra}
              onChange={(value) => inputs.setKey('debtExtra', value)}
            />
            <div className="space-y-1 text-sm text-text-secondary">
              <p>
                Owed today:{' '}
                <span className="font-mono font-semibold text-text-primary">
                  {formatCurrency(d.totalBalance)}
                </span>
              </p>
              <p>
                Paid each month:{' '}
                <span className="font-mono font-semibold text-text-primary">
                  {formatMonthly(d.totalMinimums + d.extra)}
                </span>{' '}
                ({formatMonthly(d.totalMinimums)} of minimums plus {formatMonthly(d.extra)} extra)
              </p>
              {i.debtMin > 0 && (
                <p>Your Step 1 budget lists {formatMonthly(i.debtMin)} of minimum payments.</p>
              )}
            </div>
          </div>

          {d.minBelowInterestIds.length > 0 && (
            <p data-debt-warning className="mt-4 text-sm text-accent-warning">
              {d.minBelowInterestIds.map((id) => nameById.get(id)).join(', ')}:{' '}
              {d.minBelowInterestIds.length === 1 ? 'the minimum does' : 'the minimums do'} not
              cover a month of interest, so the balance grows unless more goes to it.
              {d.neverPaysOff &&
                ' At these payments the debts are not paid off within 50 years. A larger extra amount changes that.'}
            </p>
          )}

          <fieldset className="mt-6">
            <legend className="text-sm font-medium text-text-primary">Choose a payoff order</legend>
            <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
              {(['avalanche', 'snowball'] as const).map((order) => {
                const r = order === 'avalanche' ? d.avalanche : d.snowball;
                const selected = d.order === order;
                return (
                  <label
                    key={order}
                    data-order={order}
                    className="flex min-w-0 cursor-pointer gap-3 rounded-lg border p-4"
                    style={{
                      borderColor: selected
                        ? 'color-mix(in srgb, var(--c-interactive) 60%, transparent)'
                        : 'color-mix(in srgb, var(--c-overlay) 10%, transparent)',
                      background: selected
                        ? 'color-mix(in srgb, var(--c-interactive) 8%, transparent)'
                        : 'transparent',
                    }}
                  >
                    <input
                      type="radio"
                      aria-label={ORDER_COPY[order].title}
                      aria-describedby={`${orderId}-${order}`}
                      name="debt-order"
                      className="mt-1 h-5 w-5 shrink-0 accent-[var(--c-interactive-fill)]"
                      checked={selected}
                      onChange={() => inputs.setKey('debtSnowball', order === 'snowball')}
                    />
                    <span className="min-w-0">
                      <span className="block font-medium text-text-primary">
                        {ORDER_COPY[order].title}
                        {order === 'avalanche' && (
                          <span className="ml-2 text-xs text-text-secondary">(default)</span>
                        )}
                      </span>
                      <span id={`${orderId}-${order}`} className="block">
                        <span className="mt-1 block text-sm text-text-secondary">
                          {ORDER_COPY[order].how}
                        </span>
                        <span className="mt-3 block text-sm text-text-secondary">
                          Debt-free in{' '}
                          <span data-months className="font-mono font-semibold text-text-primary">
                            {monthsText(r.months)}
                          </span>
                        </span>
                        <span className="block text-sm text-text-secondary">
                          Total interest{' '}
                          <span data-interest className="font-mono font-semibold text-text-primary">
                            {r.totalInterest === null
                              ? 'Keeps growing'
                              : formatCurrency(r.totalInterest)}
                          </span>
                        </span>
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <p data-difference className="mt-3 text-sm text-text-primary">
            {d.snowballExtraInterest === null || d.snowballExtraMonths === null
              ? 'Neither order pays these debts off at these payments.'
              : Math.round(d.snowballExtraInterest) === 0 && d.snowballExtraMonths === 0
                ? 'Both orders cost the same here and finish in the same month.'
                : `Smallest balance first costs ${formatCurrency(d.snowballExtraInterest)} more in interest and finishes ${
                    d.snowballExtraMonths === 0
                      ? 'in the same month'
                      : `${d.snowballExtraMonths} ${d.snowballExtraMonths === 1 ? 'month' : 'months'} later`
                  }. Either way works; the best order is the one you will keep up.`}
          </p>

          {chosen.months !== null && (
            <ol className="mt-4 space-y-1 text-sm" aria-label="Payoff order">
              {chosen.priority.map((k, n) => (
                <li key={d.debts[k].id} className="flex flex-wrap justify-between gap-x-3">
                  <span className="text-text-primary">
                    {n + 1}. {nameById.get(d.debts[k].id)}
                  </span>
                  <span className="font-mono text-text-secondary">
                    paid off in {monthsText(chosen.payoffMonths[k])}
                  </span>
                </li>
              ))}
            </ol>
          )}
          <p className="mt-2 text-xs text-text-secondary">
            Months count from {startMonth}, with interest at each APR ÷ 12 every month. These are
            estimates: a rate change or a new charge moves them.
          </p>

          <div className="mt-6 rounded-lg border border-overlay/10 p-4">
            <p className="font-medium text-text-primary">Pay down or invest?</p>
            <p className="mt-1 text-sm text-text-secondary">
              Paying a debt early earns its interest rate with no market risk. The fair comparison
              is a safe bond such as a U.S. Treasury, expected to return about{' '}
              {formatPercent(SAFE_BOND_YIELD.pct, 2)} a year ({SAFE_BOND_YIELD.source},{' '}
              {SAFE_BOND_YIELD.asOf}). The {formatPercent(i.annualReturn, 2)} stock return this plan
              assumes is an average with good and bad years, so it is the wrong yardstick here.
            </p>
            <ul className="mt-3 space-y-1.5 text-sm">
              {d.debts.map((x) => (
                <li key={x.id} data-band={x.id}>
                  <span className="text-text-primary">
                    {nameById.get(x.id)} at {formatPercent(x.apr, 2)}:
                  </span>{' '}
                  <span className="text-text-secondary">{band(x.apr)}</span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-text-secondary">
              If the interest is tax-deductible, as with some mortgages and student loans, its
              after-tax rate is lower than the APR.
            </p>
          </div>
        </>
      )}

      <p className="mt-4 text-xs text-text-secondary">
        Sources:{' '}
        {DEBT_SOURCES.map((src, idx) => (
          <span key={src.href}>
            {idx > 0 && '; '}
            <a
              href={src.href}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 hover:text-text-primary"
            >
              {src.label}
            </a>
          </span>
        ))}
        . This is educational, not personalized financial advice.
      </p>
    </div>
  );
}
