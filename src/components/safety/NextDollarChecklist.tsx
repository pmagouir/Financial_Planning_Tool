import { useStore } from '@nanostores/react';
import { results, type OrderStepId } from '../../stores/financialPlan';
import { CARD_APR, HIGH_RATE_DEBT_PCT } from '../../stores/parameters';
import { formatCurrency, formatMonthly, formatPercent } from '../results/format';

// The "next best dollar" checklist (canonical §12, FAM-08), labeled a general sequence that
// depends on rates. The engine owns each step's done-state (true, false, or null when the app
// cannot tell) and the next step; this component owns only the words. The highRateDebt step
// reads the Stage 4.3 debt list (canonical §13).

const ORDER_SOURCES = [
  {
    label: 'Bogleheads wiki, “Prioritizing investments”',
    href: 'https://www.bogleheads.org/wiki/Prioritizing_investments',
  },
  {
    label: 'Ramit Sethi, “Conscious Spending Basics” (December 2024)',
    href: 'https://www.iwillteachyoutoberich.com/conscious-spending-basics/',
  },
  {
    label: 'CFPB, “An essential guide to building an emergency fund”',
    href: 'https://www.consumerfinance.gov/an-essential-guide-to-building-an-emergency-fund/',
  },
] as const;

export function NextDollarChecklist() {
  const res = useStore(results);
  const s = res.safetyNet;
  const needsSource = res.needsFundingReview || res.unallocated <= 0;

  const copy: Record<OrderStepId, { title: string; detail: string; unknown: string }> = {
    starter: {
      title: 'Starter emergency fund',
      detail: `${formatCurrency(s.starterTarget)}: the larger of $2,000 or half a month of fixed costs.`,
      unknown: '',
    },
    match: {
      title: 'Your full employer match',
      detail:
        res.employerMatchMonthly > 0
          ? `If your employer matches retirement contributions, check what is required for the full match and how it affects take-home pay. You entered ${formatMonthly(res.employerMatchMonthly)} of match in Step 1.`
          : 'If your employer matches retirement contributions, check what is required for the full match and how it affects take-home pay. The match is part of your pay.',
      unknown: 'Check yourself',
    },
    highRateDebt: {
      title: `Debt above about ${HIGH_RATE_DEBT_PCT}–10% interest`,
      detail: `${
        res.debt.highRateDebt
          ? `You listed ${formatCurrency(res.debt.highRateBalance)} at ${HIGH_RATE_DEBT_PCT}% or more. `
          : ''
      }Credit cards usually belong here: the average card APR was ${formatPercent(CARD_APR.assessedInterestPct, 2)} on accounts charged interest (${CARD_APR.source}, ${CARD_APR.asOf}).`,
      unknown: '',
    },
    fullBuffer: {
      title: 'Full emergency fund',
      detail:
        s.fullTarget !== null
          ? `${formatCurrency(s.fullTarget)}: ${s.fullMonths} months of fixed costs.`
          : `${s.fullMonths} months of fixed costs. Enter your fixed costs in Step 1 to see the amount.`,
      unknown: 'Needs Step 1',
    },
    retirement: {
      title: 'Retirement accounts',
      detail: 'A 401(k), IRA or HSA beyond the match. The steps that follow plan this part.',
      unknown: 'Ongoing',
    },
    otherGoals: {
      title: 'Other goals',
      detail: 'A home, college saving, or a regular brokerage account.',
      unknown: 'Ongoing',
    },
  };

  return (
    <div>
      <h2 className="text-lg font-semibold text-text-primary">Next best dollar</h2>
      <p className="mt-1 text-sm text-text-secondary">
        A general sequence. The right order depends on your interest rates and your situation.{' '}
        {needsSource
          ? 'Use this list only after identifying money you can redirect. It does not change your budget.'
          : null}
      </p>
      <ol className="mt-4 space-y-2">
        {s.orderOfOperations.map((step, idx) => {
          const isNext = step.id === s.nextStep;
          const c = copy[step.id];
          const badge = isNext
            ? needsSource
              ? 'Review first'
              : 'Next'
            : step.done === true
              ? 'Done'
              : step.done === null
                ? c.unknown
                : 'Later';
          return (
            <li
              key={step.id}
              data-step={step.id}
              aria-current={isNext ? 'step' : undefined}
              className="flex items-start gap-3 rounded-lg border px-3 py-2.5"
              style={{
                borderColor: isNext
                  ? 'color-mix(in srgb, var(--c-money) 50%, transparent)'
                  : 'color-mix(in srgb, var(--c-overlay) 8%, transparent)',
                background: isNext
                  ? 'color-mix(in srgb, var(--c-money) 8%, transparent)'
                  : 'transparent',
              }}
            >
              <span className="mt-0.5 w-5 shrink-0 font-mono text-sm text-text-secondary">
                {idx + 1}.
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <span className="font-medium text-text-primary">{c.title}</span>
                  <span
                    data-badge
                    className="text-xs font-semibold uppercase tracking-wider"
                    style={{
                      color:
                        isNext || step.done === true ? 'var(--c-money-text)' : 'var(--c-muted)',
                    }}
                  >
                    {badge}
                  </span>
                </div>
                <p className="mt-0.5 text-sm text-text-secondary">{c.detail}</p>
              </div>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-xs text-text-secondary">
        Sources:{' '}
        {ORDER_SOURCES.map((src, idx) => (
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
        .
      </p>
    </div>
  );
}
