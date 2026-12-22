import { useStore } from '@nanostores/react';
import { inputs, results } from '../../stores/financialPlan';
import { FintechCard } from '../ui/FintechCard';
import { MoneyInput } from '../ui/MoneyInput';
import { Button } from '../ui/Button';
import { RangeSlider } from '../ui/RangeSlider';
import { HouseholdFields } from './HouseholdFields';
import { RetirementTaxField, SocialSecurityImpact } from './IncomeImpact';
import { CountUp } from '../ui/CountUp';
import { useMemo } from 'react';
import { formatCurrency, formatLarge, formatPercent } from '../results/format';
import {
  DEFAULT_RETIREMENT_AGE,
  HORIZON,
  INFLATION,
  MEDICARE,
  PRE_MEDICARE_MONTHLY,
  SOCIAL_SECURITY,
  SS_CLAIM,
} from '../../stores/parameters';
import { setPreMedicareHealth, setRetirementYear } from '../../stores/planData';

const CURRENT_YEAR = new Date().getFullYear();

interface Step3Props {
  onNext?: () => void;
  onEditPlan?: () => void;
}

export function Step3_YourNumber({ onNext, onEditPlan }: Step3Props) {
  const i = useStore(inputs);
  const res = useStore(results);

  // Read the single engine (Pattern 1): annualRetSpend is the 11 retirement sliders × 12.
  // Don't re-sum them here — Step 4 and Step 5 read this same store value, so they can't drift.
  const monthlyNeedToday = res.retirementMonthlySpend;

  // Copy follows the engine's curve (canonical §1): longer retirements get a lower rate, and
  // yearly fees lower it further.
  const withdrawalRateExplanation = useMemo(() => {
    if (i.withdrawalRate > 0) return 'Your custom withdrawal rate';
    const fee =
      i.annualFee > 0 ? `, lowered for your ${formatPercent(i.annualFee)} yearly cost` : '';
    return `Set for a ${res.retDuration}-year retirement${fee}. About 4% fits 30 years; longer retirements use less.`;
  }, [res.retDuration, i.withdrawalRate, i.annualFee]);

  // Chain terms (ENG-V-02). Guaranteed income is shown at its {retYear} value: the inputs are in
  // today's dollars and the engine grows all three by the same inflation factor to the retirement
  // year. Both terms come straight from the engine (futureIncome, netNeed) — Pattern 1 —
  // so the last two rows follow arithmetically from the rows above them.
  const guaranteedIncomeAtRetirement = res.futureIncome;
  const netAnnualNeed = res.netNeed;
  // R3: the steady part of the number, before the extra for years when income is lower.
  const steadyPortfolio = res.requiredPortfolio - res.bridge;
  const laterIncome = res.incomeBreakdown.filter(
    (r) => r.atRetirement > 0 && r.startYear > i.retYear
  );
  const incomeStartNote =
    laterIncome.length > 0
      ? `${laterIncome.map((r) => `${r.label} starts in ${r.startYear}`).join('; ')}.`
      : 'All of it starts the year you retire.';
  const healthGap = res.preMedicare.you.gapYears > 0 || res.preMedicare.partner.gapYears > 0;
  const bridgeNote = [
    laterIncome.length > 0 ? 'the income you will not have yet in the years before it starts' : '',
    healthGap ? 'health cover until Medicare at 65' : '',
    res.bridgeReasons.fades ? 'income that stays flat while prices rise' : '',
    res.bridgeReasons.ssCut ? 'lower Social Security under the reduced-benefit scenario' : '',
    res.bridgeReasons.survivor
      ? 'the smaller Social Security check that ends when one of you dies'
      : '',
  ]
    .filter(Boolean)
    .join(', plus ')
    .replace(/^./, (c) => c.toUpperCase())
    .concat(`. Set aside on top, in ${i.retYear} dollars.`);

  const hasRetirementData = res.planReady; // single engine predicate (Pattern 1), = annualRetSpend > 0

  // Multiplier label: 1 / withdrawalRate rounded to nearest whole
  const multiplierLabel = res.withdrawalRate > 0 ? Math.round(1 / res.withdrawalRate) : 25;

  // Today's-dollars headline (canonical §2 display convention, errors.md row 15): the engine's
  // requiredPortfolio is nominal {retYear} dollars; the hero leads with today's buying power so
  // the figure is stable and relatable, with the nominal shown beside it. Step 4/5 already do this.
  const requiredToday = res.requiredPortfolio / (res.inflationMult || 1);
  // What the $100/mo starter habit adds up to in raw contributions (display arithmetic only —
  // the FV itself comes from the engine: res.starter100FV). Today's dollars lead (row 15).
  const starterContrib = 100 * 12 * res.yearsToRet;
  const starterToday = res.starter100FV / (res.inflationMult || 1);

  return (
    <div className="space-y-8">
      {!hasRetirementData && (
        <FintechCard variant="info">
          <div className="mx-auto max-w-xl px-6 py-12 text-center space-y-4" role="status">
            <h2 className="text-2xl font-semibold text-text-primary">
              Your number isn&apos;t ready yet
            </h2>
            <p className="text-base text-text-secondary">
              Map your spending in <span className="font-semibold text-text-primary">Step 1</span>,
              then design your retirement lifestyle in{' '}
              <span className="font-semibold text-text-primary">Step 2</span>. Your retirement
              number — the portfolio you&apos;ll need — appears here automatically.
            </p>
            {onEditPlan && (
              <Button onClick={onEditPlan} className="group">
                Start with Step 1
                <span
                  aria-hidden="true"
                  className="transition-transform duration-200 group-hover:translate-x-0.5"
                >
                  →
                </span>
              </Button>
            )}
          </div>
        </FintechCard>
      )}

      {hasRetirementData && (
        <>
          {/* ── THE NUMBER — Hero Reveal ───────────────────────────────────────── */}
          <div
            style={{
              position: 'relative',
              borderRadius: '20px',
              overflow: 'hidden',
              padding: 'clamp(40px, 8vw, 64px) clamp(20px, 5vw, 40px) clamp(36px, 7vw, 56px)',
              textAlign: 'center',
              border: '1px solid color-mix(in srgb, var(--c-overlay) 8%, transparent)',
              background: 'color-mix(in srgb, var(--c-overlay) 2%, transparent)',
            }}
          >
            {/* Label */}
            <div
              style={{
                display: 'inline-block',
                padding: '4px 14px',
                borderRadius: '999px',
                border: '1px solid color-mix(in srgb, var(--c-money) 35%, transparent)',
                background: 'color-mix(in srgb, var(--c-money) 8%, transparent)',
                fontSize: '0.7rem',
                letterSpacing: '0.1em',
                color: 'var(--c-money-text)',
                fontWeight: 600,
                textTransform: 'uppercase',
                marginBottom: '28px',
                position: 'relative',
              }}
            >
              Your Retirement Number
            </div>

            {/* The number itself — chosen numerals, no halo (Aesthetic 2.0) */}
            <div
              style={{
                position: 'relative',
                fontFamily: 'var(--font-mono)',
                fontVariantNumeric: 'tabular-nums',
                fontSize: 'clamp(3rem, 9vw, 5rem)',
                fontWeight: 600,
                letterSpacing: '-0.03em',
                lineHeight: 1,
                color: 'var(--c-money)',
                marginBottom: '16px',
              }}
            >
              <CountUp value={requiredToday} format={formatLarge} />
            </div>

            {/* Sub-line — today's buying power first; the nominal future figure beside it (§2) */}
            <div
              style={{
                position: 'relative',
                fontSize: '0.95rem',
                color: 'var(--c-muted)',
                marginBottom: '6px',
              }}
            >
              total portfolio needed at retirement, in today&apos;s buying power
            </div>
            <div
              style={{
                position: 'relative',
                fontSize: '0.8rem',
                color: 'var(--c-muted)',
                marginBottom: res.requiredPortfolio === 0 ? '16px' : '32px',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              About <span className="font-mono">{formatLarge(res.requiredPortfolio)}</span> in{' '}
              {i.retYear} dollars. The math below builds that future figure.
            </div>

            {/* A $0 number from guaranteed income (ENG-V-01): say what it covers, and warn when
                flat pension or other income loses buying power and the plan still fails often. */}
            {res.requiredPortfolio === 0 && (
              <p
                className="mx-auto max-w-xl text-sm leading-relaxed"
                style={{
                  position: 'relative',
                  marginBottom: '32px',
                  padding: '12px 16px',
                  borderRadius: '10px',
                  textAlign: 'left',
                  color: res.incomeCoversOnlyEarlyYears ? 'var(--c-warn-text)' : 'var(--c-ink2)',
                  background: res.incomeCoversOnlyEarlyYears
                    ? 'color-mix(in srgb, var(--c-warn) 8%, transparent)'
                    : 'color-mix(in srgb, var(--c-overlay) 3%, transparent)',
                  border: res.incomeCoversOnlyEarlyYears
                    ? '1px solid color-mix(in srgb, var(--c-warn) 30%, transparent)'
                    : '1px solid color-mix(in srgb, var(--c-overlay) 8%, transparent)',
                }}
              >
                {res.incomeCoversOnlyEarlyYears ? (
                  <>
                    <span aria-hidden="true">⚠ </span>
                    Your guaranteed income covers the first years of retirement. Your pension and
                    other income stay flat after you retire, so they lose buying power each year and
                    savings must fill a growing gap. See Step 4 for the odds your savings last.
                  </>
                ) : (
                  <>
                    Your guaranteed income covers your planned spending in {i.retYear}, so the rule
                    of thumb needs no portfolio. Step 4 shows how the plan holds up year by year.
                  </>
                )}
              </p>
            )}

            {/* One polite live summary for screen readers (spec item 12). */}
            <p role="status" aria-live="polite" className="sr-only">
              {`Your number is about ${formatLarge(requiredToday)} in today's dollars, about ${formatLarge(res.requiredPortfolio)} in ${i.retYear} dollars, at a ${formatPercent(res.withdrawalRate * 100, 6)} withdrawal rate.`}
              {res.incomeCoversOnlyEarlyYears
                ? ' Your guaranteed income covers only the first years of retirement.'
                : ''}
            </p>

            {/* Trio of key stats — stacks on phones, inline strip ≥860px (where 3-up reliably
                fits even with the desktop sidebar eating width). Scoped <style> below. */}
            <style>{`
              .ret-number-trio { display: flex; flex-direction: column; width: 100%; max-width: 360px; margin-left: auto; margin-right: auto; }
              .ret-number-trio > div { min-width: 0 !important; border-right: none !important; }
              .ret-number-trio > div + div { border-top: 1px solid color-mix(in srgb, var(--c-overlay) 8%, transparent); }
              @media (min-width: 860px) {
                .ret-number-trio { display: inline-flex; flex-direction: row; width: auto; max-width: none; }
                .ret-number-trio > div { border-right: 1px solid color-mix(in srgb, var(--c-overlay) 8%, transparent) !important; }
                .ret-number-trio > div:last-child { border-right: none !important; }
                .ret-number-trio > div + div { border-top: none; }
              }
            `}</style>
            <div
              className="ret-number-trio"
              style={{
                position: 'relative',
                gap: '0',
                borderRadius: '12px',
                border: '1px solid color-mix(in srgb, var(--c-overlay) 8%, transparent)',
                overflow: 'hidden',
              }}
            >
              {[
                { label: 'Monthly in retirement', value: formatCurrency(monthlyNeedToday) },
                { label: 'Withdrawal rate', value: formatPercent(res.withdrawalRate * 100, 6) },
                {
                  label: 'Years to grow',
                  value: `${res.yearsToRet} ${res.yearsToRet === 1 ? 'year' : 'years'}`,
                },
              ].map((stat, idx) => (
                <div
                  key={stat.label}
                  style={{
                    padding: '14px 24px',
                    textAlign: 'center',
                    borderRight:
                      idx < 2
                        ? '1px solid color-mix(in srgb, var(--c-overlay) 8%, transparent)'
                        : 'none',
                    background: 'color-mix(in srgb, var(--c-overlay) 3%, transparent)',
                    minWidth: '140px',
                  }}
                >
                  <div
                    style={{
                      fontSize: '1.15rem',
                      fontWeight: 700,
                      color: 'var(--c-ink)',
                      letterSpacing: '-0.02em',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {stat.value}
                  </div>
                  <div
                    style={{
                      fontSize: '0.68rem',
                      color: 'var(--c-muted)',
                      marginTop: '3px',
                      letterSpacing: '0.04em',
                      textTransform: 'uppercase',
                    }}
                  >
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ── How to read this number — anti-paralysis framing (feedback round 1) ── */}
          <FintechCard variant="success">
            <h2 className="text-lg font-semibold text-text-primary mb-3">
              How to read this number
            </h2>
            <p className="text-sm text-text-secondary leading-relaxed">
              A first look at your number is usually startling. It funds {res.retDuration} years of
              living, so it will always dwarf a monthly budget. A big result here is normal, and it
              says nothing about how you&apos;re doing today.
            </p>
            <p className="text-sm text-text-secondary leading-relaxed mt-3">
              Treat it as a planning estimate, in motion: built from your Step 2 lifestyle,{' '}
              {formatPercent(i.inflation)} inflation, and the{' '}
              {formatPercent(res.withdrawalRate * 100, 6)} withdrawal rate, it recalculates the
              instant you adjust anything on this page and will keep shifting as your life changes.
              Revisit it once a year; the estimate sharpens as retirement gets closer.
            </p>

            {res.yearsToRet >= 5 && (
              <div
                className="mt-4 rounded-lg px-4 py-3"
                style={{
                  background: 'color-mix(in srgb, var(--c-money) 7%, transparent)',
                  border: '1px solid color-mix(in srgb, var(--c-money) 20%, transparent)',
                }}
              >
                <div
                  className="text-xs uppercase tracking-widest mb-1.5"
                  style={{ color: 'var(--c-money-text)' }}
                >
                  Starting small still compounds
                </div>
                <p className="text-sm leading-relaxed" style={{ color: 'var(--c-muted)' }}>
                  $100 a month, started now, grows to about{' '}
                  <span className="font-mono font-bold" style={{ color: 'var(--c-money-text)' }}>
                    {formatLarge(starterToday)}
                  </span>{' '}
                  in today&apos;s dollars by {i.retYear} (about{' '}
                  <span className="font-mono">{formatLarge(res.starter100FV)}</span> in {i.retYear}{' '}
                  dollars), if it earned a steady {formatPercent(i.annualReturn - i.annualFee)}{' '}
                  every year after fees. You&apos;d put in{' '}
                  <span className="font-mono">{formatCurrency(starterContrib)}</span> over{' '}
                  {res.yearsToRet} years, and growth supplies the rest. Real returns vary, so Step 4
                  shows a range. Early dollars get the most time to work, so the habit matters more
                  than the amount. Start small now and scale it as income grows.
                </p>
              </div>
            )}

            <div className="mt-4">
              <div className="text-sm font-medium text-text-primary mb-2">
                Three levers move it most
              </div>
              <ul className="space-y-1.5 text-sm text-text-secondary">
                <li>
                  • <span className="text-text-primary font-medium">Retire later.</span> Extra
                  working years grow the portfolio and shorten the retirement it funds.
                </li>
                <li>
                  • <span className="text-text-primary font-medium">Trim the design.</span> Every
                  $100/month cut from Step 2 spending takes roughly{' '}
                  <span className="font-mono">{formatCurrency(1200 / res.withdrawalRate)}</span>{' '}
                  (today&apos;s $) off the target.
                </li>
                <li>
                  • <span className="text-text-primary font-medium">Add guaranteed income.</span>{' '}
                  Social Security or a pension entered below reduces the portfolio you need
                  directly.
                </li>
              </ul>
            </div>

            <p className="text-xs text-text-secondary italic mt-4">
              Every figure here is an estimate built on the assumptions below. The withdrawal rate
              follows published research on how long portfolios last (Bengen, 1994; Cooley et al.,
              1998; Morningstar, 2025).
            </p>
          </FintechCard>

          {/* ── How We Got Here — Math Chain ──────────────────────────────────── */}
          <div>
            <div className="text-center mb-4">
              <h2 className="text-xl font-semibold text-text-primary">How we calculated this</h2>
              <p style={{ fontSize: '0.875rem', color: 'var(--c-muted)' }}>
                Every number is traceable. Here is the chain, rounded to whole dollars.
              </p>
            </div>

            {/* Chain steps */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0',
              }}
            >
              {[
                {
                  step: '01',
                  label: "Monthly spending in retirement (today's dollars)",
                  value: formatCurrency(monthlyNeedToday),
                  note: 'From your retirement lifestyle design in Step 2',
                },
                {
                  step: '02',
                  label: `× 12 months = annual retirement spending`,
                  value: formatCurrency(res.annualRetSpend),
                  note: null,
                },
                {
                  step: '03',
                  label: `× Inflation adjustment (${res.yearsToRet} ${res.yearsToRet === 1 ? 'year' : 'years'} at ${formatPercent(i.inflation)} = ${res.inflationMult.toFixed(2)}×)`,
                  value: formatCurrency(res.futureSpending),
                  note: `What ${formatCurrency(res.annualRetSpend)} a year of today's spending costs in ${i.retYear}`,
                },
                ...(i.retTaxRate > 0
                  ? [
                      {
                        step: '04',
                        label: `+ Income tax at ${formatPercent(i.retTaxRate)} of income: ${formatCurrency(res.futureAnnualNeed - res.futureSpending)} a year`,
                        value: formatCurrency(res.futureAnnualNeed),
                        note: `Spending ÷ (1 − ${formatPercent(i.retTaxRate)}), so the tax is covered too`,
                      },
                    ]
                  : []),
                {
                  step: i.retTaxRate > 0 ? '05' : '04',
                  label: `− Guaranteed income once it has all started (Social Security, pension, other): ${formatCurrency(guaranteedIncomeAtRetirement)} a year`,
                  value: formatCurrency(netAnnualNeed),
                  note:
                    res.futureIncome === 0
                      ? 'No guaranteed income entered below, so your portfolio supplies all of it'
                      : netAnnualNeed === 0
                        ? `Your income covers your spending once it has all started, so your portfolio's yearly draw is $0`
                        : `In ${i.retYear} dollars. ${incomeStartNote}`,
                },
                {
                  step: i.retTaxRate > 0 ? '06' : '05',
                  label: `÷ ${formatPercent(res.withdrawalRate * 100, 6)} withdrawal rate ≈ ${multiplierLabel}× multiplier`,
                  value: formatLarge(steadyPortfolio),
                  note: withdrawalRateExplanation,
                  isResult: res.bridge === 0,
                },
                ...(res.bridge > 0
                  ? [
                      {
                        step: i.retTaxRate > 0 ? '07' : '06',
                        label: `+ Years when your income is lower: ${formatLarge(res.bridge)}`,
                        value: formatLarge(res.requiredPortfolio),
                        note: bridgeNote,
                        isResult: true,
                      },
                    ]
                  : []),
              ].map((row, idx, arr) => (
                <div key={row.step} style={{ position: 'relative' }}>
                  {/* Connector line between steps */}
                  {idx < arr.length - 1 && (
                    <div
                      style={{
                        position: 'absolute',
                        left: '28px',
                        top: '52px',
                        bottom: '-1px',
                        width: '2px',
                        background: 'color-mix(in srgb, var(--c-overlay) 6%, transparent)',
                        zIndex: 0,
                      }}
                    />
                  )}
                  <div
                    style={{
                      position: 'relative',
                      zIndex: 1,
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '16px',
                      padding: '20px 24px',
                      background: row.isResult
                        ? 'color-mix(in srgb, var(--c-money) 6%, transparent)'
                        : 'color-mix(in srgb, var(--c-overlay) 2%, transparent)',
                      border: '1px solid',
                      borderColor: row.isResult
                        ? 'color-mix(in srgb, var(--c-money) 20%, transparent)'
                        : 'color-mix(in srgb, var(--c-overlay) 6%, transparent)',
                      borderRadius:
                        idx === 0
                          ? '12px 12px 0 0'
                          : idx === arr.length - 1
                            ? '0 0 12px 12px'
                            : '0',
                      borderTop:
                        idx > 0
                          ? '1px solid color-mix(in srgb, var(--c-overlay) 4%, transparent)'
                          : undefined,
                    }}
                  >
                    {/* Step bubble — neutral; only the result row carries the accent (Aesthetic 2.0) */}
                    <div
                      style={{
                        flexShrink: 0,
                        width: '32px',
                        height: '32px',
                        borderRadius: '50%',
                        background: row.isResult
                          ? 'color-mix(in srgb, var(--c-money) 10%, transparent)'
                          : 'color-mix(in srgb, var(--c-overlay) 4%, transparent)',
                        border: row.isResult
                          ? '1px solid color-mix(in srgb, var(--c-money) 40%, transparent)'
                          : '1px solid color-mix(in srgb, var(--c-overlay) 12%, transparent)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.6rem',
                        fontWeight: 600,
                        color: row.isResult ? 'var(--c-money)' : 'var(--c-muted)',
                        letterSpacing: '0.05em',
                        fontFamily: 'var(--font-mono)',
                        marginTop: '1px',
                      }}
                    >
                      {row.step}
                    </div>

                    {/* Label + note */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: '0.875rem',
                          color: 'var(--c-ink2)',
                          lineHeight: 1.4,
                        }}
                      >
                        {row.label}
                      </div>
                      {row.note && (
                        <div
                          style={{
                            fontSize: '0.72rem',
                            color: 'var(--c-muted)',
                            marginTop: '4px',
                            fontStyle: 'italic',
                          }}
                        >
                          {row.note}
                        </div>
                      )}
                    </div>

                    {/* Value */}
                    <div
                      style={{
                        flexShrink: 0,
                        fontSize: row.isResult ? '1.4rem' : '1rem',
                        fontWeight: row.isResult ? 600 : 500,
                        color: row.isResult ? 'var(--c-money)' : 'var(--c-ink)',
                        fontFamily: 'var(--font-mono)',
                        fontVariantNumeric: 'tabular-nums',
                        letterSpacing: row.isResult ? '-0.02em' : '0',
                      }}
                    >
                      {row.value}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Bridge the denominations: the chain ends in {retYear} dollars; the headline is today's */}
            <p
              className="mt-3 text-center text-xs text-text-secondary"
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              In today&apos;s buying power, that {i.retYear} target equals{' '}
              <span className="font-mono font-semibold" style={{ color: 'var(--c-money)' }}>
                {formatLarge(requiredToday)}
              </span>{' '}
              — the headline figure above.
            </p>
          </div>

          {/* ── Parameters ──────────────────────────────────────────────────────── */}
          <FintechCard variant="info">
            <h2 className="text-lg font-semibold text-text-primary mb-6">Retirement Parameters</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {i.currentAge > 0 ? (
                <RangeSlider
                  label="Retire at age"
                  value={i.currentAge + (i.retYear - CURRENT_YEAR)}
                  onChange={(value) =>
                    setRetirementYear(CURRENT_YEAR + Math.round(value) - i.currentAge)
                  }
                  min={i.currentAge}
                  max={Math.max(i.currentAge, 80)}
                  step={1}
                  formatValue={(val) =>
                    `${Math.round(val)} (in ${CURRENT_YEAR + Math.round(val) - i.currentAge})`
                  }
                  helperText={
                    i.hasSetRetYear
                      ? 'The age you plan to stop working.'
                      : `Starts at ${DEFAULT_RETIREMENT_AGE}. Move it to the age you have in mind.`
                  }
                />
              ) : (
                <RangeSlider
                  label="Retirement Year"
                  value={i.retYear}
                  onChange={(value) => setRetirementYear(value)}
                  min={CURRENT_YEAR}
                  max={CURRENT_YEAR + 50}
                  step={1}
                  formatValue={(val) => Math.round(val).toString()}
                  helperText="The year you plan to retire. Enter your age to set this as an age instead."
                />
              )}
              <MoneyInput
                label="Your age today"
                currency={false}
                emptyAllowed
                min={18}
                max={100}
                placeholder="e.g. 40"
                helperText={
                  res.yourRetirementAge !== null
                    ? `You retire at ${res.yourRetirementAge} in ${i.retYear}.`
                    : `Sets how long your plan runs. Until you enter it, the plan assumes ${res.retDuration} years of retirement.`
                }
                value={i.currentAge}
                onChange={(value) => inputs.setKey('currentAge', Math.round(value))}
              />
              <RangeSlider
                label="Plan to age"
                value={i.planToAge}
                onChange={(value) => inputs.setKey('planToAge', Math.round(value))}
                min={80}
                max={110}
                step={1}
                typedEntry
                formatValue={(val) => `age ${Math.round(val)}`}
                typedEntryCurrency={false}
                helperText={
                  res.household.active
                    ? `Default ${HORIZON.defaultPlanToAge}. The plan runs until the younger of you, now ${res.household.youngerAge}, reaches this age: ${res.retDuration} years of retirement.`
                    : `Default ${HORIZON.defaultPlanToAge}, well past average life expectancy: about 1 in 5 couples at 65 has a partner who reaches ${HORIZON.defaultPlanToAge}. Planning as a couple? Add your partner below and the plan runs to the younger partner's age.`
                }
              />
              <MoneyInput
                label={i.hasPartner ? 'Your annual Social Security' : 'Annual Social Security'}
                helperText={`Your benefit at full retirement age (67), in today's dollars, before tax, from your Social Security Statement (ssa.gov/myaccount). The $18,000 starting figure is only a rough placeholder.${i.hasPartner ? ' Enter your own benefit only; your partner has their own below.' : ''}`}
                value={i.socialSecurity}
                onChange={(value) => inputs.setKey('socialSecurity', value)}
              />
              <RangeSlider
                label={i.hasPartner ? 'You claim Social Security at' : 'Claim Social Security at'}
                value={i.ssClaimAge}
                onChange={(value) => inputs.setKey('ssClaimAge', Math.round(value))}
                min={SS_CLAIM.earliest}
                max={SS_CLAIM.latest}
                step={1}
                formatValue={(val) => `age ${Math.round(val)}`}
                helperText={
                  res.claimAgePlaced
                    ? `Pays ${Math.round(res.ssClaimFactor.you * 100)}% of your full benefit, from ${res.ssStart.you}. Claiming at 62 pays 70%; waiting to 70 pays 124% (SSA). Until it starts, your savings cover the gap.`
                    : 'Enter your age above to place this. Until then, Social Security is counted from the year you retire.'
                }
              />
              <div className="w-full min-w-0">
                <label className="flex min-h-6 items-start gap-3 text-sm text-text-primary">
                  <input
                    type="checkbox"
                    className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--c-interactive-fill)]"
                    checked={i.ssReduced}
                    onChange={(e) => inputs.setKey('ssReduced', e.target.checked)}
                  />
                  <span>Plan for reduced Social Security</span>
                </label>
                <p className="mt-1.5 text-sm text-text-secondary">
                  The {SOCIAL_SECURITY.trusteesReportYear} Trustees Report projects that, without a
                  change in law, about {Math.round(SOCIAL_SECURITY.payableShare * 100)}% of
                  scheduled benefits can be paid from {SOCIAL_SECURITY.depletionYear}. Turn this on
                  to count only that share from then.
                </p>
              </div>
              <HouseholdFields />
              <SocialSecurityImpact />
              <RetirementTaxField />
              <MoneyInput
                label="Annual Pension"
                helperText={
                  i.pensionCola
                    ? 'The yearly amount before tax that your plan statement quotes when payments begin. It then grows with inflation.'
                    : 'The yearly amount before tax that your plan statement quotes when payments begin. It stays at that amount, with no cost-of-living raise, as most private pensions do.'
                }
                value={i.pension}
                onChange={(value) => inputs.setKey('pension', value)}
              />
              {i.pension > 0 && i.currentAge > 0 && (
                <MoneyInput
                  label="Pension starts at age"
                  currency={false}
                  emptyAllowed
                  min={40}
                  max={90}
                  placeholder={`${(res.yourRetirementAge ?? DEFAULT_RETIREMENT_AGE).toString()}`}
                  helperText={`Leave empty if it starts when you retire. Paid from ${res.pensionStartYear}.`}
                  value={i.pensionStartAge}
                  onChange={(value) => inputs.setKey('pensionStartAge', Math.round(value))}
                />
              )}
              {i.pension > 0 && (
                <label className="flex min-h-6 items-start gap-3 text-sm text-text-primary">
                  <input
                    type="checkbox"
                    className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--c-interactive-fill)]"
                    checked={i.pensionCola}
                    onChange={(e) => inputs.setKey('pensionCola', e.target.checked)}
                  />
                  <span>
                    My pension has a cost-of-living raise
                    <span className="block text-text-secondary">
                      Many public pensions do; most private ones do not. Check your plan documents.
                    </span>
                  </span>
                </label>
              )}
              <MoneyInput
                label="Other Annual Income"
                helperText={`Today's dollars, paid from the year you retire. It grows with inflation until then, then stays flat.`}
                value={i.otherIncome}
                onChange={(value) => inputs.setKey('otherIncome', value)}
              />
              <RangeSlider
                label="Annual Inflation Rate"
                value={i.inflation}
                onChange={(value) => inputs.setKey('inflation', value)}
                min={0}
                max={8}
                step={0.1}
                formatValue={(val) => formatPercent(val)}
                helperText={`Default 3%, a cautious choice above current forecasts: ${formatPercent(INFLATION.spf10YearPct)} a year over the next decade (Survey of Professional Forecasters, ${INFLATION.asOf}) and ${formatPercent(INFLATION.trusteesPct)} (Social Security Trustees, ${INFLATION.asOf}).`}
              />
            </div>

            {res.planToAgeTooLow && (
              <p className="mt-4 text-sm text-accent-warning" role="status">
                Your plan-to age is at or below your retirement age, so the plan covers only one
                year of retirement. Raise the plan-to age or retire earlier.
              </p>
            )}
            {healthGap && (
              <div className="mt-6 pt-6 border-t border-overlay/10">
                <h3 className="text-base font-semibold text-text-primary">
                  Health cover before Medicare
                </h3>
                <p className="mt-1 text-sm text-text-secondary">
                  Medicare starts at {MEDICARE.eligibilityAge}. Before then you pay for your own
                  cover. Marketplace plans at ages 62–65 averaged{' '}
                  {formatCurrency(PRE_MEDICARE_MONTHLY.low)}–
                  {formatCurrency(PRE_MEDICARE_MONTHLY.high)} a month per person in{' '}
                  {PRE_MEDICARE_MONTHLY.year}; we start from the low end. It stops at 65, when your
                  Step 2 health line (Medicare) takes over.
                </p>
                <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-6">
                  {res.preMedicare.you.gapYears > 0 && (
                    <MoneyInput
                      label={res.household.active ? 'Yours, per month' : 'Per month'}
                      helperText={`${res.preMedicare.you.gapYears} ${res.preMedicare.you.gapYears === 1 ? 'year' : 'years'} until you reach 65. Today's dollars, premium plus out-of-pocket.${res.preMedicare.you.suggested ? ' Suggested figure; type your own.' : ''}`}
                      value={res.preMedicare.you.monthly}
                      onChange={(value) => setPreMedicareHealth('you', value)}
                    />
                  )}
                  {res.household.active && res.preMedicare.partner.gapYears > 0 && (
                    <MoneyInput
                      label="Your partner's, per month"
                      helperText={`${res.preMedicare.partner.gapYears} ${res.preMedicare.partner.gapYears === 1 ? 'year' : 'years'} until your partner reaches 65.${res.preMedicare.partner.suggested ? ' Suggested figure; type your own.' : ''}`}
                      value={res.preMedicare.partner.monthly}
                      onChange={(value) => setPreMedicareHealth('partner', value)}
                    />
                  )}
                </div>
              </div>
            )}

            {/* Withdrawal Rate */}
            <div className="mt-6 pt-6 border-t border-overlay/10">
              <RangeSlider
                label="Withdrawal Rate"
                value={i.withdrawalRate > 0 ? i.withdrawalRate : res.withdrawalRate * 100}
                onChange={(value) => inputs.setKey('withdrawalRate', value)}
                min={2.5}
                max={6.0}
                step={0.1}
                formatValue={(val) => formatPercent(val, 6)}
                helperText={
                  i.withdrawalRate > 0
                    ? 'Custom withdrawal rate (overrides auto-calculation)'
                    : withdrawalRateExplanation
                }
              />
              {i.withdrawalRate > 0 && (
                <button
                  type="button"
                  onClick={() => inputs.setKey('withdrawalRate', 0)}
                  className="mt-2 inline-flex min-h-6 items-center text-sm text-accent-primary-text underline underline-offset-2"
                >
                  Use the automatic rate ({res.retDuration}-year retirement)
                </button>
              )}
              {i.withdrawalRate === 0 && (
                <p className="mt-2 text-xs text-text-secondary">
                  Set from the length of your retirement on a smooth curve: about 5% for 20 years,
                  4% for 30, 3.5% for 35 and 3.3% for 40 (Morningstar 2025; Bengen 1994), minus 0.45
                  points for each 1% of yearly fees. These rates come mostly from US market history;
                  studies of other countries find lower safe rates. Drag the slider to override.
                </p>
              )}
            </div>
          </FintechCard>
        </>
      )}

      {/* Next Step Navigation */}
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
