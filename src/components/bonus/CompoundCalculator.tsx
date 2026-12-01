import { useState, useMemo } from 'react';
import { FintechCard } from '../ui/FintechCard';
import { MoneyInput } from '../ui/MoneyInput';
import { RangeSlider } from '../ui/RangeSlider';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { ChartDataTable } from '../results/ChartDataTable';
import { formatAxis, formatCurrency, formatLarge, formatPercent } from '../results/format';

export function CompoundCalculator() {
  // Inputs: Initial, Monthly, Rate (decimal), Years. Local state: a standalone illustration.
  const [initial, setInitial] = useState(10000);
  const [monthly, setMonthly] = useState(500);
  const [rate, setRate] = useState(0.07);
  const [years, setYears] = useState(20);

  // Quick Scenarios handlers (lines 1756 logic)
  const handleScenario = (scenarioRate: number) => {
    setRate(scenarioRate);
  };

  // Calculate compound interest projection
  const projectionData = useMemo(() => {
    const data = [];
    // Effective monthly rate, so a stated "7%" is a true 7% annual ((1+m)^12 = 1+rate), and
    // contributions post at the END of each month: the same conventions as the main plan engine
    // and the Welcome demo (canonical §3, ENG-V-24). This tab is a simplified, standalone
    // illustration; the authoritative projection of your plan is Step 4.
    const monthlyRate = Math.pow(1 + rate, 1 / 12) - 1;

    let currentBalance = initial;
    let totalPrincipal = initial;
    let totalInterest = 0;

    // Add starting point
    data.push({
      year: 0,
      principal: initial,
      interest: 0,
      total: initial,
    });

    // Calculate for each year
    for (let year = 1; year <= years; year++) {
      // Calculate for the 12 months in this year
      for (let month = 1; month <= 12; month++) {
        // Grow the balance for the month, then add the end-of-month contribution.
        const interestEarned = currentBalance * monthlyRate;
        totalInterest += interestEarned;
        currentBalance += interestEarned;

        totalPrincipal += monthly;
        currentBalance += monthly;
      }

      data.push({
        year,
        principal: totalPrincipal,
        interest: totalInterest,
        total: currentBalance,
      });
    }

    return data;
  }, [initial, monthly, rate, years]);

  // Rate is stored as a decimal (0.07); the shared formatter takes a percent value.
  const ratePct = (value: number): string => formatPercent(value * 100);

  // Final values
  const finalData = projectionData[projectionData.length - 1];
  const finalTotal = finalData?.total || 0;
  const finalPrincipal = finalData?.principal || 0;
  const finalInterest = finalData?.interest || 0;

  return (
    <div className="space-y-8">
      {/* Quick Scenario Buttons */}
      <FintechCard variant="primary">
        <h2 className="text-lg font-semibold text-text-primary mb-4">Quick Scenarios</h2>
        <div className="flex flex-wrap gap-4">
          <button
            type="button"
            aria-pressed={rate === 0.05}
            onClick={() => handleScenario(0.05)}
            className={`px-6 py-3 rounded-lg font-medium transition-all ${
              rate === 0.05
                ? 'bg-accent-primary-strong text-white shadow-card'
                : 'bg-background-paper text-text-primary hover:bg-background-subtle'
            }`}
          >
            Conservative (5%)
          </button>
          <button
            type="button"
            aria-pressed={rate === 0.07}
            onClick={() => handleScenario(0.07)}
            className={`px-6 py-3 rounded-lg font-medium transition-all ${
              rate === 0.07
                ? 'bg-accent-primary-strong text-white shadow-card'
                : 'bg-background-paper text-text-primary hover:bg-background-subtle'
            }`}
          >
            Moderate (7%)
          </button>
          <button
            type="button"
            aria-pressed={rate === 0.09}
            onClick={() => handleScenario(0.09)}
            className={`px-6 py-3 rounded-lg font-medium transition-all ${
              rate === 0.09
                ? 'bg-accent-primary-strong text-white shadow-card'
                : 'bg-background-paper text-text-primary hover:bg-background-subtle'
            }`}
          >
            Aggressive (9%)
          </button>
        </div>
      </FintechCard>

      {/* Inputs */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FintechCard variant="info">
          <h2 className="text-lg font-semibold text-text-primary mb-4">Investment Inputs</h2>
          <div className="space-y-4">
            <MoneyInput
              label="Initial Investment"
              helperText="Starting amount"
              value={initial}
              onChange={setInitial}
            />
            <MoneyInput
              label="Monthly Contribution"
              helperText="Amount added each month"
              value={monthly}
              onChange={setMonthly}
            />
          </div>
        </FintechCard>

        <FintechCard variant="primary">
          <h2 className="text-lg font-semibold text-text-primary mb-4">Growth Parameters</h2>
          <div className="space-y-4">
            <RangeSlider
              label="Annual Return Rate"
              value={rate}
              onChange={setRate}
              min={0}
              max={0.15}
              step={0.001}
              formatValue={ratePct}
              helperText={`Current rate: ${ratePct(rate)}`}
            />
            <RangeSlider
              label="Years"
              value={years}
              onChange={setYears}
              min={1}
              max={50}
              step={1}
              formatValue={(val) => `${Math.round(val)} years`}
              helperText={`Investment period: ${years} years`}
            />
          </div>
        </FintechCard>
      </div>

      {/* Results Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <FintechCard variant="info">
          <div className="text-sm text-text-secondary mb-2">Total Principal</div>
          <div className="text-2xl font-bold text-text-primary font-mono">
            {formatCurrency(finalPrincipal)}
          </div>
        </FintechCard>
        <FintechCard variant="success">
          <div className="text-sm text-text-secondary mb-2">Interest Earned</div>
          <div className="text-2xl font-bold text-text-primary font-mono">
            {formatCurrency(finalInterest)}
          </div>
        </FintechCard>
        <FintechCard variant="primary">
          <div className="text-sm text-text-secondary mb-2">Final Value</div>
          <div className="text-2xl font-bold text-text-primary font-mono">
            {formatCurrency(finalTotal)}
          </div>
        </FintechCard>
      </div>

      {/* Stacked Area Chart */}
      <FintechCard variant="primary">
        <figure aria-labelledby="compound-chart-title" aria-describedby="compound-chart-finding">
          <h2 id="compound-chart-title" className="text-lg font-semibold text-text-primary mb-1">
            Growth Over Time
          </h2>
          <p className="text-sm text-text-secondary mb-2">
            What you put in and what growth adds, by year. Years run along the bottom; the balance
            runs up the side.
          </p>
          <p id="compound-chart-finding" className="text-sm text-text-primary mb-4">
            After {years} years the balance reaches about {formatLarge(finalTotal)}:{' '}
            {formatLarge(finalPrincipal)} you put in and {formatLarge(finalInterest)} of growth.
          </p>
          <div className="mb-3 flex flex-wrap gap-5 text-xs" style={{ color: '#cbd5e1' }}>
            <div className="flex items-center gap-2">
              <span
                aria-hidden="true"
                style={{ width: 10, height: 10, borderRadius: 999, background: '#3b82f6' }}
              />
              Total principal
            </div>
            <div className="flex items-center gap-2">
              <span
                aria-hidden="true"
                style={{ width: 10, height: 10, borderRadius: 999, background: '#10b981' }}
              />
              Growth (interest earned)
            </div>
          </div>
          <div className="h-96">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={projectionData} margin={{ top: 10, right: 16, left: 8, bottom: 8 }}>
                <defs>
                  <linearGradient id="colorPrincipal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorInterest" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.8} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1d2a44" />
                <XAxis
                  dataKey="year"
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                  tickLine={{ stroke: '#1d2a44' }}
                />
                <YAxis
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                  tickLine={{ stroke: '#1d2a44' }}
                  tickFormatter={formatAxis}
                  width={64}
                />
                <Tooltip
                  formatter={(value: number | undefined) =>
                    value !== undefined ? formatCurrency(value) : ''
                  }
                  labelFormatter={(label) => `Year ${String(label)}`}
                  contentStyle={{
                    backgroundColor: '#101828',
                    border: '1px solid #1d2a44',
                    borderRadius: '8px',
                    color: '#f8fafc',
                  }}
                  labelStyle={{ color: '#f8fafc' }}
                />
                <Area
                  type="monotone"
                  dataKey="principal"
                  stackId="1"
                  stroke="#3b82f6"
                  fillOpacity={1}
                  fill="url(#colorPrincipal)"
                  name="Total Principal"
                />
                <Area
                  type="monotone"
                  dataKey="interest"
                  stackId="1"
                  stroke="#10b981"
                  fillOpacity={1}
                  fill="url(#colorInterest)"
                  name="Interest Earned"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <ChartDataTable
            caption="Balance by year, rounded"
            columns={['Year', 'Total principal', 'Growth', 'Balance']}
            rows={projectionData.map((d) => [
              String(d.year),
              formatCurrency(d.principal),
              formatCurrency(d.interest),
              formatCurrency(d.total),
            ])}
          />
        </figure>
      </FintechCard>

      {/* Rule of 72 */}
      <FintechCard variant="info">
        <h2 className="text-lg font-semibold text-text-primary mb-2">Rule of 72</h2>
        <p className="text-sm text-text-secondary">
          Your investment would double about every{' '}
          <span className="font-bold text-text-primary font-mono">
            {rate > 0 ? `${(72 / (rate * 100)).toFixed(1)} years` : '—'}
          </span>{' '}
          at a {ratePct(rate)} annual return rate.
        </p>
      </FintechCard>

      {/* Educational disclaimer (canonical §8 — every projection is a labeled estimate) */}
      <div
        className="rounded-lg text-sm"
        style={{
          border: '1px solid rgba(255,255,255,0.07)',
          background: 'rgba(255,255,255,0.02)',
          padding: '14px 18px',
          color: '#94a3b8',
          lineHeight: 1.6,
        }}
      >
        A simplified illustration: it assumes the same return every year, which real markets never
        deliver. Treat the result as an estimate. Contributions are added at the end of each month,
        as in your plan. For the actual projection of your retirement plan, use Step 4 — it runs
        1,000 market simulations on your real numbers.
      </div>
    </div>
  );
}
