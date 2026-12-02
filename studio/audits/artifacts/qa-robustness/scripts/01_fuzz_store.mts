// A. Store fuzzing — randomized input sets in two domains plus invariant checks.
//   Domain U  = values the shipped widgets can emit (MoneyInput: non-negative, decimals allowed,
//               any magnitude; sliders: their min/max/step).
//   Domain X  = values the STORE accepts but the widgets cannot emit (negatives, out-of-range
//               rates, past/far years, zero/one/100-year durations). Reachable through a restored
//               localStorage value, a cross-tab storage event, or a future code path.
// Usage: node --no-warnings 01_fuzz_store.mts [nU=6000] [nX=6000]
import { writeFileSync } from 'node:fs';
import {
  inputs, results, CY, DEFAULTS, STEP1_FIXED, INVEST, GUILT, RET, MONEY_OTHER, NUMERIC_KEYS,
  rng, evaluate, checkInvariants, diffFromDefaults, shrink, fmt, type Violation,
} from './lib_harness.mts';

const OUT = '~/Desktop/Financial_Planning_Tool/studio/audits/artifacts/qa-robustness/out';
const nU = Number(process.argv[2] ?? 6000);
const nX = Number(process.argv[3] ?? 6000);

type Vals = Record<string, number | boolean>;

function moneyU(r: () => number, scale = 1): number {
  const u = r();
  if (u < 0.35) return 0;
  if (u < 0.6) return Math.floor(r() * 500 * scale);
  if (u < 0.85) return Math.floor(r() * 5000 * scale);
  if (u < 0.93) return Math.round(r() * 20000 * scale * 100) / 100; // decimals: MoneyInput lets "1234.56" through
  if (u < 0.97) return Math.floor(r() * 1e6 * scale);
  if (u < 0.99) return Math.floor(1e6 + r() * 1e9);
  return Math.floor(1e12 + r() * 1e15);
}
const ri = (r: () => number, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));

function genU(seed: number): Vals {
  const r = rng(seed);
  const v: Vals = { ...DEFAULTS };
  v.takeHomePay = moneyU(r, 3);
  for (const k of [...STEP1_FIXED, ...INVEST, ...GUILT]) v[k] = moneyU(r);
  v.hasModifiedRetirement = r() < 0.5;
  v.hasModifiedContrib = r() < 0.5;
  for (const k of RET) v[k] = r() < 0.3 ? 0 : ri(r, 0, 400) * 50; // slider grid, 0..20,000
  v.retYear = CY + ri(r, 0, 50);
  v.retDuration = ri(r, 10, 50);
  v.inflation = ri(r, 0, 80) / 10;
  v.withdrawalRate = r() < 0.6 ? 0 : ri(r, 25, 60) / 10;
  v.contribIncrease = ri(r, 0, 100) / 10;
  v.annualReturn = ri(r, 30, 120) / 10;
  v.contribStopYear = r() < 0.6 ? 0 : CY + ri(r, 0, 50);
  v.socialSecurity = moneyU(r, 10);
  v.pension = moneyU(r, 10);
  v.otherIncome = moneyU(r, 5);
  v.currentPortfolio = moneyU(r, 300);
  v.monthlyContrib = r() < 0.5 ? ri(r, 0, 100) * 100 : moneyU(r, 2); // ResultMoment slider grid or typed
  return v;
}

const NASTY_MONEY = [0, -1, -1000, -1e9, 0.01, 0.5, 1234.567, 1e9, 1e15, 1e-9];
function genX(seed: number): Vals {
  const r = rng(seed ^ 0x5bd1e995);
  const v = genU(seed);
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  for (const k of [...MONEY_OTHER, ...STEP1_FIXED, ...INVEST, ...GUILT, ...RET]) {
    if (r() < 0.12) v[k] = pick(NASTY_MONEY);
  }
  if (r() < 0.5) v.retYear = pick([CY, CY - 1, CY - 30, CY + 1, CY + 100, CY + 200, 0, 1999]);
  if (r() < 0.5) v.retDuration = pick([0, 1, 2, 5, 9, 60, 100, -1, -10]);
  if (r() < 0.4) v.inflation = pick([0, -1, -5, -50, 15, 50, 0.001]);
  if (r() < 0.4) v.annualReturn = pick([0, -1, -5, -50, -99, 0.001, 25, 100]);
  if (r() < 0.4) v.withdrawalRate = pick([0.01, 0.5, 1, 20, 100, -1, 1e-6]);
  if (r() < 0.4) v.contribIncrease = pick([-1, -5, -50, -99, 25, 100]);
  if (r() < 0.4) v.contribStopYear = pick([CY - 10, CY - 1, CY, CY + 500, 1, -1, 0]);
  return v;
}

function nonNeg(post: Record<string, any>): boolean {
  return NUMERIC_KEYS.every((k) => typeof post[k] === 'number' && post[k] >= 0);
}

interface Rec { domain: string; idx: number; id: string; detail: string; post: Record<string, any> }
const records: Rec[] = [];
const counts: Record<string, Record<string, number>> = { U: {}, X: {} };
const timings: Record<string, { ms: number; yearsToRet: number; retDuration: number; idx: number }[]> = { U: [], X: [] };
let evals = 0;

function bump(domain: string, id: string) {
  counts[domain][id] = (counts[domain][id] ?? 0) + 1;
}

function runCase(domain: 'U' | 'X', idx: number) {
  const raw = domain === 'U' ? genU(idx) : genX(idx);
  const e = evaluate(raw);
  evals++;
  if (e.threw) {
    bump(domain, 'I0_engine_throws');
    records.push({ domain, idx, id: 'I0_engine_throws', detail: e.threw, post: diffFromDefaults(e.post) });
    return;
  }
  timings[domain].push({ ms: e.ms, yearsToRet: e.res.yearsToRet, retDuration: Number(e.post.retDuration), idx });
  const vs: Violation[] = checkInvariants(e.post, e.res, nonNeg(e.post));

  // I13 determinism (every 25th case): re-evaluate identical inputs.
  if (idx % 25 === 0) {
    const e2 = evaluate({ ...e.post, hasModifiedRetirement: true, hasModifiedContrib: true });
    evals++;
    if (!e2.threw && !(Object.is(e2.res.successProbability, e.res.successProbability) && Object.is(e2.res.medianPortfolio, e.res.medianPortfolio)))
      vs.push({ id: 'I13_not_deterministic', detail: `${e.res.successProbability}/${e.res.medianPortfolio} vs ${e2.res.successProbability}/${e2.res.medianPortfolio}` });
  }

  // I8 monotonic sanity on the inert (flags-true) fixed point.
  const base = { ...e.post, hasModifiedRetirement: true, hasModifiedContrib: true } as Record<string, any>;
  const r = rng(idx ^ 0x1234567);
  const dC = 1 + Math.floor(r() * 2000);
  const dP = 1 + Math.floor(r() * 200000);
  const a = evaluate({ ...base, monthlyContrib: base.monthlyContrib + dC });
  const b = evaluate({ ...base, currentPortfolio: base.currentPortfolio + dP });
  const c = evaluate({ ...base, retYear: base.retYear + 1 + Math.floor(r() * 10) });
  evals += 3;
  const tol = (x: number) => 1e-9 * Math.max(1, Math.abs(x));
  if (!a.threw) {
    if (a.res.projectedPortfolio < e.res.projectedPortfolio - tol(e.res.projectedPortfolio)) vs.push({ id: 'I8_more_contrib_lowers_projected', detail: `+${dC}/mo: ${fmt(e.res.projectedPortfolio)} -> ${fmt(a.res.projectedPortfolio)}` });
    if (a.res.medianPortfolio < e.res.medianPortfolio - tol(e.res.medianPortfolio)) vs.push({ id: 'I8_more_contrib_lowers_median', detail: `+${dC}/mo: ${fmt(e.res.medianPortfolio)} -> ${fmt(a.res.medianPortfolio)}` });
    if (a.res.successProbability < e.res.successProbability) vs.push({ id: 'I8_more_contrib_lowers_success', detail: `+${dC}/mo: ${e.res.successProbability} -> ${a.res.successProbability}` });
  } else vs.push({ id: 'I0_engine_throws_variant', detail: a.threw });
  if (!b.threw) {
    if (b.res.projectedPortfolio < e.res.projectedPortfolio - tol(e.res.projectedPortfolio)) vs.push({ id: 'I8_more_portfolio_lowers_projected', detail: `+${dP}: ${fmt(e.res.projectedPortfolio)} -> ${fmt(b.res.projectedPortfolio)}` });
    if (b.res.medianPortfolio < e.res.medianPortfolio - tol(e.res.medianPortfolio)) vs.push({ id: 'I8_more_portfolio_lowers_median', detail: `+${dP}: ${fmt(e.res.medianPortfolio)} -> ${fmt(b.res.medianPortfolio)}` });
    if (b.res.successProbability < e.res.successProbability) vs.push({ id: 'I8_more_portfolio_lowers_success', detail: `+${dP}: ${e.res.successProbability} -> ${b.res.successProbability}` });
  } else vs.push({ id: 'I0_engine_throws_variant', detail: b.threw });
  if (!c.threw) {
    if (c.res.yearsToRet < e.res.yearsToRet) vs.push({ id: 'I8_later_retYear_lowers_yearsToRet', detail: `${e.res.yearsToRet} -> ${c.res.yearsToRet}` });
  } else vs.push({ id: 'I0_engine_throws_variant', detail: c.threw });

  for (const viol of vs) {
    bump(domain, viol.id);
    records.push({ domain, idx, id: viol.id, detail: viol.detail, post: e.post });
  }
}

const t0 = performance.now();
for (let i = 0; i < nU; i++) runCase('U', i);
const tU = performance.now() - t0;
for (let i = 0; i < nX; i++) runCase('X', i);
const tAll = performance.now() - t0;

// ── Shrink the first two examples of each (domain, invariant) to a 1-minimal key set ──
const minimal: { domain: string; id: string; idx: number; detail: string; minimalInput: Record<string, any> }[] = [];
const seen: Record<string, number> = {};
for (const rec of records) {
  const key = rec.domain + '|' + rec.id;
  seen[key] = (seen[key] ?? 0) + 1;
  if (seen[key] > 2) continue;
  if (rec.id.startsWith('I8_') || rec.id === 'I13_not_deterministic' || rec.id === 'I0_engine_throws_variant') {
    minimal.push({ domain: rec.domain, id: rec.id, idx: rec.idx, detail: rec.detail, minimalInput: diffFromDefaults(rec.post) });
    continue;
  }
  const stillBad = (v: Record<string, any>) => {
    const e = evaluate(v);
    if (rec.id === 'I0_engine_throws') return !!e.threw;
    if (e.threw) return false;
    return checkInvariants(e.post, e.res, nonNeg(e.post)).some((x) => x.id === rec.id);
  };
  const full = { ...DEFAULTS, ...rec.post } as Record<string, any>;
  minimal.push({ domain: rec.domain, id: rec.id, idx: rec.idx, detail: rec.detail, minimalInput: shrink(full, stillBad) });
}

function stats(arr: { ms: number }[]) {
  const s = arr.map((x) => x.ms).sort((a, b) => a - b);
  const q = (p: number) => s[Math.min(s.length - 1, Math.floor(p * s.length))];
  return { n: s.length, p50: +q(0.5).toFixed(2), p95: +q(0.95).toFixed(2), p99: +q(0.99).toFixed(2), max: +s[s.length - 1].toFixed(2) };
}
const worst = (arr: typeof timings.U) => arr.slice().sort((a, b) => b.ms - a.ms).slice(0, 3);

const summary = {
  node: process.version,
  currentYear: CY,
  casesU: nU,
  casesX: nX,
  engineEvaluations: evals,
  wallSecondsU: +(tU / 1000).toFixed(1),
  wallSecondsTotal: +(tAll / 1000).toFixed(1),
  violationCounts: counts,
  timingMsPerRecompute: { U: stats(timings.U), X: stats(timings.X) },
  slowestU: worst(timings.U),
  slowestX: worst(timings.X),
  minimalTriggers: minimal,
};
writeFileSync(`${OUT}/01_fuzz_summary.json`, JSON.stringify(summary, null, 2));
writeFileSync(`${OUT}/01_fuzz_violations.jsonl`, records.map((r) => JSON.stringify({ ...r, post: diffFromDefaults(r.post) })).join('\n') + '\n');

console.log(`node ${process.version}; current year ${CY}`);
console.log(`cases: U=${nU} X=${nX}; engine evaluations=${evals}; wall ${(tAll / 1000).toFixed(1)}s`);
console.log('timing ms/recompute U:', JSON.stringify(summary.timingMsPerRecompute.U), ' X:', JSON.stringify(summary.timingMsPerRecompute.X));
console.log('slowest U:', JSON.stringify(summary.slowestU));
console.log('violation counts U:', JSON.stringify(counts.U));
console.log('violation counts X:', JSON.stringify(counts.X));
console.log('--- minimal triggers (first two per invariant) ---');
for (const m of minimal) console.log(`[${m.domain}] ${m.id} (case ${m.idx}): ${m.detail}\n      minimal input vs defaults: ${JSON.stringify(m.minimalInput)}`);
