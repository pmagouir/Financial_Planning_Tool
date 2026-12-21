import { useId } from 'react';
import { useStore } from '@nanostores/react';
import { inputs, results } from '../stores/financialPlan';
import { setRetirementSpend, restoreSuggestedRetirementSpending } from '../stores/planData';
import { MEDICARE } from '../stores/parameters';
import { FintechCard } from './ui/FintechCard';
import { RangeSlider } from './ui/RangeSlider';
import { Button } from './ui/Button';
import { formatAxis, formatCurrency, formatMonthly } from './results/format';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface Step2Props {
  onNext?: () => void;
}

// Every "today" total, suggested value and retirement value comes from the engine's one category
// breakdown (results.categoryBreakdown), so Step 2 can never re-sum a category differently from
// Step 5 or the seed (errors.md rows 22/32). Writes go through setRetirementSpend, which sets the
// guard flag before the value (errors.md row 7, QA-R-02).

type Breakdown = ReturnType<typeof results.get>['categoryBreakdown'][number];

// Display copy per engine category key. `fixed` places the slider in the Fixed Costs card.
const COPY: Record<string, { fixed: boolean; why: string }> = {
  housing: { fixed: true, why: 'Often steady; drops if you retire mortgage-free' },
  transport: { fixed: true, why: 'Usually lower without a daily commute' },
  food: { fixed: true, why: 'Roughly the same as today' },
  health: {
    fixed: true,
    why: `Tends to rise with age. Medicare Part B alone is ${formatCurrency(MEDICARE.partBMonthly)} a month (${MEDICARE.partBYear}), so the suggestion never starts below it`,
  },
  child: { fixed: true, why: 'Usually near zero once kids are grown' },
  ins: { fixed: true, why: 'Often slightly higher in retirement' },
  debt: { fixed: true, why: 'Most debt is paid off by retirement' },
  ent: { fixed: false, why: 'People 65–74 spend a little less on this than people 55–64' },
  dining: { fixed: false, why: 'Often a little lower than today' },
  personal: { fixed: false, why: 'Roughly the same as today' },
  misc: { fixed: false, why: 'Usually trends down a little' },
};

// Chart series. Today is solid blue (var(--c-interactive), 4.83:1 on Paper); Retirement is violet (var(--c-violet),
// 4.19:1, chart-only) drawn with diagonal stripes, so the two differ without hue (WCAG 1.4.1).
const TODAY_COLOR = 'var(--c-interactive)';
const RET_COLOR = 'var(--c-violet)';
const RET_PATTERN = 'step2-retirement-stripes';

function changeLabel(today: number, retirement: number): { text: string; color: string } | null {
  if (today <= 0) return null;
  const p = Math.round((retirement / today) * 100);
  if (p > 100) return { text: `+${p - 100}% vs today`, color: 'var(--c-warn)' };
  if (p < 100) return { text: `−${100 - p}% vs today`, color: 'var(--c-money)' };
  return { text: 'same as today', color: 'var(--c-muted)' };
}

function CategorySlider({ cat }: { cat: Breakdown }) {
  const change = changeLabel(cat.todayMonthly, cat.retirementMonthly);
  // The slider reaches at least $10,000, twice today's figure, and the stored value.
  const max = Math.max(cat.todayMonthly * 2, 10000, cat.retirementMonthly);
  return (
    <div data-category={cat.key}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-sm mb-2">
        <span className="font-medium text-text-primary">{cat.label}</span>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
          <span className="text-text-secondary text-xs">
            Today: {formatCurrency(cat.todayMonthly)}
          </span>
          {change && (
            <span className="text-xs font-semibold" style={{ color: change.color }}>
              {change.text}
            </span>
          )}
        </div>
      </div>
      <RangeSlider
        aria-label={`${cat.label}: monthly spending in retirement`}
        helperText={COPY[cat.key]?.why}
        value={cat.retirementMonthly}
        onChange={(value) => setRetirementSpend(cat.retKey, value)}
        min={0}
        max={max}
        step={50}
        formatValue={formatMonthly}
        typedEntry
      />
    </div>
  );
}

function biggestChange(rows: Breakdown[]): Breakdown | null {
  let best: Breakdown | null = null;
  for (const r of rows) {
    const d = Math.abs(r.retirementMonthly - r.todayMonthly);
    if (d > 0 && (!best || d > Math.abs(best.retirementMonthly - best.todayMonthly))) best = r;
  }
  return best;
}

function chartFinding(current: number, retirement: number, rows: Breakdown[]): string {
  const diff = retirement - current;
  const head =
    diff === 0
      ? `You plan to spend about ${formatCurrency(retirement)} a month in retirement, the same as today.`
      : `You plan to spend about ${formatCurrency(retirement)} a month in retirement, ${formatCurrency(Math.abs(diff))} ${diff > 0 ? 'more' : 'less'} than today.`;
  const big = biggestChange(rows);
  if (!big) return head;
  const d = big.retirementMonthly - big.todayMonthly;
  return `${head} The biggest change is ${big.label} (${d > 0 ? '+' : '−'}${formatCurrency(Math.abs(d))}).`;
}

export function Step2_RetirementDesign({ onNext }: Step2Props) {
  const i = useStore(inputs);
  const res = useStore(results);
  const titleId = useId();

  const rows = res.categoryBreakdown;
  const current = res.currentMonthlySpend; // spending only: Fixed Costs + Guilt-Free Spending
  const retirement = res.retirementMonthlySpend;
  const delta = retirement - current;

  const chartData = rows
    .filter((r) => r.todayMonthly > 0 || r.retirementMonthly > 0)
    .map((r) => ({ name: r.label, Today: r.todayMonthly, Retirement: r.retirementMonthly }));
  const hasData = current > 0 && chartData.length > 0;

  const summary = [
    { key: 'current', label: 'Current monthly spending', value: formatCurrency(current) },
    { key: 'retirement', label: 'Retirement monthly spending', value: formatCurrency(retirement) },
    {
      key: 'change',
      label: delta >= 0 ? 'Increase' : 'Decrease',
      value: `${delta > 0 ? '+' : delta < 0 ? '−' : ''}${formatCurrency(Math.abs(delta))}`,
    },
  ];

  return (
    <div className="space-y-8">
      {/* ── Intro ──────────────────────────────────────────────────────────── */}
      <FintechCard variant="info">
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-text-primary">
            Design Your Retirement Lifestyle
          </h2>
          <p className="text-sm text-text-secondary leading-relaxed">
            Spending shifts in retirement. Some costs drop (no commute, no childcare). Health care
            rises. Each slider starts from your current spending, adjusted by how spending changes
            for people aged 65–74 compared with 55–64 in government survey data. Move it, or type an
            amount, to match the life you want; the travel you have planned may be worth more.
          </p>
          <div className="rounded-lg border border-overlay/10 bg-overlay/5 p-4 text-sm text-text-secondary space-y-1">
            <p className="font-medium text-text-primary mb-2">Starting suggestions applied:</p>
            <p>• Healthcare: +30%, never below the Medicare Part B premium</p>
            <p>• Transportation: −30%</p>
            <p>• Entertainment, travel and hobbies: −14%</p>
            <p>• Dining out: −30% · Other spending: −20%</p>
            <p>• Debt: −80% (an app assumption: most debt is paid off by retirement)</p>
            <p className="pt-1 text-xs">
              Source: US Bureau of Labor Statistics Consumer Expenditure Survey, 2022, ages 65–74 vs
              55–64. Housing and groceries stay at 100%, a cautious choice above the data.
            </p>
          </div>
          {i.hasModifiedRetirement && (
            <Button variant="ghost" onClick={restoreSuggestedRetirementSpending}>
              Go back to the suggested amounts
            </Button>
          )}
          <label className="flex min-h-6 items-start gap-3 pt-2 text-sm text-text-primary">
            <input
              type="checkbox"
              className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--c-interactive-fill)]"
              checked={i.spendingDecline}
              onChange={(e) => inputs.setKey('spendingDecline', e.target.checked)}
            />
            <span>
              Let spending ease off as I age
              <span className="block text-text-secondary">
                On average, retirees spend about 1% less each year after inflation (Blanchett,
                2014). Off by default, which assumes your spending keeps pace with inflation for the
                whole retirement, the cautious choice. Your number stays the same; your odds
                improve.
              </span>
            </span>
          </label>
        </div>
      </FintechCard>

      {res.healthBelowMedicareFloor && (
        <p className="text-sm text-accent-warning" role="status">
          Your retirement health line is below the Medicare Part B premium of{' '}
          {formatCurrency(MEDICARE.partBMonthly)} a month ({MEDICARE.partBYear}). Most retirees pay
          at least that, plus Part D and out-of-pocket costs.
        </p>
      )}

      {/* ── Category comparison chart ───────────────────────────────────────── */}
      <FintechCard variant="primary">
        <figure aria-labelledby={titleId} className="m-0">
          <h2 id={titleId} className="text-lg font-semibold text-text-primary mb-1">
            Monthly spending by category: today and in retirement
          </h2>

          {hasData ? (
            <>
              <p data-chart-finding="" className="text-sm text-text-secondary mb-4">
                {chartFinding(current, retirement, rows)}
              </p>

              <div data-legend="" className="flex flex-wrap gap-4 mb-3 text-xs text-text-secondary">
                <span className="inline-flex items-center gap-1.5">
                  <svg width="14" height="10" aria-hidden="true">
                    <rect width="14" height="10" rx="2" fill={TODAY_COLOR} />
                  </svg>
                  Today (solid)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <svg width="14" height="10" aria-hidden="true">
                    <defs>
                      <pattern
                        id={`${RET_PATTERN}-key`}
                        width="4"
                        height="4"
                        patternUnits="userSpaceOnUse"
                        patternTransform="rotate(45)"
                      >
                        <rect width="4" height="4" fill={RET_COLOR} />
                        <rect width="1.5" height="4" fill="var(--c-paper)" />
                      </pattern>
                    </defs>
                    <rect width="14" height="10" rx="2" fill={`url(#${RET_PATTERN}-key)`} />
                  </svg>
                  Retirement (striped)
                </span>
              </div>

              {/* The drawn chart is decorative for assistive tech; the table below carries the
                  same numbers. */}
              <div
                aria-hidden="true"
                style={{ height: `${Math.max(220, chartData.length * 48)}px` }}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartData}
                    layout="vertical"
                    margin={{ top: 0, right: 28, left: 0, bottom: 0 }}
                    barCategoryGap="28%"
                    barGap={3}
                  >
                    <defs>
                      <pattern
                        id={RET_PATTERN}
                        width="4"
                        height="4"
                        patternUnits="userSpaceOnUse"
                        patternTransform="rotate(45)"
                      >
                        <rect width="4" height="4" fill={RET_COLOR} />
                        <rect width="1.5" height="4" fill="var(--c-paper)" />
                      </pattern>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="var(--c-line)"
                      horizontal={false}
                    />
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tickCount={5}
                      tickFormatter={(v: number) => formatAxis(v)}
                      tick={{ fill: 'var(--c-muted)', fontSize: 11 }}
                      tickLine={false}
                      axisLine={{ stroke: 'var(--c-control)' }}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      tick={{ fill: 'var(--c-ink2)', fontSize: 11 }}
                      tickLine={false}
                      axisLine={false}
                      width={104}
                    />
                    <Tooltip
                      formatter={(value, name) => [formatMonthly(Number(value)), String(name)]}
                      contentStyle={{
                        backgroundColor: 'var(--c-bg)',
                        border: '1px solid var(--c-line)',
                        borderRadius: '8px',
                        color: 'var(--c-ink)',
                        fontSize: '12px',
                      }}
                    />
                    <Bar
                      dataKey="Today"
                      fill={TODAY_COLOR}
                      radius={[0, 3, 3, 0]}
                      maxBarSize={13}
                      isAnimationActive={false}
                    />
                    <Bar
                      dataKey="Retirement"
                      fill={`url(#${RET_PATTERN})`}
                      stroke={RET_COLOR}
                      radius={[0, 3, 3, 0]}
                      maxBarSize={13}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <details className="mt-4">
                <summary className="cursor-pointer text-sm font-medium text-accent-primary-text">
                  Show as table
                </summary>
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-sm">
                    <caption className="sr-only">
                      Monthly spending by category, today and in retirement
                    </caption>
                    <thead>
                      <tr className="text-left text-text-secondary">
                        <th scope="col" className="py-1.5 pr-4 font-medium">
                          Category
                        </th>
                        <th scope="col" className="py-1.5 pr-4 font-medium text-right">
                          Today
                        </th>
                        <th scope="col" className="py-1.5 font-medium text-right">
                          Retirement
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {chartData.map((d) => (
                        <tr key={d.name} className="border-t border-overlay/5">
                          <th
                            scope="row"
                            className="py-1.5 pr-4 text-left font-normal text-text-primary"
                          >
                            {d.name}
                          </th>
                          <td className="py-1.5 pr-4 text-right font-mono text-text-primary">
                            {formatMonthly(d.Today)}
                          </td>
                          <td className="py-1.5 text-right font-mono text-text-primary">
                            {formatMonthly(d.Retirement)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>

              {/* Summary strip: spending compared to spending (investing is not part of either). */}
              <dl className="mt-5 grid grid-cols-1 sm:grid-cols-3 overflow-hidden rounded-[10px] border border-overlay/10">
                {summary.map((stat, idx) => (
                  <div
                    key={stat.key}
                    className={`px-4 py-3.5 text-center bg-overlay/[0.02] ${idx < 2 ? 'border-b sm:border-b-0 sm:border-r border-overlay/10' : ''}`}
                  >
                    <dt className="text-[0.7rem] uppercase tracking-wider text-text-secondary mb-1">
                      {stat.label}
                    </dt>
                    <dd
                      data-summary={stat.key}
                      className="font-mono text-lg font-bold"
                      style={{
                        color:
                          stat.key === 'retirement'
                            ? 'var(--c-violet-text)'
                            : stat.key === 'change'
                              ? delta > 0
                                ? 'var(--c-warn)'
                                : 'var(--c-money)'
                              : 'var(--c-interactive-text)',
                      }}
                    >
                      {stat.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </>
          ) : (
            <p className="mt-3 flex h-[120px] items-center justify-center rounded-lg border border-dashed border-overlay/10 text-sm text-text-secondary">
              Enter your spending in Step 1 to see a live comparison here.
            </p>
          )}
        </figure>
      </FintechCard>

      {/* ── Sliders ─────────────────────────────────────────────────────────── */}
      <FintechCard variant="info">
        <h2 className="text-lg font-semibold text-text-primary mb-2">Fixed Costs in Retirement</h2>
        <p className="text-sm text-text-secondary mb-6">
          Essentials: housing, transport, food, healthcare, insurance, debt.
        </p>
        <div className="space-y-6">
          {rows
            .filter((r) => COPY[r.key]?.fixed)
            .map((cat) => (
              <CategorySlider key={cat.key} cat={cat} />
            ))}
        </div>
      </FintechCard>

      <FintechCard variant="primary">
        <h2 className="text-lg font-semibold text-text-primary mb-2">
          Guilt-Free Spending in Retirement
        </h2>
        <p className="text-sm text-text-secondary mb-6">
          The fun part: entertainment, dining, personal care, and the rest. Spend here on what you
          love.
        </p>
        <div className="space-y-6">
          {rows
            .filter((r) => !COPY[r.key]?.fixed)
            .map((cat) => (
              <CategorySlider key={cat.key} cat={cat} />
            ))}
        </div>
      </FintechCard>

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
