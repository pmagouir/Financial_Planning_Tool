// Smoke: confirm the real store imports under Node 26 and time one recompute.
const { inputs, results } = await import('file://~/Desktop/Financial_Planning_Tool/src/stores/financialPlan.ts');
const unsub = results.listen(() => {});
const t0 = performance.now();
const r = results.get();
const t1 = performance.now();
console.log('keys in inputs:', Object.keys(inputs.get()).length);
console.log('result keys:', Object.keys(r).join(','));
console.log('first get ms:', (t1 - t0).toFixed(2));
inputs.setKey('rent', 2000);
const t2 = performance.now();
const r2 = results.get();
console.log('after rent=2000: retHousing', inputs.get().retHousing, 'annualRetSpend', r2.annualRetSpend, 'required', r2.requiredPortfolio, 'ms', (performance.now() - t2).toFixed(2));
unsub();
