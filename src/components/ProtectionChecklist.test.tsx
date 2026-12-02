// Insurance and estate checklist screen (Stage 4.5): rendered as text, then read like a user would.
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { beforeEach, describe, expect, it } from 'vitest';
import { inputs } from '../stores/financialPlan';
import { resetPlan } from '../stores/planData';
import { ProtectionChecklist } from './ProtectionChecklist';
import type { FinancialInputs } from '../stores/financialPlan';

function render(plan: Partial<FinancialInputs> = {}) {
  resetPlan();
  inputs.set({ ...inputs.get(), ...plan });
  const html = renderToString(createElement(ProtectionChecklist));
  const div = document.createElement('div');
  div.innerHTML = html;
  return { html, div, text: (div.textContent ?? '').replace(/\s+/g, ' ') };
}

const BANNED = /\b(?:genuinely|honestly|straightforward|proven|guarantees?|ensures)\b/i;
const NOT_PATTERN = /, not (?!personalized financial advice)/;

beforeEach(() => resetPlan());

describe('ProtectionChecklist: copy', () => {
  const households: Record<string, Partial<FinancialInputs>> = {
    'no dependents': {},
    'children and a parent': { depChildren: true, depAdult: true },
  };
  for (const [name, plan] of Object.entries(households)) {
    it(`${name}: no em-dash, banned word, "X, not Y", price or product pick`, () => {
      const { text } = render(plan);
      expect(text).not.toMatch(/—/);
      expect(text).not.toMatch(BANNED);
      expect(text).not.toMatch(NOT_PATTERN);
      expect(text).not.toMatch(/premium|per month|\/mo\b|quote|we recommend|buy /i);
    });
  }

  it('states the SSA disability figure with its source and year (FAM-17)', () => {
    const { text } = render();
    expect(text).toContain('about 24% of workers become disabled before full retirement age');
    expect(text).toContain('for workers who were 20 in 2025');
    expect(text).toContain('Actuarial Note 2025.6');
  });

  it('states the Pew will figure with its question and date (FAM-18)', () => {
    const { text } = render();
    expect(text).toContain('Pew Research Center (2025)');
    expect(text).toContain('8,750 U.S. adults in September 2025');
    expect(text).toContain(
      '32% said they have a will that describes what to do with their assets and belongings after they die'
    );
  });

  it('shows the 2026 estate-tax threshold as reassurance', () => {
    expect(render().text).toContain(
      'In 2026, an estate must file a federal estate-tax return only above $15,000,000'
    );
  });

  it('with no dependents, says life insurance is usually unneeded (FAM-16) and shows no guardian item', () => {
    const { text, html } = render();
    expect(text).toMatch(
      /if no one depends on you and you have enough to pay your final expenses, you usually need none/
    );
    expect(html).not.toContain('id="hasLifeCover-why"');
    expect(html).not.toContain('id="hasGuardian-why"');
  });

  it('children bring the life insurance and guardian items (FAM-26)', () => {
    const { text, html } = render({ depChildren: true });
    expect(html).toContain('id="hasLifeCover-why"');
    expect(html).toContain('id="hasGuardian-why"');
    expect(text).not.toMatch(/Life insurance is off your list/);
    expect(text).toContain('0 of 10 in place');
  });

  it('every checkbox is a native input inside a label', () => {
    const { div } = render({ depChildren: true });
    const boxes = div.querySelectorAll('input[type="checkbox"]');
    expect(boxes.length).toBe(13);
    boxes.forEach((b) => expect(b.closest('label')).not.toBeNull());
  });
});
