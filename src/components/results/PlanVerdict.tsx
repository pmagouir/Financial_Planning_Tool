import { useStore } from '@nanostores/react';
import { inputs, results } from '../../stores/financialPlan';
import { CountUp } from '../ui/CountUp';
import { formatCurrency, formatLarge, formatMonthly } from './format';
import { confidenceZone, successPhrase, riskSummary } from './confidence';

// The one verdict (proxy-fixes R7) and the next moves (R9), shared by Step 4 and the Summary so
// they can never disagree. Answer first: your number beside your projection, the odds as the only
// status, then at most three moves. Every figure is read from the engine (Pattern 1).

const heroFigure = (color: string) => ({
  fontFamily: 'var(--font-mono)',
  fontVariantNumeric: 'tabular-nums' as const,
  fontSize: 'clamp(2.25rem, 6vw, 3.25rem)',
  fontWeight: 600,
  letterSpacing: '-0.03em',
  lineHeight: 1.02,
  color,
});
const note = 'text-[0.8rem] text-text-secondary mt-1.5';

const pctOf = (p: number) => successPhrase(p).pct;

interface Move {
  key: string;
  title: string;
  detail: string;
}

/** Up to three moves: the Safety Net ladder first, then the retirement lever that helps most. */
function useMoves(): Move[] {
  const i = useStore(inputs);
  const res = useStore(results);
  const moves: Move[] = [];
  const sn = res.safetyNet;
  const d = res.debt;

  if (res.funding.shortfall > 0)
    return [
      {
        key: 'shortfall',
        title: 'Resolve the ' + formatMonthly(res.funding.shortfall) + ' shortfall first',
        detail:
          'Check your bills and contribution sources in Current Reality. Lower the planned investment or identify new funding before adding savings.',
      },
    ];
  if (res.needsFundingReview)
    return [
      {
        key: 'review',
        title: 'Verify the budget first',
        detail:
          'Check every expense and contribution in Current Reality before relying on these odds.' +
          (res.monthlyShortfall >= 1 && res.gapClosableByContributions && !res.reviewSpending
            ? ' The estimated increase to close the target gap is ' +
              formatMonthly(res.monthlyShortfall) +
              '. Its funding is unverified.'
            : ''),
      },
    ];
  const needsCash = !sn.starterMet || (sn.fullTarget !== null && !sn.fullMet && !d.highRateDebt);
  if (needsCash && sn.monthlyDeposit === 0 && res.unallocated <= 0) {
    const target = sn.starterMet ? sn.fullTarget! : sn.starterTarget;
    moves.push({
      key: 'funding-choice',
      title: 'Choose a funding source first',
      detail:
        '$0/mo left after your current allocations. Your emergency fund is ' +
        formatCurrency(target - sn.cashSavings) +
        ' short of its ' +
        (sn.starterMet ? 'full' : 'starter') +
        ' target. Before adding a deposit, reduce a bill or increase take-home pay' +
        (res.fromDeposits > 0
          ? '. You could also redirect part of the ' +
            formatMonthly(res.fromDeposits) +
            ' invested from deposited pay. Redirecting it reduces retirement savings.'
          : '.') +
        ' Payroll deductions and employer matching are not available cash. Update both amounts in Current Reality. Other scenarios leave this plan unchanged.',
    });
  } else if (!sn.starterMet) {
    const left = sn.starterTarget - sn.cashSavings;
    moves.push({
      key: 'starter',
      title: `Build a starter emergency fund: ${formatCurrency(left)} to go`,
      detail:
        sn.monthsToStarter !== null
          ? `About ${sn.monthsToStarter} ${sn.monthsToStarter === 1 ? 'month' : 'months'} at your ${formatMonthly(sn.monthlyDeposit)}. It keeps a surprise bill off a credit card.`
          : 'Check which expense can change before entering a deposit in Current Reality.',
    });
  }
  // Only when nothing is being invested yet: someone already investing has likely seen to it.
  if (res.employerMatchMonthly === 0 && i.monthlyContrib === 0) {
    moves.push({
      key: 'match',
      title: 'Get any employer 401(k) match',
      detail:
        'If your employer matches contributions, put in at least enough to get all of it. It is the best return you will find. Enter it in Step 1.',
    });
  }
  if (d.highRateDebt) {
    const months = d.order === 'snowball' ? d.snowball.months : d.avalanche.months;
    moves.push({
      key: 'debt',
      title: `Pay off ${formatCurrency(d.highRateBalance)} of high-interest debt`,
      detail:
        months !== null
          ? `Debt-free in about ${months} months at your current payments (Safety Net). At up to ${d.highRateTopApr}% interest, every dollar paid off earns that rate.`
          : 'At your current payments it never pays off. Add an extra monthly amount on the Safety Net step.',
    });
  } else if (
    moves[0]?.key !== 'funding-choice' &&
    sn.starterMet &&
    sn.fullTarget !== null &&
    !sn.fullMet
  ) {
    moves.push({
      key: 'buffer',
      title: `Finish your emergency fund: ${formatCurrency(sn.fullTarget - sn.cashSavings)} to go`,
      detail: `${sn.fullMonths} months of essentials in total, then extra money can go to investing.`,
    });
  }

  const lv = res.levers;
  if (lv) {
    const levers: (Move & { odds: number })[] = [];
    levers.push({
      key: 'later',
      odds: lv.retireLater.odds,
      title:
        lv.retireLater.age !== null
          ? `Retire at ${lv.retireLater.age} instead of ${res.yourRetirementAge}`
          : `Retire in ${lv.retireLater.year} instead of ${i.retYear}`,
      detail: `${lv.retireLater.reaches ? 'Lifts' : 'Even then it only lifts'} your odds to ${pctOf(lv.retireLater.odds)}. Extra working years add savings and shorten the retirement they fund.`,
    });
    if (lv.claimAt70 && lv.claimAt70.odds > res.successProbability + 0.02) {
      levers.push({
        key: 'claim',
        odds: lv.claimAt70.odds,
        title:
          lv.claimAt70.who === 'partner'
            ? 'Have your partner claim Social Security at 70'
            : lv.claimAt70.who === 'both'
              ? 'Both claim Social Security at 70'
              : 'Claim Social Security at 70',
        detail: `A larger check for life lifts your odds to ${pctOf(lv.claimAt70.odds)}, if your savings can cover the years before it starts.`,
      });
    }
    levers.push({
      key: 'spend',
      odds: lv.spendLess.odds,
      title: `Plan to spend ${formatCurrency(lv.spendLess.monthly)} a month less in retirement`,
      detail: `10% less lifts your odds to ${pctOf(lv.spendLess.odds)}. Adjust it on Step 2.`,
    });
    if (res.monthlyShortfall > 0 && res.contributionFits) {
      levers.push({
        key: 'invest',
        odds: lv.target,
        title: `Explore an extra ${formatMonthly(res.monthlyShortfall)}`,
        detail: `This estimate assumes you can fund the increase. Check your bills and identify the source before changing your plan.`,
      });
    }
    // Investing more comes first when it fits the budget (the most direct lever); the rest are
    // ordered by how far each lifts the odds.
    levers.sort((a, b) => (a.key === 'invest' ? -1 : b.key === 'invest' ? 1 : b.odds - a.odds));
    // Safety Net steps come first (the next-best-dollar order), but at least one retirement lever
    // always shows when the odds are below the zone.
    const room = Math.max(1, 3 - moves.length);
    moves.splice(3 - room);
    moves.push(...levers.slice(0, room));
  } else if (moves.length === 0) {
    moves.push({
      key: 'keep',
      title: 'Keep going, and revisit once a year',
      detail:
        'Your plan sits in or above the healthy zone. Check it each year, or when income, spending or family changes.',
    });
  }
  return moves.slice(0, 3);
}

export function NextMoves() {
  const moves = useMoves();
  const res = useStore(results);
  if (moves.length === 0) return null;
  return (
    <section aria-labelledby="next-moves-heading">
      <h3 id="next-moves-heading" className="text-base font-semibold text-text-primary">
        Your next {moves.length === 1 ? 'move' : `${moves.length} moves`}
      </h3>
      {res.levers && !res.gapClosableByContributions && (
        <p className="mt-1 text-sm text-text-secondary">
          Contributions have ended, so a later retirement or lower spending are the levers left.
        </p>
      )}
      <ol className="mt-3 space-y-2.5">
        {moves.map((m, n) => (
          <li key={m.key} className="flex gap-3">
            <span
              aria-hidden="true"
              className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold"
              style={{
                fontFamily: 'var(--font-mono)',
                border: '1px solid var(--c-line)',
                color: 'var(--c-ink2)',
              }}
            >
              {n + 1}
            </span>
            <div className="min-w-0">
              <div className="text-[0.95rem] font-semibold text-text-primary">{m.title}</div>
              <div className="text-sm text-text-secondary leading-relaxed">{m.detail}</div>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Your number beside your projection, then the one status. */
export function PlanVerdict() {
  const i = useStore(inputs);
  const res = useStore(results);
  const inflMult = res.inflationMult || 1;
  const hasData = i.currentPortfolio > 0 || res.everContributes;
  const zone = confidenceZone(res.successProbability * 100);
  const phrase = successPhrase(res.successProbability);
  const gapToday = res.medianGap / inflMult;
  const statusWord = res.needsFundingReview
    ? zone.tone === 'above' || zone.tone === 'healthy'
      ? 'Provisional estimate'
      : 'Not there yet · provisional estimate'
    : zone.tone === 'above' || zone.tone === 'healthy'
      ? 'Within or above the reference range'
      : 'Not there yet';

  return (
    <div>
      <div
        className="grid gap-x-8 gap-y-5"
        style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}
      >
        <div>
          <div className="text-sm font-semibold text-text-primary">Your number</div>
          <div className="text-[0.8rem] text-text-secondary mb-1.5">
            What you need saved by {i.retYear}
            {res.yourRetirementAge !== null ? `, at ${res.yourRetirementAge}` : ''}
          </div>
          <div style={heroFigure('var(--c-ink)')}>
            <CountUp value={res.requiredPortfolio / inflMult} format={formatLarge} />
          </div>
          <div className={note}>in today&apos;s dollars</div>
        </div>
        <div>
          <div className="text-sm font-semibold text-text-primary">Your projection</div>
          <div className="text-[0.8rem] text-text-secondary mb-1.5">
            Where your current path typically lands
          </div>
          {hasData ? (
            <>
              <div style={heroFigure('var(--c-ink)')}>
                <CountUp value={res.medianPortfolio / inflMult} format={formatLarge} />
              </div>
              <div className={note}>in today&apos;s dollars, the middle of 1,000 simulations</div>
            </>
          ) : (
            <>
              <div style={heroFigure('var(--c-muted)')}>—</div>
              <div className={note}>Add your savings in Step 4 to see it.</div>
            </>
          )}
        </div>
      </div>

      {hasData && (
        <div
          className="mt-5 rounded-xl px-4 py-3"
          style={{
            background: `color-mix(in srgb, ${zone.color} 8%, transparent)`,
            border: `1px solid color-mix(in srgb, ${zone.color} 28%, transparent)`,
          }}
          role="status"
        >
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-lg font-semibold" style={{ color: zone.textColor }}>
              {statusWord}
            </span>
            <span className="text-[0.95rem] text-text-primary">
              {phrase.odds.charAt(0).toUpperCase() + phrase.odds.slice(1)} simulated futures last
              all {res.retDuration} years ({phrase.pct}).
            </span>
          </div>
          <p className="mt-1 text-sm text-text-secondary">
            {res.needsFundingReview
              ? 'Check expenses and funding before making a decision.'
              : riskSummary(res.successProbability)}{' '}
            The typical path ends{' '}
            <span className="font-mono">{formatLarge(Math.abs(gapToday))}</span>{' '}
            {gapToday >= 0 ? 'above' : 'short of'} your number.
          </p>
        </div>
      )}
    </div>
  );
}
