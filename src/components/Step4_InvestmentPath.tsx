import { useStore } from '@nanostores/react';
import { inputs, results } from '../stores/financialPlan';
import { DEFAULT_FEE_PCT } from '../stores/parameters';
import { SimulationLimits } from './results/SimulationLimits';
import { setMonthlyContribution } from '../stores/planData';
import { FundingNote } from './results/PlanComparison';
import { FintechCard } from './ui/FintechCard';
import { MoneyInput } from './ui/MoneyInput';
import { Button } from './ui/Button';
import { RangeSlider } from './ui/RangeSlider';
import { ChartDataTable } from './results/ChartDataTable';
import { formatAxis, formatCurrency, formatLarge, formatPercent } from './results/format';
import { confidenceZone, successPhrase } from './results/confidence';
import { NextMoves, PlanVerdict } from './results/PlanVerdict';
import { DebtFlag } from './safety/DebtFlag';
import {
  ComposedChart,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';

const CURRENT_YEAR = new Date().getFullYear();

interface Step4Props {
  onNext?: () => void;
}

// Projection + Monte Carlo live in the store's single canonical engine (financialPlan.ts,
// canonical §3 + §10). Step 4 reads res.mcCone — it does not recompute (errors.md rows 2, 1).
// Every figure is formatted by results/format.ts (QA-R-01).

// ── Custom Tooltip ────────────────────────────────────────────────────────────

interface TooltipPayloadEntry {
  name: string;
  value: number;
  color: string;
}
interface ConeTooltipProps {
  active?: boolean;
  label?: number;
  payload?: TooltipPayloadEntry[];
}

function TooltipRow({ label, color, value }: { label: string; color: string; value: number }) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        gap: '16px',
        marginBottom: '3px',
      }}
    >
      <span style={{ color }}>{label}</span>
      <span style={{ fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--c-ink)' }}>
        {formatCurrency(value)}
      </span>
    </div>
  );
}

function ConeTooltip({ active, label, payload }: ConeTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  const get = (name: string) => payload.find((p) => p.name === name)?.value;
  const pessimistic = get('P10');
  const median = get('Median');
  const optimistic = get('P90');
  const target = get('Target');

  return (
    <div
      style={{
        backgroundColor: 'var(--c-bg)',
        border: '1px solid var(--c-line)',
        borderRadius: '10px',
        padding: '12px 16px',
        minWidth: '220px',
        fontSize: '12px',
        boxShadow: '0 4px 24px var(--c-shadow)',
      }}
    >
      <div
        style={{
          color: 'var(--c-muted)',
          fontSize: '11px',
          marginBottom: '8px',
          letterSpacing: '0.07em',
          textTransform: 'uppercase',
        }}
      >
        Year {label} · today&apos;s dollars
      </div>
      {optimistic !== undefined && (
        <TooltipRow label="Strong market (90th pct)" color="var(--c-money)" value={optimistic} />
      )}
      {median !== undefined && (
        <TooltipRow label="Median (typical)" color="var(--c-interactive-text)" value={median} />
      )}
      {pessimistic !== undefined && (
        <TooltipRow label="Rough market (10th pct)" color="var(--c-warn)" value={pessimistic} />
      )}
      {target !== undefined && (
        <div style={{ borderTop: '1px solid var(--c-line)', marginTop: '8px', paddingTop: '8px' }}>
          <TooltipRow label="Your number" color="var(--c-danger-text)" value={target} />
        </div>
      )}
    </div>
  );
}

// ── Component ─────────────────────────────────────────────────────────────────

export function Step4_InvestmentPath({ onNext }: Step4Props) {
  const i = useStore(inputs);
  const res = useStore(results);

  // ── Probability cone (canonical §10) — real Monte Carlo percentiles ────────
  // Read straight from the single store engine; Step 4 does not simulate locally.
  // The shaded band spans the 10th–90th percentile of 1,000 simulations; the line
  // is the median (typical) path.
  // In today's dollars (proxy-fixes R7): each year's figures are divided by inflation to that year,
  // so the chart, the verdict and the tracker all speak one unit. The target line is then flat.
  const cpi = 1 + i.inflation / 100;
  const coneData = res.mcCone.map((p) => {
    const d = Math.pow(cpi, p.year - CURRENT_YEAR);
    return {
      year: p.year,
      P10: p.p10 / d,
      Median: p.p50 / d,
      P90: p.p90 / d,
      coneBase: p.p10 / d,
      coneBand: (p.p90 - p.p10) / d,
      Target: res.requiredPortfolio / (res.inflationMult || 1),
    };
  });
  const last = coneData[coneData.length - 1];

  // ── Gap/track status ──────────────────────────────────────────────────────
  const p10Final = last?.P10 ?? 0;
  const targetToday = res.requiredPortfolio / (res.inflationMult || 1);
  // One source for the zone and the plain-odds wording (confidence.ts, canonical §10.7).
  const phrase = successPhrase(res.successProbability);
  const zone = confidenceZone(res.successProbability * 100);
  const zoneMsg = res.needsFundingReview
    ? 'Check spending and contribution sources first.'
    : zone.tone === 'above'
      ? 'Above the 75–90% zone professional planners target. If staying here takes real sacrifice, that margin could fund more living today.'
      : zone.tone === 'healthy'
        ? 'Inside the 75–90% healthy zone professional planners target. That zone assumes you revisit the plan about once a year and adjust it as life changes.'
        : 'Below the 75–90% healthy zone. More contributions, lower retirement spending or a later retirement would lift it.';

  const hasData = i.currentPortfolio > 0 || i.monthlyContrib > 0;
  // Zero-target guard (errors.md row 16): without a retirement-spend target, requiredPortfolio
  // is $0, so every "on track" verdict below is vacuously true (everything clears $0). Read the
  // single `planReady` predicate from the engine (Pattern 1) — until then, prompt rather than reassure.
  const planReady = res.planReady;

  const chartFinding = !hasData
    ? 'With no savings or contributions entered yet, every path stays at $0.'
    : `By ${i.retYear}, the typical (median) path reaches about ${formatLarge(last?.Median ?? 0)} in today's dollars${
        planReady ? `, against your number of about ${formatLarge(targetToday)}` : ''
      }. A rough market at the 10th percentile reaches about ${formatLarge(p10Final)}.`;

  return (
    <div className="space-y-8">
      <FundingNote />
      {/* FAM-09: high-rate debt is flagged before any investment projection. */}
      <DebtFlag />

      {/* Answer first (proxy-fixes R7): the one verdict and the next moves, then the inputs. */}
      {planReady ? (
        <FintechCard variant="primary">
          <PlanVerdict />
          {hasData && (
            <div className="mt-6 border-t border-overlay/10 pt-5">
              <NextMoves />
            </div>
          )}
        </FintechCard>
      ) : (
        hasData && (
          <FintechCard variant="info">
            <h2 className="text-xl font-semibold text-text-primary mb-2">No target set yet</h2>
            <p className="text-base text-text-secondary">
              You&apos;ve entered your savings, but not what you&apos;ll spend in retirement. Design
              it in <span className="font-semibold text-text-primary">Step 2</span> to see whether
              you&apos;re on track.
            </p>
          </FintechCard>
        )
      )}

      {/* ── Inputs ──────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FintechCard variant="info">
          <h2 className="text-lg font-semibold text-text-primary mb-4">Current Portfolio</h2>
          <MoneyInput
            label="Current Portfolio Value"
            helperText="401(k), IRA, HSA and brokerage balances added together. Leave out checking and emergency cash, which the Safety Net step tracks."
            value={i.currentPortfolio}
            onChange={(value) => inputs.setKey('currentPortfolio', value)}
          />
        </FintechCard>

        <FintechCard variant="success">
          <h2 className="text-lg font-semibold text-text-primary mb-4">
            Saved contribution · edits save immediately
          </h2>
          <MoneyInput
            label="Monthly Investment Contribution"
            helperText={
              i.hasModifiedContrib
                ? 'Your own figure. Include 401(k) money taken from your paycheck and any employer match.'
                : `From Step 1: paycheck 401(k), match, IRA, HSA and brokerage. Type a different amount to override it.`
            }
            value={i.monthlyContrib}
            // Row 7: the store action writes the intent flag before the value.
            onChange={(value) => setMonthlyContribution(value)}
          />
          <div className="mt-4">
            <RangeSlider
              label="Annual Contribution Increase"
              value={i.contribIncrease}
              onChange={(value) => inputs.setKey('contribIncrease', value)}
              min={0}
              max={10}
              step={0.1}
              formatValue={(val) => formatPercent(val)}
              helperText="Expected annual increase in contributions"
            />
          </div>
        </FintechCard>
      </div>

      {/* ── Return Selection ─────────────────────────────────────────────────── */}
      <FintechCard variant="primary">
        <h2 className="text-lg font-semibold text-text-primary mb-4">Expected Annual Return</h2>
        <RangeSlider
          label="Annual Return Rate"
          value={i.annualReturn}
          onChange={(value) => inputs.setKey('annualReturn', value)}
          min={3}
          max={12}
          step={0.1}
          formatValue={(val) => formatPercent(val)}
          helperText={`An average year, before fees and inflation. After your ${formatPercent(i.annualFee, 2)} yearly cost, the typical (median) path grows about ${formatPercent(res.typicalCompoundReturn * 100)} a year, because ups and downs pull compound growth below the average year. Conservative 5%, Moderate 7%, Aggressive 9%; 9% is above current long-run forecasts.`}
        />
        <div className="mt-4 flex gap-4 flex-wrap">
          {[
            {
              label: 'Conservative (5%)',
              value: 5,
              activeClass: 'bg-accent-primary-strong text-white shadow-card',
            },
            {
              label: 'Moderate (7%)',
              value: 7,
              activeClass: 'bg-accent-primary-strong text-white shadow-card',
            },
            {
              label: 'Aggressive (9%)',
              value: 9,
              activeClass: 'bg-accent-primary-strong text-white shadow-card',
            },
          ].map((btn) => (
            <button
              key={btn.value}
              type="button"
              aria-pressed={i.annualReturn === btn.value}
              onClick={() => inputs.setKey('annualReturn', btn.value)}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${
                i.annualReturn === btn.value
                  ? btn.activeClass
                  : 'bg-background-paper text-text-primary hover:bg-background-subtle'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
        <div className="mt-6 pt-6 border-t border-overlay/10">
          <RangeSlider
            label="Yearly investment cost"
            value={i.annualFee}
            onChange={(value) => inputs.setKey('annualFee', Math.round(value * 100) / 100)}
            min={0}
            max={2}
            step={0.05}
            typedEntry
            formatValue={(val) => formatPercent(val, 2)}
            typedEntryCurrency={false}
            helperText={`Fund expense ratios plus any advisory fee. Default ${formatPercent(DEFAULT_FEE_PCT, 2)}, a low-cost index fund level. It comes off your return every year (${formatPercent(i.annualReturn)} becomes ${formatPercent(i.annualReturn - i.annualFee, 2)}) and lowers your safe withdrawal rate by about 0.45 points per 1%.`}
          />
        </div>
      </FintechCard>

      {/* ── Contribution Timeline ─────────────────────────────────────────────── */}
      <FintechCard variant="info">
        <h2 className="text-lg font-semibold text-text-primary mb-4">Contribution Timeline</h2>
        <RangeSlider
          label="Stop Contributions Year"
          value={i.contribStopYear > 0 ? i.contribStopYear : i.retYear}
          onChange={(value) => inputs.setKey('contribStopYear', Math.round(value))}
          min={CURRENT_YEAR}
          max={i.retYear}
          step={1}
          formatValue={(val) => {
            const year = Math.round(val);
            if (year >= i.retYear) return 'Never stop (retirement)';
            return year.toString();
          }}
          helperText="When you plan to stop making contributions (default: retirement year)"
        />
        <p className="mt-2 text-sm text-text-secondary">
          {i.contribStopYear > 0 && i.contribStopYear < i.retYear
            ? `Contributions will stop in ${i.contribStopYear}, ${i.retYear - i.contribStopYear} years before retirement.`
            : 'Contributions will continue until retirement.'}
        </p>
      </FintechCard>

      {/* ── Monte Carlo Cone Chart ────────────────────────────────────────────── */}
      <FintechCard variant="info">
        <figure aria-labelledby="step4-chart-title" aria-describedby="step4-chart-finding">
          <h2 id="step4-chart-title" className="text-lg font-semibold text-text-primary mb-1">
            Projected range, in today&apos;s dollars
          </h2>
          <p className="text-sm text-text-secondary mb-4">
            1,000 simulations of your plan. The shaded band spans the 10th–90th percentile of
            outcomes, and the line is the median (typical) path. Every figure is an estimate under
            the return assumption above.
          </p>
          {hasData && (
            <div
              role="status"
              aria-live="polite"
              style={{
                display: 'flex',
                alignItems: 'baseline',
                flexWrap: 'wrap',
                gap: '14px',
                marginBottom: '18px',
                padding: '16px 20px',
                borderRadius: '10px',
                background: 'color-mix(in srgb, var(--c-interactive) 8%, transparent)',
                border: '1px solid color-mix(in srgb, var(--c-interactive) 20%, transparent)',
              }}
            >
              <span
                style={{
                  fontSize: '2.25rem',
                  fontWeight: 700,
                  fontFamily: 'var(--font-mono)',
                  lineHeight: 1,
                  color: res.needsFundingReview ? 'var(--c-ink)' : zone.color,
                }}
              >
                {res.needsFundingReview && <span className="block text-sm">Provisional</span>}
                {phrase.pct}
              </span>
              <span className="text-sm text-text-secondary" style={{ flex: '1 1 240px' }}>
                of 1,000 simulations fund your full {res.retDuration}-year retirement ({phrase.odds}
                ). {zoneMsg}
                {planReady && (
                  <span style={{ display: 'block', marginTop: '6px' }}>
                    {res.p10DepletionYear === null
                      ? `Even a rough market at the 10th percentile keeps it funded through all ${res.retDuration} years.`
                      : `A rough market at the 10th percentile runs short around ${res.p10DepletionYear}. About 90 in 100 outcomes stay funded through ${res.p10DepletionYear - 1}.`}
                  </span>
                )}
              </span>
            </div>
          )}
          {planReady && (
            <SimulationLimits
              provisional={res.needsFundingReview}
              earlyLossShare={res.earlyLossShare}
              earlyLossSuccess={res.earlyLossSuccess}
              earlyGainSuccess={res.earlyGainSuccess}
            />
          )}

          <p id="step4-chart-finding" className="text-sm text-text-primary mb-4">
            {chartFinding}
          </p>

          {/* Scenario legend */}
          <div
            style={{
              display: 'flex',
              gap: '20px',
              flexWrap: 'wrap',
              marginBottom: '20px',
              padding: '12px 16px',
              borderRadius: '8px',
              background: 'color-mix(in srgb, var(--c-overlay) 2%, transparent)',
              border: '1px solid color-mix(in srgb, var(--c-overlay) 6%, transparent)',
            }}
          >
            {[
              { label: 'Strong market (90th percentile)', color: 'var(--c-money)', dashed: true },
              { label: 'Median (typical)', color: 'var(--c-interactive)', dashed: false },
              { label: 'Rough market (10th percentile)', color: 'var(--c-warn)', dashed: true },
              { label: 'Your number', color: 'var(--c-danger)', dashed: true },
            ].map((item) => (
              <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <svg width="20" height="3" aria-hidden="true" style={{ flexShrink: 0 }}>
                  <line
                    x1="0"
                    y1="1.5"
                    x2="20"
                    y2="1.5"
                    stroke={item.color}
                    strokeWidth="3"
                    strokeDasharray={item.dashed ? '4 3' : undefined}
                  />
                </svg>
                <span style={{ fontSize: '0.75rem', color: 'var(--c-muted)' }}>{item.label}</span>
              </div>
            ))}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div
                aria-hidden="true"
                style={{
                  width: '20px',
                  height: '12px',
                  borderRadius: '3px',
                  background: 'color-mix(in srgb, var(--c-interactive) 12%, transparent)',
                  border: '1px solid var(--c-interactive)',
                  flexShrink: 0,
                }}
              />
              <span style={{ fontSize: '0.75rem', color: 'var(--c-muted)' }}>
                Likely range (10th–90th pct)
              </span>
            </div>
          </div>

          <div style={{ height: '400px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={coneData} margin={{ top: 10, right: 24, left: 10, bottom: 10 }}>
                <defs>
                  {/* Cone fill — layered approach using stacked areas */}
                  <linearGradient id="coneGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--c-interactive)" stopOpacity={0.18} />
                    <stop offset="100%" stopColor="var(--c-interactive)" stopOpacity={0.04} />
                  </linearGradient>
                </defs>

                <CartesianGrid strokeDasharray="3 3" stroke="var(--c-line)" vertical={false} />

                <XAxis
                  dataKey="year"
                  tick={{ fill: 'var(--c-muted)', fontSize: 11 }}
                  tickLine={false}
                  axisLine={{ stroke: 'var(--c-line)' }}
                />
                <YAxis
                  tickFormatter={formatAxis}
                  tick={{ fill: 'var(--c-muted)', fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  width={72}
                />

                <Tooltip content={<ConeTooltip />} />

                {/* ── Cone band: stacked area from pessimistic → optimistic ── */}
                <Area
                  type="monotone"
                  dataKey="coneBase"
                  stroke="none"
                  fill="transparent"
                  dot={false}
                  legendType="none"
                  name="__coneBase"
                  stackId="cone"
                />
                <Area
                  type="monotone"
                  dataKey="coneBand"
                  stroke="none"
                  fill="url(#coneGradient)"
                  dot={false}
                  legendType="none"
                  name="__coneBand"
                  stackId="cone"
                />

                {/* ── Three scenario lines ── */}
                <Line
                  type="monotone"
                  dataKey="P90"
                  stroke="var(--c-money)"
                  strokeWidth={1.5}
                  strokeDasharray="5 3"
                  dot={false}
                  name="P90"
                />
                <Line
                  type="monotone"
                  dataKey="Median"
                  stroke="var(--c-interactive)"
                  strokeWidth={3}
                  dot={false}
                  name="Median"
                />
                <Line
                  type="monotone"
                  dataKey="P10"
                  stroke="var(--c-warn)"
                  strokeWidth={1.5}
                  strokeDasharray="5 3"
                  dot={false}
                  name="P10"
                />

                {/* ── Target line ── */}
                <Line
                  type="monotone"
                  dataKey="Target"
                  stroke="var(--c-danger)"
                  strokeWidth={2}
                  strokeDasharray="10 5"
                  dot={false}
                  name="Target"
                />

                {/* ── Retirement year reference line ── */}
                {i.retYear > CURRENT_YEAR && (
                  <ReferenceLine
                    x={i.retYear}
                    stroke="var(--c-warn)"
                    strokeWidth={2}
                    strokeDasharray="6 4"
                    label={{
                      value: 'Retirement',
                      position: 'insideTopRight',
                      fill: 'var(--c-warn)',
                      fontSize: 11,
                      fontWeight: 600,
                    }}
                  />
                )}
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          <ChartDataTable
            caption="Projected portfolio by year, today's dollars, rounded"
            columns={['Year', 'Rough market (10th pct)', 'Median', 'Strong market (90th pct)']}
            rows={coneData.map((d) => [
              String(d.year),
              formatLarge(d.P10),
              formatLarge(d.Median),
              formatLarge(d.P90),
            ])}
          />
        </figure>

        {/* Outcome summary below chart */}
        {hasData && (
          <div
            style={{
              display: 'flex',
              gap: '0',
              marginTop: '20px',
              borderRadius: '10px',
              border: '1px solid color-mix(in srgb, var(--c-overlay) 7%, transparent)',
              overflow: 'hidden',
            }}
          >
            {[
              {
                label: '10th percentile',
                value: last?.P10 ?? 0,
                rate: 'a rough market at the 10th percentile',
              },
              { label: 'Median (typical)', value: last?.Median ?? 0, rate: 'the typical outcome' },
              {
                label: '90th percentile',
                value: last?.P90 ?? 0,
                rate: 'a strong market at the 90th percentile',
              },
            ].map((item, idx) => {
              const onTrack = item.value >= targetToday;
              return (
                <div
                  key={item.label}
                  style={{
                    flex: 1,
                    minWidth: 0,
                    padding: '14px 12px',
                    textAlign: 'center',
                    borderRight:
                      idx < 2
                        ? '1px solid color-mix(in srgb, var(--c-overlay) 7%, transparent)'
                        : 'none',
                    background: 'color-mix(in srgb, var(--c-overlay) 2%, transparent)',
                  }}
                >
                  <div
                    style={{
                      fontSize: '0.65rem',
                      color: 'var(--c-muted)',
                      letterSpacing: '0.06em',
                      textTransform: 'uppercase',
                      marginBottom: '5px',
                    }}
                  >
                    {item.label}
                  </div>
                  <div
                    style={{
                      fontSize: '1rem',
                      fontWeight: 700,
                      fontFamily: 'var(--font-mono)',
                      color: !planReady
                        ? 'var(--c-ink2)'
                        : onTrack
                          ? 'var(--c-money)'
                          : 'var(--c-warn)',
                      fontVariantNumeric: 'tabular-nums',
                      marginBottom: '3px',
                    }}
                  >
                    {formatLarge(item.value)}
                  </div>
                  <div style={{ fontSize: '0.65rem', color: 'var(--c-muted)' }}>{item.rate}</div>
                  {planReady && (
                    <div
                      style={{
                        marginTop: '4px',
                        fontSize: '0.65rem',
                        fontWeight: 600,
                        color: onTrack ? 'var(--c-money)' : 'var(--c-warn)',
                      }}
                    >
                      {onTrack ? '✓ clears your number' : 'short of target'}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </FintechCard>

      {/* Next Step */}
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
