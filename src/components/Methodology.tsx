import { FintechCard } from './ui/FintechCard';
import { formatCurrency, formatPercent } from './results/format';
import {
  HORIZON,
  INFLATION,
  LONG_TERM_CARE,
  MEDICARE,
  PARAMS_REVIEWED,
  SOCIAL_SECURITY,
  WITHDRAWAL_CURVE,
} from '../stores/parameters';
import type { ReactNode } from 'react';

// ── Public methodology page (Wave 4) ────────────────────────────────────────────
// Every formula and source the tool uses, in plain language. Open methodology is the
// trust artifact: a nervous first-timer (and a skeptical CFP) can trace every number.
// Content traces to studio/.learn/canonical.md §1–§10; all finance values were
// independently recomputed in WolframAlpha before being locked.

function Formula({ children }: { children: ReactNode }) {
  return (
    <pre
      className="font-mono text-sm overflow-x-auto rounded-lg"
      style={{
        background: 'color-mix(in srgb, var(--c-bg) 60%, transparent)',
        border: '1px solid color-mix(in srgb, var(--c-overlay) 8%, transparent)',
        color: 'var(--c-ink)',
        padding: '14px 16px',
        lineHeight: 1.6,
        whiteSpace: 'pre-wrap',
      }}
    >
      {children}
    </pre>
  );
}

function Source({ children }: { children: ReactNode }) {
  return (
    <p className="text-xs text-text-secondary mt-3" style={{ lineHeight: 1.6 }}>
      <span className="font-semibold text-text-primary">Source: </span>
      {children}
    </p>
  );
}

function Section({ tag, title, children }: { tag: string; title: string; children: ReactNode }) {
  return (
    <FintechCard variant="info">
      <div className="flex items-baseline gap-3 mb-4">
        <span
          className="font-mono text-xs font-bold"
          style={{ color: 'var(--c-interactive)', letterSpacing: '0.08em' }}
        >
          {tag}
        </span>
        <h3 className="text-lg font-semibold text-text-primary">{title}</h3>
      </div>
      <div className="space-y-3 text-sm text-text-secondary" style={{ lineHeight: 1.7 }}>
        {children}
      </div>
    </FintechCard>
  );
}

export function Methodology() {
  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="text-center space-y-3">
        <div
          style={{
            display: 'inline-block',
            padding: '4px 14px',
            borderRadius: '999px',
            border: '1px solid color-mix(in srgb, var(--c-interactive) 35%, transparent)',
            background: 'color-mix(in srgb, var(--c-interactive) 8%, transparent)',
            fontSize: '0.7rem',
            letterSpacing: '0.1em',
            color: 'var(--c-interactive-text)',
            fontWeight: 600,
            textTransform: 'uppercase',
          }}
        >
          Open methodology
        </div>
        <h2 className="text-4xl font-bold text-text-primary">How every number is calculated</h2>
        <p className="text-base text-text-secondary max-w-2xl mx-auto" style={{ lineHeight: 1.7 }}>
          Every figure this tool shows traces to a formula and a primary source below. Each finance
          value was recomputed independently in WolframAlpha before it shipped. Nothing is hidden.
        </p>
      </div>

      {/* Trust statement */}
      <FintechCard variant="success">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              h: 'Every figure checked',
              b: 'Each formula is recomputed independently and locked to a reference value an automated test checks.',
            },
            {
              h: 'Your plan stays in your browser',
              b: 'There are no accounts, and no server receives your plan. Everything is calculated and saved in your browser. Fonts and code load from this site only, and an automated check of every build looks for requests to other sites.',
            },
            {
              h: 'Educational, not personalized financial advice',
              b: 'Every projection is an estimate. For advice on your own situation, talk with a Certified Financial Planner (CFP).',
            },
          ].map((c) => (
            <div key={c.h}>
              <div className="text-sm font-semibold text-text-primary mb-1">{c.h}</div>
              <div className="text-xs text-text-secondary" style={{ lineHeight: 1.6 }}>
                {c.b}
              </div>
            </div>
          ))}
        </div>
      </FintechCard>

      {/* §1 Withdrawal rate */}
      <Section tag="01" title="The safe withdrawal rate and how long your plan runs">
        <p>
          Your <span className="text-text-primary font-medium">safe withdrawal rate</span> is the
          share of your portfolio you can draw in the first year of retirement and adjust for
          inflation each year afterward, with a high historical chance of never running out. The
          tool sets it from how long your retirement lasts, on a smooth curve, and lowers it for
          your yearly investment cost. You can override it.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: '1px solid var(--c-line)' }}>
                <th className="text-left py-2 pr-4 text-xs font-semibold text-text-secondary uppercase tracking-wider">
                  Years of retirement
                </th>
                <th className="text-left py-2 text-xs font-semibold text-text-secondary uppercase tracking-wider">
                  Rate before fees
                </th>
              </tr>
            </thead>
            <tbody className="font-mono text-text-primary">
              {WITHDRAWAL_CURVE.map(([years, rate]) => (
                <tr key={years} style={{ borderBottom: '1px solid var(--c-paper)' }}>
                  <td className="py-2 pr-4">{years}</td>
                  <td className="py-2">{formatPercent(rate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Formula>{`withdrawalRate = curve(years of retirement) − 0.45 × yearly cost
years of retirement = plan-to age − retirement age   (age entered)
                    = 30                             (no age entered)`}</Formula>
        <p>
          Between the points above the rate changes in a straight line, so one more year of
          retirement never jumps your number. The 15- and 50-year points rest on the least evidence.
          The plan runs to age {HORIZON.defaultPlanToAge} by default, well past average life
          expectancy: about {HORIZON.survivalTo95Pct.eitherOfCouple}% of 65-year-old couples have a
          partner who reaches {HORIZON.defaultPlanToAge}. These rates come mainly from US market
          history; studies of other developed countries find lower safe rates (3.66% for a US 50/50
          portfolio over 1900–2008 in a 17-country study).
        </p>
        <Source>
          Morningstar (2025); Bengen (1994, 1996); Blanchett (2007); Pfau (2010, 2012); Cooley,
          Hubbard &amp; Walz (1998), the Trinity Study. Fee effect: Kitces (2010); Pye (2001). Life
          table: Social Security Administration (2026). Parameters reviewed {PARAMS_REVIEWED}.
        </Source>
      </Section>

      {/* §2 The Number */}
      <Section tag="02" title="Your number (the required portfolio)">
        <p>
          Your number is the portfolio that funds your retirement spending net of any guaranteed
          income, at your withdrawal rate. It restates the 4% rule as the 25× rule (1 ÷ 0.04 = 25).
          Step 3 shows each term of this chain with your own figures.
        </p>
        <Formula>{`futureAnnualNeed  = annual retirement spend × (1 + inflation)^years ÷ (1 − tax rate)
futureIncome      = (Social Security × payable share + pension + other) × (1 + inflation)^years
netNeed           = max(0, futureAnnualNeed − futureIncome)
requiredPortfolio = netNeed ÷ withdrawalRate + lowerIncomeYears
lowerIncomeYears  = lowest cost, over level draws L ≥ netNeed, of
                    (L − netNeed) ÷ withdrawalRate + Σ max(0, that year's unmet need − L)
                    // retirement-year dollars, undiscounted

each retirement year t (the simulations):
withdrawal_t = max(0, (futureAnnualNeed − Social Security at retirement) × (1 + inflation)^(t−1)
                     − (pension + other) at retirement)`}</Formula>
        <p>
          <span className="text-text-primary font-medium">Income treatment.</span> All three income
          amounts are entered in today&apos;s dollars. Social Security grows with inflation before
          and during retirement, because it has a cost-of-living adjustment. Pension and other
          income are counted at their retirement-year value: each grows with inflation until
          retirement, then stays flat in dollars with no cost-of-living raise, as most private
          pensions do (you can mark a pension that has a cost-of-living raise). Their buying power
          therefore erodes through retirement. An option lets spending ease off 1% a year after
          inflation, the average pattern among retirees (Blanchett, 2014). Your number starts from
          all income at full value, then adds the extra your savings must cover in any year when
          income is lower: before it starts, as a flat pension loses buying power, after a Social
          Security cut you chose to test, or after a partner&apos;s benefit ends.
        </p>
        <p>
          <span className="text-text-primary font-medium">Today's dollars.</span> The engine works
          in future dollars, but headline figures are shown in today's purchasing power (with the
          future-dollar amount beside them) so your number does not shrink just because you retire
          sooner.{' '}
          <span className="text-text-primary font-medium">
            Income tax is left out unless you add it.
          </span>
        </p>
        <p>
          <span className="text-text-primary font-medium">Income tax.</span> Your spending is what
          you pay after tax, so each year must bring in spending ÷ (1 − your average rate). The
          choices come from Chen and Munnell (2020), who estimate federal and state tax as a share
          of all retirement income: 2% or less for the lower four-fifths of lifetime earners, about
          11% for the top fifth. One rate is used for every year.
        </p>
        <p>
          <span className="text-text-primary font-medium">Social Security.</span> Enter the estimate
          on your own Social Security Statement; the $18,000 starting figure is a rough placeholder.
          An optional scenario counts only {Math.round(SOCIAL_SECURITY.payableShare * 100)}% of the
          benefit from {SOCIAL_SECURITY.depletionYear}, when the{' '}
          {SOCIAL_SECURITY.trusteesReportYear} Trustees Report projects the trust funds run out.
        </p>
        <p>
          <span className="text-text-primary font-medium">Inflation.</span> The 3% default is
          cautious: forecasters expect about {formatPercent(INFLATION.spf10YearPct)} a year over the
          next decade, and the Social Security Trustees assume{' '}
          {formatPercent(INFLATION.trusteesPct)}. Long-run US history is about 3%.
        </p>
        <p>
          <span className="text-text-primary font-medium">Health care.</span> The suggested health
          line is never below the Medicare Part B premium ({formatCurrency(MEDICARE.partBMonthly)} a
          month in {MEDICARE.partBYear}; {formatCurrency(MEDICARE.partBMonthlyNext)} in{' '}
          {MEDICARE.partBYearNext}). Retiring before {MEDICARE.eligibilityAge} shows a coverage-gap
          note. <span className="text-text-primary font-medium">Not modeled:</span> long-term care,
          which about {LONG_TERM_CARE.incidencePct}% of today&apos;s retirees will need, at an
          average cost of {formatCurrency(LONG_TERM_CARE.averageCost)}.
        </p>
        <Source>
          The 25× rule restates the 4% rule (Bengen, 1994). Social Security cost-of-living
          adjustment: Social Security Administration (n.d.). Trustees Report (2026). Inflation:
          Federal Reserve Bank of Philadelphia, Survey of Professional Forecasters (2026). Medicare:
          Centers for Medicare &amp; Medicaid Services (2025, 2026). Long-term care: Morningstar
          (2025). Pre-tax caveat: Internal Revenue Service (n.d.).
        </Source>
      </Section>

      {/* §3 Projection */}
      <Section tag="03" title="Growing your portfolio (the projection)">
        <p>
          The reference projection grows your current portfolio and your contributions month by
          month at an effective monthly rate, so a 7% input compounds to exactly 7% a year.
          Contributions post at month-end, step up once a year, and stop when you say. The
          simulations that drive every figure on screen add each year&apos;s contributions at the
          end of that year, which understates growth by about 1–3% compared with monthly investing.
        </p>
        <Formula>{`m           = (1 + annualReturn)^(1/12) − 1        // (1 + m)^12 = 1 + annualReturn
projected   = currentPortfolio compounded at m
            + each monthly contribution compounded at m to retirement`}</Formula>
        <p>
          <span className="text-text-primary font-medium">Where the contribution starts.</span>{' '}
          Until you type a monthly contribution in Step 4, it starts from the retirement accounts
          you entered in Step 1: 401(k), employer match, IRA, HSA and taxable brokerage. Emergency
          savings, 529 deposits and life-insurance premiums stay in your Step 1 budget but are not
          projected as retirement savings, because they are meant for other goals.
        </p>
        <p>
          <span className="text-text-primary font-medium">Changes in saving.</span> You can plan up
          to three changes, up or down. Until the first one, your contribution steps up by your
          yearly increase. From the start of a change, its amount is held in today&apos;s dollars,
          so it rises with inflation. The latest change that has started applies until retirement or
          your stop year.
        </p>
        <p>
          <span className="text-text-primary font-medium">Your retirement savings rate.</span> Every
          retirement contribution (paycheck 401(k), employer match and accounts you fund from the
          bank) divided by take-home pay plus the paycheck and employer amounts. If you enter gross
          pay, the rate is divided by gross pay. The rate describes your saving and does not change
          the projection.
        </p>
        <p>
          Return chips: Conservative 5% · Moderate 7% · Aggressive 9%. These are long-run,
          equity-heavy nominal estimates and educational assumptions. The input is an average annual
          return; in the simulations the typical (median) path compounds at a lower rate, because
          returns vary from year to year.
        </p>
        <Source>Collins (2016); Bogleheads (n.d.). The low-cost index-fund premise.</Source>
      </Section>

      {/* §10 Monte Carlo */}
      <Section tag="04" title="The probability (Monte Carlo)">
        <p>
          Real returns vary, so the tool runs{' '}
          <span className="text-text-primary font-medium">1,000 simulations</span> of your plan.
          Each year's return is drawn from a lognormal distribution matched to a target average and
          volatility, so a draw can never fall below −100%. The same inputs always produce the same
          result (the simulation is seeded).
        </p>
        <Formula>{`Accumulation:  mean = your return,  volatility σ = 16%   (S&P long-run, trimmed)
Retirement:    mean = max(4%, return × 0.85),  σ = 10%   (a 60/40 mix)
Success = the share of the 1,000 paths whose balance lasts the full retirement`}</Formula>
        <p>
          In retirement each year applies a sampled return <em>first</em>, then subtracts the
          withdrawal — so a bad early sequence permanently impairs the plan. This is{' '}
          <span className="text-text-primary font-medium">sequence-of-returns risk</span>, the
          single biggest threat the deterministic math misses. The cone shows the 10th, 50th, and
          90th percentiles. The headline projected figure is the median (typical) path. Returns are
          right-skewed, so the average path would overstate the typical outcome.
        </p>
        <p>
          <span className="text-text-primary font-medium">How we display it.</span> The success rate
          is judged against the{' '}
          <span className="text-text-primary font-medium">75–90% "healthy zone"</span> used by
          professional planning software. Below it the plan leans on luck. Kitces (n.d.) argues that
          results above about 90% can signal <em>over</em>-saving: security bought with living you
          could be doing now. The healthy zone assumes you revisit the plan about once a year and
          adjust it. The downside line is framed by what it funds (&ldquo;90 in 100 outcomes stay
          funded through {'{year}'}&rdquo;), the way Fidelity&apos;s retirement score judges plans
          in a significantly below-average market. Percentiles are labeled in plain odds (&ldquo;a
          rough market at the 10th percentile&rdquo;) with the statistic kept in parentheses.
        </p>
        <p>
          <span className="text-text-primary font-medium">How the odds are worded.</span> The same
          scale applies throughout. If 139 of 1,000 simulations last, that is 13.9%, or about 14 in
          100. Very rare outcomes read as fewer than 1 in 100 or more than 99 in 100. Even if every
          simulated plan lasts, the future can differ.
        </p>
        <p>
          <span className="text-text-primary font-medium">A known conservatism.</span> Each year's
          return is drawn independently, with no memory — so the model ignores the mild long-horizon
          mean reversion real markets have shown, and its deep downside paths run bleaker than
          anything in the post-1927 US record (though markets abroad have done worse). Treat the
          rough-market line as a stress case. A future version may use historical block-sampling to
          tighten it.
        </p>
        <Source>
          Volatility: Macrotrends (n.d.); NYU Stern V-Lab (n.d.); CFA Institute (2025). Display
          conventions: MoneyGuidePro (n.d.); Fidelity Investments (n.d.); Kitces (n.d.). Full
          references in section 07.
        </Source>
      </Section>

      {/* What we don't model */}
      <Section tag="05" title="What this tool does not model">
        <ul className="space-y-2 list-disc pl-5">
          <li>
            <span className="text-text-primary font-medium">Detailed taxes.</span> You can add one
            average income tax rate for retirement. Brackets, state rules, required distributions,
            Roth conversions, withdrawal order, capital gains and Medicare surcharges are not
            modeled. At 0%, the default, income tax is left out.
          </li>
          <li>
            <span className="text-text-primary font-medium">Investment fees.</span> Your yearly cost
            setting (default 0.2%) comes off every year&apos;s return and lowers the withdrawal
            rate. Higher costs, such as a pricier fund or an advisor, count only if you raise it.
          </li>
          <li>
            <span className="text-text-primary font-medium">Fat tails and crashes.</span> The
            lognormal model misses extreme events, regime changes, and serial correlation. Treat it
            as a guide.
          </li>
          <li>
            <span className="text-text-primary font-medium">Personal circumstances.</span> Health,
            long-term care, family changes, and your own risk tolerance are not in the math.
          </li>
        </ul>
        <p>
          A half-built tax engine would be its own false precision, so the tool states the caveat
          instead of pretending to model it.
        </p>
      </Section>

      {/* Reference values */}
      <Section tag="06" title="Reference values (independently recomputed)">
        <p>
          These were recomputed in WolframAlpha and locked. An automated test checks that the engine
          reproduces each one, so any code path that returns a different number fails.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: '1px solid var(--c-line)' }}>
                <th className="text-left py-2 pr-4 text-xs font-semibold text-text-secondary uppercase tracking-wider">
                  Quantity
                </th>
                <th className="text-left py-2 text-xs font-semibold text-text-secondary uppercase tracking-wider">
                  Value
                </th>
              </tr>
            </thead>
            <tbody className="font-mono text-text-primary">
              <tr style={{ borderBottom: '1px solid var(--c-paper)' }}>
                <td className="py-2 pr-4">25× rule — $40k/yr spend</td>
                <td className="py-2">$1,000,000</td>
              </tr>
              <tr style={{ borderBottom: '1px solid var(--c-paper)' }}>
                <td className="py-2 pr-4">FV of $100k at 7%, 25 yr</td>
                <td className="py-2">$542,743.26</td>
              </tr>
              <tr style={{ borderBottom: '1px solid var(--c-paper)' }}>
                <td className="py-2 pr-4">$1,000/mo, +3%/yr, 7%, 25 yr</td>
                <td className="py-2">$1,031,790.90</td>
              </tr>
              <tr style={{ borderBottom: '1px solid var(--c-paper)' }}>
                <td className="py-2 pr-4">Projected (the two above)</td>
                <td className="py-2">$1,574,534.16</td>
              </tr>
              <tr>
                <td className="py-2 pr-4">Textbook $1M / 4% / 30-yr success</td>
                <td className="py-2">≈ 73%</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Section>

      {/* Sources */}
      <Section tag="07" title="Full source list">
        <p>References in APA author-date style. Undated web sources are marked (n.d.).</p>
        <ul className="space-y-2 list-disc pl-5">
          <li>
            Bengen, W. P. (1994). Determining withdrawal rates using historical data.{' '}
            <em>Journal of Financial Planning, 7</em>(4), 171–180.
          </li>
          <li>
            Bogleheads. (n.d.). <em>Safe withdrawal rates</em> [Wiki].
          </li>
          <li>
            CFA Institute. (2025). <em>The performance of the 60/40 portfolio</em>.
          </li>
          <li>
            Collins, J. L. (2016). <em>The simple path to wealth</em>.
          </li>
          <li>
            Cooley, P. L., Hubbard, C. M., &amp; Walz, D. T. (1998). Retirement savings: Choosing a
            withdrawal rate that is sustainable. <em>AAII Journal, 20</em>(2), 16–21.
          </li>
          <li>
            Fidelity Investments. (n.d.). <em>Retirement Score methodology</em>.
          </li>
          <li>
            Housel, M. (2020). <em>The psychology of money</em>. Harriman House.
          </li>
          <li>
            Internal Revenue Service. (n.d.). <em>Publication 590-B</em> and{' '}
            <em>Publication 915</em>.
          </li>
          <li>
            Kitces, M. (n.d.). <em>Reframing retirement risk as over- and under-spending</em>.
            Kitces.com.
          </li>
          <li>
            Macrotrends. (n.d.). <em>S&amp;P 500 historical annual returns</em>.
          </li>
          <li>
            MoneyGuidePro. (n.d.). <em>Confidence Zone</em>.
          </li>
          <li>
            NYU Stern Volatility Lab. (n.d.). <em>GARCH volatility</em>.
          </li>
          <li>
            Sethi, R. (2019). <em>I will teach you to be rich</em> (2nd ed.). Workman.
          </li>
          <li>
            Social Security Administration. (n.d.). <em>Cost-of-living adjustment history</em>.
          </li>
          <li>
            World Wide Web Consortium. (2023).{' '}
            <em>Web Content Accessibility Guidelines (WCAG) 2.2</em>.
          </li>
        </ul>
      </Section>

      {/* Version and review (spec Stage 2 item 14) */}
      <Section tag="08" title="Version and review">
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
          <div>
            <dt className="text-xs uppercase tracking-wider">Version</dt>
            <dd className="font-mono text-text-primary">Version 2.2</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wider">Last reviewed</dt>
            <dd className="font-mono text-text-primary">2026-12-01</dd>
          </div>
        </dl>
        <p>
          <span className="text-text-primary font-medium">Who is responsible.</span> This tool is an
          independent open-source project. The source code is public at{' '}
          <a
            href="https://github.com/pmagouir/Financial_Planning_Tool"
            className="underline"
            style={{ color: 'var(--c-interactive-text)' }}
          >
            github.com/pmagouir/Financial_Planning_Tool
          </a>
          .
        </p>
        <p>
          <span className="text-text-primary font-medium">Report a problem.</span> If a number looks
          wrong, open an issue on the{' '}
          <a
            href="https://github.com/pmagouir/Financial_Planning_Tool/issues"
            className="underline"
            style={{ color: 'var(--c-interactive-text)' }}
          >
            project&apos;s issues page
          </a>
          . Please do not include personal financial details.
        </p>
        <div>
          <div className="text-text-primary font-medium mb-1">Change log</div>
          <p className="mb-1">Version 2.2 (2026-12-22) followed an independent recompute:</p>
          <ul className="space-y-1 list-disc pl-5 mb-3">
            <li>
              Your number now covers every year in which income is lower: a flat pension losing
              buying power, a Social Security cut you test, and a benefit that ends when a partner
              dies. Plans with these can show a higher number than before.
            </li>
            <li>
              The suggested extra contribution is solved on the simulated paths, so adding it brings
              the typical path to your number.
            </li>
            <li>
              Waiting until 70 is suggested only to someone who has not reached their claim age, and
              the year money runs short is one year earlier, matching the year of the unpaid
              withdrawal.
            </li>
            <li>
              You can state your monthly spending up front, plan changes in saving, and see a
              retirement savings rate that counts paycheck and employer money.
            </li>
            <li>
              You can add income tax in retirement as one average rate, and see what each Social
              Security benefit does to your number and your odds.
            </li>
          </ul>
          <p className="mb-1">Version 2.1 (2026-12-01) changed the model:</p>
          <ul className="space-y-1 list-disc pl-5 mb-3">
            <li>
              The withdrawal rate follows a smooth curve of retirement length instead of four
              brackets, and your age sets that length, planning to {HORIZON.defaultPlanToAge}.
            </li>
            <li>A yearly investment cost (default 0.2%) comes off returns and the safe rate.</li>
            <li>
              Two options: a pension with a cost-of-living raise, and spending that eases off 1% a
              year (Blanchett, 2014). Both are off by default.
            </li>
            <li>
              The return input is labeled as an average year, with the slower compound growth of the
              typical path beside it.
            </li>
            <li>
              Social Security asks for your own estimate and offers a reduced-benefit scenario.
            </li>
            <li>
              Health care never starts below the Medicare premium; transport and entertainment
              suggestions now follow government spending data.
            </li>
            <li>
              The success rate sits beside what drives it (the first five years) and what the
              simulation leaves out. The 3% inflation default is labeled cautious.
            </li>
          </ul>
          <p className="mb-1">Version 2.0 (2026-12-01) corrected:</p>
          <ul className="space-y-1 list-disc pl-5">
            <li>
              Step 3 now subtracts guaranteed income in its calculation chain, so each row follows
              from the one before.
            </li>
            <li>Pension and other income are described as the engine counts them.</li>
            <li>
              The monthly contribution now starts from retirement accounts only, and touching a Step
              2 slider no longer stops it from updating.
            </li>
            <li>Simulation frequencies use a common scale of 100.</li>
            <li>
              A gap with no contribution years left names the levers that remain, and a $0 number
              from income that erodes shows a warning.
            </li>
            <li>Every figure uses one rounding rule, so no long decimals reach the screen.</li>
            <li>The compound calculator adds contributions at month-end, matching your plan.</li>
            <li>
              Book descriptions are paraphrases with the author named, and the claim that every
              projection uses constant returns was removed.
            </li>
            <li>Saved plans are checked when they load, and fonts load from this site.</li>
            <li>Every chart has a written finding and a table view.</li>
          </ul>
        </div>
      </Section>

      {/* Footer */}
      <div
        className="rounded-lg text-sm text-center"
        style={{
          border: '1px solid color-mix(in srgb, var(--c-money) 20%, transparent)',
          background: 'color-mix(in srgb, var(--c-money) 5%, transparent)',
          padding: '20px',
          color: 'var(--c-muted)',
          lineHeight: 1.7,
        }}
      >
        <span className="text-text-primary font-semibold">Open by design.</span> Every figure here
        is traceable, the tool is{' '}
        <a
          href="https://github.com/pmagouir/Financial_Planning_Tool"
          className="underline"
          style={{ color: 'var(--c-interactive-text)' }}
        >
          open source
        </a>
        , and your plan stays in your browser. If a number ever looks wrong, the formula and its
        source are on this page, so you can check our work.
      </div>
    </div>
  );
}
