import { inputs, results } from './financialPlan';
import {
  DEFAULTS,
  INPUT_KEYS,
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
  const target = next as unknown as Record<InputKey, number | boolean>;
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
  inputs.setKey('hasModifiedContrib', true);
  inputs.setKey('monthlyContrib', value);
}

/** Return the 11 retirement categories to the values suggested from Step 1. */
export function restoreSuggestedRetirementSpending(): void {
  inputs.setKey('hasModifiedRetirement', false);
}

/** Return the monthly contribution to the Step 1 retirement-account total. */
export function restoreStep1Contribution(): void {
  inputs.setKey('hasModifiedContrib', false);
  // The seed writes only when the total is above zero, so a zero total is applied here.
  if (results.get().retirementContribMonthly === 0) inputs.setKey('monthlyContrib', 0);
}
