// F. Navigation: completion dots on a blank plan; what a thrown render error leaves on screen.
import { it, expect } from 'vitest';
import { act } from 'react';
import { mount, say, textOf } from './helpers';
it('blank plan dots, then a corrupted value', async () => {
  localStorage.clear();
  const { inputs } = await import('../../../../../../src/stores/financialPlan');
  const { NavigationTabs } = await import('../../../../../../src/components/NavigationTabs');
  const m = mount(<NavigationTabs />);
  const dots = [...m.el.querySelectorAll('[role="tab"]')].filter((b) => b.querySelector('[aria-label="Complete"]')).map((b) => b.id);
  say('\n## NavigationTabs on a brand-new plan (empty localStorage)');
  say(`tabs showing a "Complete" dot: ${JSON.stringify(dots)}`);
  act(() => { (m.el.querySelector('#tab-d-step3') as HTMLElement).click(); });
  say(`Step 3 panel on the same blank plan says: "${textOf(m.el.querySelector('#tabpanel-main') as HTMLElement).slice(0, 60)}"`);
  say(`history.length before/after tab switches: ${history.length}; location: ${location.href}`);
  // A null number (JSON "null") is what JSON.stringify(NaN/Infinity) round-trips to.
  act(() => { inputs.setKey('rent', 2000); });
  say('\n## One wrong-typed value with no error boundary');
  let thrown = '';
  try { act(() => { inputs.setKey('inflation', null as never); }); } catch (e) { thrown = String(e); }
  say(`set inflation=null while Step 3 is open -> thrown: ${thrown.slice(0, 110) || '(none)'}; uncaught errors reported by React: ${m.errors.length} ${m.errors[0]?.slice(0, 100) ?? ''}`);
  say(`DOM left inside the React root: ${m.el.innerHTML.length} chars -> "${textOf(m.el).slice(0, 80)}"`);
  expect(true).toBe(true);
});
