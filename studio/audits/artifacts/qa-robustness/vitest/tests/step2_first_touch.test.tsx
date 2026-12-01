// C/D. Step 2 (real component): the first single-step slider change, as a keyboard arrow or a tap sends it.
import { it, expect } from 'vitest';
import { inputs, results } from '../../../../../../src/stores/financialPlan';
import { Step2_RetirementDesign } from '../../../../../../src/components/Step2_RetirementDesign';
import { mount, setInput, say, textOf } from './helpers';
it('first slider change in Step 2', () => {
  results.listen(() => {});
  inputs.setKey('rent', 1873); inputs.setKey('subscriptions', 100); inputs.setKey('dev', 200); inputs.setKey('personal', 50);
  const { el } = mount(<Step2_RetirementDesign />);
  const slider = el.querySelector('input[aria-label^="Housing"]') as HTMLInputElement;
  say('\n## Step 2 first slider touch (real Step2_RetirementDesign + real store)');
  say(`seeded: store retHousing=${inputs.get().retHousing}; slider DOM value=${slider.value} (step ${slider.step}, max ${slider.max}); aria-valuetext=${slider.getAttribute('aria-valuetext')}`);
  setInput(slider, '1900');
  const row = slider.closest('div.w-full')!.parentElement!;
  say(`after ONE change event to 1900: store retHousing=${inputs.get().retHousing}; flag=${inputs.get().hasModifiedRetirement}; slider DOM value=${slider.value}; aria-valuetext=${slider.getAttribute('aria-valuetext')}; row text="${textOf(row as HTMLElement).slice(0, 70)}"; engine annualRetSpend=${results.get().annualRetSpend}`);
  setInput(slider, '1950');
  say(`after a SECOND change event to 1950: store retHousing=${inputs.get().retHousing}; slider DOM value=${slider.value}`);
  const misc = el.querySelector('input[aria-label^="Misc"]') as HTMLInputElement;
  const pers = el.querySelector('input[aria-label^="Personal"]') as HTMLInputElement;
  say(`Pattern 1 check, Misc row: "${textOf(misc.closest('div.w-full')!.parentElement as HTMLElement).slice(0, 60)}" (store seed basis tech+homeImp+subscriptions+misc = 100; retMisc=${inputs.get().retMisc})`);
  say(`Personal row: "${textOf(pers.closest('div.w-full')!.parentElement as HTMLElement).slice(0, 60)}"`);
  expect(true).toBe(true);
});
