import { createRoot, type Root } from 'react-dom/client';
import { act } from 'react';
import type { ReactNode } from 'react';
import { appendFileSync } from 'node:fs';
const OUT = '/Users/prestonmagouirk/Desktop/Financial_Planning_Tool/studio/audits/artifacts/qa-robustness/out/05_component_evidence.txt';
export const say = (s: string) => { appendFileSync(OUT, s + '\n'); };
export function mount(node: ReactNode): { el: HTMLElement; root: Root; errors: string[] } {
  const el = document.createElement('div'); document.body.appendChild(el);
  const errors: string[] = [];
  const root = createRoot(el, { onUncaughtError: (e: unknown) => { errors.push(String(e)); } });
  act(() => { root.render(node); });
  return { el, root, errors };
}
export function setInput(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
  act(() => { setter.call(input, value); input.dispatchEvent(new Event('input', { bubbles: true })); });
}
export const textOf = (el: HTMLElement) => (el.textContent ?? '').replace(/\s+/g, ' ');
// Anything a user should never see: raw floats after a $, NaN/Infinity/undefined/null, [object.
export function suspicious(text: string): string[] {
  const hits = new Set<string>();
  for (const re of [/\$-?\d+\.\d{3,}/g, /-?\$?NaN%?/g, /-?\$?Infinity\w*/g, /undefined/g, /\[object/g, /\$\d{4,}(?:\.\d+)?[KM]/g, /\$0K/g, /-\$0\b/g, /\$-\d[\d.]*/g, /\d\.\d{5,}/g, /e\+\d+/g]) {
    for (const m of text.matchAll(re)) { const i = m.index ?? 0; hits.add(text.slice(Math.max(0, i - 45), i + m[0].length + 25).trim()); }
  }
  return [...hits];
}
