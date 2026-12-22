import { FintechCard } from './ui/FintechCard';
import { Reveal } from './ui/Reveal';
import { CountUp } from './ui/CountUp';
import { TryItDemo } from './TryItDemo';
import { QuickStart } from './QuickStart';

interface WelcomeProps {
  onStart?: () => void;
}

// Aesthetic 2.0: color encodes meaning, not sequence — the five steps share one quiet
// treatment (emerald numerals on a neutral bubble) instead of the old five-color rainbow.
const steps = [
  { num: '01', title: 'Current Reality', desc: 'Map where your money actually goes today.' },
  { num: '02', title: 'Safety Net', desc: 'An emergency fund and a plan for your debts.' },
  { num: '03', title: 'Retirement Design', desc: 'Picture the life you want in retirement.' },
  { num: '04', title: 'Your Number', desc: 'What you need saved, and when income starts.' },
  { num: '05', title: 'Investment Path', desc: "See if you're on track, and what to do if not." },
  { num: '06', title: 'Summary', desc: 'Your plan and your next moves at a glance.' },
  { num: '07', title: 'Protect', desc: 'Insurance and documents for the people who rely on you.' },
];

const pillars = [
  {
    pill: 'Conscious Spending',
    pillColor: 'var(--c-interactive)',
    arrowColor: 'var(--c-interactive-text)',
    author: 'Ramit Sethi',
    book: 'I Will Teach You To Be Rich',
    url: 'https://www.iwillteachyoutoberich.com',
    insight:
      "Spend extravagantly on what you love. Cut mercilessly on what you don't. Automate the rest.",
  },
  {
    pill: 'Simple Investing',
    pillColor: 'var(--c-money)',
    arrowColor: 'var(--c-money)',
    author: 'JL Collins',
    book: 'The Simple Path to Wealth',
    url: 'https://jlcollinsnh.com',
    insight: 'Low-cost index funds, time and consistency tend to beat clever strategies.',
  },
  {
    pill: 'Behavioral Wisdom',
    pillColor: 'var(--c-violet)', // 3px rule only (non-text, 4.19:1 on Paper); the arrow glyph uses arrowColor
    arrowColor: 'var(--c-violet-text)', // violet as text: 6.52:1 on Paper
    author: 'Morgan Housel',
    book: 'The Psychology of Money',
    url: 'https://www.morganhousel.com',
    insight: 'Wealth is more about behavior than intelligence. Enough-ness matters.',
  },
];

const stats = [
  { count: 7, format: (n: number) => `${Math.round(n)} steps`, label: 'Start to finish' },
  {
    count: 1000,
    format: (n: number) => Math.round(n).toLocaleString('en-US'),
    label: 'Simulated markets per plan',
  },
  { count: 0, format: (n: number) => `${Math.round(n)}`, label: 'Data leaves your browser' },
  { count: 0, format: (n: number) => `$${Math.round(n)}`, label: 'Cost, with no upsells' },
];

export function Welcome({ onStart }: WelcomeProps) {
  return (
    <div className="space-y-12">
      {/* ── Hero Section ─────────────────────────────────────────────────────── */}
      <div
        className="relative text-center py-6 sm:py-12 space-y-5"
        style={{ borderRadius: '24px', overflow: 'hidden' }}
      >
        {/* Eyebrow label */}
        <Reveal>
          <div
            style={{
              display: 'inline-block',
              padding: '4px 14px',
              borderRadius: '999px',
              border: '1px solid color-mix(in srgb, var(--c-interactive) 35%, transparent)',
              background: 'color-mix(in srgb, var(--c-interactive) 8%, transparent)',
              fontSize: '0.75rem',
              letterSpacing: '0.05em',
              color: 'var(--c-interactive-text)',
              fontWeight: 500,
              position: 'relative',
            }}
          >
            Spending · Investing · Behavior
          </div>
        </Reveal>

        {/* Main headline. An h2: the view's one h1 is "Welcome" in the banner. */}
        <Reveal delay={0.08}>
          <h2
            className="text-4xl sm:text-5xl font-bold text-text-primary tracking-tight leading-tight"
            style={{ position: 'relative' }}
          >
            Find your number.
            <br />
            <span style={{ color: 'var(--c-money)' }}>Know what&apos;s enough.</span>
          </h2>
        </Reveal>

        {/* Sub-headline */}
        <Reveal delay={0.16}>
          <p
            className="text-lg max-w-xl mx-auto leading-relaxed"
            style={{ color: 'var(--c-muted)', position: 'relative' }}
          >
            A free plan for your whole household: your safety net, your retirement number, and the
            moves that matter. No accounts. Nothing leaves your browser.
          </p>
        </Reveal>

        {/* CTA Button */}
        <Reveal delay={0.24}>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '12px',
              position: 'relative',
            }}
          >
            {onStart ? (
              <button
                onClick={() => {
                  const heading = document.getElementById('quick-start-heading');
                  heading?.focus({ preventScroll: true });
                  heading?.scrollIntoView({ block: 'center' });
                }}
                type="button"
                className="bg-accent-primary-strong hover:bg-accent-primary-hover"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '14px 32px',
                  borderRadius: '10px',
                  border: 'none',
                  color: '#ffffff',
                  fontSize: '1rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'background 0.2s',
                  letterSpacing: '0.01em',
                }}
              >
                Get a quick estimate{' '}
                <span aria-hidden="true" style={{ fontSize: '1.1rem' }}>
                  →
                </span>
              </button>
            ) : (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 18px',
                  borderRadius: '8px',
                  border: '1px solid color-mix(in srgb, var(--c-overlay) 8%, transparent)',
                  background: 'color-mix(in srgb, var(--c-overlay) 3%, transparent)',
                  color: 'var(--c-muted)',
                  fontSize: '0.875rem',
                }}
              >
                <span style={{ fontSize: '1rem' }}>↓</span>
                Select Step 1 to begin
              </div>
            )}
            <div style={{ fontSize: '0.75rem', color: 'var(--c-muted)' }}>
              {onStart && (
                <button type="button" className="text-sm underline min-h-11" onClick={onStart}>
                  Build a detailed plan
                </button>
              )}
            </div>
          </div>
        </Reveal>
      </div>

      {/* ── Quick start — three questions, a first estimate (Stage 4.1) ────────── */}
      <Reveal>
        <QuickStart onStart={onStart} />
      </Reveal>

      {/* ── Try It — live interactive demo ───────────────────────────────────── */}
      <Reveal>
        <TryItDemo />
      </Reveal>

      {/* ── Stats Strip ──────────────────────────────────────────────────────── */}
      <Reveal>
        {/* 2×2 on phones (4-up crushes the labels under ~640px), 4-up on desktop. Dividers via nth-child. */}
        <style>{`
        .welcome-stats { display: grid; grid-template-columns: repeat(2, 1fr); }
        .welcome-stats > div { border-right: 1px solid color-mix(in srgb, var(--c-overlay) 6%, transparent); border-bottom: 1px solid color-mix(in srgb, var(--c-overlay) 6%, transparent); }
        .welcome-stats > div:nth-child(2n) { border-right: none; }
        .welcome-stats > div:nth-child(n + 3) { border-bottom: none; }
        @media (min-width: 640px) {
          .welcome-stats { grid-template-columns: repeat(4, 1fr); }
          .welcome-stats > div,
          .welcome-stats > div:nth-child(2n),
          .welcome-stats > div:nth-child(n + 3) { border-right: 1px solid color-mix(in srgb, var(--c-overlay) 6%, transparent); border-bottom: none; }
          .welcome-stats > div:last-child { border-right: none; }
        }
      `}</style>
        <div
          className="welcome-stats"
          style={{
            borderRadius: '12px',
            border: '1px solid color-mix(in srgb, var(--c-overlay) 7%, transparent)',
            background: 'color-mix(in srgb, var(--c-overlay) 2%, transparent)',
            overflow: 'hidden',
          }}
        >
          {stats.map((stat) => (
            <div
              key={stat.label}
              style={{
                padding: '18px 12px',
                textAlign: 'center',
              }}
            >
              <div
                className="text-2xl font-bold text-text-primary"
                style={{ fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em' }}
              >
                <CountUp value={stat.count} format={stat.format} />
              </div>
              <div
                style={{
                  fontSize: '0.7rem',
                  color: 'var(--c-muted)',
                  marginTop: '4px',
                  letterSpacing: '0.04em',
                  textTransform: 'uppercase',
                }}
              >
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </Reveal>

      {/* ── How It Works — Numbered Step Flow ────────────────────────────────── */}
      <Reveal>
        <div className="space-y-4">
          <div className="text-center space-y-1">
            <h2 className="text-xl font-semibold text-text-primary">How it works</h2>
            <p style={{ fontSize: '0.875rem', color: 'var(--c-muted)' }}>
              Seven short steps, start to finish. Each one saves as you go.
            </p>
          </div>

          {/* Step cards grid with connecting line */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(7, 1fr)',
              gap: '0',
              position: 'relative',
            }}
            className="step-flow-grid"
          >
            {/* Desktop connecting line */}
            <div
              style={{
                position: 'absolute',
                top: '28px',
                left: '10%',
                right: '10%',
                height: '1px',
                background: 'color-mix(in srgb, var(--c-overlay) 8%, transparent)',
                pointerEvents: 'none',
                zIndex: 0,
              }}
              className="hidden md:block"
            />

            {steps.map((step, idx) => (
              <div
                key={step.num}
                style={{
                  position: 'relative',
                  zIndex: 1,
                  padding:
                    idx === 0
                      ? '20px 16px 20px 20px'
                      : idx === steps.length - 1
                        ? '20px 20px 20px 16px'
                        : '20px 16px',
                  background: 'color-mix(in srgb, var(--c-overlay) 3%, transparent)',
                  border: '1px solid color-mix(in srgb, var(--c-overlay) 7%, transparent)',
                  borderLeft:
                    idx > 0
                      ? '1px solid color-mix(in srgb, var(--c-overlay) 4%, transparent)'
                      : '1px solid color-mix(in srgb, var(--c-overlay) 7%, transparent)',
                  borderRadius:
                    idx === 0 ? '12px 0 0 12px' : idx === steps.length - 1 ? '0 12px 12px 0' : '0',
                  transition: 'background 0.2s, border-color 0.2s',
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLDivElement).style.background =
                    'color-mix(in srgb, var(--c-overlay) 5.5%, transparent)';
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLDivElement).style.background =
                    'color-mix(in srgb, var(--c-overlay) 3%, transparent)';
                }}
              >
                {/* Step number bubble — one quiet treatment for all five (Aesthetic 2.0) */}
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    background: 'color-mix(in srgb, var(--c-overlay) 4%, transparent)',
                    border: '1px solid color-mix(in srgb, var(--c-overlay) 12%, transparent)',
                    marginBottom: '12px',
                  }}
                >
                  <span
                    style={{
                      fontSize: '0.65rem',
                      fontWeight: 600,
                      color: 'var(--c-money)',
                      letterSpacing: '0.05em',
                      fontFamily: 'var(--font-mono)',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {step.num}
                  </span>
                </div>

                <div
                  className="font-semibold text-text-primary"
                  style={{ fontSize: '0.875rem', marginBottom: '6px', lineHeight: 1.3 }}
                >
                  {step.title}
                </div>
                <div
                  style={{
                    fontSize: '0.75rem',
                    color: 'var(--c-muted)',
                    lineHeight: 1.5,
                  }}
                >
                  {step.desc}
                </div>
              </div>
            ))}
          </div>

          {/* Mobile fallback: vertical list (shown below md, grid above) */}
          <style>{`
          @media (max-width: 767px) {
            .step-flow-grid {
              grid-template-columns: 1fr !important;
            }
            .step-flow-grid > div {
              border-radius: 0 !important;
              border-left: 1px solid color-mix(in srgb, var(--c-overlay) 7%, transparent) !important;
              border-top: 1px solid color-mix(in srgb, var(--c-overlay) 4%, transparent) !important;
            }
            .step-flow-grid > div:first-child {
              border-radius: 12px 12px 0 0 !important;
              border-top: 1px solid color-mix(in srgb, var(--c-overlay) 7%, transparent) !important;
            }
            .step-flow-grid > div:last-child {
              border-radius: 0 0 12px 12px !important;
            }
          }
        `}</style>
        </div>
      </Reveal>

      {/* ── Three Pillars Section ─────────────────────────────────────────────── */}
      <div className="space-y-4">
        <div className="text-center space-y-1">
          <h2 className="text-xl font-semibold text-text-primary">
            The philosophy behind this tool
          </h2>
          <p style={{ fontSize: '0.875rem', color: 'var(--c-muted)' }}>
            Three frameworks. One coherent system.
          </p>
          <p style={{ fontSize: '0.75rem', color: 'var(--c-muted)' }}>
            An independent tool that draws on these authors&apos; published work — it has no
            affiliation with, or endorsement from, any of them.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {pillars.map((pillar, idx) => (
            <Reveal key={pillar.pill} delay={idx * 0.1}>
              <FintechCard>
                <div
                  style={{
                    borderLeft: `3px solid ${pillar.pillColor}`,
                    paddingLeft: '16px',
                    marginLeft: '-4px',
                  }}
                >
                  {/* Pill label — neutral chip; the 3px left border carries the category color */}
                  <div
                    style={{
                      display: 'inline-block',
                      padding: '3px 10px',
                      borderRadius: '999px',
                      background: 'color-mix(in srgb, var(--c-overlay) 5%, transparent)',
                      border: '1px solid color-mix(in srgb, var(--c-overlay) 12%, transparent)',
                      fontSize: '0.7rem',
                      fontWeight: 600,
                      color: 'var(--c-ink2)',
                      letterSpacing: '0.05em',
                      textTransform: 'uppercase',
                      marginBottom: '14px',
                    }}
                  >
                    {pillar.pill}
                  </div>

                  {/* Author + book */}
                  <div className="space-y-1 mb-4">
                    <a
                      href={pillar.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${pillar.author}'s website (opens in a new tab)`}
                      className="inline-flex min-h-6 items-center gap-1 font-semibold text-text-primary hover:underline"
                      style={{ fontSize: '0.9rem' }}
                    >
                      {pillar.author}
                      <span
                        aria-hidden="true"
                        style={{ color: pillar.arrowColor, fontSize: '0.8rem' }}
                      >
                        ↗
                      </span>
                    </a>
                    <div
                      style={{
                        fontSize: '0.75rem',
                        color: 'var(--c-muted)',
                        fontStyle: 'italic',
                      }}
                    >
                      {pillar.book}
                    </div>
                  </div>

                  {/* Key insight */}
                  <p
                    style={{
                      fontSize: '0.85rem',
                      color: 'var(--c-muted)',
                      lineHeight: 1.65,
                    }}
                  >
                    {pillar.insight}
                  </p>
                </div>
              </FintechCard>
            </Reveal>
          ))}
        </div>
      </div>

      {/* ── Educational Disclaimer ────────────────────────────────────────────── */}
      <div
        className="rounded-lg text-sm"
        style={{
          border: '1px solid color-mix(in srgb, var(--c-overlay) 7%, transparent)',
          background: 'color-mix(in srgb, var(--c-overlay) 2%, transparent)',
          padding: '16px 20px',
          color: 'var(--c-muted)',
          lineHeight: 1.65,
        }}
      >
        <span style={{ color: 'var(--c-muted)', fontWeight: 600 }}>Educational use only.</span> This
        tool provides estimates to help you think about retirement planning — it is not personalized
        financial advice. Projections run a 1,000-trial Monte Carlo simulation that varies market
        returns each year, so volatility and sequence-of-returns risk are modeled. Investment fees
        are included through your yearly cost setting; income tax in retirement is left out until
        you add a rate. Consider consulting a Certified Financial Planner (CFP) before making major
        financial decisions.{' '}
        <span style={{ color: 'var(--c-muted)' }}>
          Your data stays private. Everything is calculated locally in your browser.
        </span>
      </div>
    </div>
  );
}
