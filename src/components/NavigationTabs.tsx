import { simulationLabel } from './results/confidence';
import { useState, useRef, useEffect, lazy, Suspense } from 'react';
import type { ComponentType } from 'react';
import { useStore } from '@nanostores/react';
import { clsx } from 'clsx';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Home,
  Wallet,
  LifeBuoy,
  Compass,
  Target,
  TrendingUp,
  ClipboardList,
  ShieldCheck,
  Calculator,
  BookOpen,
  Ruler,
  MoreHorizontal,
  type LucideIcon,
} from 'lucide-react';
import { Step1_CurrentReality } from './Step1_CurrentReality';
import { SafetyNet } from './SafetyNet';
import { Step3_YourNumber } from './calculator/Step3_YourNumber';
import { Resources } from './bonus/Resources';
import { Methodology } from './Methodology';
import { ProtectionChecklist } from './ProtectionChecklist';
import { Welcome } from './Welcome';
import { inputs, results, reserveOutcome } from '../stores/financialPlan';
import { resetPlan, setRetirementSpend } from '../stores/planData';
import { ErrorBoundary } from './ui/ErrorBoundary';
import { ThemeToggle } from './ui/ThemeToggle';
import { PlanComparison } from './results/PlanComparison';
import { formatMonthly, cash } from './results/format';
import { Button } from './ui/Button';
import { PlanTracker } from './results/PlanTracker';
import { usePlanData, PlanDataList } from './ui/PlanData';

// Recharts is the heaviest dependency (~370 kB). The four chart-bearing screens are
// lazy-loaded so Recharts splits into on-demand chunks and the initial load
// (Welcome / Step 1 / Step 3 / Methodology — none of which chart) stays light.
//
// React.lazy remembers a failed download forever, so each screen can be re-created: "Try again"
// on the error boundary calls resetLazyScreens() and the next render downloads the chunk afresh.
function retryableLazy<P extends object>(loader: () => Promise<{ default: ComponentType<P> }>) {
  let Loaded = lazy(loader);
  function Screen(props: P) {
    return <Loaded {...props} />;
  }
  return { Screen, reset: () => (Loaded = lazy(loader)) };
}

const step2 = retryableLazy<{ onNext?: () => void }>(() =>
  import('./Step2_RetirementDesign').then((m) => ({ default: m.Step2_RetirementDesign }))
);
const step4 = retryableLazy<{ onNext?: () => void }>(() =>
  import('./Step4_InvestmentPath').then((m) => ({ default: m.Step4_InvestmentPath }))
);
const step5 = retryableLazy<{ onEditPlan?: () => void }>(() =>
  import('./Step5_Summary').then((m) => ({ default: m.Step5_Summary }))
);
const compound = retryableLazy<object>(() =>
  import('./bonus/CompoundCalculator').then((m) => ({ default: m.CompoundCalculator }))
);
const Step2_RetirementDesign = step2.Screen;
const Step4_InvestmentPath = step4.Screen;
const Step5_Summary = step5.Screen;
const CompoundCalculator = compound.Screen;
const resetLazyScreens = () => [step2, step4, step5, compound].forEach((s) => s.reset());

type TabId =
  | 'welcome'
  | 'step1'
  | 'safety'
  | 'step2'
  | 'step3'
  | 'step4'
  | 'summary'
  | 'checklist'
  | 'compound'
  | 'resources'
  | 'methodology'
  | 'divider';

interface Tab {
  id: TabId;
  label: string;
  shortLabel: string; // for bottom nav
  icon: LucideIcon | null; // stroke icons (Aesthetic 2.0) — emoji retired
  isDivider?: boolean;
  isBonus?: boolean;
}

const tabs: Tab[] = [
  { id: 'welcome', label: 'Welcome', shortLabel: 'Home', icon: Home },
  { id: 'step1', label: 'Step 1: Current Reality', shortLabel: 'Reality', icon: Wallet },
  { id: 'safety', label: 'Safety Net', shortLabel: 'Safety', icon: LifeBuoy },
  { id: 'step2', label: 'Step 2: Retirement Design', shortLabel: 'Design', icon: Compass },
  { id: 'step3', label: 'Step 3: Your Number', shortLabel: 'Number', icon: Target },
  { id: 'step4', label: 'Step 4: Investment Path', shortLabel: 'Invest', icon: TrendingUp },
  { id: 'summary', label: 'Summary', shortLabel: 'Summary', icon: ClipboardList },
  { id: 'checklist', label: 'Insurance & Estate', shortLabel: 'Protect', icon: ShieldCheck },
  { id: 'divider', label: '', shortLabel: '', icon: null, isDivider: true },
  {
    id: 'compound',
    label: 'Bonus: Compound Calc',
    shortLabel: 'Compound',
    icon: Calculator,
    isBonus: true,
  },
  {
    id: 'resources',
    label: 'Bonus: Resources',
    shortLabel: 'Resources',
    icon: BookOpen,
    isBonus: true,
  },
  { id: 'methodology', label: 'Methodology', shortLabel: 'Method', icon: Ruler, isBonus: true },
];

// Core nav tabs shown in the bottom mobile nav (no divider/bonus)
const mobileNavTabs = tabs.filter((t) => !t.isDivider && !t.isBonus);

// Bonus pages — reached on desktop via the sidebar, on mobile via the header overflow menu.
const bonusTabs = tabs.filter((t) => t.isBonus);

// Navigation order for "Next Step" flow
const navOrder: TabId[] = [
  'welcome',
  'step1',
  'safety',
  'step2',
  'step3',
  'step4',
  'summary',
  'checklist',
];

const getPageTitle = (tabId: TabId): string => {
  const tab = tabs.find((t) => t.id === tabId);
  if (!tab || tab.isDivider) return 'Enough Plan';
  return tab.label;
};

export function NavigationTabs() {
  const [activeTab, setActiveTab] = useState<TabId>('welcome');
  // Bumped by the error boundary's "Try again" so the failed view mounts fresh.
  const [attempt, setAttempt] = useState(0);
  // Mobile-only overflow menu: the bottom nav holds the core steps, so the bonus pages
  // (which the desktop sidebar lists) reach the phone through this header menu instead.
  const [menuOpen, setMenuOpen] = useState(false);
  const i = useStore(inputs);
  const res = useStore(results);
  const [reviewed, setReviewed] = useState<string | null>(null);
  const reviewKey = [
    i.takeHomePay,
    res.currentMonthlySpend,
    res.retirementMonthlySpend,
    res.unallocated,
  ].join('|');

  const isResult = activeTab === 'step3' || activeTab === 'step4' || activeTab === 'summary';
  const reduceMotion = useReducedMotion();
  const planData = usePlanData();

  // Completion dots depend on saved values the server cannot see, so they render after mount
  // (no hydration mismatch for a returning user — QA-R-25).
  const [mounted, setMounted] = useState(false);
  const pending = mounted && res.reviewSpending && reviewed !== reviewKey;
  const alternate = pending && isResult ? reserveOutcome() : null;
  useEffect(() => setMounted(true), []);

  // Focus management (WCAG 2.4.3): when a step is chosen, focus moves to the view's one h1 in the
  // banner. Arrow keys inside the tablist keep focus on the tabs (APG). New views start at the top.
  const headingRef = useRef<HTMLHeadingElement>(null);
  const panelStart = useRef<HTMLDivElement>(null);
  const focusHeadingNext = useRef(false);
  // Reveal the new panel only if its opening content is hidden by the sticky banner.
  // Leave document position alone on mount and while editing.
  const lastView = useRef(activeTab);
  useEffect(() => {
    if (lastView.current === activeTab) return;
    lastView.current = activeTab;
    const start = panelStart.current;
    const header = headingRef.current?.closest('header');
    if (!start || !header) return;
    const edge = header.getBoundingClientRect().bottom;
    if (start.getBoundingClientRect().top < edge) {
      start.style.scrollMarginTop = edge + 12 + 'px';
      start.scrollIntoView?.({ block: 'nearest', behavior: 'instant' });
    }
  }, [activeTab]);
  useEffect(() => {
    if (!focusHeadingNext.current) return;
    focusHeadingNext.current = false;
    headingRef.current?.focus();
  }, [activeTab]);

  const goTo = (id: TabId) => {
    setMenuOpen(false);
    focusHeadingNext.current = true;
    setActiveTab(id);
    if (id === activeTab) {
      focusHeadingNext.current = false;
      headingRef.current?.focus();
    }
  };

  // Roving-tabindex focus targets per surface (desktop sidebar / mobile bar).
  const desktopTabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const mobileTabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const desktopTabOrder = tabs.filter((t) => !t.isDivider).map((t) => t.id);
  const mobileTabOrder = mobileNavTabs.map((t) => t.id);

  const handleNext = () => {
    const currentIndex = navOrder.indexOf(activeTab);
    if (currentIndex !== -1 && currentIndex < navOrder.length - 1) {
      goTo(navOrder[currentIndex + 1]);
    }
  };

  // WAI-ARIA APG Tabs keyboard model: arrows move + activate (automatic activation),
  // Home/End jump to ends, and focus follows the selection (focus management).
  const handleTablistKeyDown = (
    e: React.KeyboardEvent,
    order: TabId[],
    orientation: 'vertical' | 'horizontal',
    refs: React.MutableRefObject<Record<string, HTMLButtonElement | null>>
  ) => {
    const nextKey = orientation === 'vertical' ? 'ArrowDown' : 'ArrowRight';
    const prevKey = orientation === 'vertical' ? 'ArrowUp' : 'ArrowLeft';
    const idx = order.indexOf(activeTab);
    let next: number | null = null;
    if (e.key === nextKey) next = (idx + 1) % order.length;
    else if (e.key === prevKey) next = (idx - 1 + order.length) % order.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = order.length - 1;
    if (next === null) return;
    e.preventDefault();
    const nextId = order[next];
    setActiveTab(nextId);
    refs.current[nextId]?.focus();
  };

  // Truthful completion (QA-R-10): a step is complete only when its own inputs are entered, so a
  // blank plan shows no dots.
  const step1Complete = mounted && i.takeHomePay > 0 && res.currentMonthlySpend > 0;
  const step2Complete = mounted && res.planReady && !pending;
  const step3Complete = mounted && res.planReady && !pending;
  const step4Complete = mounted && (i.monthlyContrib > 0 || i.currentPortfolio > 0);

  const getCompletionDot = (tabId: TabId): boolean => {
    switch (tabId) {
      case 'step1':
        return step1Complete;
      case 'step2':
        return step2Complete;
      case 'step3':
        return step3Complete;
      case 'step4':
        return step4Complete;
      default:
        return false;
    }
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'welcome':
        return <Welcome onStart={handleNext} />;
      case 'step1':
        return <Step1_CurrentReality onNext={handleNext} />;
      case 'safety':
        return <SafetyNet onNext={handleNext} />;
      case 'step2':
        return <Step2_RetirementDesign onNext={handleNext} />;
      case 'step3':
        return <Step3_YourNumber onNext={handleNext} onEditPlan={() => goTo('step1')} />;
      case 'step4':
        return <Step4_InvestmentPath onNext={handleNext} />;
      case 'summary':
        return <Step5_Summary onEditPlan={() => goTo('step1')} />;
      case 'checklist':
        return <ProtectionChecklist />;
      case 'compound':
        return <CompoundCalculator />;
      case 'resources':
        return <Resources />;
      case 'methodology':
        return <Methodology />;
      default:
        return <Welcome />;
    }
  };

  return (
    <>
      {/* ── Responsive layout ──────────────────────────────────────────────── */}
      <style>{`
        .main-content-area :is(input,summary,button,select) {scroll-margin-top: 11rem;scroll-margin-bottom: 6rem}
        /* Mobile: hide sidebar, show bottom nav, tighten padding, clear the bottom bar */
        @media (max-width: 639px) {
          .nav-sidebar { display: none !important; }
          .mobile-bottom-nav { display: flex !important; }
          /* Reclaim horizontal space (was p-8 = 32px) and leave room for the 64px bottom nav */
          .main-content-area { padding: 20px 16px 88px !important; }
          .main-top-header .px-8 { padding-left: 16px !important; padding-right: 16px !important; }
          .main-top-header h1 { font-size: 1.25rem !important; }
        }
        /* Desktop: show sidebar, hide bottom nav */
        @media (min-width: 640px) {
          .nav-sidebar { display: flex !important; }
          .mobile-bottom-nav { display: none !important; }
        }
      `}</style>

      <div className="flex min-h-screen">
        {/* ── Left Sidebar (desktop) ────────────────────────────────────────── */}
        <aside className="nav-sidebar w-64 flex-shrink-0 border-r border-overlay/5 bg-background-paper/30 backdrop-blur-md print:hidden">
          <nav aria-label="Primary" className="sticky top-0 h-screen overflow-y-auto p-6">
            {/* App name, not a heading: each view's one h1 is the step name in the banner. */}
            <div className="mb-8 pb-6 border-b border-overlay/5">
              <p className="font-serif text-2xl font-semibold text-text-primary tracking-tight">
                Enough Plan
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Planning steps"
              aria-orientation="vertical"
              className="space-y-1"
            >
              {tabs.map((tab) => {
                if (tab.isDivider) {
                  return (
                    <div
                      key="divider"
                      role="presentation"
                      className="my-4 border-t border-overlay/5"
                    />
                  );
                }

                const isActive = activeTab === tab.id;
                const isComplete = getCompletionDot(tab.id);

                return (
                  <button
                    key={tab.id}
                    role="tab"
                    id={`tab-d-${tab.id}`}
                    aria-selected={isActive}
                    aria-controls="tabpanel-main"
                    tabIndex={isActive ? 0 : -1}
                    ref={(el) => {
                      desktopTabRefs.current[tab.id] = el;
                    }}
                    onClick={() => goTo(tab.id as TabId)}
                    onKeyDown={(e) =>
                      handleTablistKeyDown(e, desktopTabOrder, 'vertical', desktopTabRefs)
                    }
                    className={clsx(
                      'w-full flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-lg transition-all duration-200 relative group',
                      // Active label var(--c-interactive-text) on its blue tint is 5.74:1 (was var(--c-interactive), 3.97:1).
                      isActive
                        ? 'bg-accent-primary/20 text-accent-primary-text'
                        : 'text-text-secondary hover:text-accent-primary-text'
                    )}
                  >
                    {tab.icon && (
                      <tab.icon
                        size={17}
                        strokeWidth={1.75}
                        className="flex-shrink-0"
                        aria-hidden="true"
                      />
                    )}
                    <span className="text-left flex-1">{tab.label}</span>
                    {isComplete && (
                      <span
                        role="img"
                        aria-label="Complete"
                        className="w-2 h-2 rounded-full flex-shrink-0"
                        style={{ backgroundColor: 'var(--c-money)' }}
                      />
                    )}
                    {!isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 rounded-lg bg-accent-primary/0 group-hover:bg-accent-primary/5 transition-all duration-200"
                      />
                    )}
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-accent-primary rounded-r-full"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mt-8 pt-6 border-t border-overlay/5">
              <PlanDataList controls={planData} />
              <div className="mt-2">
                <ThemeToggle />
              </div>
            </div>
          </nav>
        </aside>

        {/* ── Main Content ──────────────────────────────────────────────────── */}
        <main className="flex-1 min-w-0">
          <header className="main-top-header sticky top-0 z-10 border-b border-overlay/10 bg-background print:hidden">
            <div className="px-8 py-4 max-w-6xl mx-auto flex items-center justify-between gap-3">
              <h1
                ref={headingRef}
                tabIndex={-1}
                className="text-3xl font-semibold text-text-primary tracking-tight truncate min-w-0 focus:outline-none"
              >
                {getPageTitle(activeTab)}
              </h1>

              {/* Mobile-only overflow menu — bonus pages live in the sidebar on desktop (sm:hidden) */}
              <div className="relative shrink-0 sm:hidden">
                <button
                  type="button"
                  aria-haspopup="true"
                  aria-expanded={menuOpen}
                  aria-label="More pages"
                  onClick={() => setMenuOpen((o) => !o)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setMenuOpen(false);
                  }}
                  className="flex items-center gap-1.5 rounded-lg border border-overlay/10 bg-overlay/5 px-3 py-2 text-sm font-medium text-text-secondary active:bg-overlay/10"
                >
                  <MoreHorizontal size={16} strokeWidth={1.75} aria-hidden="true" />
                  More
                </button>

                {menuOpen && (
                  <>
                    {/* tap-away backdrop */}
                    <div
                      className="fixed inset-0 z-40"
                      aria-hidden="true"
                      onClick={() => setMenuOpen(false)}
                    />
                    <div
                      role="menu"
                      aria-label="More pages"
                      className="absolute right-0 mt-2 w-60 z-50 rounded-xl border border-overlay/10 bg-background-paper shadow-card overflow-hidden"
                    >
                      {bonusTabs.map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setMenuOpen(false);
                            goTo(tab.id as TabId);
                          }}
                          className={clsx(
                            'w-full flex items-center gap-3 px-4 py-3 text-sm text-left transition-colors',
                            activeTab === tab.id
                              ? 'bg-accent-primary/15 text-accent-primary-text'
                              : 'text-text-secondary hover:bg-overlay/5 hover:text-accent-primary-text'
                          )}
                        >
                          {tab.icon && <tab.icon size={17} strokeWidth={1.75} aria-hidden="true" />}
                          <span>{tab.label.replace('Bonus: ', '')}</span>
                        </button>
                      ))}
                      <div role="separator" className="border-t border-overlay/10" />
                      <ThemeToggle
                        asMenuItem
                        onDone={() => setMenuOpen(false)}
                        className="w-full flex items-center gap-3 px-4 py-3 text-sm text-left text-text-secondary transition-colors hover:bg-overlay/5 hover:text-text-primary"
                      />
                      {[
                        { label: 'Export my plan', run: planData.exportFile },
                        { label: 'Import a plan', run: planData.chooseImportFile },
                        { label: 'Delete all my data', run: planData.requestDelete },
                      ].map((action) => (
                        <button
                          key={action.label}
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setMenuOpen(false);
                            action.run();
                          }}
                          className="w-full px-4 py-3 text-sm text-left text-text-secondary transition-colors hover:bg-overlay/5 hover:text-text-primary"
                        >
                          {action.label}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
            {activeTab === 'step1' ? (
              <AllocationBar />
            ) : (
              activeTab !== 'welcome' && !pending && <PlanTracker />
            )}
          </header>

          <div className="main-content-area relative min-h-[calc(100vh-72px)] p-8">
            <div className="max-w-6xl mx-auto">{planData.notice}</div>
            {/* No tabIndex on the panel: an invisible focus stop helped no one. Focus moves to the
                banner h1 on a step change instead. */}
            <div
              id="tabpanel-main"
              role="tabpanel"
              aria-labelledby={`tab-d-${activeTab}`}
              className="max-w-6xl mx-auto"
            >
              <div ref={panelStart} aria-hidden="true" style={{ height: 1 }} />
              {/* Transform-only, no exit-wait (errors.md row 10): the new tab mounts immediately at
                  full opacity and slides 16px into place. Content is never invisible and never blocked
                  on an animation frame (throttled rAF in background tabs) — same rule as Reveal. */}
              <motion.div
                key={activeTab}
                initial={reduceMotion ? false : { x: 16 }}
                animate={{ x: 0 }}
                transition={reduceMotion ? { duration: 0 } : { duration: 0.25, ease: 'easeOut' }}
              >
                {/* One boundary per view and attempt: a render error or a failed chunk download
                    shows a recover screen while the navigation stays usable (QA-R-04). */}
                <ErrorBoundary
                  key={`${activeTab}:${attempt}`}
                  onRetry={() => {
                    resetLazyScreens();
                    setAttempt((a) => a + 1);
                  }}
                  onResetPlan={() => {
                    resetPlan();
                    resetLazyScreens();
                    setAttempt((a) => a + 1);
                  }}
                >
                  {/* Welcome loads nothing lazily, and React hides a large Suspense boundary behind its
                      fallback in the server HTML until scripts run. So it renders without one. */}
                  {activeTab === 'welcome' ? (
                    renderContent()
                  ) : (
                    <Suspense
                      fallback={
                        <div
                          className="py-20 text-center text-sm text-text-secondary"
                          role="status"
                        >
                          Loading…
                        </div>
                      }
                    >
                      {pending && isResult ? (
                        <section className="space-y-4 rounded-2xl border border-overlay/10 p-6">
                          <h2 className="text-2xl font-semibold">Is your spending complete?</h2>
                          <p>
                            You’ve listed {formatMonthly(res.currentMonthlySpend)} in current
                            spending. Another {formatMonthly(res.unallocated)} is unassigned.
                            Missing bills could make your outlook look better than it is.
                          </p>
                          <div className="grid gap-3 sm:grid-cols-2">
                            <div className="rounded-xl border border-overlay/20 p-4">
                              <h3>Current retirement budget</h3>
                              <strong>{formatMonthly(res.retirementMonthlySpend)}</strong>
                              {res.planReady && res.resultsValid && !res.planToAgeTooLow && (
                                <p>
                                  Provisional · {simulationLabel(res.successProbability)}{' '}
                                  simulations last through age {i.planToAge}
                                </p>
                              )}
                            </div>
                            {res.reserve > 0 && (
                              <div className="rounded-xl border border-overlay/20 p-4">
                                <h3>Keep room for unlisted bills</h3>
                                <strong>{formatMonthly(res.estimatedLifestyle)}</strong>
                                {alternate !== null && (
                                  <p>
                                    Provisional · {simulationLabel(alternate)} simulations last
                                    through age {i.planToAge}
                                  </p>
                                )}
                                <p>
                                  Adds {formatMonthly(res.reserve)} to Other spending in retirement.
                                  Review it as you enter bills.
                                </p>
                              </div>
                            )}
                          </div>
                          <p>
                            These estimates depend on spending. Even 100% in a simulation is no
                            guarantee.
                          </p>
                          <div className="flex flex-wrap gap-3">
                            <Button onClick={() => goTo('step1')}>Finish my budget</Button>
                            <Button variant="ghost" onClick={() => goTo('step2')}>
                              Review retirement spending
                            </Button>
                            {res.reserve > 0 && (
                              <Button
                                variant="ghost"
                                onClick={() => {
                                  setRetirementSpend('retMisc', i.retMisc + res.reserve);
                                  const updated = results.get();
                                  setReviewed(
                                    [
                                      i.takeHomePay,
                                      updated.currentMonthlySpend,
                                      updated.retirementMonthlySpend,
                                      updated.unallocated,
                                    ].join('|')
                                  );
                                }}
                              >
                                Keep {formatMonthly(res.estimatedLifestyle)} for retirement spending
                              </Button>
                            )}
                            <Button variant="ghost" onClick={() => setReviewed(reviewKey)}>
                              Use {formatMonthly(res.retirementMonthlySpend)} for now
                            </Button>
                          </div>
                        </section>
                      ) : (
                        <>
                          {pending && activeTab === 'step2' && (
                            <p
                              className="mb-5 rounded-xl border border-overlay/10 p-4"
                              role="status"
                            >
                              Budget in progress. Check all expenses before using your retirement
                              estimate.
                            </p>
                          )}
                          {mounted &&
                            activeTab === 'summary' &&
                            res.planReady &&
                            res.resultsValid &&
                            !res.planToAgeTooLow && <PlanComparison />}
                          {renderContent()}
                        </>
                      )}
                    </Suspense>
                  )}
                </ErrorBoundary>
              </motion.div>
            </div>
          </div>
        </main>
      </div>

      {planData.hidden}

      {/* ── Mobile Bottom Nav (≤639px) ─────────────────────────────────────── */}
      <div
        className="mobile-bottom-nav print:hidden"
        role="tablist"
        aria-label="Planning steps"
        aria-orientation="horizontal"
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: 50,
          height: '64px',
          borderTop: '1px solid color-mix(in srgb, var(--c-overlay) 7%, transparent)',
          background: 'color-mix(in srgb, var(--c-bg) 95%, transparent)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          display: 'flex',
          alignItems: 'stretch',
        }}
      >
        {mobileNavTabs.map((tab) => {
          const isActive = activeTab === tab.id;
          const isComplete = getCompletionDot(tab.id);

          return (
            <button
              key={tab.id}
              role="tab"
              id={`tab-m-${tab.id}`}
              aria-selected={isActive}
              aria-controls="tabpanel-main"
              aria-label={tab.label}
              tabIndex={isActive ? 0 : -1}
              ref={(el) => {
                mobileTabRefs.current[tab.id] = el;
              }}
              onClick={() => goTo(tab.id as TabId)}
              onKeyDown={(e) =>
                handleTablistKeyDown(e, mobileTabOrder, 'horizontal', mobileTabRefs)
              }
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '3px',
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                padding: '0 2px',
                position: 'relative',
                transition: 'background 0.15s',
              }}
            >
              {/* Active indicator — top bar */}
              {isActive && (
                <div
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: '20%',
                    right: '20%',
                    height: '2px',
                    borderRadius: '0 0 2px 2px',
                    background: 'var(--c-interactive)',
                  }}
                />
              )}
              {/* Completion dot */}
              {isComplete && !isActive && (
                <div
                  role="img"
                  aria-label="Complete"
                  style={{
                    position: 'absolute',
                    top: '6px',
                    right: 'calc(50% - 14px)',
                    width: '5px',
                    height: '5px',
                    borderRadius: '50%',
                    background: 'var(--c-money)',
                  }}
                />
              )}
              {tab.icon && (
                <tab.icon
                  size={18}
                  strokeWidth={1.75}
                  aria-hidden="true"
                  style={{ color: isActive ? 'var(--c-interactive-text)' : 'var(--c-muted)' }}
                />
              )}
              <span
                aria-hidden="true"
                style={{
                  fontSize: '0.6rem',
                  letterSpacing: '0.03em',
                  color: isActive ? 'var(--c-interactive-text)' : 'var(--c-muted)',
                  fontWeight: isActive ? 600 : 400,
                  lineHeight: 1,
                }}
              >
                {tab.shortLabel}
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
}

// Share the existing sticky header so the balance never covers an input or mobile navigation.
function AllocationBar() {
  const r = useStore(results);
  const i = useStore(inputs);
  const remaining = Math.round(r.unallocated * 100) / 100;
  const over = remaining < 0;
  const tone = over
    ? 'var(--c-danger-text)'
    : remaining === 0
      ? 'var(--c-money-text)'
      : 'var(--c-ink)';
  const share =
    i.takeHomePay > 0
      ? Math.min(100, Math.max(0, (100 * r.totalAllocated) / i.takeHomePay))
      : over
        ? 100
        : 0;
  return (
    <section
      aria-label="Monthly allocation calculator"
      style={{
        padding: '0 clamp(1rem, 3vw, 2rem) .75rem',
        maxWidth: '72rem',
        margin: '0 auto',
        fontVariantNumeric: 'tabular-nums',
        overflowWrap: 'anywhere',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          gap: '2px 12px',
        }}
      >
        <strong style={{ color: tone, fontSize: '1.05rem' }}>
          {over
            ? 'Over budget by'
            : remaining === 0 && i.takeHomePay > 0
              ? 'Fully allocated ·'
              : 'Left to allocate'}{' '}
          {cash.format(Math.abs(remaining))}
        </strong>
        <span style={{ fontSize: '.8125rem', color: 'var(--c-ink2)' }}>
          {cash.format(i.takeHomePay)} take-home − {cash.format(r.totalAllocated)} allocated
        </span>
      </div>
      <div
        aria-hidden="true"
        style={{
          height: 5,
          borderRadius: 8,
          background: 'var(--c-subtle)',
          marginTop: 6,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            height: '100%',
            width: share + '%',
            background: over ? 'var(--c-danger)' : 'var(--c-money)',
          }}
        />
      </div>
    </section>
  );
}
