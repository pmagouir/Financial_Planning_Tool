import { useStore } from '@nanostores/react';
import { Lock, ShieldCheck, TrendingUp } from 'lucide-react';
import { inputs, results } from '../../stores/financialPlan';
import { setMonthlyContribution, setRetirementYear } from '../../stores/planData';
import { RangeSlider } from '../ui/RangeSlider';
import { LifetimeTimeline } from './LifetimeTimeline';
import { formatCurrency, formatLarge, formatPercent } from './format';
import { SimulationLimits } from './SimulationLimits';
import { downsideStatement, successPhrase } from './confidence';
import { NextMoves, PlanVerdict } from './PlanVerdict';

// The flagship "result moment": one calm, confident screen that answers the three questions a
// first-timer actually has — how much do I need, will I make it, and what happens if markets are
// rough. Everything reads from the single store engine (Pattern 1); nothing is recomputed here.
// Rendered only when the plan is ready (the Summary already guards on res.planReady).

const CURRENT_YEAR = new Date().getFullYear();

const detailText = { fontSize: '0.85rem', color: 'var(--c-ink2)', lineHeight: 1.6 };

export function ResultMoment() {
  const i = useStore(inputs);
  const res = useStore(results);

  // Today's-dollars headline figures (canonical §2): divide nominal by the inflation multiplier
  // so the number is stable and relatable, with the nominal future figure shown beside it.
  const inflMult = res.inflationMult || 1;
  const p75Today = res.p75AtRetirement / inflMult;

  // One source for the zone and the plain-odds wording (canonical §10.7, ENG-V-05): above 99%
  // reads "more than 99 in 100", never "10 in 10".
  const phrase = successPhrase(res.successProbability);
  const lastYear = i.retYear + res.retDuration;
  const downside = downsideStatement(res.p10DepletionYear, res.retDuration, lastYear);

  // Confidence/timeline are only meaningful once there's a savings trajectory to simulate.
  const hasData = i.currentPortfolio > 0 || i.monthlyContrib > 0;

  return (
    <section
      aria-label="Your plan at a glance"
      style={{
        borderRadius: '20px',
        border: '1px solid color-mix(in srgb, var(--c-overlay) 8%, transparent)',
        background: 'color-mix(in srgb, var(--c-overlay) 2%, transparent)',
        padding: 'clamp(22px, 5vw, 40px)',
      }}
    >
      {/* Top row: eyebrow + privacy badge */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px',
          marginBottom: '24px',
          flexWrap: 'wrap',
        }}
      >
        <span
          style={{
            fontSize: '0.7rem',
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            color: 'var(--c-muted)',
            fontWeight: 600,
          }}
        >
          Your plan
        </span>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '0.72rem',
            color: 'var(--c-muted)',
            border: '1px solid color-mix(in srgb, var(--c-overlay) 10%, transparent)',
            borderRadius: '999px',
            padding: '4px 10px',
          }}
        >
          <Lock size={13} aria-hidden="true" /> Private · on-device
        </span>
      </div>

      <PlanVerdict />
      {res.incomeCoversOnlyEarlyYears && (
        <p
          style={{
            marginTop: '12px',
            padding: '10px 14px',
            borderRadius: '10px',
            fontSize: '0.85rem',
            lineHeight: 1.5,
            color: 'var(--c-warn-text)',
            background: 'color-mix(in srgb, var(--c-warn) 8%, transparent)',
            border: '1px solid color-mix(in srgb, var(--c-warn) 30%, transparent)',
          }}
        >
          <span aria-hidden="true">⚠ </span>
          Your guaranteed income covers the first years of retirement only. Pension and other income
          stay flat after you retire and lose buying power, so savings must fill a growing gap.
        </p>
      )}

      {hasData && (
        <div style={{ marginTop: '24px' }}>
          <NextMoves />
        </div>
      )}

      {/* Signature timeline */}
      <div
        style={{
          marginTop: '28px',
          borderTop: '1px solid color-mix(in srgb, var(--c-overlay) 8%, transparent)',
          paddingTop: '20px',
        }}
      >
        <LifetimeTimeline
          cone={res.mcNetWorthCone}
          requiredPortfolio={res.requiredPortfolio}
          inflation={i.inflation}
          retYear={i.retYear}
          currentYear={CURRENT_YEAR}
          provisional={res.needsFundingReview}
          successProbability={hasData ? res.successProbability : undefined}
        />
      </div>

      {/* Live what-if */}
      <div
        style={{
          marginTop: '24px',
          borderTop: '1px solid color-mix(in srgb, var(--c-overlay) 8%, transparent)',
          paddingTop: '20px',
        }}
      >
        <div style={{ fontSize: '0.78rem', color: 'var(--c-muted)', marginBottom: '16px' }}>
          <span style={{ fontWeight: 600, color: 'var(--c-ink2)' }}>Edit saved plan</span> — these
          sliders save immediately. For a temporary comparison use the preview above.
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '20px',
          }}
        >
          {i.currentAge > 0 ? (
            <RangeSlider
              label="Retire at age"
              value={i.currentAge + (i.retYear - CURRENT_YEAR)}
              onChange={(v) => setRetirementYear(CURRENT_YEAR + Math.round(v) - i.currentAge)}
              min={i.currentAge}
              max={Math.max(i.currentAge, 80)}
              step={1}
              formatValue={(v) => Math.round(v).toString()}
            />
          ) : (
            <RangeSlider
              label="Retirement year"
              value={i.retYear}
              onChange={(v) => setRetirementYear(v)}
              min={CURRENT_YEAR}
              max={CURRENT_YEAR + 50}
              step={1}
              formatValue={(v) => Math.round(v).toString()}
            />
          )}
          <RangeSlider
            label="Monthly investing"
            value={i.monthlyContrib}
            // The store action writes the intent flag before the value (errors.md row 7).
            onChange={(v) => setMonthlyContribution(Math.round(v))}
            min={0}
            // Never clamp a larger saved amount on first touch (QA-R-21).
            max={Math.max(20000, Math.ceil(i.monthlyContrib / 100) * 100)}
            step={50}
            formatValue={(v) => formatCurrency(v)}
          />
          <RangeSlider
            label="Annual return"
            value={i.annualReturn}
            onChange={(v) => inputs.setKey('annualReturn', v)}
            min={3}
            max={12}
            step={0.1}
            formatValue={(v) => formatPercent(v)}
          />
        </div>
      </div>

      {/* Detail, one tap away: the odds in depth and how the number is built. */}
      {hasData && (
        <details style={{ marginTop: '22px' }}>
          <summary
            className="inline-flex min-h-6 items-center"
            style={{ cursor: 'pointer', fontSize: '0.85rem', color: 'var(--c-interactive-text)' }}
          >
            More about these odds
          </summary>
          <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <p style={detailText}>
              {res.needsFundingReview && <strong>Provisional · </strong>}
              {phrase.pct} of 1,000 market simulations fund all {res.retDuration} years.
            </p>
            <div style={{ ...detailText, display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
              <ShieldCheck
                size={18}
                aria-hidden="true"
                style={{
                  color: res.p10DepletionYear === null ? 'var(--c-money)' : 'var(--c-warn)',
                  flexShrink: 0,
                  marginTop: '1px',
                }}
              />
              <span>{downside}</span>
            </div>
            {p75Today > 0 && (
              <div
                style={{ ...detailText, display: 'flex', gap: '10px', alignItems: 'flex-start' }}
              >
                <TrendingUp
                  size={18}
                  aria-hidden="true"
                  style={{ color: 'var(--c-interactive)', flexShrink: 0, marginTop: '1px' }}
                />
                <span>
                  1 in 4 futures reach retirement above about{' '}
                  <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--c-ink)' }}>
                    {formatLarge(p75Today)}
                  </span>{' '}
                  in today&apos;s dollars.
                </span>
              </div>
            )}
            <SimulationLimits
              provisional={res.needsFundingReview}
              earlyLossShare={res.earlyLossShare}
              earlyLossSuccess={res.earlyLossSuccess}
              earlyGainSuccess={res.earlyGainSuccess}
            />
          </div>
        </details>
      )}
      <details style={{ marginTop: '10px' }}>
        <summary
          className="inline-flex min-h-6 items-center"
          style={{ cursor: 'pointer', fontSize: '0.85rem', color: 'var(--c-interactive-text)' }}
        >
          How we calculate this
        </summary>
        <p style={{ ...detailText, marginTop: '10px' }}>
          Your number is your Step 2 retirement spending, grown for {formatPercent(i.inflation)}{' '}
          inflation to {i.retYear}, minus your guaranteed income once it has all started, divided by
          a {formatPercent(res.withdrawalRate * 100, 6)} safe withdrawal rate set by the length of
          your retirement (Bengen, 1994; Morningstar, 2025). If Social Security, a pension or
          Medicare starts after you retire, the savings that cover those years are added on top. The
          odds come from 1,000 simulations that vary market returns year by year, including the
          order they arrive in (sequence-of-returns risk). These are estimates, so revisit them each
          year.
        </p>
      </details>
    </section>
  );
}
