// A (hand-built extremes) — single-field sweeps on a reference plan plus named whole-plan extremes.
// Usage: node --no-warnings 02_extremes.mts
import { writeFileSync } from 'node:fs';
import { CY, DEFAULTS, NUMERIC_KEYS, RET, STEP1_FIXED, INVEST, GUILT, MONEY_OTHER, evaluate, checkInvariants, fmt } from './lib_harness.mts';

const OUT = '~/Desktop/Financial_Planning_Tool/studio/audits/artifacts/qa-robustness/out';
const REF: Record<string, any> = {
  ...DEFAULTS, hasModifiedRetirement: true, hasModifiedContrib: true,
  takeHomePay: 7000, rent: 2000, groceries: 600, k401: 800,
  retHousing: 2000, retGroceries: 600, retHealth: 500, retEnt: 400,
  currentPortfolio: 100000, monthlyContrib: 1000, retYear: CY + 25, retDuration: 30,
};
const nonNeg = (p: Record<string, any>) => NUMERIC_KEYS.every((k) => typeof p[k] === 'number' && p[k] >= 0);
const lines: string[] = [];
const log = (s: string) => { lines.push(s); console.log(s); };

function row(name: string, vals: Record<string, any>) {
  const e = evaluate(vals);
  if (e.threw) { log(`${name} | THROWS | ${e.threw.slice(0, 160)}`); return; }
  const v = checkInvariants(e.post, e.res, nonNeg(e.post));
  const r = e.res;
  log(`${name} | ${v.length ? v.map((x) => x.id + ' {' + x.detail.slice(0, 90) + '}').join(' ; ') : 'ok'} | req ${fmt(r.requiredPortfolio)} median ${fmt(r.medianPortfolio)} success ${r.successProbability} shortfall ${fmt(r.monthlyShortfall)} yrs ${r.yearsToRet} wr ${r.withdrawalRate} lens ${r.mcCone.length}/${r.mcNetWorthCone.length} ${e.ms.toFixed(1)}ms`);
}

log('## Named extremes');
const zeros: Record<string, any> = { ...DEFAULTS }; for (const k of NUMERIC_KEYS) zeros[k] = 0;
row('all numeric fields 0 (incl. retYear 0)', zeros);
row('all money 0, default assumptions (blank plan with takeHome 0, SS 0)', { ...DEFAULTS, takeHomePay: 0, socialSecurity: 0 });
row('shipped DEFAULTS (blank plan)', { ...DEFAULTS });
const negs: Record<string, any> = { ...REF }; for (const k of [...MONEY_OTHER, ...STEP1_FIXED, ...INVEST, ...GUILT, ...RET]) negs[k] = -1000;
row('every money field -1000', negs);
for (const big of [1e9, 1e15]) { const b: Record<string, any> = { ...REF }; for (const k of [...MONEY_OTHER, ...STEP1_FIXED, ...INVEST, ...GUILT, ...RET]) b[k] = big; row(`every money field ${big}`, b); }
const fr: Record<string, any> = { ...REF }; for (const k of [...MONEY_OTHER, ...STEP1_FIXED, ...INVEST, ...GUILT, ...RET]) fr[k] = 0.37;
row('every money field 0.37', fr);
row('income fully covers spending (SS 60000)', { ...REF, socialSecurity: 60000 });
row('income covers spending, zero savings', { ...REF, socialSecurity: 60000, currentPortfolio: 0, monthlyContrib: 0 });
row('zero contributions, zero portfolio', { ...REF, currentPortfolio: 0, monthlyContrib: 0 });
row('retire this year', { ...REF, retYear: CY });
row('retire this year, zero portfolio', { ...REF, retYear: CY, currentPortfolio: 0 });
row('contribStopYear = this year (slider min)', { ...REF, contribStopYear: CY });

log('\n## Single-field sweep on the reference plan (only rows with a violation or a throw are printed)');
const sweep: Record<string, any[]> = {
  retYear: [CY, CY - 1, CY - 30, CY + 200, CY + 0.5, 0, -5, NaN, Infinity, 1e7],
  retDuration: [0, 1, 100, -1, 2.5, NaN, 1e4],
  inflation: [0, -1, -50, -100, -200, 50, NaN],
  annualReturn: [0, -5, -100, -150, 100, 1000, NaN],
  withdrawalRate: [0.01, 100, -1, 1e-9, NaN, Infinity],
  contribStopYear: [CY - 5, CY, CY + 500, 1, -1, 0.5, NaN],
  contribIncrease: [-5, -100, -150, 100, 1000, NaN],
};
for (const k of [...MONEY_OTHER, 'rent', 'k401', 'dining', 'retHousing']) sweep[k] = [0, -1, -1e9, 0.01, 1e9, 1e15, 1e300, NaN, Infinity];
let printed = 0, total = 0;
for (const [k, vals] of Object.entries(sweep)) for (const val of vals) {
  total++;
  if (k === 'retYear' && (val === Infinity || val === 1e7)) { log(`${k}=${val} | NOT RUN (unbounded loop: projectAccumulation iterates 12 x yearsToRet; see 02b_hang.mts)`); continue; }
  if (k === 'retDuration' && val === 1e4) { continue; }
  const e = evaluate({ ...REF, [k]: val });
  if (e.threw) { printed++; log(`${k}=${val} | THROWS | ${e.threw.slice(0, 200)}`); continue; }
  const v = checkInvariants(e.post, e.res, nonNeg(e.post));
  if (v.length) { printed++; log(`${k}=${val} | ${v.map((x) => x.id + ' {' + x.detail.slice(0, 110) + '}').join(' ; ')}`); }
}
log(`(${printed} of ${total} single-field cases violated an invariant or threw)`);

log('\n## Recompute time vs horizon (reference plan)');
for (const [y, d] of [[25, 30], [50, 50], [100, 50], [200, 100], [200, 1000], [1000, 100], [5000, 100]] as const) {
  const e = evaluate({ ...REF, retYear: CY + y, retDuration: d });
  log(`yearsToRet ${y}, retDuration ${d}: ${e.threw ? 'THROWS ' + e.threw.slice(0, 80) : e.ms.toFixed(1) + ' ms'}`);
}
writeFileSync(`${OUT}/02_extremes.txt`, lines.join('\n') + '\n');
