import type { FinancialInputs, InputKey } from './storage';

// Insurance and estate checklist (Stage 4.5; research 03 F15–F18, F24; FAM-16 to FAM-18, FAM-26).
// A checklist, never a calculator: no prices, no coverage amounts, no products. This module decides
// which items a household sees; the screen owns the copy. State lives in the persisted inputs map,
// so export, import and delete cover it with the rest of the plan.

/** Who depends on the user. Any one of them puts life insurance on the list. */
export const DEPENDENT_KEYS = ['depChildren', 'depPartner', 'depAdult'] as const;
export type DependentKey = (typeof DEPENDENT_KEYS)[number];

export type InsuranceKey = Extract<
  InputKey,
  | 'hasDisabilityCover'
  | 'hasLifeCover'
  | 'hasHealthCover'
  | 'hasPropertyCover'
  | 'hasAutoCover'
  | 'hasUmbrellaCover'
>;
export type EstateKey = Extract<
  InputKey,
  'hasWill' | 'hasGuardian' | 'hasBeneficiaries' | 'hasFinancialPoa' | 'hasHealthDirective'
>;
export type ChecklistKey = InsuranceKey | EstateKey;

export interface ChecklistView {
  /** Insurance items to show, in order. */
  insurance: InsuranceKey[];
  /** Estate documents to show, in order. */
  estate: EstateKey[];
  /** True when anyone relies on the user's income or care. */
  hasDependents: boolean;
  /** Items shown and ticked. Hidden items never count, even if ticked earlier. */
  done: number;
  total: number;
}

type ChecklistInputs = Pick<FinancialInputs, DependentKey | ChecklistKey> & { drives: boolean };

export function checklistFor(i: ChecklistInputs): ChecklistView {
  const hasDependents = DEPENDENT_KEYS.some((k) => i[k]);
  const insurance: InsuranceKey[] = [
    'hasDisabilityCover', // every earner (FAM-17)
    ...(hasDependents ? (['hasLifeCover'] as const) : []), // only with dependents (FAM-16, Triple-I)
    'hasHealthCover',
    'hasPropertyCover',
    ...(i.drives ? (['hasAutoCover'] as const) : []), // only for a household with a car
    'hasUmbrellaCover',
  ];
  const estate: EstateKey[] = [
    'hasWill',
    ...(i.depChildren ? (['hasGuardian'] as const) : []), // a guardian only matters for minors
    'hasBeneficiaries',
    'hasFinancialPoa',
    'hasHealthDirective',
  ];
  const shown = [...insurance, ...estate];
  return {
    insurance,
    estate,
    hasDependents,
    done: shown.filter((k) => i[k]).length,
    total: shown.length,
  };
}
