import { useState, useMemo } from 'react';
import { RangeSlider } from './ui/RangeSlider';
import { CountUp } from './ui/CountUp';
import { formatCurrency, formatLarge } from './results/format';
import { compoundSchedule } from '../stores/compound';

// An interactive "taste" of the tool, right on the landing page: drag the sliders and watch a
// small monthly habit compound. It uses the same effective-monthly convention as the real
// engine (canonical §3: "7%" is a true 7% annual). It is a simplified glimpse (constant return,
// no inflation, before taxes) and says so. The real plan lives in the five steps.

const ANNUAL_RETURN = 0.07;

// Shared formatters (results/format.ts): no local money formatting.
const compact = formatLarge;
const full = formatCurrency;

export function TryItDemo() {
  const [monthly, setMonthly] = useState(500);
  const [years, setYears] = useState(30);

  const { future, contributed, growth, growthPct } = useMemo(() => {
    const last = compoundSchedule(0, monthly, ANNUAL_RETURN, years)[years];
    const fv = last.total;
    const put = last.principal;
    const grown = last.interest;
    return {
      future: fv,
      contributed: put,
      growth: grown,
      growthPct: fv > 0 ? (grown / fv) * 100 : 0,
    };
  }, [monthly, years]);

  return (
    <div
      style={{
        position: 'relative',
        borderRadius: '16px',
        border: '1px solid color-mix(in srgb, var(--c-money) 25%, transparent)',
        background:
          'radial-gradient(ellipse 80% 90% at 50% 0%, color-mix(in srgb, var(--c-money) 8%, transparent) 0%, transparent 70%), color-mix(in srgb, var(--c-overlay) 2%, transparent)',
        padding: '28px 28px 24px',
        overflow: 'hidden',
      }}
    >
      {/* Eyebrow */}
      <div className="text-center mb-1">
        <span
          style={{
            display: 'inline-block',
            padding: '3px 12px',
            borderRadius: '999px',
            border: '1px solid color-mix(in srgb, var(--c-money) 35%, transparent)',
            background: 'color-mix(in srgb, var(--c-money) 8%, transparent)',
            fontSize: '0.65rem',
            letterSpacing: '0.1em',
            color: 'var(--c-money-text)',
            fontWeight: 700,
            textTransform: 'uppercase',
          }}
        >
          Try it
        </span>
      </div>
      <h2 className="text-center text-xl font-semibold text-text-primary mb-1">
        Watch a small habit compound
      </h2>
      <p className="text-center text-sm text-text-secondary mb-6">
        Drag the sliders and the result updates live.
      </p>

      {/* Sliders */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 max-w-2xl mx-auto mb-6">
        <RangeSlider
          label="Invest each month"
          value={monthly}
          onChange={(v) => setMonthly(Math.round(v))}
          min={50}
          max={2500}
          step={50}
          formatValue={formatCurrency}
        />
        <RangeSlider
          label="For how long"
          value={years}
          onChange={(v) => setYears(Math.round(v))}
          min={10}
          max={40}
          step={1}
          formatValue={(v) => `${Math.round(v)} years`}
        />
      </div>

      {/* Result */}
      <div className="text-center mb-5">
        <div className="text-sm text-text-secondary mb-1">could grow to</div>
        <div
          style={{
            fontSize: 'clamp(2.5rem, 7vw, 3.75rem)',
            fontWeight: 800,
            lineHeight: 1,
            color: 'var(--c-money)',
            fontFamily: 'var(--font-mono)',
            letterSpacing: '-0.03em',
          }}
        >
          <CountUp value={future} format={compact} durationMs={500} />
        </div>
        <div className="text-xs text-text-secondary mt-2">
          at a {Math.round(ANNUAL_RETURN * 100)}% average annual return
        </div>
      </div>

      {/* Contributions vs growth bar */}
      <div className="max-w-2xl mx-auto">
        <div
          style={{
            display: 'flex',
            height: '14px',
            borderRadius: '9999px',
            overflow: 'hidden',
            border: '1px solid color-mix(in srgb, var(--c-overlay) 10%, transparent)',
            background: 'var(--c-bg)',
          }}
          role="img"
          aria-label={`Of ${full(future)}, you invest ${full(contributed)} and growth adds ${full(growth)}.`}
        >
          <div
            style={{
              width: `${100 - growthPct}%`,
              background: 'var(--c-interactive)',
              transition: 'width 0.3s ease',
            }}
          />
          <div
            style={{
              width: `${growthPct}%`,
              background: 'var(--c-money)',
              transition: 'width 0.3s ease',
            }}
          />
        </div>
        <div className="flex justify-between mt-2 text-xs">
          <span style={{ color: 'var(--c-interactive-text)' }}>
            You invest <span className="font-mono font-semibold">{full(contributed)}</span>
          </span>
          <span style={{ color: 'var(--c-money-text)' }}>
            Growth adds <span className="font-mono font-semibold">{full(growth)}</span>
          </span>
        </div>
      </div>

      {/* Caveat + nudge */}
      <p className="text-center text-xs text-text-secondary mt-6 max-w-xl mx-auto leading-relaxed">
        This glimpse uses a constant 7% return. Your full plan adds inflation, your own spending,
        Social Security and 1,000 market simulations. All figures are before taxes.
      </p>
    </div>
  );
}
