// Shared harness for the QA robustness scripts. Imports the REAL store (read-only use).
// Run from the repo root:  node --no-warnings studio/audits/artifacts/qa-robustness/scripts/<script>.mts
//
// Evaluation mode: the engine (`results`) is evaluated UNMOUNTED through results.get(), with the
// nanostores unmount delay collapsed to zero for the duration of the call. Reason: when `results`
// is mounted (as it is in the app, through React), an exception thrown by the engine escapes from
// inside nanostores' notify loop and leaves its global listener queue permanently non-empty, after
// which no store listener in the process ever fires again (demonstrated separately in
// 03_subscriber_probe.mts, section "wedge"). Unmounted evaluation calls the very same engine
// callback, so results are identical, and a throw is catchable without poisoning the process.

export const STORE_URL =
  'file://~/Desktop/Financial_Planning_Tool/src/stores/financialPlan.ts';

const mod = await import(STORE_URL);
export const inputs = mod.inputs;
export const results = mod.results;

export const CY = new Date().getFullYear();
export const DEFAULTS: Record<string, number | boolean> = { ...inputs.get() };

export const STEP1_FIXED = [
  'rent', 'propTax', 'utilities', 'internet', 'phone', 'carPayment', 'carIns', 'gas', 'carMaint',
  'metro', 'groceries', 'household', 'healthIns', 'otherIns', 'debtMin', 'childcare', 'banking',
];
export const INVEST = ['k401', 'employerMatch', 'ira', 'hsa', 'taxable', 'emergency', 'edu529', 'lifeIns'];
export const GUILT = [
  'dining', 'ent', 'travel', 'hobbies', 'personal', 'clothes', 'gifts', 'dev', 'tech', 'homeImp',
  'subscriptions', 'misc',
];
export const RET = [
  'retHousing', 'retTransport', 'retGroceries', 'retHealth', 'retChild', 'retIns', 'retDebt',
  'retEnt', 'retDining', 'retPersonal', 'retMisc',
];
export const MONEY_OTHER = ['takeHomePay', 'socialSecurity', 'pension', 'otherIncome', 'currentPortfolio', 'monthlyContrib'];
export const ASSUMPTIONS = ['retYear', 'retDuration', 'inflation', 'contribIncrease', 'annualReturn', 'contribStopYear', 'withdrawalRate'];
export const FLAGS = ['hasModifiedRetirement', 'hasModifiedContrib'];
export const NUMERIC_KEYS = [...MONEY_OTHER, ...STEP1_FIXED, ...INVEST, ...GUILT, ...RET, ...ASSUMPTIONS];

// Deterministic PRNG (independent of the store's own).
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const realSetTimeout = globalThis.setTimeout;

export interface Eval {
  post: Record<string, number | boolean>; // inputs after the smart-default subscriber ran
  res: any | null;
  threw: string | null;
  ms: number;
}

// Apply a full input object, let the subscriber run, then evaluate the engine once.
export function evaluate(values: Record<string, unknown>): Eval {
  let threw: string | null = null;
  try {
    inputs.set({ ...values });
  } catch (e) {
    threw = 'inputs.set threw: ' + String((e as Error)?.stack ?? e).split('\n').slice(0, 3).join(' | ');
  }
  const post = { ...inputs.get() };
  let res: any = null;
  const t0 = performance.now();
  if (!threw) {
    // Collapse the 1000ms unmount delay so the computed never stays attached between cases.
    (globalThis as any).setTimeout = (fn: () => void) => {
      fn();
      return 0;
    };
    try {
      res = results.get();
    } catch (e) {
      threw = String((e as Error)?.stack ?? e).split('\n').slice(0, 3).join(' | ');
    } finally {
      (globalThis as any).setTimeout = realSetTimeout;
    }
  }
  const ms = performance.now() - t0;
  return { post, res, threw, ms };
}

// ── Invariants ──────────────────────────────────────────────────────────────────
export interface Violation {
  id: string;
  detail: string;
}

function nonFinitePaths(res: any): string[] {
  const bad: string[] = [];
  for (const [k, v] of Object.entries(res)) {
    if (typeof v === 'number') {
      if (!Number.isFinite(v)) bad.push(`${k}=${v}`);
    } else if (Array.isArray(v)) {
      for (let idx = 0; idx < v.length; idx++) {
        const row = v[idx];
        for (const [kk, vv] of Object.entries(row)) {
          if (typeof vv === 'number' && !Number.isFinite(vv)) {
            bad.push(`${k}[${idx}].${kk}=${vv}`);
            break;
          }
        }
        if (bad.length > 6) break;
      }
    }
  }
  return bad;
}

const EPS = 1e-9;

export function checkInvariants(post: Record<string, any>, res: any, nonNegativeInputs: boolean): Violation[] {
  const v: Violation[] = [];
  const nf = nonFinitePaths(res);
  if (nf.length) v.push({ id: 'I1_nonfinite', detail: nf.slice(0, 6).join('; ') });

  const yearsToRet = res.yearsToRet;
  const D = Math.max(0, Math.floor(Number(post.retDuration)));
  const expectLen = yearsToRet + 1 + D;

  // I2 — floors
  const retPhase = res.netWorthData.filter((d: any) => d.phase === 'Retirement');
  if (retPhase.some((d: any) => d.netWorth < 0)) v.push({ id: 'I2_det_drawdown_negative', detail: 'netWorthData retirement value < 0' });
  const retCone = res.mcNetWorthCone.slice(res.mcCone.length);
  if (retCone.some((p: any) => p.p10 < 0 || p.p50 < 0 || p.p90 < 0)) v.push({ id: 'I2_mc_drawdown_negative', detail: 'mcNetWorthCone retirement percentile < 0' });
  if (res.requiredPortfolio < 0) v.push({ id: 'I2_required_negative', detail: String(res.requiredPortfolio) });
  if (res.monthlyShortfall < 0) v.push({ id: 'I2_shortfall_negative', detail: String(res.monthlyShortfall) });
  if (nonNegativeInputs) {
    if (res.netWorthData.some((d: any) => d.netWorth < 0)) v.push({ id: 'I2_accum_negative', detail: 'netWorthData < 0 with non-negative inputs' });
    if (res.mcCone.some((p: any) => p.p10 < 0)) v.push({ id: 'I2_cone_negative', detail: 'mcCone p10 < 0 with non-negative inputs' });
  }

  // I3 — lengths
  if (res.netWorthData.length !== expectLen) v.push({ id: 'I3_len_netWorthData', detail: `${res.netWorthData.length} != ${expectLen} (yearsToRet ${yearsToRet}, retDuration ${post.retDuration})` });
  if (res.mcCone.length !== yearsToRet + 1) v.push({ id: 'I3_len_mcCone', detail: `${res.mcCone.length} != ${yearsToRet + 1}` });
  if (res.mcNetWorthCone.length !== expectLen) v.push({ id: 'I3_len_mcNetWorthCone', detail: `${res.mcNetWorthCone.length} != ${expectLen}` });
  // calendar agreement between the deterministic series and the Monte Carlo cone
  const n = Math.min(res.netWorthData.length, res.mcNetWorthCone.length);
  for (let k = 0; k < n; k++) {
    if (res.netWorthData[k].year !== res.mcNetWorthCone[k].year) {
      v.push({ id: 'I3_calendar_divergence', detail: `index ${k}: netWorthData.year ${res.netWorthData[k].year} vs mcNetWorthCone.year ${res.mcNetWorthCone[k].year}` });
      break;
    }
  }
  for (let k = 1; k < res.mcNetWorthCone.length; k++) {
    if (res.mcNetWorthCone[k].year !== res.mcNetWorthCone[k - 1].year + 1) {
      v.push({ id: 'I3_cone_years_not_consecutive', detail: `index ${k}` });
      break;
    }
  }
  for (let k = 1; k < res.netWorthData.length; k++) {
    if (res.netWorthData[k].year !== res.netWorthData[k - 1].year + 1) {
      v.push({ id: 'I3_netWorthData_years_not_consecutive', detail: `index ${k}: ${res.netWorthData[k - 1].year} -> ${res.netWorthData[k].year}` });
      break;
    }
  }

  // I4 — percentile order
  for (const [name, arr] of [['mcCone', res.mcCone], ['mcNetWorthCone', res.mcNetWorthCone]] as const) {
    const bad = arr.findIndex((p: any) => !(p.p10 <= p.p50 && p.p50 <= p.p90));
    if (bad !== -1) v.push({ id: 'I4_percentile_order', detail: `${name}[${bad}] p10 ${arr[bad].p10} p50 ${arr[bad].p50} p90 ${arr[bad].p90}` });
  }

  // I5 — probability range
  if (!(res.successProbability >= 0 && res.successProbability <= 1)) v.push({ id: 'I5_success_range', detail: String(res.successProbability) });

  // I6 — medianGap identity
  const mg = res.medianPortfolio - res.requiredPortfolio;
  if (!(Object.is(res.medianGap, mg) || Math.abs(res.medianGap - mg) <= 1e-9 * Math.max(1, Math.abs(mg)))) v.push({ id: 'I6_medianGap_identity', detail: `${res.medianGap} vs ${mg}` });

  // I7 — planReady
  if (res.planReady !== res.annualRetSpend > 0) v.push({ id: 'I7_planReady', detail: `planReady ${res.planReady}, annualRetSpend ${res.annualRetSpend}` });

  // I9 — internal consistency
  const lastCone = res.mcCone[res.mcCone.length - 1];
  if (lastCone && !Object.is(lastCone.p50, res.medianPortfolio)) v.push({ id: 'I9_median_vs_cone', detail: `${lastCone.p50} vs ${res.medianPortfolio}` });
  const peak = res.netWorthData[yearsToRet];
  if (peak && !Object.is(peak.netWorth, res.projectedPortfolio)) v.push({ id: 'I9_projected_vs_series', detail: `${peak?.netWorth} vs ${res.projectedPortfolio}` });

  // I10 — depletion year
  if (res.p10DepletionYear !== null) {
    const lo = CY + yearsToRet + 1;
    const hi = CY + yearsToRet + D;
    if (!(res.p10DepletionYear >= lo && res.p10DepletionYear <= hi)) v.push({ id: 'I10_depletion_year_range', detail: `${res.p10DepletionYear} not in [${lo}, ${hi}]` });
  }

  // I11 — p75 between p50 and p90 at retirement
  if (lastCone && !(res.p75AtRetirement >= lastCone.p50 - EPS && res.p75AtRetirement <= lastCone.p90 + EPS)) v.push({ id: 'I11_p75_order', detail: `p50 ${lastCone.p50} p75 ${res.p75AtRetirement} p90 ${lastCone.p90}` });

  // I12 — rates and counters
  if (!(res.withdrawalRate > 0 && Number.isFinite(res.withdrawalRate))) v.push({ id: 'I12_withdrawalRate', detail: String(res.withdrawalRate) });
  if (!(res.yearsContributing >= 0 && res.yearsContributing <= yearsToRet)) v.push({ id: 'I12_yearsContributing', detail: `${res.yearsContributing} vs yearsToRet ${yearsToRet}` });
  if (!(yearsToRet >= 0)) v.push({ id: 'I12_yearsToRet', detail: String(yearsToRet) });

  // I14 — shortfall semantics visible to the user ("add $X/mo to close it")
  if (res.medianGap < 0 && !(res.monthlyShortfall > 0)) v.push({ id: 'I14_shortfall_zero_while_gap_negative', detail: `medianGap ${res.medianGap}, monthlyShortfall ${res.monthlyShortfall}, yearsContributing ${res.yearsContributing}` });

  return v;
}

export function diffFromDefaults(post: Record<string, any>): Record<string, any> {
  const out: Record<string, any> = {};
  for (const k of Object.keys(post)) if (!Object.is(post[k], DEFAULTS[k])) out[k] = post[k];
  return out;
}

// 1-minimal key shrink: reset keys to their default one at a time while `stillBad` holds.
// Works on the post-subscriber state with both guard flags forced true, so the subscriber is inert.
export function shrink(values: Record<string, any>, stillBad: (v: Record<string, any>) => boolean): Record<string, any> {
  let cur: Record<string, any> = { ...values, hasModifiedRetirement: true, hasModifiedContrib: true };
  if (!stillBad(cur)) return diffFromDefaults(cur); // flags mattered; report as-is
  let changed = true;
  while (changed) {
    changed = false;
    for (const k of NUMERIC_KEYS) {
      if (Object.is(cur[k], DEFAULTS[k])) continue;
      const trial = { ...cur, [k]: DEFAULTS[k] };
      if (stillBad(trial)) {
        cur = trial;
        changed = true;
      }
    }
  }
  const d = diffFromDefaults(cur);
  delete d.hasModifiedRetirement;
  delete d.hasModifiedContrib;
  return d;
}

export function fmt(n: unknown): string {
  if (typeof n !== 'number') return String(n);
  if (!Number.isFinite(n)) return String(n);
  if (Math.abs(n) >= 1e6 || (Math.abs(n) < 1e-3 && n !== 0)) return n.toExponential(4);
  return String(Math.round(n * 1000) / 1000);
}
