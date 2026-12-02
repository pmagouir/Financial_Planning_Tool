import { describe, expect, it } from 'vitest';
import { compoundSchedule } from './compound';

describe('compoundSchedule (canonical §3 engine, shared by the demo and the calculator)', () => {
  it('$500/mo for 30 years at 7% equals the end-of-month annuity at the effective monthly rate', () => {
    const m = Math.pow(1.07, 1 / 12) - 1;
    const closed = (500 * (Math.pow(1 + m, 360) - 1)) / m;
    const last = compoundSchedule(0, 500, 0.07, 30)[30];
    expect(last.total).toBeCloseTo(closed, 6);
    expect(last.principal).toBe(180_000);
    expect(last.interest).toBeCloseTo(closed - 180_000, 6);
  });

  it('a lump sum alone grows to 1.07^25: $100k → $542,743.26 (canonical §5)', () => {
    expect(compoundSchedule(100_000, 0, 0.07, 25)[25].total).toBeCloseTo(542_743.26, 1);
  });

  it('row 0 is the starting balance and rows run 0..years', () => {
    const rows = compoundSchedule(1000, 100, 0.05, 3);
    expect(rows.map((r) => r.year)).toEqual([0, 1, 2, 3]);
    expect(rows[0]).toEqual({ year: 0, principal: 1000, interest: 0, total: 1000 });
  });
});
