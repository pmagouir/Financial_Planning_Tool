// E. Rendering edge states: render the REAL screens against the REAL store and scan visible text.
import { it, expect } from 'vitest';
import { act } from 'react';
import { inputs, results } from '../../../../../../src/stores/financialPlan';
import { Step1_CurrentReality } from '../../../../../../src/components/Step1_CurrentReality';
import { Step2_RetirementDesign } from '../../../../../../src/components/Step2_RetirementDesign';
import { Step3_YourNumber } from '../../../../../../src/components/calculator/Step3_YourNumber';
import { Step4_InvestmentPath } from '../../../../../../src/components/Step4_InvestmentPath';
import { Step5_Summary } from '../../../../../../src/components/Step5_Summary';
import { mount, say, textOf, suspicious } from './helpers';
const CY = new Date().getFullYear();
const BASE = { ...inputs.get() };
const plan = (o: Record<string, unknown>) => ({ ...BASE, hasModifiedRetirement: true, hasModifiedContrib: true, takeHomePay: 7000, rent: 2000, groceries: 600, retHousing: 2000, retGroceries: 600, retHealth: 500, retEnt: 400, currentPortfolio: 100000, monthlyContrib: 1000, retYear: CY + 25, retDuration: 30, ...o });
const STATES: [string, Record<string, unknown>][] = [
  ['blank plan (shipped defaults)', { ...BASE }],
  ['typical shortfall', plan({})],
  ['small shortfall (the reported bug shape)', plan({ currentPortfolio: 150000, monthlyContrib: 1900 })],
  ['near-funded: surplus under $1,000', plan({ currentPortfolio: 0, monthlyContrib: 0, retHousing: 0, retGroceries: 0, retHealth: 0, retEnt: 0, retMisc: 1550, socialSecurity: 18000, pension: 0 })],
  ['first-timer: $300 saved, nothing monthly', plan({ currentPortfolio: 300, monthlyContrib: 0 })],
  ['small other income ($10/yr)', plan({ otherIncome: 10 })],
  ['income fully covers spending, zero savings', plan({ socialSecurity: 60000, currentPortfolio: 0, monthlyContrib: 0 })],
  ['retire this year', plan({ retYear: CY })],
  ['contributions stop this year', plan({ contribStopYear: CY })],
  ['zero portfolio and zero contributions', plan({ currentPortfolio: 0, monthlyContrib: 0 })],
  ['decimals typed (1234.56 everywhere)', plan({ rent: 1234.56, retHousing: 1234.56, currentPortfolio: 999.999, monthlyContrib: 0.4, takeHomePay: 5000.5 })],
  ['very large (1e9 portfolio, 1e7/mo spend)', plan({ currentPortfolio: 1e9, retHousing: 1e7, rent: 1e7, takeHomePay: 1e8 })],
  ['absurd (1e15)', plan({ currentPortfolio: 1e15, retHousing: 1e15, rent: 1e15, takeHomePay: 1e15, monthlyContrib: 1e15 })],
  ['95% success', plan({ currentPortfolio: 2400000 })],
];
it('scan every screen in every edge state', () => {
  results.listen(() => {});
  say('\n## Rendered-text scan (real components; pattern = raw float after $, NaN/Infinity/undefined, $0K, $1000K+, -$0, $-n, exponent)');
  for (const [name, st] of STATES) {
    act(() => { inputs.set({ ...st } as never); });
    const r = results.get();
    say(`\n### ${name}  [required ${Math.round(r.requiredPortfolio)}, median ${Math.round(r.medianPortfolio)}, success ${r.successProbability}, shortfall/mo ${r.monthlyShortfall}]`);
    for (const [label, node] of [['Step1', <Step1_CurrentReality />], ['Step2', <Step2_RetirementDesign />], ['Step3', <Step3_YourNumber />], ['Step4', <Step4_InvestmentPath />], ['Step5', <Step5_Summary />]] as const) {
      let text = ''; let err = '';
      try { const m = mount(node); text = textOf(m.el); if (m.errors.length) err = m.errors[0]; act(() => { m.root.unmount(); }); m.el.remove(); } catch (e) { err = String(e); }
      if (err) { say(`  ${label}: RENDER ERROR ${err.slice(0, 160)}`); continue; }
      const hits = suspicious(text);
      if (hits.length) for (const h of hits.slice(0, 12)) say(`  ${label}: …${h}…`);
      if (label === 'Step5') {
        for (const re of [/add [^ ]+\/mo to close it/, /[\d.]+% of target reached/, /You.re on track in \d+ of 10 futures/, /\d+% of 1,000 market simulations/, /no investment portfolio required/, /through \d+/]) { const m = text.match(re); if (m) say(`  Step5 text: "${m[0]}"`); }
      }
      if (label === 'Step4') { for (const re of [/Additional monthly investment needed: ?\$[\d,.]+/, /Action Required|On Track|No target set yet/]) { const m = text.match(re); say(`  Step4 text: ${m ? '"' + m[0] + '"' : '(no verdict panel rendered)'}`); } }
    }
  }
  expect(true).toBe(true);
});
