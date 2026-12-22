import { describe, it, expect, beforeEach, vi } from 'vitest';

// Storage hardening (QA-R-03, QA-R-06, QA-R-12, QA-R-17, ENG-27). Every case seeds localStorage,
// then imports a FRESH copy of the store, because the load runs once at import.
const CURRENT_YEAR = new Date().getFullYear();

async function freshStore() {
  vi.resetModules();
  const plan = await import('./financialPlan');
  const data = await import('./planData');
  return { ...plan, ...data };
}

beforeEach(() => {
  localStorage.clear();
});

describe('load: corrupted values never stop the store from loading', () => {
  it.each([
    ['non-JSON text', 'rent', '2,000', 0],
    ['empty string', 'rent', '', 0],
    ['wrong type (string)', 'rent', '"abc"', 0],
    ['wrong type (boolean in a number)', 'pension', 'true', 0],
    ['null (what NaN serializes to)', 'inflation', 'null', 3],
    ['1e999 (Infinity)', 'currentPortfolio', '1e999', 0],
    ['negative money', 'rent', '-500', 0],
    ['out-of-range rate', 'annualReturn', '-150', 7],
    ['fractional year', 'retDuration', '25.5', 30],
    ['number in a boolean', 'hasModifiedContrib', '1', false],
    ['an object', 'retYear', '{"a":1}', 2049],
  ])('%s → default, listed as repaired', async (_label, key, raw, expected) => {
    localStorage.setItem(`finplan:${key}`, raw);
    localStorage.setItem('finplan:otherIncome', '2400'); // a good neighbor survives
    const s = await freshStore();
    const v = s.inputs.get() as unknown as Record<string, unknown>;
    expect(v[key]).toBe(expected);
    expect(s.lastLoadRepairs()).toEqual([key]);
    expect(v.otherIncome).toBe(2400);
    expect(s.results.get().resultsValid).toBe(true);
    // The bad value is rewritten once with the valid one.
    expect(JSON.parse(localStorage.getItem(`finplan:${key}`) as string)).toEqual(expected);
  });

  it('a non-JSON value falls back to the exact default', async () => {
    localStorage.setItem('finplan:annualReturn', 'seven');
    const s = await freshStore();
    expect(s.inputs.get().annualReturn).toBe(7);
  });

  it('unknown keys are ignored and never enter the plan', async () => {
    localStorage.setItem('finplan:schema', 'v2');
    localStorage.setItem('finplan:notAField', '123');
    localStorage.setItem('finplan:rent', '1800');
    const s = await freshStore();
    const v = s.inputs.get() as unknown as Record<string, unknown>;
    expect(v.notAField).toBeUndefined();
    expect(v.schema).toBeUndefined();
    expect(v.rent).toBe(1800);
    expect(s.lastLoadRepairs()).toEqual([]);
  });

  it('missing keys take their defaults without a repair notice', async () => {
    const s = await freshStore();
    expect(s.inputs.get().takeHomePay).toBe(5000);
    expect(s.lastLoadRepairs()).toEqual([]);
  });

  it('valid saved values load with their types', async () => {
    localStorage.setItem('finplan:retYear', String(CURRENT_YEAR + 20));
    localStorage.setItem('finplan:hasModifiedContrib', 'true');
    localStorage.setItem('finplan:monthlyContrib', '1234.5');
    const s = await freshStore();
    const v = s.inputs.get();
    expect(v.retYear).toBe(CURRENT_YEAR + 20);
    expect(v.hasModifiedContrib).toBe(true);
    expect(v.monthlyContrib).toBe(1234.5);
  });

  it('a retirement year that has passed moves to this year', async () => {
    localStorage.setItem('finplan:retYear', String(CURRENT_YEAR - 1));
    const s = await freshStore();
    expect(s.inputs.get().retYear).toBe(CURRENT_YEAR);
    expect(s.lastLoadRepairs()).toEqual(['retYear']);
  });

  it('a chosen survivor year that has passed moves to this year (Stage 4.4)', async () => {
    localStorage.setItem('finplan:survivorYear', String(CURRENT_YEAR - 3));
    localStorage.setItem('finplan:hasPartner', 'true');
    localStorage.setItem('finplan:partnerAge', '62');
    localStorage.setItem('finplan:partnerSocialSecurity', '14000');
    const s = await freshStore();
    const v = s.inputs.get();
    expect(v.survivorYear).toBe(CURRENT_YEAR);
    expect(v.hasPartner).toBe(true);
    expect(v.partnerAge).toBe(62);
    expect(v.partnerSocialSecurity).toBe(14000);
    expect(s.lastLoadRepairs()).toEqual(['survivorYear']);
  });

  it('partner fields out of range fall back to their defaults', async () => {
    localStorage.setItem('finplan:partnerAge', '7');
    localStorage.setItem('finplan:survivorYear', '2026.5');
    const s = await freshStore();
    expect(s.inputs.get().partnerAge).toBe(0);
    expect(s.inputs.get().survivorYear).toBe(0);
  });

  it('writes the schema version', async () => {
    await freshStore();
    expect(localStorage.getItem('finplan:schemaVersion')).toBe('10');
  });
});

describe('cross-tab events', () => {
  it('a cross-tab clear (null key) resets this tab to defaults and results keep computing', async () => {
    localStorage.setItem('finplan:rent', '2000');
    const s = await freshStore();
    expect(s.inputs.get().rent).toBe(2000);
    const seen: number[] = [];
    const unsub = s.results.subscribe((r) => seen.push(r.requiredPortfolio));
    localStorage.clear();
    window.dispatchEvent(new StorageEvent('storage', { key: null, storageArea: localStorage }));
    expect(s.inputs.get().rent).toBe(0);
    expect(s.inputs.get().retYear).toBe(2049);
    expect(s.results.get().resultsValid).toBe(true);
    // The store is not wedged: a later write still notifies and recomputes.
    const before = seen.length;
    s.inputs.setKey('hasModifiedRetirement', true);
    s.inputs.setKey('retHousing', 3000);
    expect(seen.length).toBeGreaterThan(before);
    expect(s.results.get().requiredPortfolio).toBeGreaterThan(0);
    unsub();
  });

  it('a valid value from another tab is applied; an invalid one is ignored', async () => {
    const s = await freshStore();
    const send = (key: string, newValue: string | null) =>
      window.dispatchEvent(
        new StorageEvent('storage', { key: `finplan:${key}`, newValue, storageArea: localStorage })
      );
    send('pension', '12000');
    expect(s.inputs.get().pension).toBe(12000);
    send('pension', 'garbage');
    expect(s.inputs.get().pension).toBe(12000);
    send('pension', null);
    expect(s.inputs.get().pension).toBe(0);
    send('mystery', '5');
    expect((s.inputs.get() as unknown as Record<string, unknown>).mystery).toBeUndefined();
  });
});

describe('writes', () => {
  it('a storage write that throws keeps the in-memory update (QA-R-17)', async () => {
    const s = await freshStore();
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    s.inputs.setKey('rent', 9999);
    spy.mockRestore();
    expect(s.inputs.get().rent).toBe(9999);
    expect(s.storageHealthy()).toBe(false);
  });

  it('setRetirementSpend keeps the first change (flag before value, QA-R-02)', async () => {
    const s = await freshStore();
    s.inputs.setKey('rent', 1873);
    expect(s.inputs.get().retHousing).toBe(1873);
    s.setRetirementSpend('retHousing', 1900);
    expect(s.inputs.get().retHousing).toBe(1900);
    expect(s.inputs.get().hasModifiedRetirement).toBe(true);
    s.inputs.setKey('rent', 2500); // later Step 1 edits no longer overwrite it
    expect(s.inputs.get().retHousing).toBe(1900);
    s.restoreSuggestedRetirementSpending();
    expect(s.inputs.get().retHousing).toBe(2500);
  });

  it('setMonthlyContribution keeps the hand-entered value; restoreStep1Contribution undoes it', async () => {
    const s = await freshStore();
    s.inputs.setKey('k401', 700);
    s.setMonthlyContribution(2500);
    expect(s.inputs.get().monthlyContrib).toBe(2500);
    s.inputs.setKey('k401', 800);
    expect(s.inputs.get().monthlyContrib).toBe(2500);
    s.restoreStep1Contribution();
    expect(s.inputs.get().monthlyContrib).toBe(800);
  });
});

describe('export, import, reset', () => {
  it('keeps verified employer money separate from an unknown amount across exports and older imports', async () => {
    const s = await freshStore();
    s.inputs.setKey('employerMatch', 150);
    s.inputs.setKey('employerUnknown', true);
    const saved = s.exportPlan();
    s.resetPlan();
    expect(s.inputs.get().employerUnknown).toBe(false);
    expect(s.importPlan(saved)).toEqual({ ok: true });
    expect(s.inputs.get().employerUnknown).toBe(true);
    expect(s.inputs.get().employerMatch).toBe(150);
    expect(
      s.importPlan(JSON.stringify({ schemaVersion: 8, inputs: { employerMatch: 75 } }))
    ).toEqual({ ok: true });
    expect(s.inputs.get().employerUnknown).toBe(false);
    expect(s.inputs.get().employerMatch).toBe(75);
  });
  it('export → reset → import round-trips the whole plan', async () => {
    const s = await freshStore();
    s.inputs.setKey('rent', 2100);
    s.inputs.setKey('k401', 600);
    s.setRetirementSpend('retDining', 333);
    const before = s.inputs.get();
    const text = s.exportPlan();
    const parsed = JSON.parse(text);
    expect(parsed.schemaVersion).toBe(10);
    expect(typeof parsed.exportedAt).toBe('string');
    expect(Object.keys(parsed.inputs)).toHaveLength(Object.keys(before).length);

    s.resetPlan();
    expect(s.inputs.get().rent).toBe(0);
    expect(localStorage.getItem('finplan:rent')).toBe('0');

    expect(s.importPlan(text)).toEqual({ ok: true });
    expect(s.inputs.get()).toEqual(before);
    expect(localStorage.getItem('finplan:retDining')).toBe('333');
  });

  it('the insurance and estate checklist persists, exports, imports and deletes with the plan', async () => {
    let s = await freshStore();
    s.inputs.setKey('depChildren', true);
    s.inputs.setKey('hasDisabilityCover', true);
    s.inputs.setKey('hasGuardian', true);
    expect(localStorage.getItem('finplan:depChildren')).toBe('true');

    // A reload reads the ticks back.
    s = await freshStore();
    expect(s.inputs.get().depChildren).toBe(true);
    expect(s.inputs.get().hasGuardian).toBe(true);
    expect(s.lastLoadRepairs()).toEqual([]);

    const text = s.exportPlan();
    expect(JSON.parse(text).inputs.hasDisabilityCover).toBe(true);
    s.resetPlan();
    expect(s.inputs.get().hasGuardian).toBe(false);
    expect(localStorage.getItem('finplan:hasGuardian')).toBe('false');
    expect(s.importPlan(text)).toEqual({ ok: true });
    expect(s.inputs.get().depChildren).toBe(true);
    expect(s.inputs.get().hasDisabilityCover).toBe(true);
  });

  it('a version-2 file with no checklist keys imports with every item unticked', async () => {
    const s = await freshStore();
    s.inputs.setKey('hasWill', true);
    expect(s.importPlan(JSON.stringify({ schemaVersion: 2, inputs: { rent: 900 } }))).toEqual({
      ok: true,
    });
    expect(s.inputs.get().hasWill).toBe(false);
    expect(s.inputs.get().rent).toBe(900);
  });

  it('a non-boolean checklist value is rejected on import and repaired on load', async () => {
    let s = await freshStore();
    const res = s.importPlan(JSON.stringify({ schemaVersion: 3, inputs: { hasWill: 'yes' } }));
    expect(res.ok).toBe(false);
    localStorage.setItem('finplan:depAdult', '1');
    s = await freshStore();
    expect(s.inputs.get().depAdult).toBe(false);
    expect(s.lastLoadRepairs()).toEqual(['depAdult']);
  });

  it('reset removes unknown finplan keys too', async () => {
    localStorage.setItem('finplan:legacyThing', '1');
    localStorage.setItem('other:keep', '1');
    const s = await freshStore();
    s.resetPlan();
    expect(localStorage.getItem('finplan:legacyThing')).toBeNull();
    expect(localStorage.getItem('other:keep')).toBe('1');
  });

  it.each([
    ['not JSON', 'hello'],
    ['no version', JSON.stringify({ inputs: { rent: 1 } })],
    ['newer version', JSON.stringify({ schemaVersion: 11, inputs: { rent: 1 } })],
    ['inputs missing', JSON.stringify({ schemaVersion: 1 })],
    ['a bad value', JSON.stringify({ schemaVersion: 1, inputs: { rent: 'abc' } })],
    ['an out-of-range value', JSON.stringify({ schemaVersion: 1, inputs: { annualReturn: 50 } })],
    ['a null', JSON.stringify({ schemaVersion: 1, inputs: { inflation: null } })],
  ])('import rejects %s and changes nothing', async (_label, text) => {
    const s = await freshStore();
    s.inputs.setKey('rent', 1500);
    const before = s.inputs.get();
    const res = s.importPlan(text);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error).toMatch(/Nothing was changed\.$/);
    expect(s.inputs.get()).toEqual(before);
  });

  it('import fills missing keys with defaults and ignores unknown keys', async () => {
    const s = await freshStore();
    s.inputs.setKey('pension', 9000);
    const res = s.importPlan(
      JSON.stringify({ schemaVersion: 1, inputs: { rent: 1200, extra: 5 } })
    );
    expect(res).toEqual({ ok: true });
    const v = s.inputs.get() as unknown as Record<string, unknown>;
    expect(v.rent).toBe(1200);
    expect(v.pension).toBe(0);
    expect(v.extra).toBeUndefined();
  });

  it('a version-2 plan imports with the Stage 4.2 keys at their defaults', async () => {
    const s = await freshStore();
    const res = s.importPlan(JSON.stringify({ schemaVersion: 2, inputs: { rent: 1500 } }));
    expect(res).toEqual({ ok: true });
    const v = s.inputs.get();
    expect(v.rent).toBe(1500);
    expect(v.cashSavings).toBe(0);
    expect(v.incomeVaries).toBe(false);
    expect(v.debts).toEqual([]);
    expect(v.debtExtra).toBe(0);
    expect(v.debtSnowball).toBe(false);
    expect(v.shortTermGoals).toBe(0);
  });
});

// ── Debt list (canonical §13): each stored entry is validated ──
describe('debts: stored entries are validated one by one', () => {
  const good = { id: 'card', name: 'Card', balance: 3000, apr: 24, minPayment: 90 };

  it('a good list loads unchanged', async () => {
    localStorage.setItem('finplan:debts', JSON.stringify([good]));
    const s = await freshStore();
    expect(s.inputs.get().debts).toEqual([good]);
    expect(s.lastLoadRepairs()).toEqual([]);
  });

  it.each([
    ['a negative balance', { ...good, balance: -1 }],
    ['an APR above 60', { ...good, apr: 61 }],
    ['a string minimum', { ...good, minPayment: '90' }],
    ['a missing id', { name: 'X', balance: 1, apr: 1, minPayment: 1 }],
    ['a bad id', { ...good, id: 'has space' }],
    ['a long name', { ...good, name: 'x'.repeat(61) }],
    ['null', null],
    ['an array', [1, 2]],
  ])('drops %s and keeps the good entries (a repair)', async (_label, bad) => {
    localStorage.setItem('finplan:debts', JSON.stringify([good, bad]));
    const s = await freshStore();
    expect(s.inputs.get().debts).toEqual([good]);
    expect(s.lastLoadRepairs()).toEqual(['debts']);
    expect(JSON.parse(localStorage.getItem('finplan:debts')!)).toEqual([good]);
  });

  it('drops repeated ids and anything past 20 entries', async () => {
    const many = Array.from({ length: 25 }, (_, k) => ({ ...good, id: `d${k}` }));
    localStorage.setItem('finplan:debts', JSON.stringify([good, good, ...many]));
    const s = await freshStore();
    expect(s.inputs.get().debts).toHaveLength(20);
    expect(s.inputs.get().debts.filter((d) => d.id === 'card')).toHaveLength(1);
  });

  it('a list that is not an array falls back to no debts', async () => {
    localStorage.setItem('finplan:debts', JSON.stringify({ card: good }));
    const s = await freshStore();
    expect(s.inputs.get().debts).toEqual([]);
    expect(s.lastLoadRepairs()).toEqual(['debts']);
  });

  it('import rejects a debts value that is not a list, and round-trips a good one', async () => {
    const s = await freshStore();
    const bad = s.importPlan(JSON.stringify({ schemaVersion: 4, inputs: { debts: 'card' } }));
    expect(bad.ok).toBe(false);
    s.inputs.setKey('debts', [good]);
    s.inputs.setKey('debtExtra', 200);
    const text = s.exportPlan();
    s.resetPlan();
    expect(s.importPlan(text)).toEqual({ ok: true });
    expect(s.inputs.get().debts).toEqual([good]);
    expect(s.inputs.get().debtExtra).toBe(200);
  });

  it('add, update and remove write a new list each time', async () => {
    const s = await freshStore();
    const id = s.addDebt()!;
    expect(s.inputs.get().debts).toEqual([
      { id, name: 'Credit card', balance: 0, apr: 22.36, minPayment: 0 },
    ]);
    s.updateDebt(id, { balance: 1500, name: 'Visa' });
    expect(s.inputs.get().debts[0]).toMatchObject({ name: 'Visa', balance: 1500 });
    expect(JSON.parse(localStorage.getItem('finplan:debts')!)[0].balance).toBe(1500);
    const second = s.addDebt()!;
    expect(s.inputs.get().debts[1].name).toBe('Debt 2');
    s.removeDebt(id);
    expect(s.inputs.get().debts.map((d) => d.id)).toEqual([second]);
  });

  it('the engine survives a wrongly typed debts value written straight to the map', async () => {
    const s = await freshStore();
    s.inputs.setKey('debts', 'oops' as never);
    expect(s.results.get().debt.count).toBe(0);
    expect(s.results.get().resultsValid).toBe(true);
  });
});

describe('planned changes in saving persist safely', () => {
  it('round-trips, caps at three, and drops a corrupt entry without losing the rest', async () => {
    const s = await freshStore();
    for (let n = 0; n < 5; n++) s.addContribPhase();
    expect(s.inputs.get().contribPhases).toHaveLength(3);
    const first = s.inputs.get().contribPhases[0];
    s.updateContribPhase(first.id, { monthly: 250 });
    s.removeContribPhase(s.inputs.get().contribPhases[2].id);
    const before = s.inputs.get().contribPhases;
    const text = s.exportPlan();
    s.resetPlan();
    expect(s.inputs.get().contribPhases).toEqual([]);
    expect(s.importPlan(text)).toEqual({ ok: true });
    expect(s.inputs.get().contribPhases).toEqual(before);

    localStorage.setItem(
      'finplan:contribPhases',
      JSON.stringify([first, { id: 'x', year: 'soon', monthly: 1 }])
    );
    const again = await freshStore();
    expect(again.inputs.get().contribPhases).toEqual([first]);
  });
});
