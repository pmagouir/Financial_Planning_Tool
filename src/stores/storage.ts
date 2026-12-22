import { map } from 'nanostores';
import type { MapStore } from 'nanostores';
import type { Debt } from './debt';
import type { ContribPhase } from './compound';

// ── Input schema, defaults, validation and browser persistence ────────────────────────────────
// One schema serves three readers: the load from localStorage, plan import, and the engine's
// defensive pass. A stored value that fails to parse or validate can never stop the app from
// loading (QA-R-03, QA-R-06, QA-R-12, ENG-27). Internal to src/stores: components import only
// `inputs` and `results` from financialPlan.ts, plus the helpers in planData.ts.

export interface FinancialInputs {
  takeHomePay: number;
  grossPay: number; // monthly, before taxes and deductions; optional, 0 = not entered
  monthlySpend: number; // the user's own estimate of all spending, until Step 1 is itemized; 0 = not entered
  // Fixed
  rent: number;
  propTax: number;
  utilities: number;
  internet: number;
  phone: number;
  carPayment: number;
  carIns: number;
  gas: number;
  carMaint: number;
  metro: number;
  groceries: number;
  household: number;
  healthIns: number;
  otherIns: number;
  debtMin: number;
  childcare: number;
  banking: number;
  // Investments
  k401: number;
  k401Payroll: number; // taken out of pay before take-home: invested, not part of the Step 1 budget
  employerUnknown: boolean;
  employerMatch: number;
  ira: number;
  hsa: number;
  taxable: number;
  emergency: number;
  edu529: number;
  lifeIns: number;
  // Savings (Sethi's fourth bucket, with emergency and edu529)
  shortTermGoals: number; // monthly toward a down payment, a trip, a car: not projected
  // Safety net (canonical §12)
  cashSavings: number; // balance in cash savings today, apart from currentPortfolio
  incomeVaries: boolean; // full emergency target 6 months instead of 3
  // Debt payoff (canonical §13): the one source of debt truth for the flag and the checklist
  debts: Debt[]; // up to MAX_DEBTS entries, each validated on load and import
  debtExtra: number; // one extra monthly amount on top of every minimum
  debtSnowball: boolean; // false = highest rate first (default), true = smallest balance first
  // Guilt-Free
  dining: number;
  ent: number;
  travel: number;
  hobbies: number;
  personal: number;
  clothes: number;
  gifts: number;
  dev: number;
  tech: number;
  homeImp: number;
  subscriptions: number;
  misc: number;
  // Retirement Design (sliders)
  retHousing: number;
  retTransport: number;
  retGroceries: number;
  retHealth: number;
  retChild: number;
  retIns: number;
  retDebt: number;
  retEnt: number;
  retDining: number;
  retPersonal: number;
  retMisc: number;
  hasModifiedRetirement: boolean; // user customized retirement-spend sliders → stop seeding them
  hasModifiedContrib: boolean; // user hand-entered monthlyContrib → stop syncing it to Step 1 (row 7)
  // Assumptions
  retYear: number;
  hasSetRetYear: boolean; // user moved the retirement year → stop seeding it from age (R4)
  retDuration: number; // used only while currentAge is 0 (age not entered)
  currentAge: number; // 0 = not entered
  planToAge: number;
  inflation: number;
  retTaxRate: number; // average income tax in retirement, percent of retirement income
  annualFee: number; // all-in yearly investment cost, percent
  ssReduced: boolean; // Trustees reduced-benefit scenario
  pensionCola: boolean; // pension grows with CPI in retirement
  spendingDecline: boolean; // retirement spending falls 1% a year in real terms
  // Insurance and estate checklist (Stage 4.5). Who depends on the user, then "I have this" ticks.
  depChildren: boolean; // children under 18
  depPartner: boolean; // a partner or spouse who relies on the user's income
  depAdult: boolean; // another adult the user supports or cares for
  hasDisabilityCover: boolean;
  hasLifeCover: boolean;
  hasHealthCover: boolean;
  hasPropertyCover: boolean; // home or renters
  hasAutoCover: boolean;
  hasUmbrellaCover: boolean;
  hasWill: boolean;
  hasGuardian: boolean;
  hasBeneficiaries: boolean;
  hasFinancialPoa: boolean;
  hasHealthDirective: boolean;
  // Life insurance estimate (proxy-fixes R8, simplified DIME)
  lifeIncomeYears: number; // years of take-home pay to replace
  lifeMortgage: number; // mortgage balance to pay off
  lifeEducation: number; // education to fund, today's dollars
  socialSecurity: number;
  // Two-person household (canonical §14): modeled only when hasPartner is on and both ages are set
  hasPartner: boolean;
  partnerAge: number; // 0 = not entered
  ssClaimAge: number; // Social Security claim age, 62–70 (R1)
  partnerSsClaimAge: number;
  partnerSocialSecurity: number;
  survivorYear: number; // 0 = the year the older partner turns 85
  pension: number; // yearly, as the plan statement quotes it when payments begin (R2)
  pensionStartAge: number; // 0 = the year you retire
  preMedicareHealth: number; // monthly health cost before 65, today's dollars (R5)
  partnerPreMedicareHealth: number;
  preMedicareSet: boolean; // false = use the suggested figure for anyone retiring before 65
  otherIncome: number;
  currentPortfolio: number;
  quickDeposit: number; // original take-home contribution retained during an override
  monthlyContrib: number;
  contribIncrease: number;
  contribPhases: ContribPhase[]; // planned changes in saving, up to MAX_PHASES (canonical §3)
  annualReturn: number;
  contribStopYear: number; // 0 = never stop (defaults to retirement year)
  withdrawalRate: number; // 0 = auto-calculate from duration
}

export type InputKey = keyof FinancialInputs;

export const DEFAULTS: FinancialInputs = {
  takeHomePay: 5000,
  grossPay: 0,
  monthlySpend: 0,
  rent: 0,
  propTax: 0,
  utilities: 0,
  internet: 0,
  phone: 0,
  carPayment: 0,
  carIns: 0,
  gas: 0,
  carMaint: 0,
  metro: 0,
  groceries: 0,
  household: 0,
  healthIns: 0,
  otherIns: 0,
  debtMin: 0,
  childcare: 0,
  banking: 0,
  k401: 0,
  k401Payroll: 0,
  employerUnknown: false,
  employerMatch: 0,
  ira: 0,
  hsa: 0,
  taxable: 0,
  emergency: 0,
  edu529: 0,
  lifeIns: 0,
  shortTermGoals: 0,
  cashSavings: 0,
  incomeVaries: false,
  debts: [],
  debtExtra: 0,
  debtSnowball: false,
  dining: 0,
  ent: 0,
  travel: 0,
  hobbies: 0,
  personal: 0,
  clothes: 0,
  gifts: 0,
  dev: 0,
  tech: 0,
  homeImp: 0,
  subscriptions: 0,
  misc: 0,
  retHousing: 0,
  retTransport: 0,
  retGroceries: 0,
  retHealth: 0,
  retChild: 0,
  retIns: 0,
  retDebt: 0,
  retEnt: 0,
  retDining: 0,
  retPersonal: 0,
  retMisc: 0,
  hasModifiedRetirement: false,
  hasModifiedContrib: false,
  retYear: 2049,
  hasSetRetYear: false,
  retDuration: 30,
  currentAge: 0,
  planToAge: 95,
  inflation: 3.0,
  retTaxRate: 0,
  annualFee: 0.2,
  ssReduced: false,
  pensionCola: false,
  spendingDecline: false,
  depChildren: false,
  depPartner: false,
  depAdult: false,
  hasDisabilityCover: false,
  hasLifeCover: false,
  hasHealthCover: false,
  hasPropertyCover: false,
  hasAutoCover: false,
  hasUmbrellaCover: false,
  hasWill: false,
  hasGuardian: false,
  hasBeneficiaries: false,
  hasFinancialPoa: false,
  hasHealthDirective: false,
  lifeIncomeYears: 10,
  lifeMortgage: 0,
  lifeEducation: 0,
  socialSecurity: 18000,
  hasPartner: false,
  partnerAge: 0,
  ssClaimAge: 67,
  partnerSsClaimAge: 67,
  partnerSocialSecurity: 0,
  survivorYear: 0,
  pension: 0,
  pensionStartAge: 0,
  preMedicareHealth: 0,
  partnerPreMedicareHealth: 0,
  preMedicareSet: false,
  otherIncome: 0,
  currentPortfolio: 0,
  quickDeposit: 0,
  monthlyContrib: 0,
  contribIncrease: 3.0,
  contribPhases: [],
  annualReturn: 7.0,
  contribStopYear: 0,
  withdrawalRate: 0,
};

export const INPUT_KEYS = Object.keys(DEFAULTS) as InputKey[];

export const STORAGE_PREFIX = 'finplan:';
// 2: currentAge, planToAge, annualFee, ssReduced, pensionCola, spendingDecline
// 3: shortTermGoals, cashSavings, incomeVaries, cardDebt, cardApr (Stage 4.2)
// 4: debts, debtExtra, debtSnowball (Stage 4.3); cardDebt and cardApr retired into the debt list
// 5: hasPartner, partnerAge, partnerRetYear, partnerSocialSecurity, survivorYear (Stage 4.4)
// 6: insurance and estate checklist (dep*, has*Cover, hasWill, hasGuardian, hasBeneficiaries,
//    hasFinancialPoa, hasHealthDirective) (Stage 4.5)
// 7: proxy fixes. Adds ssClaimAge, partnerSsClaimAge, pensionStartAge, preMedicareHealth,
//    partnerPreMedicareHealth, preMedicareSet, hasSetRetYear, k401Payroll; retires partnerRetYear.
//    A pre-7 plan with a retirement year other than the old default keeps it (hasSetRetYear).
//    Also lifeIncomeYears, lifeMortgage, lifeEducation (the life insurance estimate) and
//    hasAutoCover (auto split from home or renters insurance).
// 8: keep the original deposit separate from a saved comparison. Older overrides have unknown funding.
// 9: employerUnknown tracks unverified amounts separately from known contributions.
// 10: grossPay, the optional base for the retirement savings rate; monthlySpend, the Quick Start
//     spending estimate; contribPhases, planned changes in saving.
// 11: retTaxRate, average income tax in retirement.
export const SCHEMA_VERSION = 11;
export const SCHEMA_VERSION_KEY = `${STORAGE_PREFIX}schemaVersion`;

// ── Bounds ──
// Money: monthly amounts up to $10M/month; annual income up to $120M/year ($10M/month);
// a balance up to $10B. Retirement categories allow 2× the monthly cap because the seed can scale
// a Step 1 amount by up to 1.3. Rates use the slider ranges. Years use plausible calendar ranges.
const MONTHLY_MAX = 10_000_000;
const ANNUAL_MAX = 120_000_000;
const BALANCE_MAX = 10_000_000_000;

interface NumberSpec {
  kind: 'number';
  range: (currentYear: number) => readonly [number, number];
  integer?: boolean;
  zeroAllowed?: boolean; // 0 is a valid sentinel outside the range ("auto", "never stop")
}
interface BoolSpec {
  kind: 'bool';
}
interface DebtsSpec {
  kind: 'debts';
}
interface PhasesSpec {
  kind: 'phases';
}
type FieldSpec = NumberSpec | BoolSpec | DebtsSpec | PhasesSpec;
type StoredValue = number | boolean | Debt[] | ContribPhase[];

const money = (max: number): NumberSpec => ({ kind: 'number', range: () => [0, max] });
const rate = (lo: number, hi: number, zeroAllowed = false): NumberSpec => ({
  kind: 'number',
  range: () => [lo, hi],
  zeroAllowed,
});

const BOOL: BoolSpec = { kind: 'bool' };
const MONTHLY = money(MONTHLY_MAX);
const RET_MONTHLY = money(2 * MONTHLY_MAX);

export const SCHEMA: Record<InputKey, FieldSpec> = {
  takeHomePay: MONTHLY,
  grossPay: MONTHLY,
  monthlySpend: MONTHLY,
  rent: MONTHLY,
  propTax: MONTHLY,
  utilities: MONTHLY,
  internet: MONTHLY,
  phone: MONTHLY,
  carPayment: MONTHLY,
  carIns: MONTHLY,
  gas: MONTHLY,
  carMaint: MONTHLY,
  metro: MONTHLY,
  groceries: MONTHLY,
  household: MONTHLY,
  healthIns: MONTHLY,
  otherIns: MONTHLY,
  debtMin: MONTHLY,
  childcare: MONTHLY,
  banking: MONTHLY,
  k401: MONTHLY,
  k401Payroll: MONTHLY,
  employerUnknown: BOOL,
  employerMatch: MONTHLY,
  ira: MONTHLY,
  hsa: MONTHLY,
  taxable: MONTHLY,
  emergency: MONTHLY,
  edu529: MONTHLY,
  lifeIns: MONTHLY,
  shortTermGoals: MONTHLY,
  cashSavings: money(BALANCE_MAX),
  incomeVaries: BOOL,
  debts: { kind: 'debts' },
  debtExtra: MONTHLY,
  debtSnowball: BOOL,
  dining: MONTHLY,
  ent: MONTHLY,
  travel: MONTHLY,
  hobbies: MONTHLY,
  personal: MONTHLY,
  clothes: MONTHLY,
  gifts: MONTHLY,
  dev: MONTHLY,
  tech: MONTHLY,
  homeImp: MONTHLY,
  subscriptions: MONTHLY,
  misc: MONTHLY,
  retHousing: RET_MONTHLY,
  retTransport: RET_MONTHLY,
  retGroceries: RET_MONTHLY,
  retHealth: RET_MONTHLY,
  retChild: RET_MONTHLY,
  retIns: RET_MONTHLY,
  retDebt: RET_MONTHLY,
  retEnt: RET_MONTHLY,
  retDining: RET_MONTHLY,
  retPersonal: RET_MONTHLY,
  retMisc: RET_MONTHLY,
  hasModifiedRetirement: BOOL,
  hasModifiedContrib: BOOL,
  retYear: { kind: 'number', range: (cy) => [cy, cy + 100], integer: true },
  hasSetRetYear: BOOL,
  retDuration: { kind: 'number', range: () => [1, 80], integer: true },
  currentAge: { kind: 'number', range: () => [18, 100], integer: true, zeroAllowed: true },
  planToAge: { kind: 'number', range: () => [60, 110], integer: true },
  inflation: rate(0, 8),
  retTaxRate: rate(0, 40),
  annualFee: rate(0, 3),
  ssReduced: BOOL,
  pensionCola: BOOL,
  spendingDecline: BOOL,
  depChildren: BOOL,
  depPartner: BOOL,
  depAdult: BOOL,
  hasDisabilityCover: BOOL,
  hasLifeCover: BOOL,
  hasHealthCover: BOOL,
  hasPropertyCover: BOOL,
  hasAutoCover: BOOL,
  hasUmbrellaCover: BOOL,
  hasWill: BOOL,
  hasGuardian: BOOL,
  hasBeneficiaries: BOOL,
  hasFinancialPoa: BOOL,
  hasHealthDirective: BOOL,
  lifeIncomeYears: { kind: 'number', range: () => [0, 40], integer: true },
  lifeMortgage: money(BALANCE_MAX),
  lifeEducation: money(BALANCE_MAX),
  socialSecurity: money(ANNUAL_MAX),
  hasPartner: BOOL,
  partnerAge: { kind: 'number', range: () => [18, 100], integer: true, zeroAllowed: true },
  ssClaimAge: { kind: 'number', range: () => [62, 70], integer: true },
  partnerSsClaimAge: { kind: 'number', range: () => [62, 70], integer: true },
  partnerSocialSecurity: money(ANNUAL_MAX),
  survivorYear: { kind: 'number', range: (cy) => [cy, cy + 100], integer: true, zeroAllowed: true },
  pension: money(ANNUAL_MAX),
  pensionStartAge: { kind: 'number', range: () => [40, 90], integer: true, zeroAllowed: true },
  preMedicareHealth: MONTHLY,
  partnerPreMedicareHealth: MONTHLY,
  preMedicareSet: BOOL,
  otherIncome: money(ANNUAL_MAX),
  currentPortfolio: money(BALANCE_MAX),
  quickDeposit: MONTHLY,
  monthlyContrib: MONTHLY,
  contribIncrease: rate(0, 10),
  contribPhases: { kind: 'phases' },
  annualReturn: rate(3, 12),
  contribStopYear: {
    kind: 'number',
    range: (cy) => [1900, cy + 100],
    integer: true,
    zeroAllowed: true,
  },
  withdrawalRate: rate(2.5, 6, true),
};

export type CheckResult =
  | { status: 'ok'; value: StoredValue }
  | { status: 'repaired'; value: StoredValue } // usable after a safe correction
  | { status: 'invalid' };

// ── Debt entries (canonical §13) ──
export const MAX_DEBTS = 20;
export const DEBT_NAME_MAX = 60;
const DEBT_APR_MAX = 60;
const DEBT_ID = /^[A-Za-z0-9_-]{1,40}$/;

const inRange = (v: unknown, hi: number): v is number =>
  typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= hi;

// One stored debt, or null when any field is the wrong type or out of range.
function checkDebt(raw: unknown): Debt | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;
  const d = raw as Record<string, unknown>;
  if (typeof d.id !== 'string' || !DEBT_ID.test(d.id)) return null;
  if (typeof d.name !== 'string' || d.name.length > DEBT_NAME_MAX) return null;
  if (!inRange(d.balance, BALANCE_MAX)) return null;
  if (!inRange(d.apr, DEBT_APR_MAX)) return null;
  if (!inRange(d.minPayment, MONTHLY_MAX)) return null;
  return { id: d.id, name: d.name, balance: d.balance, apr: d.apr, minPayment: d.minPayment };
}

// A list that is not an array is invalid. Bad entries, repeated ids and entries past MAX_DEBTS
// are dropped, which counts as a repair, so one corrupt entry never costs the others.
function checkDebts(raw: unknown): CheckResult {
  if (!Array.isArray(raw)) return { status: 'invalid' };
  const out: Debt[] = [];
  const seen = new Set<string>();
  for (const entry of raw) {
    const d = checkDebt(entry);
    if (!d || seen.has(d.id) || out.length >= MAX_DEBTS) continue;
    seen.add(d.id);
    out.push(d);
  }
  return { status: out.length === raw.length ? 'ok' : 'repaired', value: out };
}

// ── Planned changes in saving (canonical §3) ──
export const MAX_PHASES = 3;

// Same rules as the debt list: bad or repeated entries are dropped, which counts as a repair.
function checkPhases(raw: unknown): CheckResult {
  if (!Array.isArray(raw)) return { status: 'invalid' };
  const out: ContribPhase[] = [];
  const seen = new Set<string>();
  for (const entry of raw) {
    if (typeof entry !== 'object' || entry === null) continue;
    const p = entry as Record<string, unknown>;
    if (typeof p.id !== 'string' || !DEBT_ID.test(p.id) || seen.has(p.id)) continue;
    if (!Number.isInteger(p.year) || !inRange(p.year, 2200) || p.year < 1900) continue;
    if (!inRange(p.monthly, MONTHLY_MAX) || out.length >= MAX_PHASES) continue;
    seen.add(p.id);
    out.push({ id: p.id, year: p.year, monthly: p.monthly });
  }
  return { status: out.length === raw.length ? 'ok' : 'repaired', value: out };
}

// Strict check used by the storage load and plan import. Wrong type, non-finite, a fractional year,
// or an out-of-range number is invalid. One correction is allowed: a retirement year that has
// passed (a plan saved last year) moves to the current year instead of being thrown away; so does
// a chosen survivor year.
export function checkValue(key: InputKey, raw: unknown, currentYear: number): CheckResult {
  const spec = SCHEMA[key];
  if (spec.kind === 'debts') return checkDebts(raw);
  if (spec.kind === 'phases') return checkPhases(raw);
  if (spec.kind === 'bool') {
    return typeof raw === 'boolean' ? { status: 'ok', value: raw } : { status: 'invalid' };
  }
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return { status: 'invalid' };
  if (spec.integer && !Number.isInteger(raw)) return { status: 'invalid' };
  if (spec.zeroAllowed && raw === 0) return { status: 'ok', value: 0 };
  const [lo, hi] = spec.range(currentYear);
  if ((key === 'retYear' || key === 'survivorYear') && raw < lo && raw >= 1900) {
    return { status: 'repaired', value: lo };
  }
  if (raw < lo || raw > hi) return { status: 'invalid' };
  return { status: 'ok', value: raw };
}

// Lenient pass used by the engine on every recompute, so NaN, a string, a missing key or an
// out-of-range number can never reach the math (ENG-40). Wrong type or non-finite → default;
// a finite number is rounded (years) and clamped to its range.
export function sanitizeInputs(raw: Partial<Record<InputKey, unknown>>, currentYear: number) {
  const out = { ...DEFAULTS };
  const target = out as unknown as Record<InputKey, StoredValue>;
  for (const key of INPUT_KEYS) {
    const spec = SCHEMA[key];
    const v = raw[key];
    if (spec.kind === 'debts' || spec.kind === 'phases') {
      const check = spec.kind === 'debts' ? checkDebts(v) : checkPhases(v);
      if (check.status !== 'invalid') target[key] = check.value;
      continue;
    }
    if (spec.kind === 'bool') {
      if (typeof v === 'boolean') target[key] = v;
      continue;
    }
    if (typeof v !== 'number' || !Number.isFinite(v)) continue;
    let n = spec.integer ? Math.round(v) : v;
    if (!(spec.zeroAllowed && n === 0)) {
      const [lo, hi] = spec.range(currentYear);
      n = Math.min(hi, Math.max(lo, n));
    }
    target[key] = n;
  }
  return out;
}

// ── Browser storage ──

function getStorage(): Storage | null {
  // Server render (Astro build): no window, no storage. Checking first also avoids touching
  // Node's own experimental localStorage global, which warns when no file is configured.
  if (typeof window === 'undefined') return null;
  try {
    const s = (globalThis as { localStorage?: Storage }).localStorage;
    return s && typeof s.getItem === 'function' ? s : null;
  } catch {
    return null; // privacy modes can throw on access
  }
}

let loadRepairs: string[] = [];
let writeFailed = false;

/** Keys whose stored value was unreadable or invalid at load and fell back (or was corrected). */
export function getLoadRepairs(): string[] {
  return [...loadRepairs];
}

/** False when this browser cannot save the plan (storage blocked, full, or a write failed). */
export function isStorageHealthy(): boolean {
  return getStorage() !== null && !writeFailed;
}

function writeKey(key: InputKey, value: unknown): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
  } catch {
    writeFailed = true; // keep the in-memory update; the UI can say the plan is not being saved
  }
}

function writeVersion(): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(SCHEMA_VERSION_KEY, JSON.stringify(SCHEMA_VERSION));
  } catch {
    writeFailed = true;
  }
}

/** Remove every `finplan:` key, including unknown ones. */
export function clearStoredPlan(): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    const keys: string[] = [];
    for (let n = 0; n < storage.length; n++) {
      const k = storage.key(n);
      if (k && k.startsWith(STORAGE_PREFIX)) keys.push(k);
    }
    keys.forEach((k) => storage.removeItem(k));
  } catch {
    writeFailed = true;
  }
}

function readStoredPlan(currentYear: number): FinancialInputs {
  const data = { ...DEFAULTS };
  const target = data as unknown as Record<InputKey, StoredValue>;
  const repairs: InputKey[] = [];
  const storage = getStorage();
  if (storage) {
    for (const key of INPUT_KEYS) {
      let text: string | null;
      try {
        text = storage.getItem(STORAGE_PREFIX + key);
      } catch {
        text = null;
      }
      if (text === null) continue; // missing → default, not a repair
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        repairs.push(key);
        continue;
      }
      const check = checkValue(key, parsed, currentYear);
      if (check.status === 'invalid') {
        repairs.push(key);
        continue;
      }
      target[key] = check.value;
      if (check.status === 'repaired') repairs.push(key);
    }
  }
  // v7 migration: before hasSetRetYear existed, a retirement year other than the old default was
  // the user's own choice, so it must not be replaced by the age-based default.
  if (storage && data.retYear !== DEFAULTS.retYear && !data.hasSetRetYear) {
    let version: number;
    try {
      version = Number(JSON.parse(storage.getItem(SCHEMA_VERSION_KEY) ?? '0'));
    } catch {
      version = 0;
    }
    if (version > 0 && version < 7) {
      data.hasSetRetYear = true;
      writeKey('hasSetRetYear', true);
    }
  }
  loadRepairs = repairs;
  // Write corrected values back so a bad value is repaired once, not on every visit.
  repairs.forEach((key) => writeKey(key, data[key]));
  writeVersion();
  return data;
}

/**
 * The persisted inputs map. Memory is updated first, then storage (a failed write never blocks
 * the update — QA-R-17). Unchanged values are not rewritten. Storage events from another tab are
 * validated before they are applied; a cross-tab clear (null key) resets this tab to the defaults
 * instead of emptying the map (QA-R-06).
 */
export function createPersistentInputs(): MapStore<FinancialInputs> {
  const store = map<FinancialInputs>(readStoredPlan(new Date().getFullYear()));
  // nanostores 1.5 types setKey's value as a conditional type that a generic K cannot satisfy;
  // the wrapper below keeps the per-key typing for callers.
  const baseSetKey = store.setKey.bind(store) as (
    key: InputKey,
    value: FinancialInputs[InputKey]
  ) => void;
  const baseSet = store.set.bind(store);

  store.setKey = <K extends InputKey>(key: K, value: FinancialInputs[K]) => {
    const prev = store.get()[key];
    baseSetKey(key, value);
    if (!Object.is(prev, value) && key in SCHEMA) writeKey(key, value);
  };

  store.set = (next: FinancialInputs) => {
    baseSet(next);
    for (const key of INPUT_KEYS) if (key in next) writeKey(key, next[key]);
    writeVersion();
  };

  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('storage', (e: StorageEvent) => {
      const storage = getStorage();
      if (e.storageArea && storage && e.storageArea !== storage) return;
      if (e.key === null) {
        baseSet({ ...DEFAULTS });
        return;
      }
      if (!e.key.startsWith(STORAGE_PREFIX)) return;
      const key = e.key.slice(STORAGE_PREFIX.length) as InputKey;
      if (!(key in SCHEMA)) return; // unknown keys (and schemaVersion) are ignored
      if (e.newValue === null) {
        baseSetKey(key, DEFAULTS[key]);
        return;
      }
      let parsed: unknown;
      try {
        parsed = JSON.parse(e.newValue);
      } catch {
        return;
      }
      const check = checkValue(key, parsed, new Date().getFullYear());
      if (check.status !== 'invalid') {
        baseSetKey(key, check.value as FinancialInputs[typeof key]);
      }
    });
  }

  return store;
}
