import { useEffect, useId, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import {
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
} from 'recharts';
import { formatCurrency, formatAxis, formatLarge } from './format';
import { successPhrase } from './confidence';
import { ChartDataTable } from './ChartDataTable';

// The signature lifetime chart: one picture of the whole plan — accumulation up to retirement,
// then drawdown — with the 10th–90th percentile band (the "range of likely outcomes") and the
// median path. Reads the store's Monte Carlo lifecycle cone (canonical §10); it does NOT simulate.
//
// Display convention (canonical §2): shown in TODAY'S dollars so the curve is relatable and the
// target line is stable. The engine's cone is nominal future dollars; each year is deflated by
// (1 + inflation)^(year − today). The nominal value stays available in the tooltip.

interface ConePoint {
  year: number;
  p10: number;
  p50: number;
  p90: number;
}

interface LifetimeTimelineProps {
  cone: ConePoint[]; // res.mcNetWorthCone — nominal future dollars
  requiredPortfolio: number; // nominal
  inflation: number; // percent, e.g. 3
  retYear: number;
  currentYear: number;
  provisional?: boolean;
  successProbability?: number; // omitted until there is a savings trajectory to simulate
}

interface Datum {
  year: number;
  p10: number;
  p50: number;
  p90: number;
  base: number; // band floor (= p10), transparent
  span: number; // band height (= p90 − p10), filled
  p50Nominal: number;
}

interface TimelineTooltipProps {
  active?: boolean;
  label?: number;
  payload?: { payload: Datum }[];
  retYear: number;
}

function TimelineTooltip({ active, label, payload, retYear }: TimelineTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const d = payload[0].payload;
  const year = label ?? d.year;
  const phase = year > retYear ? 'in retirement' : 'still investing';

  return (
    <div
      style={{
        backgroundColor: 'var(--c-bg)',
        border: '1px solid var(--c-line)',
        borderRadius: '10px',
        padding: '12px 14px',
        minWidth: '210px',
        boxShadow: '0 4px 24px var(--c-shadow)',
      }}
    >
      <div
        style={{
          color: 'var(--c-muted)',
          fontSize: '11px',
          letterSpacing: '0.07em',
          textTransform: 'uppercase',
          marginBottom: '6px',
        }}
      >
        {year} · {phase}
      </div>
      <div
        style={{
          color: 'var(--c-ink)',
          fontSize: '17px',
          fontWeight: 600,
          fontFamily: 'var(--font-mono)',
        }}
      >
        {formatCurrency(d.p50)}
      </div>
      <div style={{ fontSize: '11px', color: 'var(--c-muted)', marginBottom: '8px' }}>
        median · today&apos;s dollars
      </div>
      <div
        style={{ display: 'flex', justifyContent: 'space-between', gap: '16px', fontSize: '12px' }}
      >
        <span style={{ color: 'var(--c-muted)' }}>likely range</span>
        <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--c-ink2)' }}>
          {formatCurrency(d.p10)} – {formatCurrency(d.p90)}
        </span>
      </div>
      <div style={{ marginTop: '6px', fontSize: '11px', color: 'var(--c-muted)' }}>
        ≈ {formatCurrency(d.p50Nominal)} in {d.year} dollars
      </div>
    </div>
  );
}

export function LifetimeTimeline({
  cone,
  requiredPortfolio,
  inflation,
  retYear,
  currentYear,
  provisional,
  successProbability,
}: LifetimeTimelineProps) {
  const titleId = useId();
  const findingId = useId();
  // Charter: every animation is gated on prefers-reduced-motion; the data itself never depends on it.
  // First paint is INSTANT (full curves, no draw-in — content never waits on a frame, errors.md
  // row 10); only subsequent input changes tween, which is the premium what-if glide.
  const reduceMotion = useReducedMotion();
  const [tween, setTween] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setTween(true), 80);
    return () => clearTimeout(id);
  }, []);
  const infl = inflation / 100;
  const deflate = (val: number, year: number): number =>
    val / Math.pow(1 + infl, Math.max(0, year - currentYear));

  const data: Datum[] = cone.map((p) => {
    const p10 = deflate(p.p10, p.year);
    const p50 = deflate(p.p50, p.year);
    const p90 = deflate(p.p90, p.year);
    return {
      year: p.year,
      p10,
      p50,
      p90,
      base: p10,
      span: Math.max(0, p90 - p10),
      p50Nominal: p.p50,
    };
  });

  const targetToday = deflate(requiredPortfolio, retYear);
  const peakMedian = data.reduce((m, d) => Math.max(m, d.p50), 0);
  // Scale to the median + target (the decision-relevant range); the explosive upper tail runs
  // above and is clipped by allowDataOverflow so the typical path stays readable (canonical §10.6).
  const yMax = Math.max(peakMedian, targetToday, 1) * 1.35;
  const lastYear = data.length ? data[data.length - 1].year : retYear;
  const atRetirement = data.find((d) => d.year === retYear) ?? data[0];
  const lastMedian = data.length ? data[data.length - 1].p50 : 0;
  const odds = successProbability === undefined ? null : successPhrase(successProbability).odds;
  const finding =
    `The typical (median) path reaches about ${formatLarge(atRetirement?.p50 ?? 0)} at retirement in ${retYear} ` +
    `and about ${formatLarge(lastMedian)} by ${lastYear}, in today's dollars` +
    (targetToday > 0 ? `, against your number of about ${formatLarge(targetToday)}.` : '.') +
    (odds
      ? ` ${provisional ? 'Provisional · ' : ''}${odds.charAt(0).toUpperCase()}${odds.slice(1)} simulated futures stay funded through ${lastYear}.`
      : '');

  return (
    <figure aria-labelledby={titleId} aria-describedby={findingId} style={{ margin: 0 }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          marginBottom: '8px',
          gap: '12px',
          flexWrap: 'wrap',
        }}
      >
        <h3 id={titleId} style={{ fontSize: '0.82rem', color: 'var(--c-muted)', fontWeight: 400 }}>
          Your money over a lifetime, in today&apos;s dollars
        </h3>
        <span style={{ fontSize: '0.72rem', color: 'var(--c-muted)' }}>
          shaded band = likely range (10th–90th pct)
        </span>
      </div>
      <p
        id={findingId}
        style={{ fontSize: '0.85rem', color: 'var(--c-ink2)', marginBottom: '10px' }}
      >
        {finding}
      </p>
      <div style={{ height: '300px' }}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 10, right: 78, left: 6, bottom: 6 }}>
            <defs>
              <linearGradient id="ltBand" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--c-money)" stopOpacity={0.22} />
                <stop offset="100%" stopColor="var(--c-money)" stopOpacity={0.06} />
              </linearGradient>
            </defs>

            <CartesianGrid strokeDasharray="3 3" stroke="var(--c-paper)" vertical={false} />

            <XAxis
              dataKey="year"
              type="number"
              domain={['dataMin', 'dataMax']}
              allowDuplicatedCategory={false}
              tick={{ fill: 'var(--c-muted)', fontSize: 11 }}
              tickLine={false}
              axisLine={{ stroke: 'var(--c-line)' }}
            />
            <YAxis
              domain={[0, yMax]}
              allowDataOverflow
              tickFormatter={formatAxis}
              tick={{ fill: 'var(--c-muted)', fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              width={64}
            />

            <Tooltip content={<TimelineTooltip retYear={retYear} />} />

            {/* 10th–90th percentile band (stacked-area technique: transparent floor + filled span) */}
            <Area
              type="monotone"
              dataKey="base"
              stackId="band"
              stroke="none"
              fill="transparent"
              dot={false}
              isAnimationActive={tween && !reduceMotion}
              animationDuration={400}
              animationEasing="ease-out"
            />
            <Area
              type="monotone"
              dataKey="span"
              stackId="band"
              stroke="none"
              fill="url(#ltBand)"
              dot={false}
              isAnimationActive={tween && !reduceMotion}
              animationDuration={400}
              animationEasing="ease-out"
            />

            {retYear > currentYear && (
              <ReferenceLine
                x={retYear}
                stroke="var(--c-muted)"
                strokeDasharray="4 4"
                strokeWidth={1.5}
                label={{
                  value: `retire ${retYear}`,
                  position: 'insideTopRight',
                  fill: 'var(--c-muted)',
                  fontSize: 11,
                }}
              />
            )}
            {targetToday > 0 && (
              <ReferenceLine
                y={targetToday}
                stroke="var(--c-danger-text)"
                strokeDasharray="6 4"
                strokeWidth={1.5}
                label={{
                  value: 'your number',
                  position: 'right',
                  fill: 'var(--c-danger-text)',
                  fontSize: 11,
                }}
              />
            )}

            {/* Downside floor (10th percentile) — dashed slate so the rough-market path is legible */}
            <Line
              type="monotone"
              dataKey="p10"
              stroke="var(--c-muted)"
              strokeWidth={1.5}
              strokeDasharray="5 4"
              dot={false}
              isAnimationActive={tween && !reduceMotion}
              animationDuration={400}
              animationEasing="ease-out"
            />
            {/* Median (typical) path — the hero line */}
            <Line
              type="monotone"
              dataKey="p50"
              stroke="var(--c-money)"
              strokeWidth={2.5}
              dot={false}
              isAnimationActive={tween && !reduceMotion}
              animationDuration={400}
              animationEasing="ease-out"
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <ChartDataTable
        caption="Lifetime portfolio by year, today's dollars, rounded"
        columns={['Year', 'Rough market (10th pct)', 'Median', 'Strong market (90th pct)']}
        rows={data.map((d) => [
          String(d.year),
          formatLarge(d.p10),
          formatLarge(d.p50),
          formatLarge(d.p90),
        ])}
      />
    </figure>
  );
}
