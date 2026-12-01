// B. Cross-tab: another tab (or DevTools "Clear site data") clears localStorage while this tab is open.
import { it, expect } from 'vitest';
import { say } from './helpers';
it('storage event with key=null', async () => {
  localStorage.clear();
  const { inputs, results } = await import('../../../../../../src/stores/financialPlan');
  results.listen(() => {});
  inputs.setKey('rent', 2000);
  say('\n## storage event {key:null} (localStorage.clear() in another tab)');
  let err = '';
  const onErr = (e: ErrorEvent) => { err = String(e.error ?? e.message); e.preventDefault(); };
  window.addEventListener('error', onErr);
  try { window.dispatchEvent(new StorageEvent('storage', { key: null })); } catch (e) { err = String(e); }
  window.removeEventListener('error', onErr);
  say(`store after the event: ${Object.keys(inputs.get()).length} keys (was 63); retYear=${inputs.get().retYear}; error surfaced: ${err.slice(0, 110) || '(none)'}`);
  let fired = 0; inputs.listen(() => { fired++; });
  inputs.setKey('rent', 2500);
  say(`next write: inputs listeners fired ${fired} time(s) (0 = listener queue wedged until reload)`);
  say('\n## storage event for one key from another tab');
  expect(true).toBe(true);
});
