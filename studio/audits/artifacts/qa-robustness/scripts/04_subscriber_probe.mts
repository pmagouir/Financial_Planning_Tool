// C. Smart-default subscriber probe. Mirrors how the app runs: `results` MOUNTED.
// Storage engine = a counting Proxy installed as globalThis.localStorage before the store loads.
let writes = 0, throwOnWrite = false;
const backing: Record<string, string> = {};
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: new Proxy(backing, {
  set(t, k, v) { if (throwOnWrite) throw new DOMException('quota', 'QuotaExceededError'); writes++; t[k as string] = String(v); return true; },
}) });
let recomputes = 0;
const gfy = Date.prototype.getFullYear;
Date.prototype.getFullYear = function () { recomputes++; return gfy.call(this); }; // engine calls it once per recompute (financialPlan.ts:373)
const { inputs, results } = await import('file://~/Desktop/Financial_Planning_Tool/src/stores/financialPlan.ts');
let resultNotifies = 0;
results.listen(() => { resultNotifies++; });
const log = console.log;
const measure = (label: string, fn: () => void) => {
  const w0 = writes, r0 = recomputes, n0 = resultNotifies, t0 = performance.now();
  fn();
  log(`${label}: engine recomputes=${recomputes - r0}, results notifications=${resultNotifies - n0}, localStorage writes=${writes - w0}, ${(performance.now() - t0).toFixed(1)} ms`);
};

log('## 1. Cost of one Step 1 keystroke (results mounted)');
measure('setKey(rent, 2) [seeds retHousing]', () => inputs.setKey('rent', 2));
measure('setKey(rent, 20)', () => inputs.setKey('rent', 20));
measure('setKey(rent, 2000)', () => inputs.setKey('rent', 2000));
measure('setKey(k401, 500) [seeds monthlyContrib]', () => inputs.setKey('k401', 500));
measure('setKey(banking, 5) [no retirement mapping]', () => inputs.setKey('banking', 5));
measure('setKey(takeHomePay, 6000)', () => inputs.setKey('takeHomePay', 6000));
measure('setKey(rent, 2000) again (no change)', () => inputs.setKey('rent', 2000));

log('\n## 2. Step 2 handler order (Step2_RetirementDesign.tsx:90-91 writes the VALUE, then the FLAG)');
log(`before: retHousing=${inputs.get().retHousing} hasModifiedRetirement=${inputs.get().hasModifiedRetirement}`);
inputs.setKey('retHousing', 3000); inputs.setKey('hasModifiedRetirement', true); // exact order used by the component
log(`after first slider change to 3000: store retHousing=${inputs.get().retHousing}, persisted=${backing['finplan:retHousing']}, flag=${inputs.get().hasModifiedRetirement}`);
inputs.setKey('retHousing', 3050); inputs.setKey('hasModifiedRetirement', true);
log(`after second slider change to 3050: store retHousing=${inputs.get().retHousing}`);

log('\n## 3. One retirement slider freezes all eleven seeds AND the contribution seed');
log(`monthlyContrib=${inputs.get().monthlyContrib} (seeded from k401=500), hasModifiedContrib=${inputs.get().hasModifiedContrib}`);
inputs.setKey('k401', 1500);
log(`Step 1 k401 -> 1500: monthlyContrib=${inputs.get().monthlyContrib}  (currentInvest shown in Step 1 = ${results.get().currentInvest})`);
inputs.setKey('healthIns', 900); inputs.setKey('childcare', 2500); inputs.setKey('rent', 4500);
const s = inputs.get();
log(`Step 1 adds healthIns 900, childcare 2500, rent 2000->4500: retHealth=${s.retHealth}, retChild=${s.retChild}, retHousing=${s.retHousing}; annualRetSpend=${results.get().annualRetSpend} (fixed costs today ${results.get().currentFixed}/mo)`);

log('\n## 4. Contribution-stop slider stores an absolute year');
inputs.setKey('contribStopYear', s.retYear);
log(`slider at max ("Never stop (retirement)") stores contribStopYear=${inputs.get().contribStopYear}; yearsContributing=${results.get().yearsContributing} of ${results.get().yearsToRet}`);
inputs.setKey('retYear', s.retYear + 6);
log(`retYear moved 6 years later in Step 3: yearsContributing=${results.get().yearsContributing} of ${results.get().yearsToRet}`);
inputs.setKey('contribStopYear', 0); inputs.setKey('retYear', s.retYear);

log('\n## 5. Storage write that throws (quota / blocked storage)');
throwOnWrite = true;
try { inputs.setKey('rent', 9999); log('no throw'); } catch (e) { log(`inputs.setKey threw ${String(e)}; store rent is still ${inputs.get().rent}`); }
throwOnWrite = false;

log('\n## 6. Engine exception while mounted wedges every store listener');
let inputNotifies = 0; inputs.listen(() => { inputNotifies++; });
try { inputs.setKey('retYear', 2049.5); log('no throw'); } catch (e) { log(`setKey(retYear, 2049.5) threw: ${String(e).slice(0, 90)}`); }
const n0 = inputNotifies, r0 = resultNotifies;
inputs.setKey('retYear', 2049); inputs.setKey('rent', 1234); inputs.setKey('rent', 2345);
log(`then three valid writes: inputs listener calls=${inputNotifies - n0}, results notifications=${resultNotifies - r0}; inputs.get().rent=${inputs.get().rent}, retHousing=${inputs.get().retHousing}`);
