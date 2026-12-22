import { useEffect, useMemo, useState } from 'react';
import { useStore } from '@nanostores/react';
import { inputs, results } from '../stores/financialPlan';
import { FundingNote } from './results/PlanComparison';
import { FintechCard } from './ui/FintechCard';
import { ContributionTimeline } from './results/ContributionPhases';
import { SavingsRateNote, rateText } from './results/SavingsRate';
import { MetricCard } from './ui/MetricCard';
import { Button } from './ui/Button';
import { CountUp } from './ui/CountUp';
import { Reveal } from './ui/Reveal';
import { ResultMoment } from './results/ResultMoment';
import { ChartDataTable } from './results/ChartDataTable';
import {
  formatAxis,
  formatCurrency,
  formatLarge,
  formatMonthly,
  formatPercent,
} from './results/format';
import { successPhrase } from './results/confidence';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ComposedChart,
  Area,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';

// Every figure on this screen is formatted by results/format.ts (QA-R-01): no raw float, NaN or
// Infinity can reach the page.

// ─── Custom Tooltip for Net Worth Chart ────────────────────────────────────────

interface TooltipPayloadEntry {
  value: number;
  name: string;
  payload: {
    year: number;
    p10: number;
    p50: number;
    p90: number;
  };
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadEntry[];
  label?: string | number;
  requiredPortfolio: number;
}

function NetWorthTooltip({ active, payload, label, requiredPortfolio }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  const row = payload[0].payload;
  const median = row.p50;
  const diff = median - requiredPortfolio;
  const isAbove = diff >= 0;

  return (
    <div
      style={{
        backgroundColor: 'var(--c-bg)',
        border: '1px solid var(--c-line)',
        borderRadius: '10px',
        padding: '12px 16px',
        minWidth: '230px',
        boxShadow: '0 4px 24px var(--c-shadow)',
      }}
    >
      <div
        style={{
          color: 'var(--c-muted)',
          fontSize: '11px',
          marginBottom: '6px',
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
        }}
      >
        Year {label} · future dollars
      </div>
      <div style={{ color: 'var(--c-ink)', fontSize: '18px', fontWeight: 700 }}>
        {formatCurrency(median)}
      </div>
      <div style={{ fontSize: '11px', color: 'var(--c-muted)', marginBottom: '8px' }}>
        median (typical)
      </div>
      <div
        style={{ display: 'flex', justifyContent: 'space-between', gap: '16px', fontSize: '12px' }}
      >
        <span style={{ color: 'var(--c-muted)' }}>10th–90th pct</span>
        <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--c-ink2)' }}>
          {formatCurrency(row.p10)} – {formatCurrency(row.p90)}
        </span>
      </div>
      <div style={{ borderTop: '1px solid var(--c-line)', paddingTop: '8px', marginTop: '8px' }}>
        <span style={{ fontSize: '11px', color: 'var(--c-muted)' }}>median vs your number: </span>
        <span
          style={{
            fontSize: '12px',
            fontWeight: 700,
            color: isAbove ? 'var(--c-money)' : 'var(--c-danger-text)',
          }}
        >
          {isAbove ? '+' : ''}
          {formatCurrency(diff)}
        </span>
      </div>
    </div>
  );
}

// ─── Component ─────────────────────────────────────────────────────────────────

interface Step5Props {
  onEditPlan?: () => void;
}

export function Step5_Summary({ onEditPlan }: Step5Props) {
  const i = useStore(inputs);
  const res = useStore(results);
  const reduce = useReducedMotion();
  // Instant first paint, tween on updates only (matches LifetimeTimeline; errors.md row 10).
  const [tween, setTween] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setTween(true), 80);
    return () => clearTimeout(id);
  }, []);

  const handlePrint = () => window.print();

  // Single engine (Pattern 1): the retirement monthly spend and the per-category breakdown come
  // from the store, so Step 2 / Step 3 / Step 5 can never disagree (errors.md rows 22/32).
  const retMonthlySpend = res.retirementMonthlySpend;
  const monthlyNeedFuture = retMonthlySpend * res.inflationMult;

  // ── Progress toward target ── (uses the MEDIAN projection — the headline number, matching
  // the net-worth chart and success rate; not the deterministic mean. errors.md row 13.)
  // A $0 number is fully reached (QA-R-13).
  const progressPct =
    res.requiredPortfolio > 0
      ? Math.min(100, (res.medianPortfolio / res.requiredPortfolio) * 100)
      : 100;
  const gapIsPositive = res.medianGap >= 0;
  const phrase = successPhrase(res.successProbability);

  // Today's-dollars view (errors.md row 15): the engine works in nominal future dollars, but the
  // headline figures are ALSO shown in today's purchasing power (÷ inflationMult) so "your number"
  // doesn't shrink just because you retire sooner (less inflation baked in). Both are displayed.
  const inflMult = res.inflationMult || 1;
  const requiredToday = res.requiredPortfolio / inflMult;
  const medianToday = res.medianPortfolio / inflMult;
  const medianGapToday = res.medianGap / inflMult;
  const p75Today = res.p75AtRetirement / inflMult;

  // ── Chart data: Monte Carlo net-worth band across the full lifecycle (canonical §10) ──
  // We plot the MEDIAN path + the DOWNSIDE line (10th percentile). The explosive upside is
  // reported in the tooltip and the table, not drawn as a giant area. The engine exposes no
  // per-year inflation factor, so this chart stays in future dollars and says so in its title.
  const netWorthBand = useMemo(
    () => res.mcNetWorthCone.map((p) => ({ year: p.year, p10: p.p10, p50: p.p50, p90: p.p90 })),
    [res.mcNetWorthCone]
  );

  // Scale to the median + target + downside (the decision-relevant range); the upside runs above.
  const peakMedian = netWorthBand.reduce((m, p) => Math.max(m, p.p50), 0);
  const nwYMax = Math.max(res.requiredPortfolio, peakMedian, 1) * 1.5;
  const lastBand = netWorthBand[netWorthBand.length - 1];

  const retirementYear = i.retYear;

  // ── Spending comparison: the engine's per-category breakdown (row 22) ──
  const spendingComparison = res.categoryBreakdown
    .map((c) => ({ category: c.label, current: c.todayMonthly, retirement: c.retirementMonthly }))
    .filter((d) => d.current > 0 || d.retirement > 0);

  // ── Key assumptions grid data ──
  const currentYear = new Date().getFullYear();
  const yearsAway = res.yearsToRet;

  // Zero-target guard (errors.md row 16): with no retirement spend entered, requiredPortfolio is
  // $0 and every headline below collapses to a falsely reassuring "$0 / 100% / Surplus / 100%
  // success." `planReady` comes from the engine (single source, Pattern 1). requiredPortfolio can
  // legitimately be $0 when guaranteed income covers year-one spending; ENG-V-01 then decides
  // whether that is a funded state or one that erodes (res.incomeCoversOnlyEarlyYears).
  const planReady = res.planReady;
  if (!planReady) {
    return (
      <div className="space-y-8">
        <div className="text-center space-y-2">
          <h2 className="text-4xl font-bold text-text-primary">Your plan</h2>
        </div>
        <FintechCard variant="info">
          <div className="mx-auto max-w-xl px-6 py-12 text-center space-y-4" role="status">
            <h3 className="text-2xl font-semibold text-text-primary">
              Your summary isn&apos;t ready yet
            </h3>
            <p className="text-base text-text-secondary">
              Add your current spending in{' '}
              <span className="font-semibold text-text-primary">Step 1</span> and design your
              retirement lifestyle in{' '}
              <span className="font-semibold text-text-primary">Step 2</span>. Once you&apos;ve set
              what you&apos;ll spend in retirement, your required portfolio, projection, success
              probability, and progress all appear here.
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
      </div>
    );
  }

  const netWorthFinding = `The typical (median) path reaches about ${formatLarge(res.medianPortfolio)} at retirement in ${retirementYear} and about ${formatLarge(lastBand?.p50 ?? 0)} by ${lastBand?.year ?? retirementYear}, in future dollars. ${
    res.p10DepletionYear === null
      ? `Even a rough market at the 10th percentile stays funded through all ${res.retDuration} retirement years.`
      : `A rough market at the 10th percentile runs short around ${res.p10DepletionYear}.`
  }`;
  const spendingFinding =
    res.currentMonthlySpend > 0
      ? `You plan to spend about ${formatMonthly(retMonthlySpend)} in retirement, against ${formatMonthly(res.currentMonthlySpend)} today, in today's dollars.`
      : `You plan to spend about ${formatMonthly(retMonthlySpend)} in retirement, in today's dollars. Add your current spending in Step 1 to compare.`;

  return (
    <div className="space-y-8 print-container">
      {/* ── Print Button ── */}
      <div className="print:hidden flex justify-end">
        <Button variant="ghost" onClick={handlePrint} className="print:hidden">
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"
            />
          </svg>
          Print Report
        </Button>
      </div>

      <FundingNote />
      {/* ── Header (h2: the app shell owns the view's one h1) ── */}
      <div className="text-center space-y-2">
        <h2 className="text-4xl font-bold text-text-primary">Your plan</h2>
        <p className="text-base text-text-secondary">
          Your complete retirement planning overview, as of {currentYear}
        </p>
      </div>

      {/* ── Flagship result moment — the headline number, your odds, the lifetime timeline ── */}
      <ResultMoment />

      {/* ── The details ── */}
      <h2 className="text-sm font-semibold text-text-secondary uppercase tracking-widest pt-2">
        The details
      </h2>

      {/* ── 4 Key Metric Cards ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Required Portfolio */}
        <MetricCard variant="info">
          <h3 className="uppercase text-xs tracking-widest text-text-secondary mb-2">
            Required Portfolio
          </h3>
          <div className="text-3xl font-light tracking-tighter text-text-primary leading-none">
            <CountUp value={requiredToday} format={formatLarge} />
          </div>
          <div className="text-xs text-text-secondary mt-2">
            {res.requiredPortfolio === 0 ? (
              res.incomeCoversOnlyEarlyYears ? (
                <span style={{ color: 'var(--c-warn)' }}>
                  <span aria-hidden="true">⚠ </span>
                  Your guaranteed income covers your {formatMonthly(retMonthlySpend)} spending in
                  the first years only. Pension and other income stay flat after you retire and lose
                  buying power, so savings must fill a growing gap.{' '}
                  {res.needsFundingReview ? 'Provisional · ' : 'Only '}
                  {phrase.pct} of simulations fund all {res.retDuration} years.
                </span>
              ) : (
                <>
                  Your guaranteed income covers your {formatMonthly(retMonthlySpend)} retirement
                  spending in {retirementYear}, so the rule of thumb needs no portfolio.
                </>
              )
            ) : (
              <>
                In today&apos;s dollars. About {formatLarge(res.requiredPortfolio)} in{' '}
                {retirementYear}. Funds {formatMonthly(retMonthlySpend)} for {res.retDuration} years
                at {formatPercent(res.withdrawalRate * 100, 6)}. Lower spending in Step 2 lowers
                this.
              </>
            )}
          </div>
        </MetricCard>

        {/* Projected Portfolio */}
        <MetricCard variant="success">
          <h3 className="uppercase text-xs tracking-widest text-text-secondary mb-2">
            Projected Portfolio
          </h3>
          <div className="text-3xl font-light tracking-tighter text-text-primary leading-none">
            <CountUp value={medianToday} format={formatLarge} />
          </div>
          <div className="text-xs text-text-secondary mt-2">
            Median (typical) outcome, in today&apos;s dollars. About{' '}
            {formatLarge(res.medianPortfolio)} in {retirementYear}.
          </div>
        </MetricCard>

        {/* Gap */}
        <MetricCard variant={gapIsPositive ? 'success' : 'warning'}>
          <h3 className="uppercase text-xs tracking-widest text-text-secondary mb-2">
            {gapIsPositive ? 'Surplus' : 'Gap to close'}
          </h3>
          <div
            className="text-3xl font-light tracking-tighter leading-none"
            style={{ color: gapIsPositive ? 'var(--c-money)' : 'var(--c-warn)' }}
          >
            <span aria-hidden="true" style={{ marginRight: '4px', fontSize: '22px' }}>
              {gapIsPositive ? '↑' : '↓'}
            </span>
            <CountUp value={Math.abs(medianGapToday)} format={formatLarge} />
          </div>
          <div className="text-xs text-text-secondary mt-2">
            {gapIsPositive
              ? "Today's dollars above your number."
              : res.gapClosableByContributions
                ? `Today's dollars. Investing about ${formatMonthly(res.monthlyShortfall)} more, rising with your yearly increase, would bring the typical path to your number.`
                : "Today's dollars. Contributions have ended, so spend less in retirement or retire later to close it."}
          </div>
        </MetricCard>

        {/* Withdrawal Rate */}
        <MetricCard variant="primary">
          <h3 className="uppercase text-xs tracking-widest text-text-secondary mb-2">
            Withdrawal Rate
          </h3>
          <div className="text-3xl font-light tracking-tighter text-text-primary leading-none">
            <CountUp value={res.withdrawalRate * 100} format={(v) => formatPercent(v, 6)} />
          </div>
          <div className="text-xs text-text-secondary mt-2">
            {i.withdrawalRate > 0 ? 'Custom rate' : 'Adjusted for fees'} · {res.retDuration} years
          </div>
        </MetricCard>
      </div>

      <section className="rounded-xl border border-overlay/20 p-4 text-sm break-inside-avoid">
        <h3 className="font-semibold">
          Retirement savings rate:{' '}
          <span data-savings-rate className="font-mono">
            {rateText(res.savingsRate.pct)}
          </span>
        </h3>
        <p>
          <SavingsRateNote guideline />
        </p>
      </section>
      {i.contribPhases.length > 0 && (
        <section className="rounded-xl border border-overlay/20 p-4 text-sm break-inside-avoid">
          <h3 className="font-semibold">Your saving over time</h3>
          <ContributionTimeline />
        </section>
      )}
      <section className="rounded-xl border border-overlay/20 p-4 text-sm">
        <h3 className="font-semibold">How to check your target in today’s dollars</h3>
        <p>Annual spending gap ÷ withdrawal rate + lower-income years = retirement target</p>
        <p className="font-mono">
          {formatCurrency(res.netNeed / res.inflationMult)} ÷{' '}
          {formatPercent(res.withdrawalRate * 100, 6)} +{' '}
          {formatCurrency(res.bridge / res.inflationMult)} ≈{' '}
          {formatCurrency(res.requiredPortfolio / res.inflationMult)}
        </p>
        <p>
          Lower-income years cover income that starts later, stops or loses buying power, plus any
          pre-Medicare health costs. Figures are rounded after calculation.
        </p>
      </section>
      {/* ── Inflation Impact ── */}
      <MetricCard variant="primary">
        <h3 className="text-sm font-semibold text-text-primary mb-4 uppercase tracking-widest">
          Inflation Impact
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <div className="text-xs text-text-secondary mb-1">Monthly Need (Today&apos;s $)</div>
            <div className="text-2xl font-bold text-text-primary">
              {formatCurrency(retMonthlySpend)}
            </div>
          </div>
          <div>
            <div className="text-xs text-text-secondary mb-1">
              Monthly Need ({retirementYear} $)
            </div>
            <div className="text-2xl font-bold text-text-primary">
              {formatCurrency(monthlyNeedFuture)}
            </div>
          </div>
          <div>
            <div className="text-xs text-text-secondary mb-1">Inflation Multiplier</div>
            <div className="text-2xl font-bold text-text-primary">
              {res.inflationMult.toFixed(2)}x
            </div>
            <div className="text-xs text-text-secondary mt-1">
              {formatPercent(i.inflation)} avg. annual over {yearsAway}{' '}
              {yearsAway === 1 ? 'year' : 'years'}
            </div>
          </div>
        </div>
      </MetricCard>

      {/* ── Progress Bar / Gap Indicator ── */}
      <FintechCard variant="info">
        <h3 className="text-sm font-semibold text-text-primary mb-4 uppercase tracking-widest">
          Progress Toward Your Number
        </h3>

        {/* Labels above bar */}
        <div className="flex flex-wrap justify-between gap-2 text-xs text-text-secondary mb-2">
          <span>
            Projected (median, today&apos;s $):{' '}
            <span className="text-text-primary font-semibold">{formatLarge(medianToday)}</span>
          </span>
          <span>
            Your number:{' '}
            <span className="text-text-primary font-semibold">{formatLarge(requiredToday)}</span>
          </span>
        </div>

        {/* Bar track */}
        <div
          style={{
            width: '100%',
            height: '16px',
            borderRadius: '9999px',
            backgroundColor: 'var(--c-paper)',
            border: '1px solid var(--c-line)',
            overflow: 'hidden',
            position: 'relative',
          }}
        >
          <motion.div
            initial={reduce ? false : { width: 0 }}
            animate={{ width: `${progressPct}%` }}
            transition={reduce ? { duration: 0 } : { duration: 0.9, ease: 'easeOut' }}
            style={{
              height: '100%',
              borderRadius: '9999px',
              background: gapIsPositive ? 'var(--c-money)' : 'var(--c-interactive)',
            }}
          />
          {/* Target marker at 100% */}
          {progressPct < 100 && (
            <div
              style={{
                position: 'absolute',
                right: 0,
                top: 0,
                bottom: 0,
                width: '2px',
                backgroundColor: 'var(--c-danger)',
              }}
            />
          )}
        </div>

        {/* Percentage and gap label below bar */}
        <div className="flex flex-wrap justify-between items-center gap-2 mt-2">
          <span
            className="text-xs"
            style={{ color: gapIsPositive ? 'var(--c-money)' : 'var(--c-interactive-text)' }}
          >
            {formatPercent(progressPct)} of target reached
          </span>
          <span
            className="text-sm font-bold"
            style={{ color: gapIsPositive ? 'var(--c-money)' : 'var(--c-warn)' }}
          >
            {gapIsPositive
              ? `${formatLarge(medianGapToday)} surplus`
              : `${formatLarge(Math.abs(medianGapToday))} gap to close`}
          </span>
        </div>
        <p className="mt-3 text-xs text-text-secondary leading-relaxed">
          {res.needsFundingReview ? 'Provisional odds · ' : 'Your odds · '}
          {phrase.pct} of simulations fund all {res.retDuration} years ({phrase.odds}). The two
          figures measure different things. Target reached compares your typical balance at
          retirement with your number. The odds test whether the money lasts through every year of
          retirement across 1,000 simulated markets.
        </p>
      </FintechCard>

      {/* ── Net Worth Projection Chart ── */}
      <Reveal>
        <FintechCard variant="info">
          <figure aria-labelledby="nw-chart-title" aria-describedby="nw-chart-finding">
            <h3
              id="nw-chart-title"
              className="text-sm font-semibold text-text-primary mb-1 uppercase tracking-widest"
            >
              Net worth projection, in future dollars
            </h3>
            <p id="nw-chart-finding" className="text-sm text-text-primary mb-2">
              {netWorthFinding}
            </p>
            <p className="text-xs text-text-secondary mb-6 print:hidden">
              1,000 simulations. The filled line is the median (typical) path. The dashed line is a{' '}
              <strong>rough market at the 10th percentile</strong>; where it touches zero, the
              weakest outcomes have run out. The luckiest outcomes run far higher and are left off
              the chart so the typical path stays readable
              {p75Today > 0 && (
                <>
                  . 1 in 4 outcomes reach retirement above about{' '}
                  <span className="font-mono">{formatLarge(p75Today)}</span> in today&apos;s dollars
                  (about {formatLarge(res.p75AtRetirement)} in {retirementYear})
                </>
              )}
              . This chart is in future dollars, while the cards above and the lifetime timeline are
              in today&apos;s dollars.
            </p>

            <div style={{ height: '420px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={netWorthBand}
                  margin={{ top: 24, right: 24, left: 10, bottom: 20 }}
                >
                  <defs>
                    <linearGradient id="gradientBlue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--c-interactive)" stopOpacity={0.6} />
                      <stop offset="100%" stopColor="var(--c-interactive)" stopOpacity={0} />
                    </linearGradient>
                  </defs>

                  <CartesianGrid strokeDasharray="3 3" stroke="var(--c-line)" vertical={false} />

                  <XAxis
                    dataKey="year"
                    type="number"
                    domain={['dataMin', 'dataMax']}
                    allowDecimals={false}
                    allowDuplicatedCategory={false}
                    tick={{ fill: 'var(--c-muted)', fontSize: 11 }}
                    tickLine={false}
                    axisLine={{ stroke: 'var(--c-line)' }}
                    label={{
                      value: 'Year',
                      position: 'insideBottom',
                      offset: -10,
                      fill: 'var(--c-muted)',
                      fontSize: 11,
                    }}
                  />

                  <YAxis
                    domain={[0, nwYMax]}
                    allowDataOverflow
                    tickFormatter={formatAxis}
                    tick={{ fill: 'var(--c-muted)', fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                    width={72}
                  />

                  <Tooltip
                    content={<NetWorthTooltip requiredPortfolio={res.requiredPortfolio} />}
                  />

                  {/* Retirement vertical reference line */}
                  <ReferenceLine
                    x={retirementYear}
                    stroke="var(--c-warn)"
                    strokeDasharray="6 4"
                    strokeWidth={1.5}
                    label={{
                      value: 'Retirement',
                      position: 'top',
                      fill: 'var(--c-warn)',
                      fontSize: 11,
                      fontWeight: 600,
                    }}
                  />

                  {/* Target portfolio horizontal reference line — label sits inside the plot
                      so it never clips at the right edge. */}
                  <ReferenceLine
                    y={res.requiredPortfolio}
                    stroke="var(--c-danger)"
                    strokeDasharray="6 4"
                    strokeWidth={1.5}
                    label={{
                      value: 'Your number',
                      position: 'insideTopLeft',
                      fill: 'var(--c-danger-text)',
                      fontSize: 11,
                      fontWeight: 600,
                    }}
                  />

                  {/* Median (typical) path — single clean filled area + line */}
                  <Area
                    type="monotone"
                    dataKey="p50"
                    stroke="var(--c-interactive)"
                    strokeWidth={3}
                    fill="url(#gradientBlue)"
                    name="Median (typical)"
                    dot={false}
                    activeDot={{
                      r: 5,
                      fill: 'var(--c-interactive)',
                      stroke: 'var(--c-interactive-hover)',
                      strokeWidth: 2,
                    }}
                    isAnimationActive={tween && !reduce}
                    animationDuration={400}
                    animationEasing="ease-out"
                  />
                  {/* 10th-percentile downside floor — dashed line; dips to $0 where weak scenarios deplete */}
                  <Line
                    type="monotone"
                    dataKey="p10"
                    stroke="var(--c-ink2)"
                    strokeWidth={2}
                    strokeDasharray="5 4"
                    name="rough market at the 10th percentile"
                    dot={false}
                    isAnimationActive={tween && !reduce}
                    animationDuration={400}
                    animationEasing="ease-out"
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>

            {/* Legend (the Recharts legend is not used: it named its icons "[object Object]") */}
            <div className="mt-4 flex flex-wrap gap-6 text-xs text-text-secondary">
              <div className="flex items-center gap-2">
                <div
                  aria-hidden="true"
                  style={{
                    width: 20,
                    height: 3,
                    borderRadius: 2,
                    background: 'var(--c-interactive)',
                  }}
                />
                <span>Median (typical) path</span>
              </div>
              <div className="flex items-center gap-2">
                <div
                  aria-hidden="true"
                  style={{ width: 20, height: 0, borderTop: '2px dashed var(--c-ink2)' }}
                />
                <span>Rough market (10th percentile)</span>
              </div>
              <div className="flex items-center gap-2">
                <div
                  aria-hidden="true"
                  style={{ width: 20, height: 0, borderTop: '2px dashed var(--c-warn)' }}
                />
                <span>Retirement year</span>
              </div>
              <div className="flex items-center gap-2">
                <div
                  aria-hidden="true"
                  style={{ width: 20, height: 0, borderTop: '2px dashed var(--c-danger)' }}
                />
                <span>Your number</span>
              </div>
            </div>

            <table className="paper-values">
              <caption>Selected years in future dollars · simulated balances</caption>
              <thead>
                <tr>
                  {['Year', '10th percentile', 'Median', '90th percentile'].map((h) => (
                    <th key={h} scope="col">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {netWorthBand
                  .filter(
                    (d, k, a) =>
                      k === 0 ||
                      k === a.length - 1 ||
                      d.year === retirementYear ||
                      (d.year - retirementYear) % 10 === 0
                  )
                  .map((d) => (
                    <tr key={d.year}>
                      <th scope="row">{d.year}</th>
                      <td>{formatCurrency(d.p10)}</td>
                      <td>{formatCurrency(d.p50)}</td>
                      <td>{formatCurrency(d.p90)}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
            <ChartDataTable
              caption="Net worth by year, future dollars, rounded"
              columns={['Year', 'Rough market (10th pct)', 'Median', 'Strong market (90th pct)']}
              rows={netWorthBand.map((d) => [
                String(d.year),
                formatLarge(d.p10),
                formatLarge(d.p50),
                formatLarge(d.p90),
              ])}
            />
          </figure>
        </FintechCard>
      </Reveal>

      {/* ── Two visual cards: Spending Comparison + Key Assumptions ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Card A: Spending Comparison Bar Chart */}
        <FintechCard variant="primary">
          {spendingComparison.length > 0 ? (
            <figure aria-labelledby="spend-chart-title" aria-describedby="spend-chart-finding">
              <h3
                id="spend-chart-title"
                className="text-sm font-semibold text-text-primary mb-1 uppercase tracking-widest"
              >
                Now vs. Retirement Spending
              </h3>
              <p className="text-xs text-text-secondary mb-2">
                Monthly, by category, in today&apos;s dollars
              </p>
              <p id="spend-chart-finding" className="text-sm text-text-primary mb-4">
                {spendingFinding}
              </p>
              <div className="mb-3 flex flex-wrap gap-5 text-xs" style={{ color: 'var(--c-ink2)' }}>
                <div className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: 999,
                      background: 'var(--c-interactive)',
                    }}
                  />
                  Today
                </div>
                <div className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: 999,
                      background: 'var(--c-violet)',
                    }}
                  />
                  Retirement
                </div>
              </div>
              <div style={{ height: `${Math.max(200, spendingComparison.length * 52)}px` }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={spendingComparison}
                    layout="vertical"
                    margin={{ top: 0, right: 16, left: 0, bottom: 0 }}
                    barCategoryGap="28%"
                    barGap={4}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="var(--c-line)"
                      horizontal={false}
                    />
                    <XAxis
                      type="number"
                      tickFormatter={formatAxis}
                      tick={{ fill: 'var(--c-muted)', fontSize: 10 }}
                      tickLine={false}
                      axisLine={{ stroke: 'var(--c-line)' }}
                    />
                    <YAxis
                      type="category"
                      dataKey="category"
                      tick={{ fill: 'var(--c-ink2)', fontSize: 11 }}
                      tickLine={false}
                      axisLine={false}
                      width={96}
                    />
                    <Tooltip
                      formatter={(value, name) => [formatCurrency(Number(value)), name]}
                      contentStyle={{
                        backgroundColor: 'var(--c-bg)',
                        border: '1px solid var(--c-line)',
                        borderRadius: '8px',
                        color: 'var(--c-ink)',
                        fontSize: '12px',
                      }}
                    />
                    <Bar
                      dataKey="current"
                      name="Today"
                      fill="var(--c-interactive)"
                      radius={[0, 3, 3, 0]}
                      maxBarSize={14}
                    />
                    <Bar
                      dataKey="retirement"
                      name="Retirement"
                      fill="var(--c-violet)"
                      radius={[0, 3, 3, 0]}
                      maxBarSize={14}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <table className="paper-values">
                <caption>Monthly spending in today’s dollars</caption>
                <thead>
                  <tr>
                    <th scope="col">Category</th>
                    <th scope="col">Today</th>
                    <th scope="col">Retirement</th>
                  </tr>
                </thead>
                <tbody>
                  {spendingComparison.map((d) => (
                    <tr key={d.category}>
                      <th scope="row">{d.category}</th>
                      <td>{formatCurrency(d.current)}</td>
                      <td>{formatCurrency(d.retirement)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <ChartDataTable
                caption="Monthly spending by category, today's dollars"
                columns={['Category', 'Today', 'Retirement']}
                rows={spendingComparison.map((d) => [
                  d.category,
                  formatCurrency(d.current),
                  formatCurrency(d.retirement),
                ])}
              />
            </figure>
          ) : (
            <>
              <h3 className="text-sm font-semibold text-text-primary mb-1 uppercase tracking-widest">
                Now vs. Retirement Spending
              </h3>
              <div className="flex items-center justify-center h-40 text-text-secondary text-sm">
                Enter spending data in Step 1 to see comparison
              </div>
            </>
          )}
        </FintechCard>

        {/* Card B: Key Assumptions at a Glance */}
        <FintechCard variant="success">
          <h3 className="text-sm font-semibold text-text-primary mb-1 uppercase tracking-widest">
            Key Assumptions
          </h3>
          <p className="text-xs text-text-secondary mb-5">At a glance</p>

          <div className="grid grid-cols-2 gap-0">
            {[
              { label: 'Retirement Year', value: String(retirementYear) },
              { label: 'Years Away', value: `${yearsAway} ${yearsAway === 1 ? 'year' : 'years'}` },
              {
                label: 'Ret. Duration',
                value: `${res.retDuration} ${res.retDuration === 1 ? 'year' : 'years'}`,
              },
              { label: 'Return Rate', value: formatPercent(i.annualReturn) },
              { label: 'Yearly Cost', value: formatPercent(i.annualFee, 2) },
              {
                label: 'Plan To',
                value:
                  res.retirementAge === null
                    ? 'age not set'
                    : res.household.active
                      ? `age ${i.planToAge}, younger partner`
                      : `age ${i.planToAge}`,
              },
              { label: 'Withdrawal Rate', value: formatPercent(res.withdrawalRate * 100, 6) },
              {
                label: 'Income Tax',
                value: i.retTaxRate > 0 ? formatPercent(i.retTaxRate) : 'not included',
              },
              { label: 'Inflation', value: formatPercent(i.inflation) },
              { label: 'Contrib. Increase', value: formatPercent(i.contribIncrease) },
              { label: 'Monthly Contrib.', value: formatCurrency(i.monthlyContrib) },
              { label: 'Current Portfolio', value: formatLarge(i.currentPortfolio) },
              { label: 'Inflation Mult.', value: `${res.inflationMult.toFixed(2)}x` },
              { label: 'Household', value: res.household.active ? 'two people' : 'one person' },
              {
                label: 'First Death',
                value: res.household.active ? String(res.household.survivorYear) : 'n/a',
              },
            ].map((item, idx) => (
              <div
                key={item.label}
                style={{
                  padding: '10px 12px',
                  borderBottom: '1px solid var(--c-line)',
                  borderRight: idx % 2 === 0 ? '1px solid var(--c-line)' : 'none',
                  backgroundColor:
                    idx % 4 < 2
                      ? 'transparent'
                      : 'color-mix(in srgb, var(--c-overlay) 2%, transparent)',
                }}
              >
                <div className="text-xs text-text-secondary leading-tight">{item.label}</div>
                <div className="text-sm font-semibold text-text-primary mt-0.5">{item.value}</div>
              </div>
            ))}
          </div>
        </FintechCard>
      </div>

      {/* ── Retirement Income Sources ── */}
      <Reveal>
        <FintechCard variant="warning">
          <h3 className="text-sm font-semibold text-text-primary mb-1 uppercase tracking-widest">
            Retirement Income Sources
          </h3>
          <p className="text-xs text-text-secondary mb-5">
            Annual income that reduces what your portfolio must supply, and so your number
          </p>

          <div
            className="overflow-x-auto focus-visible:outline focus-visible:outline-2"
            role="region"
            aria-label="Retirement income sources, scroll horizontally for all columns"
            // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- keyboard users must be able to scroll the table
            tabIndex={0}
          >
            <table className="w-full text-sm">
              <thead>
                <tr style={{ borderBottom: '1px solid var(--c-line)' }}>
                  <th className="text-left py-3 px-4 text-xs font-semibold text-text-secondary uppercase tracking-wider">
                    Source
                  </th>
                  <th className="text-right py-3 px-4 text-xs font-semibold text-text-secondary uppercase tracking-wider">
                    Annual (Today&apos;s $)
                  </th>
                  <th className="text-right py-3 px-4 text-xs font-semibold text-text-secondary uppercase tracking-wider">
                    Annual ({retirementYear} $)
                  </th>
                  <th className="text-right py-3 px-4 text-xs font-semibold text-text-secondary uppercase tracking-wider">
                    Portfolio Offset
                  </th>
                </tr>
              </thead>
              <tbody>
                {res.incomeBreakdown.map((row, idx) => {
                  const future = row.atRetirement;
                  const offset = row.portfolioOffset;
                  return (
                    <tr
                      key={row.label}
                      style={{
                        borderBottom: '1px solid var(--c-line)',
                        backgroundColor:
                          idx % 2 === 0
                            ? 'transparent'
                            : 'color-mix(in srgb, var(--c-overlay) 2%, transparent)',
                      }}
                    >
                      <td className="py-3 px-4 text-text-primary">{row.label}</td>
                      <td className="py-3 px-4 text-right font-medium text-text-primary">
                        {row.today > 0 ? (
                          formatCurrency(row.today)
                        ) : (
                          <span className="text-text-secondary">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-medium text-text-primary">
                        {future > 0 ? (
                          formatCurrency(future)
                        ) : (
                          <span className="text-text-secondary">—</span>
                        )}
                      </td>
                      <td
                        className="py-3 px-4 text-right font-medium"
                        style={{ color: offset > 0 ? 'var(--c-money)' : 'var(--c-muted)' }}
                      >
                        {offset > 0 ? (
                          formatLarge(offset)
                        ) : (
                          <span className="text-text-secondary">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {/* Total row */}
                <tr
                  style={{
                    borderTop: '1px solid var(--c-line)',
                    backgroundColor: 'color-mix(in srgb, var(--c-overlay) 4%, transparent)',
                  }}
                >
                  <td className="py-3 px-4 font-bold text-text-primary">Total</td>
                  <td className="py-3 px-4 text-right font-bold text-text-primary">
                    {formatCurrency(res.incomeBreakdown.reduce((acc, r) => acc + r.today, 0))}
                  </td>
                  <td className="py-3 px-4 text-right font-bold text-text-primary">
                    {formatCurrency(res.futureIncome)}
                  </td>
                  <td
                    className="py-3 px-4 text-right font-bold"
                    style={{ color: 'var(--c-money)' }}
                  >
                    {formatLarge(
                      res.incomeBreakdown.reduce((acc, r) => acc + r.portfolioOffset, 0)
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-xs text-text-secondary leading-relaxed">
            How this is treated: Social Security keeps pace with inflation through its
            cost-of-living adjustment, so it holds its value.{' '}
            {i.pensionCola
              ? `Your pension does too, because you said it has a cost-of-living raise. Other income grows with inflation until retirement, is shown at its ${retirementYear} value, then stays flat, so its buying power erodes.`
              : `Pension and other income grow with inflation until retirement and are shown at their ${retirementYear} value. After that they stay flat, because most pensions have no cost-of-living raise, so their buying power erodes through retirement.`}{' '}
            The success odds above already reflect that erosion.
            {i.ssReduced
              ? ` Social Security is counted at ${Math.round(res.ssReducedShare * 100)}% of scheduled, the reduced-benefit scenario you chose.`
              : ''}{' '}
            The offset is a simplified, retirement-year snapshot.{' '}
            {i.retTaxRate > 0
              ? `Your number includes income tax at ${formatPercent(i.retTaxRate)} of retirement income.`
              : 'Income tax is not included. You can add it in Your Number.'}
          </p>
          {res.household.active && (
            <p className="mt-3 text-xs text-text-secondary leading-relaxed">
              Two lives: each Social Security benefit is counted from its own start
              {res.household.partnerStartsLater
                ? `, so your partner's starts in ${res.household.partnerStartYear} and is not in the ${retirementYear} column`
                : ''}
              .{' '}
              {res.household.survivorAfterPlan
                ? `A first death in ${res.household.survivorYear} comes after the plan ends, so both benefits run throughout.`
                : res.household.survivorAtOrBeforeRetirement
                  ? `With the first death in ${res.household.survivorYear}, at or before retirement, only the larger benefit is counted.`
                  : `From ${res.household.survivorYear}, the year of the first death, the household keeps the larger benefit and the smaller one (${formatCurrency(res.household.incomeDropToday)} a year in today's dollars) stops. The success odds above include that drop.`}
            </p>
          )}
        </FintechCard>
      </Reveal>

      {/* ── Disclaimer ── */}
      <div
        style={{
          borderRadius: '8px',
          border: '1px solid color-mix(in srgb, var(--c-overlay) 8%, transparent)',
          backgroundColor: 'color-mix(in srgb, var(--c-overlay) 4%, transparent)',
          padding: '16px',
          fontSize: '12px',
          color: 'var(--c-muted)',
          lineHeight: '1.6',
        }}
      >
        These projections are estimates. The success odds and ranges come from 1,000 simulations
        that vary market returns each year and account for sequence-of-returns risk, so they are
        probabilities rather than promises. Investment fees are included through your yearly cost
        setting;{' '}
        {i.retTaxRate > 0
          ? 'income tax in retirement is one average rate.'
          : 'income tax in retirement is not included, so your number may be too low.'}{' '}
        This tool is educational, not personalized financial advice. Consider reviewing your plan
        each year, and a Certified Financial Planner (CFP) can help.
      </div>
    </div>
  );
}
