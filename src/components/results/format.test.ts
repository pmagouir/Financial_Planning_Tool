import { describe, it, expect } from 'vitest';
import { formatAxis, formatCurrency, formatLarge, formatMonthly, formatPercent } from './format';
import { confidenceZone, oddsOutOfTen, successPhrase } from './confidence';

// QA-R-01 / QA-R-19: one formatter set; no raw floats, "$NaN", "$-500" or "$1000K" anywhere.
const NON_FINITE = [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY];
const SWEEP = [
  0, -0, 0.4, -0.4, 0.5, 1, 40.108542982406995, 523.444482413554, 999.4, 999.5, 999.999, 1234.5,
  9999.4, 9999.6, 12_345, 840_000, 999_499, 999_600, 1_499_999, 6_281_330_000, 2.5e9, 1e15, -500,
  -2_500_000, -0.0001,
];

describe('formatters: class-wide properties', () => {
  const all = { formatCurrency, formatLarge, formatAxis, formatMonthly };
  it.each(Object.entries(all))(
    '%s never prints a long decimal, NaN, Infinity or "$-"',
    (_n, fn) => {
      for (const v of SWEEP) {
        const out = fn(v);
        expect(out, String(v)).not.toMatch(/\d\.\d{3,}/);
        expect(out, String(v)).not.toMatch(/NaN|Infinity|undefined|\$-/);
        expect(out, String(v)).not.toMatch(/1000[KkM]/);
        if (v < 0 && Math.round(Math.abs(v)) > 0) expect(out.startsWith('-$')).toBe(true);
      }
    }
  );

  it.each(Object.entries({ ...all, formatPercent }))(
    '%s returns a dash for non-finite input',
    (_n, fn) => {
      for (const v of NON_FINITE) expect(fn(v)).toBe('—');
    }
  );
});

describe('formatCurrency', () => {
  it.each([
    [0, '$0'],
    [-0.4, '$0'],
    [999.5, '$1,000'],
    [1234.5, '$1,235'],
    [-500, '-$500'],
    [2_500_000, '$2,500,000'],
  ])('%f → %s', (v, out) => expect(formatCurrency(v)).toBe(out));
});

describe('formatMonthly', () => {
  it.each([
    [1234.4, '$1,234/mo'],
    [40.108542982406995, '$40/mo'],
    [0, '$0/mo'],
    [-618.04, '-$618/mo'],
  ])('%f → %s', (v, out) => expect(formatMonthly(v)).toBe(out));
});

describe('formatLarge', () => {
  it.each([
    [589.0681450466188, '$589'],
    [999.999, '$1,000'],
    [1499, '$1,499'],
    [9999.4, '$9,999'],
    [9999.6, '$10K'],
    [840_000, '$840K'],
    [999_499, '$999K'],
    [999_600, '$1.00M'],
    [1_620_000, '$1.62M'],
    [6_281_330_000, '$6.28B'],
    [2.5e9, '$2.50B'],
    [-500, '-$500'],
    [-2_500_000, '-$2.50M'],
    [0, '$0'],
  ])('%f → %s', (v, out) => expect(formatLarge(v)).toBe(out));
});

describe('formatAxis', () => {
  it.each([
    [200, '$200'],
    [999.6, '$1k'],
    [840_000, '$840k'],
    [999_600, '$1.0M'],
    [12_000_000_000, '$12.0B'],
    [-1_600_000, '-$1.6M'],
    [0, '$0'],
  ])('%f → %s', (v, out) => expect(formatAxis(v)).toBe(out));
});

describe('formatPercent', () => {
  it.each([
    [73.04, '73.0%'],
    [0, '0.0%'],
    [-0.04, '0.0%'],
    [100, '100.0%'],
  ])('%f → %s', (v, out) => expect(formatPercent(v)).toBe(out));
});

// ENG-V-05 / QA-R-09: a sampled success rate never reads as certain.
describe('successPhrase', () => {
  it.each([
    [0.999, 'more than 95 in 100', '>95%'],
    [1, 'more than 95 in 100', '>95%'],
    [0.951, 'more than 95 in 100', '>95%'],
    [0.95, 'about 9 in 10', '95%'],
    [0.85, 'about 9 in 10', '85%'],
    [0.73, 'about 7 in 10', '73%'],
    [0.06, 'about 1 in 10', '6%'],
    [0.049, 'fewer than 5 in 100', '<5%'],
    [0, 'fewer than 5 in 100', '<5%'],
  ])('%f → %s / %s', (p, odds, pct) => expect(successPhrase(p)).toEqual({ odds, pct }));

  it('never says 10 in 10 or 0 in 10 for any rate strictly between 0 and 1', () => {
    for (let k = 1; k < 1000; k++) {
      const { odds, pct } = successPhrase(k / 1000);
      expect(odds).not.toMatch(/\b(10|0) in 10\b/);
      expect(pct).not.toBe('100%');
      expect(pct).not.toBe('0%');
    }
  });

  it('returns a dash for a non-finite rate', () => {
    expect(successPhrase(Number.NaN)).toEqual({ odds: '—', pct: '—' });
  });
});

describe('oddsOutOfTen (deprecated)', () => {
  it('returns 10 only at 100 and 0 only at 0', () => {
    expect(oddsOutOfTen(100)).toBe(10);
    expect(oddsOutOfTen(0)).toBe(0);
    for (let pct = 1; pct < 100; pct++) {
      expect(oddsOutOfTen(pct)).toBeGreaterThanOrEqual(1);
      expect(oddsOutOfTen(pct)).toBeLessThanOrEqual(9);
    }
  });
});

describe('confidenceZone', () => {
  it('the healthy zone says it assumes the plan is revisited (RET-10)', () => {
    expect(confidenceZone(80).message).toMatch(/revisit and adjust the plan/);
    expect(confidenceZone(80).tone).toBe('healthy');
  });

  it.each([
    [95, 'above'],
    [90, 'above'],
    [89, 'healthy'],
    [75, 'healthy'],
    [74, 'below'],
    [60, 'below'],
    [59, 'fragile'],
  ])('%i%% → %s', (pct, tone) => expect(confidenceZone(pct).tone).toBe(tone));
});
