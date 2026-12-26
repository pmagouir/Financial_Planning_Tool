import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { renderToString } from 'react-dom/server';
import { QuickStart } from './components/QuickStart';
import { Step5_Summary } from './components/Step5_Summary';
import { createRoot, type Root } from 'react-dom/client';
import { inputs, results } from './stores/financialPlan';
import { resetPlan } from './stores/planData';
import { NavigationTabs } from './components/NavigationTabs';
import { Step1_CurrentReality } from './components/Step1_CurrentReality';
import { Step2_RetirementDesign } from './components/Step2_RetirementDesign';
import { Welcome } from './components/Welcome';
import { SafetyNet } from './components/SafetyNet';
import { Step4_InvestmentPath } from './components/Step4_InvestmentPath';

// Rendered behavior of the shared navigation and Steps 1–2 (gap-closure Stage 1 items 3, 4, 6 and
// Stage 2 items 10–13). Each test starts from a blank plan.

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

beforeAll(() => {
  // jsdom has no ResizeObserver (Recharts' ResponsiveContainer needs one) and no object URLs.
  class RO {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  (globalThis as { ResizeObserver?: unknown }).ResizeObserver ??= RO;
  // Framer Motion's whileInView (Reveal) needs an IntersectionObserver.
  (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver ??= RO;
  URL.createObjectURL ??= () => 'blob:test';
  URL.revokeObjectURL ??= () => {};
});

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  resetPlan();
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.useRealTimers();
});

const render = async (el: React.ReactElement) => {
  await act(async () => root.render(el));
};
const click = async (el: Element) => {
  await act(async () => (el as HTMLElement).click());
};
const set = (patch: Partial<ReturnType<typeof inputs.get>>) =>
  act(() => {
    for (const [k, v] of Object.entries(patch)) inputs.setKey(k as never, v as never);
  });
const byText = (sel: string, text: string | RegExp) =>
  [...document.querySelectorAll(sel)].find((el) =>
    typeof text === 'string' ? el.textContent?.trim() === text : text.test(el.textContent ?? '')
  ) as HTMLElement | undefined;

function fireRange(el: HTMLInputElement, value: number) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
  act(() => {
    setter.call(el, String(value));
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

describe('NavigationTabs — truthful completion dots (QA-R-10)', () => {
  it('a blank plan shows no "Complete" dot anywhere', async () => {
    await render(<NavigationTabs />);
    expect(host.querySelectorAll('[aria-label="Complete"]').length).toBe(0);
  });

  it('Step 1 is complete only with take-home plus at least one spending field', async () => {
    await render(<NavigationTabs />);
    set({ takeHomePay: 6000 });
    expect(host.querySelector('#tab-d-step1 [aria-label="Complete"]')).toBeNull();
    set({ rent: 1500 });
    expect(host.querySelector('#tab-d-step1 [aria-label="Complete"]')).not.toBeNull();
    // Pending spending review blocks later completion dots until all pay is allocated.
    expect(host.querySelector('#tab-d-step2 [aria-label="Complete"]')).toBeNull();
    expect(host.querySelector('#tab-d-step3 [aria-label="Complete"]')).toBeNull();
    set({ rent: 6000 });
    expect(host.querySelector('#tab-d-step2 [aria-label="Complete"]')).not.toBeNull();
    expect(host.querySelector('#tab-d-step3 [aria-label="Complete"]')).not.toBeNull();
    expect(host.querySelector('#tab-d-step4 [aria-label="Complete"]')).toBeNull();
    set({ currentPortfolio: 10000 });
    expect(host.querySelector('#tab-d-step4 [aria-label="Complete"]')).not.toBeNull();
  });
});

describe('NavigationTabs — structure and focus', () => {
  it('the tab panel is not an invisible focus stop', async () => {
    await render(<NavigationTabs />);
    expect(host.querySelector('[role="tabpanel"]')!.hasAttribute('tabindex')).toBe(false);
  });

  it('each view has exactly one h1, and it is the step name in the banner', async () => {
    await render(<NavigationTabs />);
    for (const id of ['welcome', 'step1', 'step2']) {
      await click(host.querySelector(`#tab-d-${id}`)!);
      await act(async () => {
        await new Promise((r) => setTimeout(r, 0));
      });
      const h1s = host.querySelectorAll('h1');
      expect(h1s.length, id).toBe(1);
      expect(h1s[0].textContent).toBe(host.querySelector(`#tab-d-${id}`)!.textContent?.trim());
    }
  });

  it('the sidebar app name is not a heading', async () => {
    await render(<NavigationTabs />);
    const title = byText('aside *', 'Enough Plan')!;
    expect(title.tagName).not.toMatch(/^H\d$/);
  });

  it('choosing a step moves focus to its h1', async () => {
    await render(<NavigationTabs />);
    await click(byText('button', /Skip to the full plan/)!);
    expect(document.activeElement?.tagName).toBe('H1');
    expect(document.activeElement?.textContent).toBe('Step 1: Current Reality');
  });

  it('never scrolls the page to the top on a step change (HSE-49)', async () => {
    const scroll = vi.fn();
    window.scrollTo = scroll as unknown as typeof window.scrollTo;
    await render(<NavigationTabs />);
    await click(host.querySelector('#tab-d-step1')!);
    expect(scroll).not.toHaveBeenCalled();
  });
});

describe('NavigationTabs — plan data (export, import, delete with undo)', () => {
  it('exports JSON, deletes after a confirm with the safe choice focused, and Undo restores', async () => {
    let downloaded = '';
    const realCreate = URL.createObjectURL;
    URL.createObjectURL = ((blob: Blob) => {
      void blob.text().then((t) => (downloaded = t));
      return 'blob:test';
    }) as typeof URL.createObjectURL;
    const anchorClick = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    await render(<NavigationTabs />);
    set({ takeHomePay: 7100, rent: 2100 });

    await click(byText('aside button', 'Export my plan')!);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
    expect(anchorClick).toHaveBeenCalled();
    expect(JSON.parse(downloaded).inputs.rent).toBe(2100);

    await click(byText('aside button', 'Delete all my data')!);
    const dialog = document.querySelector('[role="alertdialog"]')!;
    expect(dialog).not.toBeNull();
    expect(document.activeElement?.textContent).toBe('Keep my data');
    expect(inputs.get().rent).toBe(2100); // nothing deleted before the confirm

    await click(byText('[role="alertdialog"] button', 'Delete my data')!);
    expect(inputs.get().rent).toBe(0);
    expect(byText('[role="status"]', /deleted/)).toBeDefined();

    await click(byText('button', 'Undo')!);
    expect(inputs.get().rent).toBe(2100);
    expect(inputs.get().takeHomePay).toBe(7100);
    expect(byText('button', 'Undo')).toBeUndefined(); // one-time

    URL.createObjectURL = realCreate;
    anchorClick.mockRestore();
  });

  it('import shows the error text when the file is not a plan', async () => {
    await render(<NavigationTabs />);
    const file = host.querySelector('input[type="file"]') as HTMLInputElement;
    const bad = new File(['not json'], 'plan.json', { type: 'application/json' });
    Object.defineProperty(file, 'files', { value: [bad], configurable: true });
    await act(async () => {
      file.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 10));
    });
    expect(byText('[role="status"]', /not a saved plan/)).toBeDefined();
  });

  it('the mobile More menu offers the same three actions', async () => {
    await render(<NavigationTabs />);
    await click(host.querySelector('button[aria-label="More pages"]')!);
    const items = [...host.querySelectorAll('[role="menuitem"]')].map((b) => b.textContent);
    expect(items).toEqual(
      expect.arrayContaining(['Export my plan', 'Import a plan', 'Delete all my data'])
    );
  });
});

// ── Step 1 ────────────────────────────────────────────────────────────────────────────────────
const money = (text: string) => Number(text.replace(/[^\d.-]/g, ''));

describe('Step 1 — budget identity and Sethi ranges', () => {
  beforeEach(() => {
    set({
      takeHomePay: 7500,
      rent: 3000,
      groceries: 760,
      k401: 1000,
      employerMatch: 300,
      emergency: 200,
      edu529: 150,
      dining: 600,
      subscriptions: 100,
    });
  });

  it('"Allocated" equals the sum of the four visible bucket totals; the match is shown apart', async () => {
    await render(<Step1_CurrentReality />);
    const read = (key: string) =>
      money(host.querySelector(`[data-bucket-total="${key}"]`)!.textContent!);
    expect(read('invest')).toBe(1000);
    expect(read('savings')).toBe(350); // emergency $200 + 529 $150 (FAM-21)
    const sum = read('fixed') + read('invest') + read('savings') + read('guiltFree');
    expect(money(host.querySelector('[data-budget="allocated"]')!.textContent!)).toBe(sum);
    expect(sum).toBe(results.get().totalAllocated);
    expect(host.textContent).toMatch(/\$300\/mo from your paycheck and match/);
    expect(host.textContent).toMatch(/budget bar shows this part only/i);
  });

  it('a maxed paycheck 401(k) shows its real savings rate, never 0% (savings-rate fix)', async () => {
    set({
      takeHomePay: 6000,
      k401: 0,
      employerMatch: 0,
      k401Payroll: 24_500 / 12,
      hasSetRetYear: true,
      currentAge: 40,
    });
    const shown = () => host.querySelector('[data-savings-rate]')!.textContent;
    await render(<Step1_CurrentReality />);
    expect(shown()).toBe('25.4%');
    expect(money(host.querySelector('[data-bucket-total="invest"]')!.textContent!)).toBe(0);
    await render(<QuickStart />);
    expect(shown()).toBe('25.4%');
    await render(<Step5_Summary />);
    expect(shown()).toBe('25.4%');
  });

  it('shows Sethi reference ranges from the dated source, never "≥ 20%" and never a grade', async () => {
    await render(<Step1_CurrentReality />);
    const text = host.textContent!;
    expect(text).not.toMatch(/≥\s*20%/);
    expect(text).not.toMatch(/Ramit's target/);
    for (const range of ['50–60%', 'about 10%', '5–10%', '20–35%']) expect(text).toContain(range);
    expect(text).toMatch(/Conscious Spending Basics/);
  });

  it('has one polite status summary of the budget (A11Y-30)', async () => {
    vi.useFakeTimers();
    await render(<Step1_CurrentReality />);
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    const status = host.querySelectorAll('[role="status"]');
    expect(status.length).toBe(1);
    expect(status[0].textContent).toMatch(/\$5,810 of your \$7,500 take-home/);
  });

  it('the budget panel is docked in the layout, never fixed over the form', async () => {
    await render(<Step1_CurrentReality />);
    expect(host.innerHTML).not.toMatch(/class="[^"]*\bfixed\b/);
  });

  it('tells users paycheck deductions are already outside take-home', async () => {
    await render(<Step1_CurrentReality />);
    expect(host.textContent).toMatch(/401\(k\), HSA and health premiums/);
  });

  it('uses h2 card headings under the banner h1 (no level skip)', async () => {
    await render(<Step1_CurrentReality />);
    expect(host.querySelector('h1')).toBeNull();
    expect(host.querySelector('h3')).toBeNull();
    expect(host.querySelectorAll('h2').length).toBeGreaterThan(0);
  });
});

// ── Step 2 ────────────────────────────────────────────────────────────────────────────────────
describe('Step 2 — retirement design', () => {
  beforeEach(() => {
    set({ takeHomePay: 8000, rent: 1873, subscriptions: 100, k401: 500, dining: 400 });
  });

  it('the first slider change sticks (flag before value, QA-R-02)', async () => {
    await render(<Step2_RetirementDesign />);
    const housing = host.querySelector(
      'input[type="range"][aria-label^="Housing"]'
    ) as HTMLInputElement;
    fireRange(housing, 1900);
    expect(inputs.get().retHousing).toBe(1900);
    expect(inputs.get().hasModifiedRetirement).toBe(true);
  });

  it('a retirement slider never freezes the contribution seed (QA-R-07)', async () => {
    await render(<Step2_RetirementDesign />);
    fireRange(
      host.querySelector('input[type="range"][aria-label^="Housing"]') as HTMLInputElement,
      1900
    );
    set({ k401: 1500 });
    expect(inputs.get().monthlyContrib).toBe(1500);
  });

  it('reads the engine breakdown: Misc today includes subscriptions (row 22)', async () => {
    await render(<Step2_RetirementDesign />);
    const misc = host.querySelector('[data-category="misc"]')!;
    expect(misc.textContent).toContain('Today: $100');
  });

  it('"Current monthly" compares spending to spending (no investing in it)', async () => {
    await render(<Step2_RetirementDesign />);
    const current = host.querySelector('[data-summary="current"]')!;
    expect(money(current.textContent!)).toBe(results.get().currentMonthlySpend);
    expect(money(current.textContent!)).toBe(1873 + 100 + 400);
  });

  it('every dollar slider has a paired typed entry', async () => {
    await render(<Step2_RetirementDesign />);
    const sliders = host.querySelectorAll('input[type="range"]').length;
    const typed = host.querySelectorAll(
      'input[type="text"][aria-label$="(type an amount)"]'
    ).length;
    expect(sliders).toBe(11);
    expect(typed).toBe(sliders);
  });

  it('the chart has a name, a one-sentence finding and a real table behind "Show as table"', async () => {
    await render(<Step2_RetirementDesign />);
    const figure = host.querySelector('figure')!;
    expect(figure).not.toBeNull();
    const nameId = figure.getAttribute('aria-labelledby')!;
    expect(document.getElementById(nameId)!.textContent).toMatch(/spending/i);
    expect(figure.querySelector('[data-chart-finding]')!.textContent).toMatch(
      /about \$[\d,]+ a month/
    );
    const summary = byText('summary', 'Show as table')!;
    expect(summary).toBeDefined();
    const table = figure.querySelector('table')!;
    expect(table.querySelectorAll('th[scope="col"]').length).toBe(3);
    expect(table.textContent).toContain('Housing');
  });

  it('series are identifiable without hue (pattern + text legend)', async () => {
    await render(<Step2_RetirementDesign />);
    expect(host.innerHTML).toMatch(/<pattern/);
    expect(host.querySelector('[data-legend]')!.textContent).toMatch(/Today.*Retirement/);
  });
});

describe('Welcome — one h1 per view and true claims', () => {
  it('renders the same Quick Start markup before mounting a saved payroll plan or override', async () => {
    const initial = renderToString(<QuickStart />);
    set({ currentAge: 57, k401Payroll: 370, employerMatch: 130 });
    expect(renderToString(<QuickStart />)).toBe(initial);
    set({ k401Payroll: 0, employerMatch: 0, hasModifiedContrib: true, monthlyContrib: 525 });
    expect(renderToString(<QuickStart />)).toBe(initial);
    await render(<QuickStart />);
    expect(host.textContent).toContain('Saved monthly investment total (read-only)');
  });
  it('puts both simulation counts and the reference range beside the first estimate', async () => {
    set({
      currentAge: 57,
      takeHomePay: 3200,
      currentPortfolio: 395000,
      k401Payroll: 370,
      employerMatch: 130,
      rent: 1500,
      groceries: 600,
      misc: 1100,
    });
    await render(<Welcome />);
    const text = host.textContent!;
    expect(text).toContain('625 of 1,000 simulations lasted through retirement. 375 ran short.');
    expect(text).toContain('75–90%');
    expect(text).toContain('12.5 percentage points below');
    expect(text).not.toContain('Just below');
  });
  it('the content headline is an h2 and the stat label is true', async () => {
    await render(<Welcome />);
    expect(host.querySelector('h1')).toBeNull();
    expect(host.textContent).not.toMatch(/Proven since 1994/);
    expect(host.textContent).toMatch(/income tax in retirement is left out until you add a rate/);
  });

  it('a first visit opens on the story, and typing an age does not close it', async () => {
    await render(<Welcome />);
    expect(host.querySelectorAll('[data-beat]')).toHaveLength(4);
    expect(host.querySelectorAll('[data-figure][role="img"][aria-label]')).toHaveLength(4);
    set({ currentAge: 35 });
    expect(host.querySelectorAll('[data-beat]')).toHaveLength(4);
  });

  it('a saved plan starts with the story closed, one button away', async () => {
    set({ currentAge: 35 });
    await render(<Welcome />);
    expect(host.querySelector('[data-story]')).toBeNull();
    await click(byText('button', 'See how the number works')!);
    expect(host.querySelector('[data-story]')).not.toBeNull();
  });

  it('the story changes views without writing to the plan', async () => {
    await render(<Welcome />);
    const before = JSON.stringify(inputs.get());
    await click(host.querySelector('[data-choose="4000"]')!);
    expect(host.querySelector('[data-option][data-on]')!.textContent).toContain('$737,000');
    expect(host.querySelector('#story-enough svg')!.textContent).toContain('$737,000');
    expect(JSON.stringify(inputs.get())).toBe(before);
  });

  it('lists the steps with the names and numbers the menu uses', async () => {
    await render(<Welcome />);
    const listed = [...host.querySelectorAll('[data-step]')].map((card) => {
      const number = card.textContent!.match(/^Step (\d)/)?.[1];
      const name = card.getAttribute('data-step')!;
      return number ? `Step ${number}: ${name}` : name;
    });
    expect(listed).toHaveLength(7);
    await render(<NavigationTabs />);
    const menu = [...host.querySelectorAll('nav button, [role="tab"]')].map((b) =>
      (b.getAttribute('aria-label') ?? b.textContent!).trim()
    );
    expect(menu.filter((label) => listed.includes(label)).slice(0, 7)).toEqual(listed);
  });

  it('the story is complete in the server render, figures and every view', () => {
    // The whole app, as the page is built: Welcome must not wait behind a loading message.
    const html = renderToString(<NavigationTabs />);
    expect(html).not.toContain('Loading…');
    expect(html.match(/data-figure/g)).toHaveLength(4);
    expect(html.match(/data-option/g)).toHaveLength(3);
    expect(html).not.toContain('NaN');
  });
});

// ── Safety Net (Stage 4.2, canonical §12) ──────────────────────────────────────────────────────
const BANNED = /\b(?:genuinely|honestly|straightforward|proven|guarantees?|ensures)\b/i;
const NOT_PATTERN = /, not (?!personalized financial advice)/;

describe('Safety Net — emergency fund, checklist and card flag', () => {
  it('sits after Step 1 and before the retirement steps, and Next walks into it', async () => {
    await render(<NavigationTabs />);
    const ids = [
      ...host.querySelectorAll('[role="tablist"][aria-orientation="vertical"] [role="tab"]'),
    ].map((t) => t.id.replace('tab-d-', ''));
    expect(ids.indexOf('safety')).toBe(ids.indexOf('step1') + 1);
    expect(ids.indexOf('safety')).toBeLessThan(ids.indexOf('step2'));
    await click(host.querySelector('#tab-d-step1')!);
    await click(byText('button', /Next Step/)!);
    expect(host.querySelector('h1')!.textContent).toBe('Safety Net');
    expect(host.querySelector('#tab-m-safety')).not.toBeNull();
  });

  it('shows the spec reference targets: $3,000 essentials → $2,000 and $9,000, then $18,000', async () => {
    set({ rent: 3000, cashSavings: 500, emergency: 300 });
    await render(<SafetyNet />);
    const target = (k: string) => host.querySelector(`[data-target="${k}"]`)!.textContent;
    expect(target('starter')).toBe('$2,000');
    expect(target('full')).toBe('$9,000');
    expect(host.textContent).toMatch(/In 5 months at \$300\/mo/);
    expect(host.textContent).toMatch(/In 29 months \(about 2\.4 years\)/);
    const bar = host.querySelector('[role="progressbar"]')!;
    expect(bar.getAttribute('aria-valuenow')).toBe('25');
    await click(byText('label', /My income varies/)!.querySelector('input')!);
    expect(target('full')).toBe('$18,000');
  });

  it('$5,000 essentials → starter $2,500', async () => {
    set({ rent: 5000 });
    await render(<SafetyNet />);
    expect(host.querySelector('[data-target="starter"]')!.textContent).toBe('$2,500');
  });

  it('labels the target a guideline and the checklist a general sequence (FAM-07, FAM-08)', async () => {
    await render(<SafetyNet />);
    const text = host.textContent!;
    expect(text).toMatch(/guideline/);
    expect(text).toMatch(/depends on your situation/);
    expect(text).toMatch(/A general sequence\. The right order depends on your interest rates/);
    for (const href of ['bogleheads.org', 'iwillteachyoutoberich.com', 'consumerfinance.gov'])
      expect(host.innerHTML).toContain(href);
    expect(text).not.toMatch(BANNED);
    expect(text).not.toMatch(NOT_PATTERN);
  });

  it('marks exactly one step as next, and it moves as the plan changes', async () => {
    set({ rent: 3000 });
    await render(<SafetyNet />);
    const current = () => [...host.querySelectorAll('[aria-current="step"]')];
    expect(current().map((el) => el.getAttribute('data-step'))).toEqual(['starter']);
    set({
      cashSavings: 2500,
      debts: [{ id: 'c', name: 'Card', balance: 4000, apr: 22.36, minPayment: 100 }],
    });
    expect(current().map((el) => el.getAttribute('data-step'))).toEqual(['highRateDebt']);
  });

  it('$5,000 card debt at 22% shows the flag on Safety Net and above the Step 4 projection (FAM-09)', async () => {
    set({ debts: [{ id: 'c', name: 'Card', balance: 5000, apr: 22, minPayment: 150 }] });
    await render(<SafetyNet />);
    const flag = host.querySelector('[data-flag="high-rate-debt"]')!;
    expect(flag.textContent).toMatch(/guaranteed return equal to its APR/);
    expect(flag.textContent).toMatch(/22%/);
    expect(flag.textContent).toMatch(/about \$1,100 a year/);
    await render(<Step4_InvestmentPath />);
    const step4Flag = host.querySelector('[data-flag="high-rate-debt"]');
    expect(step4Flag).not.toBeNull();
    // Before the projection: the flag is the first thing on the screen.
    expect(host.firstElementChild!.firstElementChild).toBe(step4Flag);
  });

  it('no card debt, or a low rate, shows no flag', async () => {
    set({ debts: [{ id: 'c', name: 'Loan', balance: 5000, apr: 6, minPayment: 150 }] });
    await render(<SafetyNet />);
    expect(host.querySelector('[data-flag="high-rate-debt"]')).toBeNull();
  });

  it('with no fixed costs the full target asks for Step 1, and no raw float appears', async () => {
    set({ cashSavings: 1234.567, emergency: 33.3 });
    await render(<SafetyNet />);
    expect(host.querySelector('[data-target="full"]')!.textContent).toBe('Needs Step 1');
    expect(host.textContent).not.toMatch(/\d\.\d{3,}|NaN|Infinity|undefined/);
  });

  it('uses h2 card headings under the banner h1 (no level skip)', async () => {
    await render(<SafetyNet />);
    expect(host.querySelector('h1')).toBeNull();
    expect(host.querySelector('h3')).toBeNull();
    expect(host.querySelectorAll('h2').length).toBe(3);
  });

  it('Step 1 copy avoids banned words and the "X, not Y" construction', async () => {
    await render(<Step1_CurrentReality />);
    expect(host.textContent).not.toMatch(BANNED);
    expect(host.textContent).not.toMatch(NOT_PATTERN);
  });
});

// ── Debt payoff (Stage 4.3, canonical §13, FAM-10, FAM-11) ───────────────────────────────────
describe('Safety Net — debt payoff', () => {
  const REF = [
    { id: 'card', name: 'Card', balance: 3000, apr: 24, minPayment: 90 },
    { id: 'car', name: 'Car loan', balance: 8000, apr: 6, minPayment: 200 },
    { id: 'store', name: 'Store card', balance: 1000, apr: 18, minPayment: 40 },
  ];
  const order = (o: string) => host.querySelector(`[data-order="${o}"]`)!;

  it('with no debts, shows only the add button and the sources', async () => {
    await render(<SafetyNet />);
    expect(host.querySelector('[data-order]')).toBeNull();
    expect(byText('button', '+ Add a debt')).toBeDefined();
    expect(host.innerHTML).toContain('consumerfinance.gov/about-us/blog/how-reduce-your-debt');
    expect(host.innerHTML).toContain('bogleheads.org/wiki/Paying_down_loans_versus_investing');
  });

  it('adds, edits and removes a debt', async () => {
    await render(<SafetyNet />);
    await click(byText('button', '+ Add a debt')!);
    expect(inputs.get().debts).toHaveLength(1);
    const row = host.querySelector('[data-debt]')!;
    expect(row.querySelector('legend')!.textContent).toBe('Credit card');
    const balance = [...row.querySelectorAll('label')].find((l) => l.textContent === 'Balance')!;
    const input = document.getElementById(balance.htmlFor) as HTMLInputElement;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
    act(() => {
      setter.call(input, '2500');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(inputs.get().debts[0].balance).toBe(2500);
    expect(host.querySelector('[data-flag="high-rate-debt"]')).not.toBeNull();
    await click(row.querySelector('button[aria-label="Remove Credit card"]')!);
    expect(inputs.get().debts).toEqual([]);
    expect(host.querySelector('[data-debt]')).toBeNull();
  });

  it('shows both orders beside each other with the reference figures (FAM-10)', async () => {
    set({ debts: REF, debtExtra: 200 });
    await render(<SafetyNet />);
    const fig = (o: string, k: string) => order(o).querySelector(`[data-${k}]`)!.textContent;
    expect(fig('avalanche', 'months')).toMatch(/^25 months \(\w+ \d{4}\)$/);
    expect(fig('avalanche', 'interest')).toBe('$1,217');
    expect(fig('snowball', 'months')).toMatch(/^26 months/);
    expect(fig('snowball', 'interest')).toBe('$1,267');
    expect(host.querySelector('[data-difference]')!.textContent).toMatch(
      /costs \$50 more in interest and finishes 1 month later/
    );
    // Highest rate first is the default, and its payoff list leads with the card.
    expect((order('avalanche').querySelector('input') as HTMLInputElement).checked).toBe(true);
    const list = () =>
      [...host.querySelectorAll('ol[aria-label="Payoff order"] li')].map((li) => li.textContent);
    expect(list()[0]).toMatch(/^1\. Card.*12 months/);
  });

  it('the user picks the order', async () => {
    set({ debts: REF, debtExtra: 200 });
    await render(<SafetyNet />);
    await click(order('snowball').querySelector('input')!);
    expect(inputs.get().debtSnowball).toBe(true);
    const first = host.querySelector('ol[aria-label="Payoff order"] li')!.textContent;
    expect(first).toMatch(/^1\. Store card.*5 months/);
  });

  it('says when a minimum does not cover the interest and never shows a number for it', async () => {
    set({ debts: [{ id: 'x', name: 'Big card', balance: 10000, apr: 24, minPayment: 150 }] });
    await render(<SafetyNet />);
    expect(host.querySelector('[data-debt-warning]')!.textContent).toMatch(
      /Big card: the minimum does not cover a month of interest.*not paid off within 50 years/
    );
    expect(order('avalanche').querySelector('[data-months]')!.textContent).toBe(
      'Not paid off at these payments'
    );
    expect(host.textContent).not.toMatch(/NaN|Infinity|undefined|null/);
  });

  it('compares each rate with a dated safe-bond yield (FAM-11)', async () => {
    set({ debts: REF, debtExtra: 200 });
    await render(<SafetyNet />);
    const text = host.textContent!;
    expect(text).toMatch(/safe bond such as a U\.S\. Treasury, expected to return about 4\.6%/);
    expect(text).toMatch(/October 2026/);
    expect(text).toMatch(/Federal Reserve G\.19 Consumer Credit, August 2026/);
    const bandOf = (id: string) => host.querySelector(`[data-band="${id}"]`)!.textContent;
    expect(bandOf('card')).toMatch(/Usually paid down before investing/);
    expect(bandOf('car')).toMatch(/A closer call/);
  });

  it('debt copy avoids banned words and the "X, not Y" construction', async () => {
    set({ debts: REF, debtExtra: 200 });
    await render(<SafetyNet />);
    expect(host.textContent).not.toMatch(BANNED);
    expect(host.textContent).not.toMatch(NOT_PATTERN);
    expect(host.textContent).not.toMatch(/—/);
  });
});

describe('Quick Start copy and layout', () => {
  it('says each thing once, beside the field it concerns', async () => {
    await render(<QuickStart />);
    const text = host.textContent!;
    expect(text).not.toContain('Quick start');
    expect(text.match(/rough figure beats a blank/gi)).toHaveLength(1);
    const help = (label: string) => {
      const field = byText('label', label) as HTMLLabelElement;
      const input = document.getElementById(field.htmlFor)!;
      return document.getElementById(input.getAttribute('aria-describedby')!)!.textContent;
    };
    expect(help('Your age')).toContain('one age and one Social Security benefit');
    for (const label of [
      'Monthly take-home pay deposited',
      'About how much do you spend a month?',
      'Retirement savings today',
    ])
      expect(help(label)).toMatch(/For couples, (add|include) both partners’/);
  });
  it.each([
    [0, 0, 'Leaves out income tax in retirement, which you can add under Your Number'],
    [0, 300, 'Leaves out income tax in retirement, which you can add under Your Number'],
    [12, 300, 'Includes income tax at 12% of retirement income'],
  ])(
    'keeps a space between sentences in the estimate note (tax rate %i, saving %i)',
    async (retTaxRate, monthlyContrib, taxText) => {
      set({ currentAge: 40, currentPortfolio: 90000, takeHomePay: 5000 });
      set({ retTaxRate, monthlyContrib });
      const read = async () => {
        await render(<QuickStart />);
        return byText('p', /Treat it as an estimate\.$/)!.textContent!;
      };
      const claim = `Social Security at ${inputs.get().ssClaimAge}. ${taxText}, with a `;
      for (const spending of ['Assumes you spend', 'Uses the spending in your plan']) {
        if (spending.startsWith('Uses')) set({ hasModifiedRetirement: true, retHousing: 2000 });
        const note = await read();
        expect(note).toContain(spending);
        expect(note).toContain(claim);
        expect(note).toContain(monthlyContrib ? ', keep saving $300' : ', add nothing more');
        expect(note).toContain(', retire in ');
        // A comma or full stop never runs straight into the next word.
        expect(note).not.toMatch(/[.,][A-Za-z]/);
      }
    }
  );
  it('sizes the field columns by the form, not the window', async () => {
    await render(<QuickStart />);
    expect(host.querySelector('[class*="sm:grid-cols"]')).toBeNull();
    expect(host.querySelector('[class*="sm:col-span"]')).toBeNull();
    const rows = host.querySelectorAll('[class*="@lg:grid-cols-3"]');
    expect(rows).toHaveLength(2);
    for (const row of rows) expect(row.closest('[class~="@container"]')).not.toBeNull();
  });
});

describe('Quick Start funding reconciliation', () => {
  it.each([
    [4200, 0, 450, 225],
    [3600, 260, 0, 0],
    [6500, 350, 520, 195],
    [7100, 600, 700, 300],
    [4800, 125, 250, 0],
  ])('separates sources for %i deposited per month', async (pay, bank, payroll, match) => {
    set({ currentAge: 40, currentPortfolio: 90000, takeHomePay: pay });
    await render(<QuickStart />);
    const enter = (label: string, n: number) => {
      const field = byText('label', label) as HTMLLabelElement;
      fireRange(document.getElementById(field.htmlFor) as HTMLInputElement, n);
    };
    enter('From your paycheck', payroll);
    enter('From your bank account', bank);
    enter('From your employer', match);
    expect(inputs.get().monthlyContrib).toBe(bank + payroll + match);
    expect(results.get().unallocated).toBe(pay - bank);
    expect(results.get().retirementMonthlySpend).toBe(pay - bank);
    expect(results.get().withdrawalRate).toBeCloseTo(0.0391, 8);
    expect(results.get().requiredPortfolio / results.get().inflationMult).toBeCloseTo(
      ((pay - bank) * 12 - 18000) / 0.0391 + 36000,
      2
    );
    enter('From your paycheck', 0);
    enter('From your employer', 0);
    expect(inputs.get().monthlyContrib).toBe(bank);
    expect(results.get().fromDeposits).toBe(bank);
  });
});

describe('Household cash and uncertainty', () => {
  it('uses the same savings buckets and verified funding across the two forms', async () => {
    set({ currentAge: 40, currentPortfolio: 120000, takeHomePay: 5600, monthlyContrib: 250 });
    await render(<QuickStart />);
    for (const [label, amount] of [
      ['Emergency fund', 350],
      ['Other goals', 200],
      ['529 education savings', 100],
    ] as const) {
      const field = byText('label', label) as HTMLLabelElement;
      fireRange(document.getElementById(field.htmlFor) as HTMLInputElement, amount);
    }
    expect(results.get().retirementMonthlySpend).toBe(4700);
    expect(inputs.get().monthlyContrib).toBe(250);
    await click(host.querySelector('input[type="checkbox"]')!);
    expect(inputs.get().employerUnknown).toBe(true);
    await render(<Step1_CurrentReality />);
    expect(results.get().currentSavings).toBe(650);
    expect(results.get().unallocated).toBe(4700);
    expect(host.textContent).toContain('Employer funding incomplete');
    set({ rent: 4700 });
    expect(results.get().needsFundingReview).toBe(true);
    set({ employerUnknown: false });
    expect(results.get().needsFundingReview).toBe(false);
  });
  it('applies a first retirement age on leaving the field, and confirms a change to a saved one', async () => {
    const age = () => host.querySelector<HTMLInputElement>('#retirement-age-edit')!;
    const type = async (value: string) => {
      fireRange(age(), Number(value));
      await act(async () => {
        age().dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
      });
    };
    set({ currentAge: 40, takeHomePay: 5500, monthlySpend: 4500, monthlyContrib: 1000, currentPortfolio: 100000 }); // prettier-ignore
    await render(<QuickStart />);
    await type('67');
    expect(inputs.get().retYear).toBe(new Date().getFullYear() + 27);
    expect(host.textContent).toContain('Your projection at 67');
    expect(host.textContent).not.toMatch(/Confirm age|Provisional|unaccounted/);
    await type('30');
    expect(host.textContent).toContain('Enter a whole retirement age from 40');
    await type('66');
    expect(inputs.get().retYear).toBe(new Date().getFullYear() + 26);

    await render(<div />);
    await render(<QuickStart />); // a returning visitor
    await type('70');
    expect(inputs.get().retYear).toBe(new Date().getFullYear() + 26);
    expect(host.textContent).toContain('Confirm age 70');
  });
  it('blocks an estimate when transfers exhaust the deposit', async () => {
    set({ currentAge: 40, currentPortfolio: 20000, takeHomePay: 3000, emergency: 3000 });
    await render(<QuickStart />);
    expect(host.textContent).toContain('nothing for bills');
    set({ shortTermGoals: 100 });
    expect(host.textContent).toContain('exceed your deposited pay');
  });
});

describe('Optional savings in Quick Start', () => {
  const panel = () => host.querySelector('#quick-other-savings') as HTMLFieldSetElement;
  const toggle = () => host.querySelector('[aria-controls="quick-other-savings"]')!;
  it('keeps pay guidance one tap away, outside optional savings', async () => {
    await render(<QuickStart />);
    const rows = [...host.querySelectorAll('dt')].map((term) => [
      term.textContent,
      term.nextElementSibling?.textContent,
    ]);
    expect(rows).toEqual([
      ['Weekly', '× 52 ÷ 12'],
      ['Every two weeks', '× 26 ÷ 12'],
      ['Twice a month', '× 2'],
      ['Monthly', 'No change'],
    ]);
    for (const el of [...host.querySelectorAll('dt'), byText('strong', 'Self-employed?')!]) {
      // Folded by the owner's decision of 2026-12-23: one tap away, and the label names who needs it.
      const fold = el.closest('details')!;
      expect(fold.querySelector('summary')!.textContent).toBe(
        'Not paid monthly, or self-employed?'
      );
      expect(fold.parentElement!.closest('details,[hidden]')).toBeNull();
    }
    expect(panel().hidden).toBe(true);
  });
  it('lets a household skip unused fields without changing the estimate', async () => {
    set({ currentAge: 39, takeHomePay: 5400, currentPortfolio: 108000, monthlyContrib: 200 });
    await render(<QuickStart />);
    expect(panel().hidden).toBe(true);
    expect(toggle().getAttribute('aria-expanded')).toBe('false');
    const before = results.get().requiredPortfolio;
    await click(toggle());
    expect(panel().hidden).toBe(false);
    await click(toggle());
    expect(results.get().requiredPortfolio).toBe(before);
  });
  it('opens saved values and keeps the total and projection on collapse', async () => {
    set({
      currentAge: 36,
      takeHomePay: 5200,
      currentPortfolio: 74000,
      monthlyContrib: 175,
      emergency: 250,
      shortTermGoals: 150,
      edu529: 80,
    });
    await render(<QuickStart />);
    expect(toggle().getAttribute('aria-expanded')).toBe('true');
    const before = results.get().requiredPortfolio;
    await click(toggle());
    expect(panel().hidden).toBe(true);
    expect(toggle().textContent).toContain('$480/mo');
    expect(results.get().retirementMonthlySpend).toBe(4545);
    expect(results.get().requiredPortfolio).toBe(before);
    await click(toggle());
    expect(inputs.get().emergency).toBe(250);
  });
});
