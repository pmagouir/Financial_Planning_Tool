import { useStore } from '@nanostores/react';
import { Lock, ShieldCheck, TrendingUp } from 'lucide-react';
import { inputs, results } from '../../stores/financialPlan';
import { setMonthlyContribution } from '../../stores/planData';
import { CountUp } from '../ui/CountUp';
import { RangeSlider } from '../ui/RangeSlider';
import { LifetimeTimeline } from './LifetimeTimeline';
import { formatCurrency, formatLarge, formatPercent } from './format';
import { SimulationLimits } from './SimulationLimits';
import { confidenceZone, downsideStatement, successPhrase } from './confidence';

// The flagship "result moment": one calm, confident screen that answers the three questions a
// first-timer actually has — how much do I need, will I make it, and what happens if markets are
// rough. Everything reads from the single store engine (Pattern 1); nothing is recomputed here.
// Rendered only when the plan is ready (the Summary already guards on res.planReady).

const CURRENT_YEAR = new Date().getFullYear();

const heroFigure = (color: string) => ({
  fontFamily: 'var(--font-mono)',
  fontVariantNumeric: 'tabular-nums' as const,
  fontSize: 'clamp(2.25rem, 6vw, 3.25rem)',
  fontWeight: 600,
  letterSpacing: '-0.03em',
  lineHeight: 1.02,
  color,
});
const heroNote = {
  fontSize: '0.8rem',
  color: 'var(--c-muted)',
  marginTop: '6px',
  fontVariantNumeric: 'tabular-nums' as const,
};

export function ResultMoment() {
  const i = useStore(inputs);
  const res = useStore(results);

  // Today's-dollars headline figures (canonical §2): divide nominal by the inflation multiplier
  // so the number is stable and relatable, with the nominal future figure shown beside it.
  const inflMult = res.inflationMult || 1;
  const requiredToday = res.requiredPortfolio / inflMult;
  const p75Today = res.p75AtRetirement / inflMult;
  // The projection is the simulation median (the same headline the rest of the app uses), so it
  // agrees with the odds and the timeline below.
  const medianToday = res.medianPortfolio / inflMult;
  const gapToday = res.medianGap / inflMult;
  const onTrack = res.medianGap >= 0;

  // One source for the zone and the plain-odds wording (canonical §10.7, ENG-V-05): above 95%
  // reads "more than 95 in 100", never "10 in 10".
  const zone = confidenceZone(res.successProbability * 100);
  const phrase = successPhrase(res.successProbability);
  const oddsSentence = phrase.odds.charAt(0).toUpperCase() + phrase.odds.slice(1);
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

      {/* Need vs projection, side by side: what you need (the target) next to where your current
          path typically lands (the simulation median), so the target is never read as a forecast. */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '20px 32px',
        }}
      >
        <div>
          <div style={{ fontSize: '0.85rem', color: 'var(--c-ink2)', fontWeight: 600 }}>
            Your number
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--c-muted)', marginBottom: '6px' }}>
            What you need saved by {i.retYear}
          </div>
          <div style={heroFigure('var(--c-ink)')}>
            <CountUp value={requiredToday} format={formatLarge} />
          </div>
          <div style={heroNote}>
            in today&apos;s dollars · about{' '}
            <span style={{ fontFamily: 'var(--font-mono)' }}>
              {formatLarge(res.requiredPortfolio)}
            </span>{' '}
            in {i.retYear} dollars
          </div>
        </div>
        <div>
          <div style={{ fontSize: '0.85rem', color: 'var(--c-ink2)', fontWeight: 600 }}>
            Your projection
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--c-muted)', marginBottom: '6px' }}>
            Where your current path typically lands
          </div>
          {hasData ? (
            <>
              <div style={heroFigure(onTrack ? 'var(--c-money-text)' : 'var(--c-danger-text)')}>
                <CountUp value={medianToday} format={formatLarge} />
              </div>
              <div style={heroNote}>
                in today&apos;s dollars · the middle of 1,000 simulated futures
              </div>
            </>
          ) : (
            <div style={heroFigure('var(--c-muted)')}>—</div>
          )}
        </div>
      </div>
      {hasData && (
        <p style={{ marginTop: '14px', fontSize: '0.9rem', color: 'var(--c-ink2)', lineHeight: 1.5 }}>
          {onTrack ? (
            <>
              Your projection is about{' '}
              <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--c-money-text)' }}>
                {formatLarge(gapToday)}
              </span>{' '}
              above your number.
            </>
          ) : (
            <>
              Your projection is about{' '}
              <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--c-danger-text)' }}>
                {formatLarge(-gapToday)}
              </span>{' '}
              short of your number.
            </>
          )}
        </p>
      )}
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

      {/* Confidence */}
      {hasData ? (
        <div style={{ marginTop: '28px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <span
              style={{
                background: `${zone.color}1f`,
                color: zone.textColor,
                fontSize: '0.72rem',
                fontWeight: 600,
                padding: '4px 11px',
                borderRadius: '8px',
                letterSpacing: '0.02em',
              }}
            >
              {zone.label}
            </span>
            <span style={{ fontSize: 'clamp(1.05rem, 2.4vw, 1.35rem)', color: 'var(--c-ink)' }}>
              <span style={{ fontWeight: 700, color: zone.color }}>{oddsSentence}</span> simulated
              futures stay funded.
            </span>
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--c-muted)', marginTop: '6px' }}>
            {phrase.pct} of 1,000 market simulations fund all {res.retDuration} years.{' '}
            {zone.message}
          </div>
          <SimulationLimits
            earlyLossShare={res.earlyLossShare}
            earlyLossSuccess={res.earlyLossSuccess}
            earlyGainSuccess={res.earlyGainSuccess}
          />

          <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div
              style={{
                display: 'flex',
                gap: '10px',
                alignItems: 'flex-start',
                fontSize: '0.9rem',
                color: 'var(--c-ink2)',
                lineHeight: 1.5,
              }}
            >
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
                style={{
                  display: 'flex',
                  gap: '10px',
                  alignItems: 'flex-start',
                  fontSize: '0.9rem',
                  color: 'var(--c-ink2)',
                  lineHeight: 1.5,
                }}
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
                  in today&apos;s dollars. That would leave room to spend a little more or retire a
                  little sooner.
                </span>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div
          style={{
            marginTop: '24px',
            padding: '14px 16px',
            borderRadius: '10px',
            background: 'color-mix(in srgb, var(--c-interactive) 6%, transparent)',
            border: '1px solid color-mix(in srgb, var(--c-interactive) 18%, transparent)',
            fontSize: '0.9rem',
            color: 'var(--c-ink2)',
          }}
        >
          Add your current portfolio and monthly investing below to see your odds and your lifetime
          timeline.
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
          <span style={{ fontWeight: 600, color: 'var(--c-ink2)' }}>Try it</span> — drag a lever and
          watch your number and timeline move.
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '20px',
          }}
        >
          <RangeSlider
            label="Retirement year"
            value={i.retYear}
            onChange={(v) => inputs.setKey('retYear', Math.round(v))}
            min={CURRENT_YEAR}
            max={CURRENT_YEAR + 50}
            step={1}
            formatValue={(v) => Math.round(v).toString()}
          />
          <RangeSlider
            label="Monthly investing"
            value={i.monthlyContrib}
            // The store action writes the intent flag before the value (errors.md row 7).
            onChange={(v) => setMonthlyContribution(Math.round(v))}
            min={0}
            // Never clamp a larger saved amount on first touch (QA-R-21).
            max={Math.max(10000, Math.ceil(i.monthlyContrib / 100) * 100)}
            step={100}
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

      {/* How we calculate this — transparency disclosure */}
      <details style={{ marginTop: '22px' }}>
        <summary
          className="inline-flex min-h-6 items-center"
          style={{ cursor: 'pointer', fontSize: '0.82rem', color: 'var(--c-interactive-text)' }}
        >
          How we calculate this
        </summary>
        <p
          style={{
            marginTop: '10px',
            fontSize: '0.8rem',
            color: 'var(--c-muted)',
            lineHeight: 1.65,
          }}
        >
          Your number is your Step 2 retirement spending, grown for {formatPercent(i.inflation)}{' '}
          inflation to {i.retYear}, minus your guaranteed income (Social Security, pension and other
          income at their {i.retYear} value), divided by a {formatPercent(res.withdrawalRate * 100)}{' '}
          safe withdrawal rate set by the length of your retirement (Bengen, 1994; Morningstar,
          2025). The odds and the band come from 1,000 simulations that vary market returns year by
          year, including the order they arrive in (sequence-of-returns risk). These are estimates,
          so revisit them each year.
        </p>
      </details>
    </section>
  );
}
