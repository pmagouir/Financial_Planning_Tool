import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

// Recovery paths that need a fresh module graph: a failed lazy chunk lands on the error boundary
// (QA-R-04), and an unreadable saved value shows a one-time notice (storage repair, QA-R-03).

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

beforeAll(() => {
  class RO {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  (globalThis as { ResizeObserver?: unknown }).ResizeObserver ??= RO;
  (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver ??= RO;
});

let host: HTMLDivElement | null = null;
let root: Root | null = null;

afterEach(() => {
  if (root) act(() => root!.unmount());
  host?.remove();
  localStorage.clear();
  vi.doUnmock('./components/Step4_InvestmentPath');
  vi.resetModules();
});

async function mountFresh() {
  vi.resetModules();
  const { NavigationTabs } = await import('./components/NavigationTabs');
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  await act(async () => root!.render(<NavigationTabs />));
  return host;
}

const settle = () =>
  act(async () => {
    await new Promise((r) => setTimeout(r, 20));
  });

describe('error boundary around each view', () => {
  it('a failed lazy-chunk download shows the recover screen and keeps navigation', async () => {
    vi.doMock('./components/Step4_InvestmentPath', () => {
      throw new Error('Failed to fetch dynamically imported module');
    });
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const el = await mountFresh();
    await act(async () => (el.querySelector('#tab-d-step4') as HTMLElement).click());
    await settle();
    spy.mockRestore();
    expect(el.textContent).toMatch(/This page could not load/);
    expect([...el.querySelectorAll('button')].some((b) => b.textContent === 'Try again')).toBe(
      true
    );
    // Navigation still works.
    await act(async () => (el.querySelector('#tab-d-step1') as HTMLElement).click());
    expect(el.textContent).not.toMatch(/This page could not load/);
  });
});

describe('load repair notice', () => {
  it('names that some saved values were reset, once', async () => {
    localStorage.setItem('finplan:rent', '2,000'); // not JSON
    const el = await mountFresh();
    await settle();
    const status = [...el.querySelectorAll('[role="status"]')].map((s) => s.textContent).join(' ');
    expect(status).toMatch(/Some saved values could not be read/);
    const dismiss = [...el.querySelectorAll('button')].find((b) => b.textContent === 'Dismiss')!;
    await act(async () => dismiss.click());
    expect(el.textContent).not.toMatch(/Some saved values could not be read/);
  });

  it('a clean load shows no notice', async () => {
    const el = await mountFresh();
    await settle();
    expect(el.textContent).not.toMatch(/Some saved values could not be read/);
  });
});
