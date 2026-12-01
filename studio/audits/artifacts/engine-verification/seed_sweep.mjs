// seed_sweep.mjs — A PORT of the app's Monte Carlo (financialPlan.ts lines 239-369), made for ONE
// purpose: re-running the app's own algorithm with a different seed. It is not the independent
// implementation (that is mc_lib.py). Fidelity is proven first: at the app's seed 0x9e3779b9 the
// port must reproduce the real engine's output bit-for-bit for all 15 test plans.
//
// Run: node studio/audits/artifacts/engine-verification/seed_sweep.mjs > .../seed_sweep_report.txt
import { readFileSync } from 'node:fs';
const HERE = new URL('.', import.meta.url).pathname;
const APP_SEED = 0x9e3779b9;

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function makeNormal(rand) {
  return () => {
    let u1 = rand();
    const u2 = rand();
    if (u1 < 1e-12) u1 = 1e-12;
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  };
}
function lnp(mu, sigma) {
  const M = 1 + mu;
  const s2 = Math.log(1 + (sigma * sigma) / (M * M));
  return { nu: Math.log(M) - s2 / 2, s: Math.sqrt(s2) };
}
function derive(i, currentYear) {
  const n = Math.max(0, i.retYear - currentYear);
  const mult = Math.pow(1 + i.inflation / 100, n);
  const spend = (i.retHousing + i.retTransport + i.retGroceries + i.retHealth + i.retChild + i.retIns +
    i.retDebt + i.retEnt + i.retDining + i.retPersonal + i.retMisc) * 12;
  const need = spend * mult;
  const r = i.annualReturn / 100;
  const stop = i.contribStopYear > 0 ? i.contribStopYear : i.retYear;
  return {
    r, P: i.currentPortfolio, C: i.monthlyContrib, g: i.contribIncrease / 100, n,
    yc: Math.max(0, Math.min(n, stop - currentYear)), rho: Math.max(0.04, r * 0.85), dur: i.retDuration,
    A: Math.max(0, need - i.socialSecurity * mult), F: (i.pension + i.otherIncome) * mult,
    infl: i.inflation / 100, currentYear,
  };
}
function run(p, seed, trials = 1000) {
  const normal = makeNormal(mulberry32(seed));
  const a = lnp(p.r, 0.16), b = lnp(p.rho, 0.1);
  const acc = Array.from({ length: p.n + 1 }, () => []);
  const ret = Array.from({ length: p.dur + 1 }, () => []);
  let ok = 0;
  for (let t = 0; t < trials; t++) {
    let bal = p.P; acc[0].push(bal);
    for (let y = 1; y <= p.n; y++) {
      bal *= Math.exp(a.nu + a.s * normal());
      if (y <= p.yc) bal += p.C * 12 * Math.pow(1 + p.g, y - 1);
      acc[y].push(bal);
    }
    let rb = bal, alive = true;
    for (let y = 1; y <= p.dur; y++) {
      const w = Math.max(0, p.A * Math.pow(1 + p.infl, y - 1) - p.F);
      rb = rb * Math.exp(b.nu + b.s * normal()) - w;
      if (rb <= 0) { rb = 0; alive = false; }
      ret[y].push(rb);
    }
    if (alive) ok++;
  }
  const pct = (s, q) => s[Math.min(s.length - 1, Math.floor(q * s.length))];
  const sorted = (x) => x.slice().sort((u, v) => u - v);
  const fin = sorted(acc[p.n]);
  let dep = null;
  for (let y = 1; y <= p.dur; y++) if (pct(sorted(ret[y]), 0.1) <= 0) { dep = p.currentYear + p.n + y; break; }
  return { success: ok / trials, p10: pct(fin, 0.1), p50: pct(fin, 0.5), p90: pct(fin, 0.9), p75: pct(fin, 0.75),
    dep, medianConventional: (fin[499] + fin[500]) / 2 };
}

const recs = readFileSync(HERE + 'engine_plans_mc.jsonl', 'utf8').trim().split('\n').map((l) => JSON.parse(l));
console.log('== port fidelity at the app seed (must be exact) ==');
let exact = 0;
for (const rec of recs) {
  const p = derive(rec.inputs, rec.engineYear), o = run(p, APP_SEED), r = rec.results;
  const cone = r.mcCone[r.mcCone.length - 1];
  const same = o.success === r.successProbability && o.p50 === r.medianPortfolio && o.p10 === cone.p10 &&
    o.p90 === cone.p90 && o.p75 === r.p75AtRetirement && o.dep === r.p10DepletionYear;
  if (same) exact++;
  console.log(`${rec.id}: ${same ? 'EXACT' : 'MISMATCH'}  (median index rule vs conventional median: ${(o.p50 / o.medianConventional - 1) * 100 > 0 ? '+' : ''}${((o.p50 / o.medianConventional - 1) * 100).toFixed(3)}%)`);
}
console.log(`exact matches: ${exact}/${recs.length}`);

console.log('\n== 200 seeds, N=1,000 each: distribution of the headlines ==');
const zone = (s) => { const pc = Math.round(s * 100); return pc >= 90 ? 'above' : pc >= 75 ? 'healthy' : pc >= 60 ? 'below' : 'fragile'; };
for (const id of ['01-reference-accumulation', '08-boundary-75', '09-boundary-90', '10-boundary-60']) {
  const rec = recs.find((x) => x.id === id); const p = derive(rec.inputs, rec.engineYear);
  const S = [], deps = {}, zones = {}, odds = {}, med = [];
  for (let k = 0; k < 200; k++) {
    const o = run(p, (APP_SEED + 1 + k * 2654435761) >>> 0);
    S.push(o.success); med.push(o.p50);
    deps[o.dep] = (deps[o.dep] || 0) + 1;
    zones[zone(o.success)] = (zones[zone(o.success)] || 0) + 1;
    const od = Math.max(0, Math.min(10, Math.round(Math.round(o.success * 100) / 10)));
    odds[od] = (odds[od] || 0) + 1;
  }
  S.sort((u, v) => u - v);
  const mean = S.reduce((u, v) => u + v) / 200, sd = Math.sqrt(S.reduce((u, v) => u + (v - mean) ** 2, 0) / 199);
  const mm = med.reduce((u, v) => u + v) / 200, msd = Math.sqrt(med.reduce((u, v) => u + (v - mm) ** 2, 0) / 199);
  console.log(`${id}: app seed success ${rec.results.successProbability}; over 200 seeds mean ${mean.toFixed(4)} sd ${(sd * 100).toFixed(2)}pp ` +
    `min ${S[0]} p5 ${S[10]} p95 ${S[189]} max ${S[199]}`);
  console.log(`   zone label counts ${JSON.stringify(zones)}; "N of 10" counts ${JSON.stringify(odds)}; p10DepletionYear counts ${JSON.stringify(deps)}` +
    (p.n > 0 ? `; median sd ${(msd / mm * 100).toFixed(2)}%` : ''));
}

console.log('\n== re-sampling jitter: the app seed, one input moved one step at a time ==');
const tb = recs.find((x) => x.id === '08-boundary-75');
let line = [], ups = 0, prev = null;
for (let d = 20; d <= 45; d++) {
  const s = run(derive({ ...tb.inputs, retDuration: d }, tb.engineYear), APP_SEED).success;
  if (prev !== null && s > prev) ups++;
  prev = s; line.push(`${d}:${(s * 100).toFixed(1)}`);
}
console.log(`success% vs retDuration (truth can only fall as duration grows): ${line.join(' ')}`);
console.log(`steps where a LONGER retirement shows a HIGHER success rate: ${ups} of 25`);
const acc = recs.find((x) => x.id === '01-reference-accumulation');
line = []; let downs = 0; prev = null;
for (let y = 2036; y <= 2066; y++) {
  const s = run(derive({ ...acc.inputs, retYear: y }, acc.engineYear), APP_SEED).success;
  if (prev !== null && s < prev) downs++;
  prev = s; line.push(`${y}:${(s * 100).toFixed(1)}`);
}
console.log(`success% vs retYear (reference plan): ${line.join(' ')}`);
console.log(`steps where retiring one year LATER shows a LOWER success rate: ${downs} of 30`);

console.log('\n== the normal stream at the app seed (first 200,000 Box-Muller draws) ==');
const nrm = makeNormal(mulberry32(APP_SEED)); const z = Array.from({ length: 200000 }, nrm);
const m1 = z.reduce((u, v) => u + v) / z.length, v2 = z.reduce((u, v) => u + (v - m1) ** 2, 0) / z.length;
const sk = z.reduce((u, v) => u + (v - m1) ** 3, 0) / z.length / v2 ** 1.5, ku = z.reduce((u, v) => u + (v - m1) ** 4, 0) / z.length / v2 ** 2;
let ac = 0; for (let k = 1; k < z.length; k++) ac += (z[k] - m1) * (z[k - 1] - m1); ac /= (z.length - 1) * v2;
console.log(`mean ${m1.toFixed(5)} variance ${v2.toFixed(5)} skew ${sk.toFixed(4)} kurtosis ${ku.toFixed(4)} lag-1 autocorrelation ${ac.toFixed(5)} ` +
  `P(z<-1.2816) ${(z.filter((x) => x < -1.2816).length / z.length).toFixed(4)} (expect 0.1000) max|z| ${z.reduce((u, v) => Math.max(u, Math.abs(v)), 0).toFixed(2)}`);
