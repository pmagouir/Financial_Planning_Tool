import type { ReactNode } from 'react';
import { useStore } from '@nanostores/react';
import { inputs, results } from '../stores/financialPlan';
import { MoneyInput } from './ui/MoneyInput';
import {
  checklistFor,
  type ChecklistKey,
  type DependentKey,
  type EstateKey,
  type InsuranceKey,
} from '../stores/checklist';
import {
  DISABILITY_RISK,
  ESTATE_DOCS_PREVALENCE,
  ESTATE_TAX,
  LIFE_INSURANCE_SOURCE,
  MEDICARE,
  UMBRELLA,
} from '../stores/parameters';
import { FintechCard } from './ui/FintechCard';
import { formatCurrency } from './results/format';

// Insurance and estate checklist (Stage 4.5). Copy rules: no prices, no coverage amounts, no
// products (research 03, F1). Every figure comes from parameters.ts with its source and year.

const CHECKBOX = 'mt-0.5 h-5 w-5 shrink-0 accent-[var(--c-interactive-fill)]';

const DEPENDENTS: { key: DependentKey; label: string }[] = [
  { key: 'depChildren', label: 'Children under 18' },
  { key: 'depPartner', label: 'A partner or spouse who relies on my income' },
  { key: 'depAdult', label: 'Another adult I support or care for, such as a parent' },
];

const ITEMS: Record<ChecklistKey, { title: string; body: ReactNode }> = {
  hasDisabilityCover: {
    title: 'Disability-income protection',
    body: (
      <>
        Replaces part of your pay if illness or injury keeps you from working. It belongs on the
        list for every earner in the household. Over a full working life, about{' '}
        {DISABILITY_RISK.disabledBeforeNraPct}% of workers become disabled before full retirement
        age ({DISABILITY_RISK.source}, for workers who were {DISABILITY_RISK.workerAge} in{' '}
        {DISABILITY_RISK.cohortYear}). The closer you are to retirement, the fewer working years are
        at risk. Social Security's own disability benefit uses a strict test: you must be unable to
        do any substantial work for at least a year. Coverage through work usually ends when the job
        does.
      </>
    ),
  },
  hasLifeCover: {
    title: 'Life insurance',
    body: (
      <>
        Replaces your income, and the unpaid work you do, for the people who rely on you. The{' '}
        {LIFE_INSURANCE_SOURCE.source} suggests sizing it by need: what your dependents would need,
        minus savings, existing coverage and Social Security survivor benefits. Coverage through
        work usually ends when the job does.
      </>
    ),
  },
  hasHealthCover: {
    title: 'Health insurance',
    body: (
      <>
        Covers doctor visits, prescriptions and hospital bills. Before {MEDICARE.eligibilityAge},
        coverage usually comes through work, the Health Insurance Marketplace or Medicaid. Medicare
        usually begins at {MEDICARE.eligibilityAge}.
      </>
    ),
  },
  hasPropertyCover: {
    title: 'Home or renters insurance',
    body: (
      <>
        Pays to repair or replace your home or belongings after a fire, theft or storm, and covers
        you if someone is hurt at home and holds you responsible. A landlord's policy covers the
        building only; renters insurance covers your things.
      </>
    ),
  },
  hasAutoCover: {
    title: 'Auto insurance',
    body: (
      <>
        Required in nearly every state if you drive. Liability cover pays for harm you cause to
        others; collision and comprehensive pay for your own car.
      </>
    ),
  },
  hasUmbrellaCover: {
    title: 'Umbrella liability',
    body: (
      <>
        Extra liability coverage that pays after your auto and home policies reach their limits, for
        example after a serious accident you cause. Insurers usually want about{' '}
        {formatCurrency(UMBRELLA.typicalAutoLiability)} of auto and{' '}
        {formatCurrency(UMBRELLA.typicalHomeLiability)} of home liability coverage first (
        {UMBRELLA.source}). It matters more as your savings and income grow. Many people starting
        out leave this one unticked.
      </>
    ),
  },
  hasWill: {
    title: 'A will',
    body: <>Says who receives your money and belongings. Without one, your state's law decides.</>,
  },
  hasGuardian: {
    title: 'A guardian named for your children',
    body: (
      <>
        Your will can name who would raise your children if both parents die. Without one, a court
        chooses.
      </>
    ),
  },
  hasBeneficiaries: {
    title: 'Beneficiary designations',
    body: (
      <>
        Retirement accounts, life insurance and many bank accounts pass to the person named on the
        account's own form, whatever your will says. Check each one after a marriage, divorce or
        birth.
      </>
    ),
  },
  hasFinancialPoa: {
    title: 'A financial power of attorney',
    body: <>Names someone to pay your bills and manage your money if you cannot.</>,
  },
  hasHealthDirective: {
    title: 'A health-care directive',
    body: (
      <>
        Records the medical care you want and names someone to decide for you if you cannot speak
        for yourself. It often combines a living will with a health-care proxy.
      </>
    ),
  },
};

function CheckItem({ id }: { id: InsuranceKey | EstateKey }) {
  const checked = useStore(inputs)[id];
  const item = ITEMS[id];
  return (
    <li className="py-3">
      <label className="flex min-h-6 items-start gap-3 text-sm font-medium text-text-primary">
        <input
          type="checkbox"
          className={CHECKBOX}
          checked={checked}
          aria-describedby={`${id}-why`}
          onChange={(e) => inputs.setKey(id, e.target.checked)}
        />
        <span>{item.title}</span>
      </label>
      <p
        id={`${id}-why`}
        className="mt-1 pl-8 text-sm text-text-secondary"
        style={{ lineHeight: 1.6 }}
      >
        {item.body}
      </p>
    </li>
  );
}

// Life insurance estimate (proxy-fixes R8): the needs approach the Insurance Information Institute
// describes (what dependents would need, less savings), simplified to debts, years of income, the
// mortgage and education. Every figure comes from results.lifeInsurance.
function LifeEstimate() {
  const i = useStore(inputs);
  const li = useStore(results).lifeInsurance;
  const rows = [
    { label: 'Debts on the Safety Net step', value: li.debts },
    { label: `${i.lifeIncomeYears} years of take-home pay`, value: li.income },
    { label: 'Mortgage to pay off', value: li.mortgage },
    { label: 'Education to fund', value: li.education },
    { label: 'Less savings and investments', value: -li.saved },
  ].filter((r) => r.value !== 0);
  return (
    <div className="mt-4 rounded-xl border border-overlay/10 p-4">
      <h3 className="text-base font-semibold text-text-primary">How much life insurance?</h3>
      <p className="mt-1 text-sm text-text-secondary" style={{ lineHeight: 1.6 }}>
        A rough estimate of need: what the people who rely on you would need, less what you have
        saved. Existing cover through work and Social Security survivor benefits would lower it.
      </p>
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <MoneyInput
          label="Years of income to replace"
          currency={false}
          min={0}
          max={40}
          helperText="Often until your youngest is grown. Default 10."
          value={i.lifeIncomeYears}
          onChange={(v) => inputs.setKey('lifeIncomeYears', Math.round(v))}
        />
        <MoneyInput
          label="Mortgage balance"
          helperText="To pay off, if you would want it gone."
          value={i.lifeMortgage}
          onChange={(v) => inputs.setKey('lifeMortgage', v)}
        />
        <MoneyInput
          label="Education to fund"
          helperText="College or school costs, today's dollars."
          value={i.lifeEducation}
          onChange={(v) => inputs.setKey('lifeEducation', v)}
        />
      </div>
      <dl className="mt-4 space-y-1 text-sm">
        {rows.map((r) => (
          <div key={r.label} className="flex justify-between gap-4">
            <dt className="text-text-secondary">{r.label}</dt>
            <dd className="m-0 font-mono text-text-primary">
              {r.value < 0 ? `−${formatCurrency(-r.value)}` : formatCurrency(r.value)}
            </dd>
          </div>
        ))}
        <div className="flex justify-between gap-4 border-t border-overlay/10 pt-2">
          <dt className="font-semibold text-text-primary">About this much cover</dt>
          <dd className="m-0 font-mono text-lg font-semibold text-text-primary">
            {formatCurrency(Math.round(li.need / 1000) * 1000)}
          </dd>
        </div>
      </dl>
      <p className="mt-2 text-xs text-text-secondary">
        An educational estimate. A licensed agent can size your cover with you.
      </p>
    </div>
  );
}

function SourceLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-accent-primary-text underline underline-offset-2"
    >
      {children}
    </a>
  );
}

export function ProtectionChecklist() {
  const i = useStore(inputs);
  // Auto insurance shows when Step 1 has any car cost.
  const view = checklistFor({ ...i, drives: i.carPayment + i.carIns + i.gas + i.carMaint > 0 });

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h2 className="text-2xl sm:text-3xl font-bold text-text-primary">
          Protect what you are building
        </h2>
        <p className="max-w-2xl text-base text-text-secondary" style={{ lineHeight: 1.7 }}>
          A plan can be knocked off course by a lost paycheck, a lawsuit or a death in the family.
          This list covers the insurance and documents that guard against those events. It prices
          nothing and names no products. It is general education and is no substitute for advice
          from a licensed professional who knows your situation.
        </p>
      </div>

      <FintechCard variant="primary">
        <fieldset>
          <legend className="text-lg font-semibold text-text-primary">Who depends on you?</legend>
          <p id="dependents-help" className="mt-1 text-sm text-text-secondary">
            Tick all that apply. Your answers change the list below. Leave them blank if no one
            relies on your income or care.
            {i.hasPartner &&
              !i.depPartner &&
              ' You planned for two people in Step 3: tick the partner box if they rely on your income.'}
          </p>
          <div className="mt-3 space-y-2">
            {DEPENDENTS.map((d) => (
              <label
                key={d.key}
                className="flex min-h-6 items-start gap-3 text-sm text-text-primary"
              >
                <input
                  type="checkbox"
                  className={CHECKBOX}
                  checked={i[d.key]}
                  aria-describedby="dependents-help"
                  onChange={(e) => inputs.setKey(d.key, e.target.checked)}
                />
                <span>{d.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </FintechCard>

      <p className="text-sm text-text-secondary" role="status" aria-live="polite">
        <span className="font-mono text-text-primary">
          {view.done} of {view.total}
        </span>{' '}
        in place
      </p>

      <FintechCard>
        <fieldset>
          <legend className="text-lg font-semibold text-text-primary">Insurance</legend>
          <p className="mt-1 text-sm text-text-secondary">Tick each one you already have.</p>
          <ul className="mt-2 divide-y divide-overlay/5">
            {view.insurance.map((k) => (
              <CheckItem key={k} id={k} />
            ))}
          </ul>
          {view.hasDependents && <LifeEstimate />}
          {!view.hasDependents && (
            <p className="mt-2 text-sm text-text-secondary" style={{ lineHeight: 1.6 }}>
              <span className="font-medium text-text-primary">
                Life insurance is off your list.
              </span>{' '}
              The {LIFE_INSURANCE_SOURCE.source} says that if no one depends on you and you have
              enough to pay your final expenses, you usually need none. If someone comes to rely on
              you, tick a box above and it returns.
            </p>
          )}
        </fieldset>
      </FintechCard>

      <FintechCard>
        <fieldset>
          <legend className="text-lg font-semibold text-text-primary">Estate documents</legend>
          <p className="mt-1 text-sm text-text-secondary" style={{ lineHeight: 1.6 }}>
            These decide who inherits and who acts for you if you cannot. If yours are missing, you
            have company: in a {ESTATE_DOCS_PREVALENCE.source} survey of{' '}
            {ESTATE_DOCS_PREVALENCE.sampleSize.toLocaleString('en-US')} U.S. adults in{' '}
            {ESTATE_DOCS_PREVALENCE.surveyed}, {ESTATE_DOCS_PREVALENCE.willPct}% said they have a
            will that describes what to do with their assets and belongings after they die, and{' '}
            {ESTATE_DOCS_PREVALENCE.directivePct}% a living will or advance directive.
          </p>
          <ul className="mt-2 divide-y divide-overlay/5">
            {view.estate.map((k) => (
              <CheckItem key={k} id={k} />
            ))}
          </ul>
          <p className="mt-2 text-sm text-text-secondary" style={{ lineHeight: 1.6 }}>
            <span className="font-medium text-text-primary">Estate tax is rarely the issue.</span>{' '}
            In {ESTATE_TAX.year}, an estate must file a federal estate-tax return only above{' '}
            {formatCurrency(ESTATE_TAX.filingThreshold)} ({ESTATE_TAX.source}). Some states set
            lower limits. These documents matter for estates of every size.
          </p>
        </fieldset>
      </FintechCard>

      <FintechCard>
        <h3 className="text-sm font-semibold text-text-primary">Sources</h3>
        <ul className="mt-2 space-y-2 text-sm text-text-secondary">
          <li>
            <SourceLink href={DISABILITY_RISK.url}>{DISABILITY_RISK.source}</SourceLink> (2025
            Trustees intermediate assumptions)
          </li>
          <li>
            <SourceLink href={LIFE_INSURANCE_SOURCE.url}>
              {LIFE_INSURANCE_SOURCE.source}: How much life insurance do I need?
            </SourceLink>
          </li>
          <li>
            <SourceLink href={UMBRELLA.url}>
              {UMBRELLA.source}: What is an umbrella liability policy?
            </SourceLink>
          </li>
          <li>
            <SourceLink href={ESTATE_DOCS_PREVALENCE.url}>
              {ESTATE_DOCS_PREVALENCE.source}: Experiences with estate planning
            </SourceLink>{' '}
            (survey of {ESTATE_DOCS_PREVALENCE.surveyed})
          </li>
          <li>
            <SourceLink href={ESTATE_TAX.url}>{ESTATE_TAX.source}: Estate tax</SourceLink> (filing
            threshold for {ESTATE_TAX.year})
          </li>
        </ul>
        <p className="mt-3 text-xs text-text-secondary">
          For coverage amounts or legal documents, talk with a licensed insurance agent, a fee-only
          financial planner or an estate attorney.
        </p>
      </FintechCard>
    </div>
  );
}
