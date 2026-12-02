import { describe, expect, it } from 'vitest';
import { checklistFor } from './checklist';
import { DEFAULTS } from './storage';

// Tailoring (FAM-26): the dependents answers decide which items appear.
const base = { ...DEFAULTS, drives: false };

describe('checklistFor: tailoring by dependents', () => {
  it('no dependents: no life insurance item and no guardian item', () => {
    const v = checklistFor(base);
    expect(v.hasDependents).toBe(false);
    expect(v.insurance).not.toContain('hasLifeCover');
    expect(v.estate).not.toContain('hasGuardian');
    expect(v.insurance).toEqual([
      'hasDisabilityCover',
      'hasHealthCover',
      'hasPropertyCover',
      'hasUmbrellaCover',
    ]);
    expect(v.estate).toEqual([
      'hasWill',
      'hasBeneficiaries',
      'hasFinancialPoa',
      'hasHealthDirective',
    ]);
    expect(v.total).toBe(8);
  });

  it('disability protection is on the list for every household (FAM-17)', () => {
    for (const dep of [{}, { depChildren: true }, { depAdult: true }]) {
      expect(checklistFor({ ...base, ...dep }).insurance[0]).toBe('hasDisabilityCover');
    }
  });

  it.each(['depChildren', 'depPartner', 'depAdult'] as const)(
    '%s alone puts life insurance on the list (FAM-16)',
    (key) => {
      const v = checklistFor({ ...base, [key]: true });
      expect(v.hasDependents).toBe(true);
      expect(v.insurance).toContain('hasLifeCover');
    }
  );

  it('caring for a parent changes the list but adds no guardian item', () => {
    const v = checklistFor({ ...base, depAdult: true });
    expect(v.total).toBe(9);
    expect(v.estate).not.toContain('hasGuardian');
  });

  it('children add both life insurance and a guardian, right after the will', () => {
    const v = checklistFor({ ...base, depChildren: true });
    expect(v.estate.slice(0, 2)).toEqual(['hasWill', 'hasGuardian']);
    expect(v.insurance[1]).toBe('hasLifeCover');
    expect(v.total).toBe(10);
  });

  it('counts only items on screen: a ticked item that is hidden does not count', () => {
    const ticked = { ...base, hasLifeCover: true, hasGuardian: true, hasWill: true };
    expect(checklistFor(ticked).done).toBe(1);
    expect(checklistFor({ ...ticked, depChildren: true }).done).toBe(3);
  });
});

describe('checklistFor: auto insurance only for a household with a car', () => {
  it('shows auto cover when the household drives, after home or renters cover', () => {
    expect(checklistFor(base).insurance).not.toContain('hasAutoCover');
    const v = checklistFor({ ...base, drives: true });
    expect(v.insurance.indexOf('hasAutoCover')).toBe(v.insurance.indexOf('hasPropertyCover') + 1);
  });
});
