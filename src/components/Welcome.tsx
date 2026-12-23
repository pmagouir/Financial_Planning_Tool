import { useEffect, useRef, useState } from 'react';
import { inputs, results } from '../stores/financialPlan';
import { FintechCard } from './ui/FintechCard';
import { ClipboardList, LifeBuoy, ShieldCheck } from 'lucide-react';
import { Reveal } from './ui/Reveal';
import { Button } from './ui/Button';
import { NumberStory } from './story/NumberStory';
import { QuickStart } from './QuickStart';
import { WelcomeScene } from './WelcomeScene';
import '../styles/welcome.css';

interface WelcomeProps {
  onStart?: () => void;
}

// Aesthetic 2.0: color encodes meaning, not sequence — every step shares one quiet
// treatment (a money-green numeral or icon on a neutral bubble). Names, numbers and icons match
// the menu in NavigationTabs: only the four planning steps carry a number.
const steps = [
  { mark: '1', title: 'Current Reality', desc: 'Map where your money actually goes today.' },
  { mark: LifeBuoy, title: 'Safety Net', desc: 'An emergency fund and a plan for your debts.' },
  { mark: '2', title: 'Retirement Design', desc: 'Picture the life you want in retirement.' },
  { mark: '3', title: 'Your Number', desc: 'What you need saved, and when income starts.' },
  { mark: '4', title: 'Investment Path', desc: "See if you're on track, and what to do if not." },
  { mark: ClipboardList, title: 'Summary', desc: 'Your plan and your next moves at a glance.' },
  {
    mark: ShieldCheck,
    title: 'Insurance & Estate',
    desc: 'Insurance and documents for the people who rely on you.',
  },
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

// A saved plan means the visitor has met the number before, so the story starts closed.
const hasPlan = () => inputs.get().currentAge > 0 || results.get().currentMonthlySpend > 0;

const headingTop = () =>
  document.getElementById('quick-start-heading')?.getBoundingClientRect().top;

export function Welcome({ onStart }: WelcomeProps) {
  // Open on the server and for a first visit. Decided once, after mount, so entering an age in the
  // form below never closes the story above it.
  const [storyOpen, setStoryOpen] = useState(true);
  const story = useRef<HTMLDivElement>(null);
  // Closing takes thousands of pixels off the page, so on a reload the browser's own scroll position
  // lands well past the form. Note where the form stands as the reader scrolls, in this tab's history
  // entry (nothing is stored), and put it back there once the story has closed.
  const formTop = useRef<number | null>(null);
  useEffect(() => {
    let timer = 0;
    const note = () => {
      clearTimeout(timer);
      // After scrolling settles. Chromium drops a note made while the page is going away.
      timer = window.setTimeout(() => {
        const top = scrollY > 0 ? headingTop() : undefined;
        history.replaceState({ ...history.state, formTop: top }, '');
      }, 150);
    };
    // Not before the browser and the effect below have settled on where the page opens.
    const start = window.setTimeout(
      () => addEventListener('scroll', note, { passive: true }),
      1000
    );
    return () => {
      clearTimeout(start);
      clearTimeout(timer);
      removeEventListener('scroll', note);
    };
  }, []);
  useEffect(() => {
    if (!hasPlan()) return;
    const close = () => {
      const top: unknown = history.state?.formTop;
      formTop.current = typeof top === 'number' ? top : null;
      setStoryOpen(false);
    };
    // The browser restores its own position by the load event, so move after that.
    if (document.readyState === 'complete') {
      close();
      return;
    }
    addEventListener('load', close, { once: true });
    return () => removeEventListener('load', close);
  }, []);
  useEffect(() => {
    if (storyOpen || formTop.current === null) return;
    const now = headingTop();
    if (now !== undefined) scrollBy({ top: now - formTop.current, behavior: 'instant' });
    formTop.current = null;
  }, [storyOpen]);

  const showStory = () => {
    const first = story.current?.querySelector<HTMLElement>('[data-beat] h2');
    first?.focus({ preventScroll: true });
    first?.closest('[data-beat]')?.scrollIntoView();
  };
  const goToForm = () => {
    const heading = document.getElementById('quick-start-heading');
    heading?.focus({ preventScroll: true });
    heading?.scrollIntoView({ block: 'center' });
  };

  return (
    <div className="space-y-12">
      {/* ── Hero Section ─────────────────────────────────────────────────────── */}
      <div className="welcome-hero">
        <div className="welcome-words space-y-5 [@media(max-height:600px)]:space-y-3">
          {/* Main headline. An h2: the view's one h1 is "Welcome" in the banner. */}
          <Reveal delay={0.08}>
            <h2
              className="text-4xl sm:text-5xl xl:text-6xl [@media(max-height:600px)]:text-3xl font-bold text-text-primary tracking-tight leading-tight"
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
              Your number is what you need saved before you can stop working. See how it&apos;s
              made, then find yours.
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
                  onClick={goToForm}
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
              {storyOpen && (
                <button
                  type="button"
                  className="text-sm underline min-h-11"
                  style={{ color: 'var(--c-interactive-text)' }}
                  onClick={showStory}
                >
                  See how it works
                </button>
              )}
              <p className="text-sm" style={{ color: 'var(--c-muted)' }}>
                No accounts. Nothing leaves your browser.
              </p>
            </div>
          </Reveal>
        </div>
        <WelcomeScene />
      </div>

      {/* ── The story — how the number is made, for someone who has never made a plan ──────── */}
      <div ref={story} style={storyOpen ? { marginTop: 0 } : undefined}>
        {storyOpen ? (
          <NumberStory onSkip={goToForm} />
        ) : (
          <div className="text-center">
            <Button variant="ghost" onClick={() => setStoryOpen(true)}>
              See how the number works
            </Button>
          </div>
        )}
      </div>

      {/* ── Quick start — three questions, a first estimate (Stage 4.1) ────────── */}
      <Reveal>
        <QuickStart onStart={onStart} />
      </Reveal>

      {/* ── How It Works — Numbered Step Flow ────────────────────────────────── */}
      <Reveal>
        <div className="space-y-4">
          <div className="text-center space-y-1">
            <h2 className="text-xl font-semibold text-text-primary">How it works</h2>
            <p style={{ fontSize: '0.875rem', color: 'var(--c-muted)' }}>
              Four numbered steps, plus a safety net, a summary and an insurance checklist. Each one
              saves as you go.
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
              className="hidden lg:block"
            />

            {steps.map((step, idx) => (
              <div
                key={step.title}
                data-step={step.title}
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
                {/* Step number bubble — or the menu icon for the three without a number */}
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
                  {typeof step.mark === 'string' ? (
                    <span
                      style={{
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        color: 'var(--c-money)',
                        fontFamily: 'var(--font-mono)',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      <span className="sr-only">Step </span>
                      {step.mark}
                    </span>
                  ) : (
                    <step.mark
                      size={15}
                      strokeWidth={1.75}
                      aria-hidden="true"
                      style={{ color: 'var(--c-money)' }}
                    />
                  )}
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

          {/* Mobile fallback: vertical list (shown below 1024px, since the sidebar takes 256px) */}
          <style>{`
          @media (max-width: 1023px) {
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
