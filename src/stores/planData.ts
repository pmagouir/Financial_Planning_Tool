import { inputs, results } from './financialPlan';
import { CARD_APR } from './parameters';
import type { Debt } from './debt';
import type { ContribPhase } from './compound';
import {
  DEBT_NAME_MAX,
  DEFAULTS,
  INPUT_KEYS,
  MAX_DEBTS,
  MAX_PHASES,
  SCHEMA_VERSION,
  checkValue,
  clearStoredPlan,
  getLoadRepairs,
  isStorageHealthy,
  type FinancialInputs,
  type InputKey,
} from './storage';

// Plan ownership and intent-safe writes (spec Stage 1 item 5, Stage 2 item 13). Components call
// these instead of writing storage or ordering flags themselves.

/** Keys whose saved value could not be read at load and fell back to a default (for a notice). */
export function lastLoadRepairs(): string[] {
  return getLoadRepairs();
}

/** False when this browser is not saving the plan (storage blocked or full). */
export function storageHealthy(): boolean {
  return isStorageHealthy();
}

/** Delete every saved value and return to the defaults. Pair with exportPlan() for an undo. */
export function resetPlan(): void {
  clearStoredPlan();
  inputs.set({ ...DEFAULTS });
}

/** The whole plan as JSON: { schemaVersion, exportedAt, inputs }. */
export function exportPlan(): string {
  const current = inputs.get();
  const out: Partial<Record<InputKey, unknown>> = {};
  for (const key of INPUT_KEYS) out[key] = current[key] ?? DEFAULTS[key];
  return JSON.stringify(
    { schemaVersion: SCHEMA_VERSION, exportedAt: new Date().toISOString(), inputs: out },
    null,
    2
  );
}

export type ImportResult = { ok: true } | { ok: false; error: string };

/**
 * Replace the plan with an exported one. Validates with the same schema as the storage load.
 * Any unreadable value rejects the whole file and leaves the current plan untouched. Missing keys
 * take their defaults; unknown keys are ignored.
 */
export function importPlan(text: string): ImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: 'This file is not a saved plan. Nothing was changed.' };
  }
  if (typeof parsed !== 'object' || parsed === null) {
    return { ok: false, error: 'This file is not a saved plan. Nothing was changed.' };
  }
  const { schemaVersion, inputs: saved } = parsed as { schemaVersion?: unknown; inputs?: unknown };
  if (typeof schemaVersion !== 'number' || !Number.isInteger(schemaVersion) || schemaVersion < 1) {
    return { ok: false, error: 'This file is not a saved plan. Nothing was changed.' };
  }
  if (schemaVersion > SCHEMA_VERSION) {
    return {
      ok: false,
      error: 'This plan was saved by a newer version of the app. Nothing was changed.',
    };
  }
  if (typeof saved !== 'object' || saved === null || Array.isArray(saved)) {
    return { ok: false, error: 'This file is not a saved plan. Nothing was changed.' };
  }

  const currentYear = new Date().getFullYear();
  const next = { ...DEFAULTS };
  const target = next as unknown as Record<InputKey, unknown>;
  const source = saved as Record<string, unknown>;
  for (const key of INPUT_KEYS) {
    if (!(key in source)) continue;
    const check = checkValue(key, source[key], currentYear);
    if (check.status === 'invalid') {
      return {
        ok: false,
        error: `One value in this file cannot be used (${key}). Nothing was changed.`,
      };
    }
    target[key] = check.value;
  }
  // v7: a pre-7 plan's own retirement year is kept (see storage.ts).
  if (schemaVersion < 7 && next.retYear !== DEFAULTS.retYear) next.hasSetRetYear = true;
  inputs.set(next);
  return { ok: true };
}

type RetirementKey = Extract<
  InputKey,
  | 'retHousing'
  | 'retTransport'
  | 'retGroceries'
  | 'retHealth'
  | 'retChild'
  | 'retIns'
  | 'retDebt'
  | 'retEnt'
  | 'retDining'
  | 'retPersonal'
  | 'retMisc'
>;

/**
 * Set one retirement category. The flag is written before the value, so the smart-default seed
 * sees the user's intent and cannot overwrite the first change (errors.md row 7, QA-R-02).
 */
export function setRetirementSpend(
  key: RetirementKey,
  value: FinancialInputs[RetirementKey]
): void {
  inputs.setKey('hasModifiedRetirement', true);
  inputs.setKey(key, value);
}

/** Hand-entered monthly contribution. Flag first, then value (errors.md row 7). */
export function setMonthlyContribution(value: number): void {
  // A change on the investment screens is not consent to lower the lifestyle goal.
  // A spending figure the user typed does not depend on saving, so only the guess needs freezing.
  if (results.get().spendingIsGuess && value !== inputs.get().monthlyContrib) {
    inputs.setKey('hasModifiedRetirement', true);
  }
  if (!inputs.get().hasModifiedContrib) inputs.setKey('quickDeposit', results.get().provisional);
  inputs.setKey('hasModifiedContrib', true);
  inputs.setKey('monthlyContrib', value);
}

/** The user's own retirement year: stops the age-based default from moving it (R4). */
export function setRetirementYear(year: number): void {
  if (!Number.isFinite(year) || year < new Date().getFullYear()) return;
  inputs.setKey('hasSetRetYear', true);
  inputs.setKey('retYear', Math.round(year));
}

/** A health-before-Medicare figure typed by the user replaces the suggestion for both people (R5). */
export function setPreMedicareHealth(who: 'you' | 'partner', monthly: number): void {
  const res = results.get();
  // Keep the other person's shown suggestion as their value, so typing one never zeroes the other.
  if (!inputs.get().preMedicareSet) {
    inputs.setKey('preMedicareHealth', res.preMedicare.you.monthly);
    inputs.setKey('partnerPreMedicareHealth', res.preMedicare.partner.monthly);
  }
  inputs.setKey('preMedicareSet', true);
  inputs.setKey(who === 'you' ? 'preMedicareHealth' : 'partnerPreMedicareHealth', monthly);
}

/** Return the 11 retirement categories to the values suggested from Step 1. */
export function restoreSuggestedRetirementSpending(): void {
  inputs.setKey('hasModifiedRetirement', false);
}

/** Return the monthly contribution to the Step 1 retirement-account total. */
export function restoreStep1Contribution(): void {
  const amount = results.get().retirementContribMonthly;
  inputs.set({
    ...inputs.get(),
    monthlyContrib: amount,
    hasModifiedContrib: false,
    quickDeposit: amount > results.get().provisional ? results.get().provisional : 0,
  });
}

// ── Planned changes in saving (canonical §3). Every write replaces the array. ──

export { MAX_PHASES };

/** Add a change. It starts at today's contribution, so nothing moves until the user edits it. */
export function addContribPhase(): void {
  const i = inputs.get();
  if (i.contribPhases.length >= MAX_PHASES) return;
  const thisYear = new Date().getFullYear();
  const stop = i.contribStopYear > 0 ? Math.min(i.contribStopYear, i.retYear) : i.retYear;
  const latest = Math.max(thisYear, ...i.contribPhases.map((p) => p.year));
  const year = Math.max(thisYear + 1, Math.min(stop - 1, latest + 3));
  const id = `p${Date.now().toString(36)}${i.contribPhases.length}`;
  inputs.setKey('contribPhases', [...i.contribPhases, { id, year, monthly: i.monthlyContrib }]);
}

export function updateContribPhase(id: string, patch: Partial<Omit<ContribPhase, 'id'>>): void {
  inputs.setKey(
    'contribPhases',
    inputs.get().contribPhases.map((p) => (p.id === id ? { ...p, ...patch } : p))
  );
}

export function removeContribPhase(id: string): void {
  inputs.setKey(
    'contribPhases',
    inputs.get().contribPhases.filter((p) => p.id !== id)
  );
}

// ── Debt list (canonical §13). Every write replaces the array, so the store sees a change. ──

export { MAX_DEBTS };

let debtSeq = 0;
const newDebtId = (): string => `d${Date.now().toString(36)}${(debtSeq++).toString(36)}`;

/**
 * Add a debt. The first one is named for the most common case, a credit card, and every new
 * entry starts at the Fed G.19 card APR (parameters.ts) for the user to replace.
 * Returns the new id, or null when the list is full.
 */
export function addDebt(): string | null {
  const list = inputs.get().debts;
  if (list.length >= MAX_DEBTS) return null;
  const id = newDebtId();
  const debt: Debt = {
    id,
    name: list.length === 0 ? 'Credit card' : `Debt ${list.length + 1}`,
    balance: 0,
    apr: CARD_APR.assessedInterestPct,
    minPayment: 0,
  };
  inputs.setKey('debts', [...list, debt]);
  return id;
}

/** Change one debt's fields. A name is trimmed to the stored limit. */
export function updateDebt(id: string, patch: Partial<Omit<Debt, 'id'>>): void {
  const next = { ...patch };
  if (next.name !== undefined) next.name = next.name.slice(0, DEBT_NAME_MAX);
  inputs.setKey(
    'debts',
    inputs.get().debts.map((d) => (d.id === id ? { ...d, ...next } : d))
  );
}

export function removeDebt(id: string): void {
  inputs.setKey(
    'debts',
    inputs.get().debts.filter((d) => d.id !== id)
  );
}
