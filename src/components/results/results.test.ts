import { successPhrase } from './confidence';
// Class-wide guards for the results screens and bonus pages (Builder D, gap-closure Stages 1–2).
// The screens are rendered to HTML with react-dom/server and read as text, so each guard checks
// what a user would see. Every guard here failed on the code before this change (HSE-47).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement, type ComponentType } from 'react';
import { renderToString } from 'react-dom/server';
import { beforeEach, describe, expect, it } from 'vitest';
import { inputs, results } from '../../stores/financialPlan';
import { resetPlan } from '../../stores/planData';
import { Step3_YourNumber } from '../calculator/Step3_YourNumber';
import { Step4_InvestmentPath } from '../Step4_InvestmentPath';
import { Step5_Summary } from '../Step5_Summary';
import { CompoundCalculator } from '../bonus/CompoundCalculator';
import { Resources } from '../bonus/Resources';
import { Methodology } from '../Methodology';
import { formatCurrency, formatLarge } from './format';
import type { FinancialInputs } from '../../stores/financialPlan';

const ROOT = join(__dirname, '..', '..', '..');
const read = (rel: string) => readFileSync(join(ROOT, rel), 'utf8');

const MY_COMPONENTS = [
  'src/components/calculator/Step3_YourNumber.tsx',
  'src/components/Step4_InvestmentPath.tsx',
  'src/components/Step5_Summary.tsx',
  'src/components/results/ResultMoment.tsx',
  'src/components/results/LifetimeTimeline.tsx',
  'src/components/bonus/CompoundCalculator.tsx',
  'src/components/bonus/Resources.tsx',
  'src/components/Methodology.tsx',
];

const CURRENT_YEAR = new Date().getFullYear();

function renderHtml(component: ComponentType): string {
  return renderToString(createElement(component));
}

function renderText(component: ComponentType): string {
  const div = document.createElement('div');
  div.innerHTML = renderHtml(component);
  return (div.textContent ?? '').replace(/\s+/g, ' ');
}

/** Start from defaults, then apply a plan with the retirement categories set by hand. */
function setPlan(plan: Partial<FinancialInputs>): void {
  resetPlan();
  inputs.set({
    ...inputs.get(),
    hasModifiedRetirement: true,
    hasModifiedContrib: true,
    hasSetRetYear: true,
    ...plan,
  });
}

// A corpus that reaches the small, large and edge branches of every formatter on screen.
const CORPUS: Record<string, Partial<FinancialInputs>> = {
  'small top-up (sub-$1,000 shortfall)': {
    retHousing: 4000,
    currentPortfolio: 300,
    monthlyContrib: 1500,
    otherIncome: 10,
  },
  'tiny saver': { retHousing: 900, currentPortfolio: 300, monthlyContrib: 37 },
  'billion-dollar balance': { retHousing: 20000, currentPortfolio: 1e9, monthlyContrib: 9999 },
  'retire this year': { retHousing: 4000, retYear: CURRENT_YEAR, currentPortfolio: 250000 },
  'contributions ended': {
    retHousing: 4000,
    retYear: CURRENT_YEAR + 10,
    contribStopYear: CURRENT_YEAR,
    currentPortfolio: 1000,
    monthlyContrib: 500,
  },
  'eroding pension': {
    retHousing: 5000,
    socialSecurity: 18000,
    pension: 45000,
    retYear: CURRENT_YEAR,
    retDuration: 25,
    currentPortfolio: 50000,
  },
  'odd decimals': {
    retHousing: 1234.567,
    retMisc: 0.37,
    currentPortfolio: 999.999,
    monthlyContrib: 40.1085,
    inflation: 2.37,
    annualReturn: 6.13,
  },
};

const SCREENS: Record<string, ComponentType> = {
  'Step 3': Step3_YourNumber as ComponentType,
  'Step 4': Step4_InvestmentPath as ComponentType,
  'Step 5': Step5_Summary as ComponentType,
};

beforeEach(() => {
  resetPlan();
});

describe('QA-R-01: one formatter set, no raw float on any results screen', () => {
  it('no file in this set defines its own money or percent formatter', () => {
    for (const f of MY_COMPONENTS) {
      const src = read(f);
      expect(src, `${f} defines a local formatter; import from results/format.ts`).not.toMatch(
        /(?:const|function)\s+format(?:Currency|Large|Percent|YAxis|Axis|Monthly)\b/
      );
      expect(src, `${f} builds a dollar string by hand`).not.toMatch(/\$\$\{/);
      expect(src, `${f} builds a K/M figure inline`).not.toMatch(
        /\/\s*1_?000(?:_?000)?\)\.toFixed/
      );
    }
  });

  for (const [planName, plan] of Object.entries(CORPUS)) {
    for (const [screenName, screen] of Object.entries(SCREENS)) {
      it(`${screenName}, ${planName}: no raw float, NaN, Infinity, undefined or [object Object]`, () => {
        setPlan(plan);
        const text = renderText(screen);
        expect(text).not.toMatch(/\d\.\d{3,}/);
        expect(text).not.toMatch(/NaN|Infinity|undefined|\[object Object\]/);
      });
    }
  }

  it('Step 5 prints a sub-$1,000 top-up rounded', () => {
    setPlan(CORPUS['small top-up (sub-$1,000 shortfall)']);
    const res = results.get();
    expect(res.monthlyShortfall).toBeGreaterThan(0);
    expect(res.monthlyShortfall).toBeLessThan(1000);
    expect(renderText(Step5_Summary as ComponentType)).toContain(
      formatCurrency(res.monthlyShortfall)
    );
  });
});

describe('ENG-V-05 / QA-R-09: success never reads as certain', () => {
  it('a near-certain plan never prints "10 of 10" or "10 in 10" on Step 4 or Step 5', () => {
    setPlan({ retHousing: 2000, currentPortfolio: 5e7 });
    expect(results.get().successProbability).toBeGreaterThan(0.95);
    for (const screen of [Step4_InvestmentPath, Step5_Summary]) {
      const text = renderText(screen as ComponentType);
      expect(text).not.toMatch(/10 (?:of|in) 10\b/);
      expect(text).toContain('more than 99 in 100');
    }
  });

  it('no results component reads the deprecated oddsOutOfTen', () => {
    for (const f of MY_COMPONENTS) expect(read(f)).not.toMatch(/oddsOutOfTen/);
  });
});

describe('ENG-V-02: the Step 3 chain shows every term', () => {
  it('subtracts guaranteed income before dividing by the withdrawal rate', () => {
    setPlan({ retHousing: 4000, socialSecurity: 18000, retYear: CURRENT_YEAR + 25 });
    const res = results.get();
    const text = renderText(Step3_YourNumber as ComponentType);
    expect(text).toMatch(/guaranteed income/i);
    // The net need row equals requiredPortfolio × withdrawal rate, so the last row follows.
    expect(text).toContain(formatCurrency(res.requiredPortfolio * res.withdrawalRate));
    expect(text).toContain(formatLarge(res.requiredPortfolio));
  });

  it('the inflation note says what today’s spending costs in the retirement year', () => {
    setPlan({ retHousing: 4000, retYear: CURRENT_YEAR + 25 });
    const text = renderText(Step3_YourNumber as ComponentType);
    expect(text).not.toMatch(/today buys in/);
    expect(text).toMatch(new RegExp(`costs in ${CURRENT_YEAR + 25}`));
  });

  it('rate copy names the retirement length on the curve, never brackets or "Aggressive"', () => {
    setPlan({ retHousing: 4000, retDuration: 30 });
    const text = renderText(Step3_YourNumber as ComponentType);
    expect(text).toContain('Set for a 30-year retirement');
    expect(text).not.toMatch(/bracket/i);
    setPlan({ retHousing: 4000, retDuration: 20 });
    expect(renderText(Step3_YourNumber as ComponentType)).not.toMatch(/Aggressive/);
  });

  it('the starter panel leads with today’s dollars and shows the future figure beside it', () => {
    setPlan({ retHousing: 4000, retYear: CURRENT_YEAR + 25 });
    const res = results.get();
    const text = renderText(Step3_YourNumber as ComponentType);
    expect(text).toContain(formatLarge(res.starter100FV / res.inflationMult));
    expect(text).toContain(formatLarge(res.starter100FV));
  });

  it('pension helper copy matches the engine (the quoted amount, flat without a raise; R2)', () => {
    setPlan({ retHousing: 4000 });
    const text = renderText(Step3_YourNumber as ComponentType);
    expect(text).not.toMatch(/do NOT inflation-adjust/);
    expect(text).toMatch(/quotes when payments begin/);
    expect(text).toMatch(/no cost-of-living raise/);
  });

  it('has exactly one polite role="status" summary once the plan is ready', () => {
    setPlan({ retHousing: 4000 });
    const html = renderHtml(Step3_YourNumber as ComponentType);
    expect(html.match(/role="status"/g)?.length).toBe(1);
  });
});

describe('ENG-V-01: income that erodes is never presented as funded', () => {
  it('Step 3 and Step 5 count the later years when income covers only the early ones', () => {
    setPlan(CORPUS['eroding pension']);
    expect(results.get().requiredPortfolio).toBeGreaterThan(0);
    expect(results.get().bridgeReasons.fades).toBe(true);
    for (const screen of [Step3_YourNumber, Step5_Summary]) {
      const text = renderText(screen as ComponentType);
      expect(text).toMatch(/loses? buying power|stays flat while prices rise/);
      expect(text).not.toMatch(/no investment portfolio required/i);
    }
  });
});

describe('ENG-V-06 / QA-R-08: no "$0/mo" beside a shortfall when contributions have ended', () => {
  it('Step 4 and Step 5 name the levers that remain', () => {
    setPlan(CORPUS['contributions ended']);
    const res = results.get();
    expect(res.gapClosableByContributions).toBe(false);
    for (const screen of [Step4_InvestmentPath, Step5_Summary]) {
      const text = renderText(screen as ComponentType);
      expect(text).not.toMatch(/\$0\/mo/);
      expect(text).toMatch(/contributions have ended/i);
      expect(text).toMatch(/retire later|later retirement/i);
      expect(text).toMatch(/spend less|lower (?:your )?(?:retirement )?spending/i);
    }
  });

  it('Step 4 shows at least two levers, calmly headed, when a shortfall exists', () => {
    setPlan(CORPUS['small top-up (sub-$1,000 shortfall)']);
    const text = renderText(Step4_InvestmentPath as ComponentType);
    expect(text).not.toMatch(/Action Required/);
    expect(text).toMatch(/Your next (?:move|\d moves)/);
    expect(text).toContain('Not there yet');
    // The contribution ask fits the unallocated budget, so it leads the retirement levers.
    expect(results.get().contributionFits).toBe(true);
    expect(text).toContain(formatCurrency(results.get().monthlyShortfall));
  });
});

describe('Stage 2 item 11: every chart has a name, a finding and a data table', () => {
  const charts: [string, ComponentType, number][] = [
    ['Step 4', Step4_InvestmentPath as ComponentType, 1],
    ['Step 5', Step5_Summary as ComponentType, 3],
    ['Compound calculator', CompoundCalculator as ComponentType, 1],
  ];
  for (const [name, screen, count] of charts) {
    it(`${name}: ${count} named chart figure(s), each with "Show as table"`, () => {
      setPlan({ retHousing: 4000, currentPortfolio: 50000, monthlyContrib: 800, rent: 3000 });
      const html = renderHtml(screen);
      expect(html.match(/<figure/g)?.length ?? 0).toBe(count);
      expect(html.match(/aria-labelledby="/g)?.length ?? 0).toBeGreaterThanOrEqual(count);
      expect(html.match(/Show as table/g)?.length ?? 0).toBe(count);
      expect(html).not.toContain('[object Object]');
    });
  }
});

describe('Stage 2 item 12: one h1 per view', () => {
  it('Step 5 has no h1 (the app shell owns it)', () => {
    setPlan({ retHousing: 4000 });
    expect(renderHtml(Step5_Summary as ComponentType)).not.toMatch(/<h1/);
    resetPlan();
    expect(renderHtml(Step5_Summary as ComponentType)).not.toMatch(/<h1/);
  });

  it('Resources, Methodology and the compound calculator have no h1 of their own', () => {
    for (const screen of [Resources, Methodology, CompoundCalculator]) {
      expect(renderHtml(screen as ComponentType)).not.toMatch(/<h1/);
    }
  });

  it('Step 5 explains why "% of target" and the odds differ, beside each other', () => {
    setPlan({ retHousing: 4000, currentPortfolio: 50000, monthlyContrib: 800 });
    const text = renderText(Step5_Summary as ComponentType);
    expect(text).toMatch(/of target reached/);
    expect(text).toMatch(/measure different things/);
  });

  it('Step 5 titles the net-worth chart as future dollars', () => {
    setPlan({ retHousing: 4000, currentPortfolio: 50000, monthlyContrib: 800 });
    expect(renderText(Step5_Summary as ComponentType)).toMatch(/in future dollars/i);
  });
});

describe('ENG-V-24: the compound calculator uses the engine’s end-of-month convention', () => {
  it('final value equals the end-of-month closed form for the default inputs', () => {
    // Defaults: $10,000 initial, $500/mo, 7% effective annual, 20 years.
    const m = Math.pow(1.07, 1 / 12) - 1;
    let annuity = 0;
    for (let k = 0; k < 240; k++) annuity += Math.pow(1 + m, k);
    const expected = 10000 * Math.pow(1.07, 20) + 500 * annuity;
    expect(renderText(CompoundCalculator as ComponentType)).toContain(formatCurrency(expected));
  });
});

describe('Trust copy (spec item 6) on Resources, Methodology and README', () => {
  const BANNED = /\b(?:genuinely|honestly|straightforward|proven|guarantees?|ensures)\b/i;
  const NOT_PATTERN = /, not (?!personalized financial advice)/;

  it('Resources: no quoted blurbs, no "constant returns", no "proven"; plain-link statement', () => {
    const text = renderText(Resources as ComponentType);
    expect(text).not.toMatch(/["“”]/);
    expect(text).not.toMatch(/constant returns/);
    expect(text).not.toMatch(BANNED);
    expect(text).toMatch(/no affiliate/i);
    expect(text).toMatch(/no affiliation/i);
    for (const url of read('src/components/bonus/Resources.tsx').match(/https:\/\/[^'"\s]+/g) ??
      []) {
      expect(url).not.toMatch(/[?&](tag|ref|linkCode|ascsubtag)=/);
    }
  });

  it('Methodology: engine-true pension copy, seed composition, display rule, version block', () => {
    const html = renderHtml(Methodology as ComponentType);
    const text = renderText(Methodology as ComponentType);
    expect(text).not.toMatch(/held flat in today's dollars/);
    expect(text).toMatch(/grows with inflation until retirement/);
    expect(text).toMatch(/emergency savings, 529/i);
    expect(text).toMatch(/more than 99 in 100/);
    expect(text).toMatch(/Version 2\.0/);
    expect(text).toMatch(/2026-12-01/);
    expect(text).toMatch(/independent open-source project/);
    expect(html).toContain('https://github.com/pmagouir/Financial_Planning_Tool"');
    expect(html).toContain('https://github.com/pmagouir/Financial_Planning_Tool/issues');
    expect(text).not.toMatch(BANNED);
  });

  it('every results screen avoids banned words and the "X, not Y" construction', () => {
    setPlan({ retHousing: 4000, currentPortfolio: 50000, monthlyContrib: 800 });
    for (const screen of [
      ...Object.values(SCREENS),
      CompoundCalculator as ComponentType,
      Resources as ComponentType,
      Methodology as ComponentType,
    ]) {
      const text = renderText(screen);
      expect(text).not.toMatch(BANNED);
      expect(text).not.toMatch(NOT_PATTERN);
    }
  });

  it('README matches the engine and the audits', () => {
    const readme = read('README.md');
    expect(readme).not.toMatch(/pensions and other income are held flat —/);
    expect(readme).toMatch(/retirement accounts only/i);
    expect(readme).not.toMatch(/\.npmrc/);
    expect(readme).not.toMatch(BANNED);
    expect(readme).toMatch(/25–34 years/);
  });
});

describe('Stage 3 screens (S2.3, S2.5, S2.7, S2.8, S2.11)', () => {
  it('Step 3 shows the retirement age from the age input and the reduced-benefit option', () => {
    setPlan({ retHousing: 4000, currentAge: 40, retYear: CURRENT_YEAR + 20 });
    const text = renderText(Step3_YourNumber as ComponentType);
    expect(text).toContain('Retire at age');
    expect(text).toContain(`60 (in ${CURRENT_YEAR + 20})`);
    expect(text).toContain('Plan for reduced Social Security');
    expect(text).toContain('Health cover before Medicare');
    expect(text).toContain('5 years until you reach 65');
    expect(text).toContain('Claim Social Security at');
    expect(text).toContain('a cautious choice above current forecasts');
  });

  it('Step 4 shows the yearly cost and the limits beside the success rate', () => {
    setPlan({ retHousing: 4000, currentPortfolio: 100_000, monthlyContrib: 1000 });
    const text = renderText(Step4_InvestmentPath as ComponentType);
    expect(text).toContain('Yearly investment cost');
    expect(text).toContain('The first five years of retirement matter most');
    expect(text).toContain('How far to trust this');
  });
});

describe('Household guidance', () => {
  it.each([
    [0.095, 'about 10 in 100', '9.5%'],
    [0.139, 'about 14 in 100', '13.9%'],
    [0.999, 'more than 99 in 100', '99.9%'],
    [0, 'fewer than 1 in 100', '<0.1%'],
    [1, 'more than 99 in 100', '>99.9%'],
  ] as const)('uses the same scale for %s', (p, odds, pct) => {
    expect(successPhrase(p)).toEqual({ odds, pct });
  });
  it('requires a funding source instead of suggesting a second use for allocated pay', () => {
    setPlan({
      hasModifiedContrib: false,
      takeHomePay: 5200,
      rent: 4700,
      taxable: 500,
      k401Payroll: 100,
      employerMatch: 60,
      monthlyContrib: 660,
      currentPortfolio: 120000,
      retHousing: 4000,
    });
    const before = inputs.get();
    const text = renderText(Step5_Summary as ComponentType);
    expect(text).toContain('$0/mo left');
    expect(text).toContain('less in retirement');
    expect(text).toContain('$500/mo invested from deposited pay');
    expect(inputs.get()).toEqual(before);
    inputs.setKey('rent', 4600);
    inputs.setKey('emergency', 100);
    expect(renderText(Step5_Summary as ComponentType)).toContain('at your $100/mo');
  });
});
