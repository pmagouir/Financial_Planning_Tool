import { useEffect, useState } from 'react';
import { useStore } from '@nanostores/react';
import { inputs, results, applySource, type AccountKey } from '../stores/financialPlan';
import type { FinancialInputs } from '../stores/financialPlan';
import { FundingNote } from './results/PlanComparison';
import { FintechCard } from './ui/FintechCard';
import { MoneyInput } from './ui/MoneyInput';
import { Button } from './ui/Button';
import { formatCurrency, formatMonthly } from './results/format';

// Step 1 reads every total from the engine (results): Sethi's four buckets, the budget identity
// totalAllocated = currentFixed + currentInvestFromTakeHome + currentSavings + currentGuiltFree,
// and the employer match reported on its own because it is not part of take-home pay (errors.md
// row 22). Canonical §12, FAM-20/21.

type MoneyKey = {
  [K in keyof FinancialInputs]: FinancialInputs[K] extends number ? K : never;
}[keyof FinancialInputs];

interface Field {
  key: MoneyKey;
  label: string;
  helper?: string;
}

// Sethi's Conscious Spending Plan reference ranges, from his dated page (FAM-20; studio research
// E29a–E29d, E29m): "Conscious Spending Basics", iwillteachyoutoberich.com, December 2024.
const SOURCE = 'Ramit Sethi, “Conscious Spending Basics” (December 2024)';

const share = (part: number, whole: number) => (whole > 0 ? (part / whole) * 100 : 0);
const pct = (p: number) => `${p.toFixed(1)}%`;

// Polite live summary (A11Y-30): one sentence, announced after typing pauses.
function useSettled<T>(value: T, delayMs = 700): boolean {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setSettled(value), delayMs);
    return () => clearTimeout(t);
  }, [value, delayMs]);
  return settled === value;
}

function budgetSentence(takeHome: number, allocated: number, unallocated: number): string {
  if (takeHome <= 0) return 'Enter your monthly take-home pay to see your budget.';
  const base = `You have allocated ${formatCurrency(allocated)} of your ${formatCurrency(takeHome)} take-home pay.`;
  if (unallocated > 0) return `${base} ${formatCurrency(unallocated)} is not yet in a bucket.`;
  if (unallocated < 0)
    return `${base} That is ${formatCurrency(-unallocated)} more than your take-home pay.`;
  return `${base} Every dollar is in a bucket.`;
}

// Budget status, docked in its own layout column on wide screens (never floating over the form).
function BudgetStatus() {
  const i = useStore(inputs);
  const res = useStore(results);
  const takeHome = i.takeHomePay;
  const over = res.unallocated < 0;
  const remainingColor = over
    ? 'var(--c-danger-text)'
    : res.unallocated > 0
      ? 'var(--c-money)'
      : 'var(--c-muted)';

  return (
    <div className="fintech-card p-4">
      <p className="mb-3 border-b border-overlay/10 pb-2 text-xs font-medium uppercase tracking-widest text-text-secondary">
        Budget status
      </p>
      <dl className="space-y-2 text-sm">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-text-secondary">Take-home</dt>
          <dd className="font-mono font-semibold text-text-primary">{formatCurrency(takeHome)}</dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-text-secondary">Allocated</dt>
          <dd className="font-mono font-semibold text-text-primary">
            {formatCurrency(res.totalAllocated)}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-overlay/10 pt-2">
          <dt className="text-text-secondary">{over ? 'Over by' : 'Remaining'}</dt>
          <dd className="font-mono text-base font-bold" style={{ color: remainingColor }}>
            {formatCurrency(Math.abs(res.unallocated))}
          </dd>
        </div>
      </dl>
      {res.outsideTakeHomeMonthly > 0 && (
        <p className="mt-3 text-xs text-text-secondary">
          Plus {formatMonthly(res.outsideTakeHomeMonthly)} invested from your paycheck and match,
          outside take-home.
        </p>
      )}
    </div>
  );
}

function SourceField({ field, account }: { field: Field; account: AccountKey }) {
  const i = useStore(inputs);
  const r = useStore(results);
  const [draft, setDraft] = useState<{ base: FinancialInputs; value: number } | null>(null);
  const pending = draft?.base === i ? draft.value : null;
  const replace = r.retirementContribMonthly - r.provisional - i[account] + (pending ?? 0);
  return (
    <div>
      <MoneyInput
        max={10000000}
        label={field.label}
        helperText={field.helper}
        value={pending ?? i[account]}
        onChange={(value) => {
          if (r.provisional > 0 && value !== i[account]) setDraft({ base: i, value });
          else {
            setDraft(null);
            if (value !== i[account]) applySource(account, value, false);
          }
        }}
      />
      {pending !== null && (
        <div className="mt-2 space-y-2 rounded-xl border border-overlay/20 p-3">
          <p role="status">
            Unsaved. Do you still invest {formatMonthly(r.provisional)} from deposited pay
            separately from these accounts? Count each dollar once.
            {i.hasModifiedContrib &&
              ' Your saved projection stays at ' +
                formatMonthly(i.monthlyContrib) +
                ' until you reset it.'}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => applySource(account, pending, true)}>
              Keep both · {formatMonthly(replace + r.provisional)} total
            </Button>
            <Button variant="ghost" onClick={() => applySource(account, pending, false)}>
              Replace Quick Start · {formatMonthly(replace)} total
            </Button>
            <Button variant="ghost" onClick={() => setDraft(null)}>
              Cancel change
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function FieldList({ fields }: { fields: Field[] }) {
  const i = useStore(inputs);
  return (
    <>
      {fields.map((f) =>
        ['k401Payroll', 'employerMatch', 'k401', 'ira', 'hsa', 'taxable'].includes(f.key) ? (
          <SourceField key={f.key} field={f} account={f.key as AccountKey} />
        ) : (
          <MoneyInput
            key={f.key}
            label={f.label}
            helperText={f.helper}
            value={i[f.key]}
            onChange={(value) => {
              inputs.setKey(f.key, value);
            }}
          />
        )
      )}
    </>
  );
}

function Group({ title, total, fields }: { title: string; total: number; fields: Field[] }) {
  return (
    <details className="group">
      <summary className="cursor-pointer flex items-center justify-between gap-3 py-2 px-3 rounded-md hover:bg-background-paper transition-colors">
        <span className="font-medium text-text-primary">{title}</span>
        <span className="font-mono text-sm font-semibold text-text-secondary">
          {formatCurrency(total)}
        </span>
      </summary>
      <div className="mt-3 space-y-3 pl-4 border-l-2 border-background-subtle">
        <FieldList fields={fields} />
      </div>
    </details>
  );
}

function BucketHeader({
  title,
  description,
  total,
  note,
}: {
  title: string;
  description: string;
  total: number;
  note?: string;
}) {
  return (
    <summary className="cursor-pointer">
      <div className="flex items-start justify-between gap-4 mb-4">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-text-primary">{title}</h2>
          <p className="text-sm text-text-secondary">{description}</p>
        </div>
        <div className="text-right shrink-0">
          <div className="font-mono text-2xl font-bold text-text-primary">
            {formatCurrency(total)}
          </div>
          <div className="text-xs text-text-secondary">Total / mo</div>
          {note && <div className="mt-1 text-xs text-text-secondary">{note}</div>}
        </div>
      </div>
    </summary>
  );
}

const HOUSING: Field[] = [
  { key: 'rent', label: 'Rent/Mortgage' },
  {
    key: 'propTax',
    label: 'Property tax & home insurance',
    helper: 'Monthly: your yearly bills ÷ 12. Renters insurance goes under Other Insurance.',
  },
  { key: 'utilities', label: 'Utilities' },
  { key: 'internet', label: 'Internet' },
  { key: 'phone', label: 'Phone', helper: 'Cell plan plus any device payment, monthly' },
];
const TRANSPORT: Field[] = [
  { key: 'carPayment', label: 'Car Payment' },
  { key: 'carIns', label: 'Car Insurance' },
  { key: 'gas', label: 'Gas' },
  { key: 'carMaint', label: 'Car Maintenance' },
  {
    key: 'metro',
    label: 'Public Transit',
    helper: 'Metro, bus, or commuter rail passes and fares',
  },
];
const OTHER_FIXED: Field[] = [
  { key: 'groceries', label: 'Groceries' },
  {
    key: 'household',
    label: 'Household Essentials',
    helper: 'Toilet paper, paper towels, cleaning supplies: the rest of the supermarket cart',
  },
  {
    key: 'healthIns',
    label: 'Health Insurance',
    helper:
      'Your share of the monthly premium. Skip it if it comes out of your paycheck before take-home.',
  },
  {
    key: 'otherIns',
    label: 'Other Insurance',
    helper: 'Life, disability, or umbrella, billed monthly',
  },
  { key: 'debtMin', label: 'Debt Minimums', helper: 'Monthly minimum payments on loans or cards' },
  { key: 'childcare', label: 'Childcare' },
  { key: 'banking', label: 'Banking Fees', helper: 'Monthly account, card, or ATM fees' },
];
const INVESTMENTS: Field[] = [
  {
    key: 'k401Payroll',
    label: '401(k) from your paycheck',
    helper:
      'Taken out before take-home pay, so it is not part of this budget. It still counts as money you invest for retirement.',
  },
  {
    key: 'k401',
    label: '401(k) from take-home',
    helper:
      'Only if you pay into a 401(k) or 403(b) from take-home pay. Most people leave this at $0.',
  },
  {
    key: 'employerMatch',
    label: 'Employer 401(k) Match',
    helper:
      'Your employer’s monthly match, outside take-home pay. A 4% match on $60,000 a year is $200 a month.',
  },
  { key: 'ira', label: 'IRA', helper: 'Monthly into a Roth or traditional IRA' },
  {
    key: 'hsa',
    label: 'HSA',
    helper: 'Monthly into a health savings account, if you pay it from take-home pay',
  },
  {
    key: 'taxable',
    label: 'Taxable Brokerage',
    helper: 'Monthly into a regular brokerage account',
  },
  {
    key: 'lifeIns',
    label: 'Life Insurance',
    helper: 'Monthly premium, if it builds cash value (whole or universal)',
  },
];
const SAVINGS: Field[] = [
  {
    key: 'emergency',
    label: 'Emergency Fund',
    helper:
      'Monthly into cash savings for surprises. The Safety Net step sets a target from your fixed costs.',
  },
  {
    key: 'shortTermGoals',
    label: 'Short-Term Goals',
    helper: 'Monthly toward a goal in the next few years: a trip, a car, a home down payment',
  },
  { key: 'edu529', label: '529 Education', helper: 'Monthly into a 529 college plan' },
];
const GUILT_FREE: Field[] = [
  { key: 'dining', label: 'Dining Out' },
  { key: 'ent', label: 'Entertainment' },
  { key: 'travel', label: 'Travel' },
  { key: 'hobbies', label: 'Hobbies' },
  {
    key: 'personal',
    label: 'Personal Care',
    helper: 'Gym, haircuts, skincare: whatever keeps you feeling good',
  },
  { key: 'clothes', label: 'Clothes' },
  { key: 'gifts', label: 'Gifts' },
  { key: 'dev', label: 'Personal Development', helper: 'Courses, books, or coaching' },
  { key: 'tech', label: 'Tech' },
  { key: 'homeImp', label: 'Home Improvements' },
  { key: 'subscriptions', label: 'Subscriptions', helper: 'Streaming, apps, and memberships' },
  {
    key: 'misc',
    label: 'Other spending',
    helper: 'Anything that did not fit the categories above',
  },
];

interface Step1Props {
  onNext?: () => void;
}

export function Step1_CurrentReality({ onNext }: Step1Props) {
  const i = useStore(inputs);
  const res = useStore(results);

  const takeHome = i.takeHomePay;
  // Shares of take-home pay for display. The invested bucket counts only money paid from
  // take-home; the employer match sits outside it.
  const fixedShare = share(res.currentFixed + res.debt.extra, takeHome);
  const investShare = share(res.currentInvestFromTakeHome, takeHome);
  const savingsShare = share(res.currentSavings, takeHome);
  const guiltShare = share(res.currentGuiltFree, takeHome);

  const byKey = (key: string) =>
    res.categoryBreakdown.find((c) => c.key === key)?.todayMonthly ?? 0;
  const housingTotal = byKey('housing');
  const transportTotal = byKey('transport');
  const otherFixedTotal = res.currentFixed - housingTotal - transportTotal;

  const status = budgetSentence(takeHome, res.totalAllocated, res.unallocated);
  const readyToAnnounce = useSettled(status);

  const buckets = [
    {
      key: 'fixed',
      label: 'Fixed Costs',
      swatch: 'var(--c-interactive)',
      // Includes the Safety Net's extra debt payment, which also comes out of take-home pay.
      value: res.currentFixed + res.debt.extra,
      share: fixedShare,
      range: 'Sethi’s reference range: 50–60%',
    },
    {
      key: 'invest',
      label: 'Investments',
      swatch: 'var(--c-money)',
      value: res.currentInvestFromTakeHome,
      share: investShare,
      range: 'Sethi’s reference range: about 10%',
    },
    {
      key: 'savings',
      label: 'Savings',
      swatch: 'var(--c-money-text)',
      value: res.currentSavings,
      share: savingsShare,
      range: 'Sethi’s reference range: 5–10%',
    },
    {
      key: 'guiltFree',
      label: 'Guilt-Free Spending',
      swatch: 'var(--c-violet)',
      value: res.currentGuiltFree,
      share: guiltShare,
      range: 'Sethi’s reference range: 20–35%',
    },
  ];

  return (
    <div className="space-y-8">
      {/* One polite status summary for the whole step (A11Y-30). */}
      <p
        role="status"
        aria-live="polite"
        aria-atomic="true"
        aria-busy={!readyToAnnounce}
        className="sr-only"
      >
        {status}
      </p>

      <FundingNote />
      {/* ── Budget allocation summary ───────────────────────────────────────── */}
      <FintechCard>
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-widest text-text-secondary font-medium">
              Budget allocation
            </p>
            <h2 className="text-lg font-semibold text-text-primary mt-0.5">
              Monthly budget
              {takeHome > 0 && (
                <span className="font-mono ml-2 text-text-secondary">
                  {formatMonthly(takeHome)} take-home
                </span>
              )}
            </h2>
          </div>
          <p className="text-sm text-text-secondary">
            Allocated{' '}
            <span data-budget="allocated" className="font-mono font-semibold text-text-primary">
              {formatCurrency(res.totalAllocated)}
            </span>
          </p>
        </div>

        {/* Stacked bar: each bucket's share of take-home pay */}
        <div
          aria-hidden="true"
          style={{
            display: 'flex',
            height: '20px',
            borderRadius: '9999px',
            overflow: 'hidden',
            backgroundColor: 'var(--c-bg)',
            border: '1px solid color-mix(in srgb, var(--c-overlay) 10%, transparent)',
          }}
        >
          {buckets.map((b, idx) => {
            const before = buckets.slice(0, idx).reduce((acc, x) => acc + x.share, 0);
            return (
              <div
                key={b.key}
                style={{
                  width: `${Math.min(b.share, Math.max(0, 100 - before))}%`,
                  background: b.swatch,
                  transition: 'width 0.4s ease',
                  flexShrink: 0,
                }}
              />
            );
          })}
        </div>

        {/* Four bucket columns. Each sits beside Sethi's reference range, shown for context only. */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mt-5">
          {buckets.map((b) => (
            <div key={b.key} className="min-w-0">
              <div className="flex items-center gap-1.5 mb-1">
                <span
                  aria-hidden="true"
                  style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    background: b.swatch,
                    flexShrink: 0,
                  }}
                />
                <span className="text-xs uppercase tracking-widest text-text-secondary">
                  {b.label}
                </span>
              </div>
              <div className="font-mono text-2xl font-semibold text-text-primary">
                <span data-bucket-total={b.key}>{formatCurrency(b.value)}</span>
                <span className="text-sm font-normal text-text-secondary ml-1">/mo</span>
              </div>
              <div className="text-sm mt-0.5 text-text-secondary">
                {pct(b.share)} of take-home pay
              </div>
              <div className="text-xs mt-1 text-text-secondary">{b.range}</div>
              {b.key === 'invest' && res.outsideTakeHomeMonthly > 0 && (
                <div className="text-xs mt-1 text-text-secondary">
                  Plus {formatMonthly(res.outsideTakeHomeMonthly)} from your paycheck and match,
                  outside take-home pay.
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Over-allocation: red tint with var(--c-danger-text) text (5.92:1 on the tint). */}
        {res.unallocated < 0 && takeHome > 0 && (
          <div
            className="mt-4 flex items-center gap-2 rounded-lg px-4 py-2.5"
            style={{
              background: 'color-mix(in srgb, var(--c-danger) 10%, transparent)',
              border: '1px solid color-mix(in srgb, var(--c-danger) 30%, transparent)',
            }}
          >
            <span aria-hidden="true" style={{ color: 'var(--c-danger-text)', fontSize: '15px' }}>
              ⚠
            </span>
            <span className="text-sm font-medium" style={{ color: 'var(--c-danger-text)' }}>
              You have allocated {formatCurrency(-res.unallocated)} more than your take-home pay.
            </span>
          </div>
        )}

        {takeHome > 0 && res.unallocated > 0 && (
          <p className="mt-3 text-xs text-text-secondary">
            {formatCurrency(res.unallocated)} is not yet in a bucket.
          </p>
        )}

        <p className="mt-4 pt-3 text-xs text-text-secondary border-t border-overlay/5">
          Reference ranges are from {SOURCE}, as shares of take-home pay. Sethi calls the
          percentages flexible; for example, fixed costs can run 65–70% in high-cost areas.
        </p>
      </FintechCard>

      {/* ── Form, with the budget status docked in its own column on wide screens ── */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_17rem] xl:items-start">
        <div className="space-y-6 min-w-0">
          <FintechCard variant="info">
            <h2 className="text-lg font-semibold text-text-primary mb-4">Monthly Take-Home Pay</h2>
            <MoneyInput
              label="Monthly Take-Home Income"
              helperText="Your after-tax pay that reaches your bank account each month. 401(k), HSA and health premiums taken out of your paycheck are already outside this amount, so enter them in Investments or Fixed Costs only if you pay them from take-home pay. Planning as a couple? Enter your combined take-home pay and combine both partners’ numbers throughout."
              value={i.takeHomePay}
              onChange={(value) => inputs.setKey('takeHomePay', value)}
            />
          </FintechCard>

          <FintechCard variant="info">
            <details className="group">
              <BucketHeader
                title="Fixed Costs"
                description="Monthly bills that stay about the same"
                total={res.currentFixed}
              />
              <div className="space-y-4">
                <Group title="Housing" total={housingTotal} fields={HOUSING} />
                <Group title="Transport" total={transportTotal} fields={TRANSPORT} />
                <Group title="Other" total={otherFixedTotal} fields={OTHER_FIXED} />
              </div>
            </details>
          </FintechCard>

          <FintechCard variant="success">
            <details className="group">
              <BucketHeader
                title="Investments"
                description="Money you invest each month for the long run. Planning as a couple? Add both partners’ accounts."
                total={res.currentInvestFromTakeHome}
                note={
                  res.outsideTakeHomeMonthly > 0
                    ? `+ ${formatMonthly(res.outsideTakeHomeMonthly)} from paycheck and match`
                    : undefined
                }
              />
              <div className="space-y-3">
                <p className="text-sm">
                  Confirm each change before editing another field. Unconfirmed entries are
                  discarded when you leave or change another amount. Payroll and employer
                  contributions count toward retirement without reducing take-home pay again.
                </p>
                <FieldList fields={INVESTMENTS} />
              </div>
            </details>
          </FintechCard>

          <FintechCard variant="success">
            <details className="group">
              <BucketHeader
                title="Savings"
                description="Cash you set aside for emergencies and goals in the next few years. It is kept apart from your retirement projection."
                total={res.currentSavings}
              />
              <div className="space-y-3">
                <FieldList fields={SAVINGS} />
              </div>
            </details>
          </FintechCard>

          <FintechCard variant="primary">
            <details className="group">
              <BucketHeader
                title="Guilt-Free Spending"
                description="Money for fun, experiences, and things you love. Inspired by Ramit Sethi’s conscious spending framework: spend extravagantly on what you love and cut costs mercilessly on what you don’t."
                total={res.currentGuiltFree}
              />
              <div className="space-y-3">
                <FieldList fields={GUILT_FREE} />
              </div>
            </details>
          </FintechCard>
        </div>

        <aside aria-label="Budget status" className="hidden xl:block xl:sticky xl:top-24">
          <BudgetStatus />
        </aside>
      </div>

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
