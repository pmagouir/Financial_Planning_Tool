import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { MoneyInput } from './MoneyInput';
import { RangeSlider } from './RangeSlider';
import { CountUp } from './CountUp';
import { ErrorBoundary } from './ErrorBoundary';
import { ConfirmDialog } from './ConfirmDialog';

// Behavioral tests for the shared inputs (gap-closure Stage 2 items 9–10, S6.2, S6.3, S8.5,
// A11Y-07, QA-R-14). Rendered into jsdom with react-dom; no extra test library.

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.useRealTimers();
});

const render = (el: React.ReactElement) => act(() => root.render(el));

// React tracks the input's value through its own setter; set through the prototype so the
// change event carries the new text.
function typeInto(input: HTMLInputElement, text: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
  act(() => {
    setter.call(input, text);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
}
const focus = (el: HTMLElement) => act(() => el.focus());
const blur = (el: HTMLElement) => act(() => el.blur());

function MoneyHarness(props: {
  initial?: number;
  min?: number;
  max?: number;
  onValue?: (v: number) => void;
}) {
  const [v, setV] = useState(props.initial ?? 0);
  return (
    <MoneyInput
      label="Rent"
      value={v}
      min={props.min}
      max={props.max}
      onChange={(n) => {
        setV(n);
        props.onValue?.(n);
      }}
    />
  );
}

describe('MoneyInput — parsing (QA-R-14 input table)', () => {
  const cases: Array<[string, number | 'rejected']> = [
    ['$1,234.56', 1234.56],
    ['1234', 1234],
    [' 2,000 ', 2000],
    ['１２３４', 1234], // full-width digits normalize
    ['-50', 'rejected'],
    ['1e6', 'rejected'],
    ['1.5k', 'rejected'],
    ['3000-3500', 'rejected'],
    ['1.2.3', 'rejected'],
  ];

  for (const [text, expected] of cases) {
    it(`"${text}" → ${expected}`, () => {
      const seen: number[] = [];
      render(<MoneyHarness initial={100} onValue={(n) => seen.push(n)} />);
      const input = host.querySelector('input')!;
      focus(input);
      typeInto(input, text);
      if (expected === 'rejected') {
        expect(seen).toEqual([]); // the stored value never changes to a misread number
        expect(input.getAttribute('aria-invalid')).toBe('true');
        expect(host.textContent).toMatch(/digits/i);
      } else {
        expect(seen[seen.length - 1]).toBe(expected);
        expect(input.getAttribute('aria-invalid')).not.toBe('true');
      }
    });
  }

  it('uses a text field with a decimal keypad', () => {
    render(<MoneyHarness />);
    const input = host.querySelector('input')!;
    expect(input.type).toBe('text');
    expect(input.inputMode).toBe('decimal');
  });
});

describe('MoneyInput — bounds and messages (A11Y-07)', () => {
  it('flags an amount above max while typing and corrects it on blur with a message', () => {
    const seen: number[] = [];
    render(<MoneyHarness initial={0} max={10000} onValue={(n) => seen.push(n)} />);
    const input = host.querySelector('input')!;
    focus(input);
    typeInto(input, '25000');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(seen).not.toContain(25000);
    blur(input);
    expect(seen[seen.length - 1]).toBe(10000);
    expect(input.value).toBe('10,000');
    expect(input.getAttribute('aria-invalid')).not.toBe('true');
    // The message names the corrected value and is tied to the field.
    const msgId = input.getAttribute('aria-describedby')!;
    const msg = msgId
      .split(' ')
      .map((id) => document.getElementById(id)?.textContent ?? '')
      .join(' ');
    expect(msg).toContain('$10,000');
  });

  it('raises an amount below min on blur and says so', () => {
    const seen: number[] = [];
    render(<MoneyHarness initial={500} min={100} onValue={(n) => seen.push(n)} />);
    const input = host.querySelector('input')!;
    focus(input);
    typeInto(input, '20');
    blur(input);
    expect(seen[seen.length - 1]).toBe(100);
    expect(host.textContent).toContain('$100');
  });

  it('keeps an in-range value and shows no message', () => {
    render(<MoneyHarness initial={0} min={0} max={10000} />);
    const input = host.querySelector('input')!;
    focus(input);
    typeInto(input, '2500');
    blur(input);
    expect(input.value).toBe('2,500');
    expect(host.querySelector('[data-money-message]')).toBeNull();
  });
});

describe('MoneyInput — focus keeps the text so select-all and replace works', () => {
  it('does not rewrite the field on focus', () => {
    render(<MoneyHarness initial={1234} />);
    const input = host.querySelector('input')!;
    expect(input.value).toBe('1,234');
    focus(input);
    // Rewriting the text on focus clears the browser's select-all, so typing appended digits.
    expect(input.value).toBe('1,234');
  });

  it('shows cents it stores instead of hiding them', () => {
    render(<MoneyHarness initial={1234.56} />);
    expect(host.querySelector('input')!.value).toBe('1,234.56');
  });
});

describe('RangeSlider', () => {
  it('always carries aria-valuetext, with a unit from formatValue', () => {
    render(<RangeSlider aria-label="Years" value={30} onChange={() => {}} min={10} max={40} />);
    expect(host.querySelector('input[type="range"]')!.getAttribute('aria-valuetext')).toBe('30');
    render(
      <RangeSlider
        aria-label="Rent"
        value={1500}
        onChange={() => {}}
        max={5000}
        formatValue={(v) => `$${v.toLocaleString('en-US')}`}
      />
    );
    expect(host.querySelector('input[type="range"]')!.getAttribute('aria-valuetext')).toBe(
      '$1,500'
    );
  });

  it('draws a 24px hit area with the thin track inside it', () => {
    render(<RangeSlider aria-label="Rent" value={10} onChange={() => {}} />);
    const range = host.querySelector('input[type="range"]')!;
    expect(range.className).toContain('range-slider');
    expect(range.className).not.toMatch(/\bh-2\b/);
  });

  it('typed entry: renders a paired field with the same bounds and writes the same value', () => {
    const seen: number[] = [];
    function Harness() {
      const [v, setV] = useState(1000);
      return (
        <RangeSlider
          aria-label="Housing in retirement"
          value={v}
          onChange={(n) => {
            setV(n);
            seen.push(n);
          }}
          min={0}
          max={5000}
          step={50}
          typedEntry
          formatValue={(n) => `$${n}`}
        />
      );
    }
    render(<Harness />);
    const field = host.querySelector('input[type="text"]') as HTMLInputElement;
    expect(field).not.toBeNull();
    expect(field.getAttribute('aria-label')).toMatch(/Housing in retirement/);
    focus(field);
    typeInto(field, '1873');
    expect(seen[seen.length - 1]).toBe(1873);
    const range = host.querySelector('input[type="range"]') as HTMLInputElement;
    // The slider follows the typed value (the browser may snap it to the nearest step).
    expect(Math.abs(Number(range.value) - 1873)).toBeLessThanOrEqual(25);
    typeInto(field, '9000');
    blur(field);
    expect(seen[seen.length - 1]).toBe(5000);
    expect(host.textContent).toContain('$5,000');
  });
});

describe('CountUp (S8.5)', () => {
  it('server render shows the final value, never 0', () => {
    const html = renderToString(<CountUp value={25} format={(n) => `${Math.round(n)}x`} />);
    expect(html).toBe('25x');
  });

  it('first client render shows the final value, then animates only on a change', () => {
    vi.useFakeTimers();
    render(<CountUp value={4} format={(n) => `${Math.round(n)}%`} durationMs={100} />);
    expect(host.textContent).toBe('4%');
    render(<CountUp value={8} format={(n) => `${Math.round(n)}%`} durationMs={100} />);
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(host.textContent).toBe('8%');
  });
});

describe('ErrorBoundary', () => {
  function Boom(): React.ReactElement {
    throw new Error('render failed');
  }

  it('shows a calm recover screen with Try again and Reset my plan', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const onRetry = vi.fn();
    const onReset = vi.fn();
    render(
      <ErrorBoundary onRetry={onRetry} onResetPlan={onReset}>
        <Boom />
      </ErrorBoundary>
    );
    spy.mockRestore();
    expect(host.textContent).toMatch(/could not load/i);
    const buttons = [...host.querySelectorAll('button')].map((b) => b.textContent);
    expect(buttons).toContain('Try again');
    expect(buttons).toContain('Reset my plan');
    act(() => (host.querySelector('button') as HTMLButtonElement).click());
    expect(onRetry).toHaveBeenCalled();
  });

  it('asks before resetting the plan', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const onReset = vi.fn();
    render(
      <ErrorBoundary onRetry={() => {}} onResetPlan={onReset}>
        <Boom />
      </ErrorBoundary>
    );
    spy.mockRestore();
    const reset = [...host.querySelectorAll('button')].find(
      (b) => b.textContent === 'Reset my plan'
    )!;
    act(() => reset.click());
    expect(onReset).not.toHaveBeenCalled();
    const dialog = document.querySelector('[role="alertdialog"]')!;
    expect(dialog).not.toBeNull();
    const confirm = [...dialog.querySelectorAll('button')].find((b) =>
      /reset/i.test(b.textContent ?? '')
    )!;
    act(() => confirm.click());
    expect(onReset).toHaveBeenCalled();
  });
});

describe('ConfirmDialog', () => {
  it('focuses the safe choice, and Escape cancels', () => {
    const onCancel = vi.fn();
    render(
      <ConfirmDialog
        open
        title="Delete all your data?"
        body="This removes your plan from this browser."
        confirmLabel="Delete my data"
        cancelLabel="Keep my data"
        onConfirm={() => {}}
        onCancel={onCancel}
      />
    );
    expect(document.activeElement?.textContent).toBe('Keep my data');
    act(() => {
      document.activeElement!.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
      );
    });
    expect(onCancel).toHaveBeenCalled();
  });
});
