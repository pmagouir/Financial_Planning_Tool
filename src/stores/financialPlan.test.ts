import { describe, it, expect, beforeEach } from 'vitest';
import { inputs, results, socialSecurityImpact } from './financialPlan';

// jsdom localStorage starts empty, so inputs initializes to its defaults at import.
// Capture that baseline and reset to it before every test for isolation. The canonical §5
// reference values are before fees, so the baseline sets the yearly cost to 0; the fee is
// tested on its own below (S2.3).
const CURRENT_YEAR = new Date().getFullYear();
const BASE = { ...inputs.get(), annualFee: 0 };

beforeEach(() => {
  localStorage.clear();
  inputs.set({ ...BASE });
});

// ── Reference values (canonical §5) — all independently validated in WolframAlpha ──
describe('canonical reference values', () => {
  it('inflation multiplier: 3% over 25 years = 2.093778', () => {
    inputs.setKey('inflation', 3);
    inputs.setKey('retYear', CURRENT_YEAR + 25);
    expect(results.get().inflationMult).toBeCloseTo(2.093778, 5);
  });

  it('withdrawal-rate curve hits its sourced anchors (canonical §1, S2.1)', () => {
    inputs.setKey('withdrawalRate', 0); // auto
    const at = (years: number) => {
      inputs.setKey('retDuration', years);
      return results.get().withdrawalRate;
    };
    expect(at(20)).toBeCloseTo(0.05, 10);
    expect(at(30)).toBeCloseTo(0.04, 10);
    expect(at(35)).toBeCloseTo(0.035, 10);
    expect(at(40)).toBeCloseTo(0.033, 10);
    expect(at(10)).toBeCloseTo(0.06, 10); // flat below 15 years
    expect(at(60)).toBeCloseTo(0.03, 10); // flat beyond 50 years
    expect(at(32)).toBeCloseTo(0.038, 10); // interpolated between 30 and 35
  });

  it('RET-01: the curve is non-increasing with no one-year cliff', () => {
    inputs.setKey('withdrawalRate', 0);
    let prev = Infinity;
    for (let years = 10; years <= 60; years++) {
      inputs.setKey('retDuration', years);
      const rate = results.get().withdrawalRate * 100;
      expect(rate).toBeLessThanOrEqual(prev + 1e-12);
      // the steepest sourced segment (15→20 years) falls 0.2 points a year; no step is larger
      if (prev !== Infinity) expect(prev - rate).toBeLessThanOrEqual(0.2 + 1e-9);
      prev = rate;
    }
  });

  it('the Number: $60k/yr spend, $18k SS, 3% inflation, 25y, 4% WR = $2,198,466.83', () => {
    inputs.setKey('hasModifiedRetirement', true); // stop the smart-default subscriber
    (
      [
        'retHousing',
        'retTransport',
        'retGroceries',
        'retHealth',
        'retChild',
        'retIns',
        'retDebt',
        'retEnt',
        'retDining',
        'retPersonal',
        'retMisc',
      ] as const
    ).forEach((k) => inputs.setKey(k, 0));
    inputs.setKey('retHousing', 5000); // $60k/yr
    inputs.setKey('socialSecurity', 18000);
    inputs.setKey('inflation', 3);
    inputs.setKey('retDuration', 25);
    inputs.setKey('retYear', CURRENT_YEAR + 25);
    inputs.setKey('withdrawalRate', 4); // the locked value is defined at a 4% rate
    expect(results.get().requiredPortfolio).toBeCloseTo(2198466.83, 1);
  });

  it('FV lump sum: PV $100k, 7%, 25y, no contributions = $542,743.26', () => {
    inputs.setKey('currentPortfolio', 100000);
    inputs.setKey('monthlyContrib', 0);
    inputs.setKey('annualReturn', 7);
    inputs.setKey('retYear', CURRENT_YEAR + 25);
    inputs.setKey('contribStopYear', 0);
    expect(results.get().projectedPortfolio).toBeCloseTo(542743.26, 1);
  });

  it('projectedPortfolio: PV $100k + $1,000/mo, g 3%, r 7%, 25y = $1,574,534.16', () => {
    inputs.setKey('currentPortfolio', 100000);
    inputs.setKey('monthlyContrib', 1000);
    inputs.setKey('annualReturn', 7);
    inputs.setKey('contribIncrease', 3);
    inputs.setKey('retYear', CURRENT_YEAR + 25);
    inputs.setKey('contribStopYear', 0);
    expect(results.get().projectedPortfolio).toBeCloseTo(1574534.16, 1);
  });
});

// ── errors.md regression suite — one test per closed row ──
describe('errors.md regression suite', () => {
  it('row 2 (single engine): projectedPortfolio and the net-worth peak agree', () => {
    inputs.setKey('currentPortfolio', 100000);
    inputs.setKey('monthlyContrib', 1000);
    inputs.setKey('annualReturn', 7);
    inputs.setKey('contribIncrease', 3);
    inputs.setKey('retYear', CURRENT_YEAR + 25);
    inputs.setKey('contribStopYear', 0);
    const r = results.get();
    const preRetirement = r.netWorthData.filter((d) => d.phase === 'Pre-Retirement');
    const netWorthPeak = preRetirement[preRetirement.length - 1].netWorth;
    // Net-worth accumulation reuses the single engine, so its peak == projectedPortfolio.
    expect(netWorthPeak).toBeCloseTo(r.projectedPortfolio, 6);
  });

  it('row 3 (persistence): a changed input writes through to localStorage', () => {
    inputs.setKey('currentPortfolio', 123456);
    expect(localStorage.getItem('finplan:currentPortfolio')).toBe('123456');
  });

  it('row 8 (no special-case r==g branch): projectedPortfolio is continuous & monotonic as g crosses r', () => {
    // The dead `r == g` branch (old financialPlan.ts:132-151, where the if/else ran identical
    // loops and the promised closed form was never implemented) was removed by the single-engine
    // rewrite (commit 72414b6). projectAccumulation now uses ONE month-by-month loop with no
    // branch on r vs g. This is a property test, not a value test, because the defect was the
    // existence of a divergent branch: a re-introduced special-case at g==r would surface as a
    // discontinuity (a jump) or a break in monotonicity right at the boundary.
    inputs.setKey('currentPortfolio', 100000);
    inputs.setKey('monthlyContrib', 1000);
    inputs.setKey('annualReturn', 7); // r = 7%
    inputs.setKey('retYear', CURRENT_YEAR + 25);
    inputs.setKey('contribStopYear', 0);

    inputs.setKey('contribIncrease', 6.99);
    const below = results.get().projectedPortfolio;
    inputs.setKey('contribIncrease', 7.0); // g == r exactly — the old branch's trigger
    const atRG = results.get().projectedPortfolio;
    inputs.setKey('contribIncrease', 7.01);
    const above = results.get().projectedPortfolio;

    expect(Number.isFinite(atRG)).toBe(true);
    // Strictly increasing in contribution growth, with no jump at g==r…
    expect(below).toBeLessThan(atRG);
    expect(atRG).toBeLessThan(above);
    // …and continuous: the g==r value sits on the line between its neighbors (a special-case
    // formula would deflect it off this near-linear local segment). Tolerance 1% ≫ float noise,
    // ≪ any plausible wrong-closed-form deflection.
    const midpoint = (below + above) / 2;
    expect(Math.abs(atRG - midpoint) / atRG).toBeLessThan(0.01);
  });

  it('row 7 (monthlyContrib guard): a hand-entered contribution survives a later Step 1 investment change', () => {
    // Half 1 — the smart default still seeds: with no manual override, the Step 1 investment
    // sum syncs into monthlyContrib (proves the row-7 guard did not over-gate the seed).
    inputs.setKey('k401', 1000);
    expect(inputs.get().monthlyContrib).toBe(1000);

    // User hand-enters a different contribution in Step 4. The UI sets the flag BEFORE the value
    // (so the synchronous subscriber sees intent and skips the sync) — mirror that order here.
    inputs.setKey('hasModifiedContrib', true);
    inputs.setKey('monthlyContrib', 2500);
    expect(inputs.get().monthlyContrib).toBe(2500);

    // Half 2 — the guard holds: revisiting Step 1 and bumping an investment must NOT clobber
    // the hand-entered value. Before the fix this re-synced monthlyContrib to the new total.
    inputs.setKey('k401', 1500); // totalInvest changes to 1500
    expect(inputs.get().monthlyContrib).toBe(2500); // intent wins
  });

  it('row 16 (zero-target trigger): an unentered plan has no target, so the UI must not show "funded"', () => {
    // Default state: retirement-spend sliders all $0 (the smart-default seed from an empty Step 1)
    // and SS $18k. annualRetSpend === 0 → requiredPortfolio === 0. This is the exact state Step 4
    // and Step 5 must detect (planReady = res.annualRetSpend > 0) and render a prompt for, instead
    // of the falsely reassuring "$0 / 100% of target / Surplus / 100% success." We lock the engine
    // trigger here; the prompt rendering itself is confirmed in Claude_Preview (recorded in the audit).
    const r0 = results.get();
    expect(r0.annualRetSpend).toBe(0);
    expect(r0.requiredPortfolio).toBe(0);

    // Entering any retirement spending flips it to a real, fundable target (planReady → true).
    inputs.setKey('hasModifiedRetirement', true);
    inputs.setKey('retHousing', 3000);
    const r1 = results.get();
    expect(r1.annualRetSpend).toBeGreaterThan(0);
    expect(r1.requiredPortfolio).toBeGreaterThan(0);
  });
});

// ── Edge cases ──
describe('edge cases', () => {
  it('retYear == currentYear: projectedPortfolio == currentPortfolio, no NaN', () => {
    inputs.setKey('currentPortfolio', 50000);
    inputs.setKey('monthlyContrib', 1000);
    inputs.setKey('retYear', CURRENT_YEAR);
    const r = results.get();
    expect(r.yearsToRet).toBe(0);
    expect(r.projectedPortfolio).toBe(50000);
    expect(Number.isFinite(r.requiredPortfolio)).toBe(true);
  });
});

// ── Monte Carlo (canonical §10) — the stochastic layer ──
describe('Monte Carlo (canonical §10)', () => {
  function setReferenceAccumulation() {
    inputs.setKey('currentPortfolio', 100000);
    inputs.setKey('monthlyContrib', 1000);
    inputs.setKey('contribIncrease', 3);
    inputs.setKey('annualReturn', 7);
    inputs.setKey('inflation', 3);
    inputs.setKey('retYear', CURRENT_YEAR + 25);
  }

  it('is seeded → deterministic: identical inputs give the identical success rate', () => {
    setReferenceAccumulation();
    const a = results.get().successProbability;
    inputs.setKey('annualReturn', 5); // perturb
    inputs.setKey('annualReturn', 7); // restore
    expect(results.get().successProbability).toBe(a);
  });

  it('successProbability is a valid probability in [0,1]', () => {
    setReferenceAccumulation();
    const p = results.get().successProbability;
    expect(p).toBeGreaterThanOrEqual(0);
    expect(p).toBeLessThanOrEqual(1);
  });

  it('percentile cone is ordered p10 ≤ p50 ≤ p90 at every year, length = yearsToRet+1', () => {
    setReferenceAccumulation();
    const cone = results.get().mcCone;
    expect(cone.length).toBe(26); // years 0..25
    for (const pt of cone) {
      expect(pt.p10).toBeLessThanOrEqual(pt.p50);
      expect(pt.p50).toBeLessThanOrEqual(pt.p90);
    }
  });

  it('median sits below the deterministic mean path (lognormal skew, §10.4)', () => {
    setReferenceAccumulation();
    const r = results.get();
    expect(r.medianPortfolio).toBeGreaterThan(0);
    expect(r.medianPortfolio).toBeLessThan(r.projectedPortfolio); // median < mean
    expect(r.mcCone[r.mcCone.length - 1].p50).toBeCloseTo(r.medianPortfolio, 2);
    // Wolfram ground truth ≈ $1.30M median; wide band for N=1000 + RNG differences
    expect(r.medianPortfolio).toBeGreaterThan(1_050_000);
    expect(r.medianPortfolio).toBeLessThan(1_500_000);
  });

  it('drawdown success ≈ Wolfram ground truth for the $1M / 4% / 30-yr reference (§10.4 ≈ 73%)', () => {
    // Isolate the drawdown: retire now, $1M, no accumulation, $40k net need, 30 yrs, 5.95%/σ10%
    inputs.setKey('hasModifiedRetirement', true);
    inputs.setKey('currentPortfolio', 1_000_000);
    inputs.setKey('monthlyContrib', 0);
    inputs.setKey('retYear', CURRENT_YEAR);
    inputs.setKey('retDuration', 30);
    inputs.setKey('annualReturn', 7); // → retReturn = max(0.04, 7%×0.85) = 5.95%
    inputs.setKey('inflation', 3);
    inputs.setKey('socialSecurity', 0);
    inputs.setKey('retHousing', 40000 / 12); // annualRetSpend = $40k → netNeed = $40k
    const r = results.get();
    expect(r.yearsToRet).toBe(0);
    expect(r.successProbability).toBeGreaterThan(0.66);
    expect(r.successProbability).toBeLessThan(0.8);
  });

  it('net-worth cone spans the full lifecycle and shows depletion in weak scenarios', () => {
    inputs.setKey('currentPortfolio', 100000);
    inputs.setKey('monthlyContrib', 1000);
    inputs.setKey('annualReturn', 7);
    inputs.setKey('contribIncrease', 3);
    inputs.setKey('inflation', 3);
    inputs.setKey('retYear', CURRENT_YEAR + 25);
    inputs.setKey('retDuration', 30);
    inputs.setKey('hasModifiedRetirement', true);
    inputs.setKey('socialSecurity', 0);
    inputs.setKey('retHousing', 3500); // high net need → sequence-of-returns risk bites
    const cone = results.get().mcNetWorthCone;
    expect(cone.length).toBe(26 + 30); // (yearsToRet+1) accumulation + retDuration drawdown
    for (const pt of cone) {
      expect(pt.p10).toBeLessThanOrEqual(pt.p50);
      expect(pt.p50).toBeLessThanOrEqual(pt.p90);
    }
    const last = cone[cone.length - 1];
    expect(last.p10).toBe(0); // bottom decile depletes — now visible on the chart, not hidden
    expect(last.p90).toBeGreaterThan(0); // strong scenarios still survive
  });

  it('headline gap reads from the MEDIAN, not the deterministic mean (row 13 — one number, one story)', () => {
    setReferenceAccumulation();
    const r = results.get();
    // medianGap is median-based and matches what the UI/chart show
    expect(r.medianGap).toBeCloseTo(r.medianPortfolio - r.requiredPortfolio, 2);
    // and the median is genuinely below the deterministic mean (so headlining the mean overstated it)
    expect(r.medianPortfolio).toBeLessThan(r.projectedPortfolio);
  });

  it('row 9: a flat (non-COLA) pension funds less than the same amount as COLA Social Security', () => {
    const base = () => {
      inputs.setKey('hasModifiedRetirement', true);
      inputs.setKey('currentPortfolio', 250000);
      inputs.setKey('monthlyContrib', 1500);
      inputs.setKey('annualReturn', 7);
      inputs.setKey('contribIncrease', 3);
      inputs.setKey('inflation', 4);
      inputs.setKey('retYear', CURRENT_YEAR + 25);
      inputs.setKey('retDuration', 35);
      inputs.setKey('retHousing', 4000); // annualRetSpend = $48k
    };
    // Plan B — income as COLA'd Social Security
    base();
    inputs.setKey('socialSecurity', 22000);
    inputs.setKey('pension', 0);
    const reqB = results.get().requiredPortfolio;
    const successSS = results.get().successProbability;
    // Plan A — the same year-1 dollars as a flat (non-COLA) pension. A pension is entered as its
    // quoted amount when payments begin (proxy-fixes R2), so it is $22,000 grown to the retirement year.
    inputs.setKey('socialSecurity', 0);
    inputs.setKey('pension', 22000 * 1.04 ** 25);
    const reqA = results.get().requiredPortfolio;
    const successPension = results.get().successProbability;
    // The flat pension erodes over 35 years, so the Number is higher by the buying power lost:
    // Σ P·(1 − 1.04^−(t−1)) (math audit 2026-12-22, finding 1)…
    const P = 22000 * 1.04 ** 25;
    const lost = Array.from({ length: 35 }, (_, k) => P * (1 - 1.04 ** -k)).reduce((a, b) => a + b);
    expect(reqA).toBeGreaterThan(reqB);
    expect(reqA - reqB).toBeLessThanOrEqual(lost + 0.01); // never more than the dollars lost
    // …and with the same savings its odds are strictly lower.
    expect(successPension).toBeLessThan(successSS);
  });
});

// ── Edge-case expansion (Wave 2): drawdown, gap solver, smart defaults ──
describe('drawdown (canonical §4) edge cases', () => {
  it('netWorthData spans the full lifecycle and never goes negative', () => {
    inputs.setKey('hasModifiedRetirement', true);
    inputs.setKey('currentPortfolio', 200000);
    inputs.setKey('monthlyContrib', 1000);
    inputs.setKey('annualReturn', 7);
    inputs.setKey('inflation', 3);
    inputs.setKey('retYear', CURRENT_YEAR + 20);
    inputs.setKey('retDuration', 30);
    inputs.setKey('socialSecurity', 0);
    inputs.setKey('retHousing', 4000); // $48k/yr need
    const r = results.get();
    // length = (yearsToRet + 1) accumulation points + retDuration drawdown points
    expect(r.netWorthData.length).toBe(20 + 1 + 30);
    expect(r.netWorthData.every((d) => d.netWorth >= 0)).toBe(true);
    // the series ends in the final retirement year
    expect(r.netWorthData[r.netWorthData.length - 1].year).toBe(CURRENT_YEAR + 20 + 30);
  });

  it('a high net need depletes the deterministic portfolio to exactly 0 (floored, never negative)', () => {
    inputs.setKey('hasModifiedRetirement', true);
    inputs.setKey('currentPortfolio', 100000);
    inputs.setKey('monthlyContrib', 0);
    inputs.setKey('annualReturn', 7);
    inputs.setKey('inflation', 3);
    inputs.setKey('retYear', CURRENT_YEAR); // retire now, no accumulation
    inputs.setKey('retDuration', 30);
    inputs.setKey('socialSecurity', 0);
    inputs.setKey('retHousing', 5000); // $60k/yr drawn on a $100k portfolio → depletes fast
    const retPhase = results.get().netWorthData.filter((d) => d.phase === 'Retirement');
    expect(retPhase.every((d) => d.netWorth >= 0)).toBe(true); // floored, never negative
    expect(retPhase[retPhase.length - 1].netWorth).toBe(0); // fully depleted by the end
  });
});

describe('gap solver (canonical §3 D) edge cases', () => {
  it('is zero when the median already clears the target (a surplus needs no top-up)', () => {
    inputs.setKey('hasModifiedRetirement', true);
    inputs.setKey('currentPortfolio', 2_000_000);
    inputs.setKey('monthlyContrib', 1000);
    inputs.setKey('retYear', CURRENT_YEAR + 25);
    inputs.setKey('retHousing', 2000); // modest need
    const r = results.get();
    expect(r.medianGap).toBeGreaterThan(0); // surplus
    expect(r.monthlyShortfall).toBe(0); // nothing to add
  });

  it('is zero when there is no time left to contribute (yearsContributing 0)', () => {
    inputs.setKey('hasModifiedRetirement', true);
    inputs.setKey('currentPortfolio', 0);
    inputs.setKey('monthlyContrib', 1000);
    inputs.setKey('retYear', CURRENT_YEAR); // retire now → can't contribute
    inputs.setKey('retHousing', 4000);
    expect(results.get().monthlyShortfall).toBe(0);
  });

  it('adding the prescribed monthlyShortfall materially closes the median gap', () => {
    inputs.setKey('hasModifiedRetirement', true);
    inputs.setKey('currentPortfolio', 50000);
    inputs.setKey('monthlyContrib', 500);
    inputs.setKey('annualReturn', 7);
    inputs.setKey('contribIncrease', 3);
    inputs.setKey('inflation', 3);
    inputs.setKey('retYear', CURRENT_YEAR + 25);
    inputs.setKey('retDuration', 30);
    inputs.setKey('socialSecurity', 18000);
    inputs.setKey('retHousing', 5000); // large need → genuine shortfall
    const before = results.get();
    expect(before.medianGap).toBeLessThan(0);
    const add = before.monthlyShortfall;
    expect(add).toBeGreaterThan(0);
    // Apply the prescribed top-up and re-evaluate the same plan.
    inputs.setKey('monthlyContrib', 500 + add);
    const after = results.get();
    expect(after.medianPortfolio).toBeGreaterThan(before.medianPortfolio);
    // Solved on the simulated paths, so typing it in closes the gap exactly (finding 5).
    expect(Math.abs(after.medianGap)).toBeLessThan(1);
  });

  it('a larger shortfall prescribes a larger monthly top-up (monotonic)', () => {
    inputs.setKey('hasModifiedRetirement', true);
    inputs.setKey('currentPortfolio', 50000);
    inputs.setKey('monthlyContrib', 500);
    inputs.setKey('annualReturn', 7);
    inputs.setKey('retYear', CURRENT_YEAR + 25);
    inputs.setKey('socialSecurity', 18000);
    inputs.setKey('retHousing', 4000);
    const small = results.get().monthlyShortfall;
    inputs.setKey('retHousing', 6000); // bigger need → bigger gap
    const big = results.get().monthlyShortfall;
    expect(big).toBeGreaterThan(small);
  });
});

describe('smart defaults (canonical §2 seeding) edge cases', () => {
  it('seeds retirement spend from Step 1 at the documented ratios while unmodified', () => {
    inputs.setKey('rent', 2000); // housing component
    inputs.setKey('healthIns', 500);
    inputs.setKey('dining', 400);
    const r = inputs.get();
    expect(r.retHousing).toBe(2000); // housing = rent (+ other components 0), full ratio
    expect(r.retHealth).toBe(Math.round(500 * 1.3)); // 1.3× health
    expect(r.retDining).toBe(Math.round(400 * 0.7)); // 0.7× dining
  });

  it('stops seeding once the user has modified the retirement sliders (hasModifiedRetirement)', () => {
    inputs.setKey('hasModifiedRetirement', true);
    inputs.setKey('retHousing', 9999); // user-set
    inputs.setKey('rent', 2000); // would seed retHousing=2000, but the guard blocks the overwrite
    expect(inputs.get().retHousing).toBe(9999); // user's value preserved
  });
});

// ── Feedback round 1 (errors.md row 32): new fixed-cost categories + starter-habit FV ──
describe('feedback round 1 — phone / metro / household + starter100FV', () => {
  it('phone, metro, and household flow into currentFixed and totalAllocated', () => {
    inputs.setKey('phone', 80);
    inputs.setKey('metro', 120);
    inputs.setKey('household', 150);
    const r = results.get();
    expect(r.currentFixed).toBe(80 + 120 + 150);
    expect(r.totalAllocated).toBe(80 + 120 + 150);
  });

  it('the new keys join their category seeds (phone→housing, metro→transport ×0.7, household→groceries)', () => {
    inputs.setKey('rent', 2000);
    inputs.setKey('phone', 80);
    inputs.setKey('carPayment', 400);
    inputs.setKey('metro', 120);
    inputs.setKey('groceries', 500);
    inputs.setKey('household', 150);
    const v = inputs.get();
    expect(v.retHousing).toBe(2080); // rent + phone, full ratio
    expect(v.retTransport).toBe(Math.round(520 * 0.7)); // (carPayment + metro) × 0.7 (BLS 0.70)
    expect(v.retGroceries).toBe(650); // groceries + household, full ratio
  });

  it('starter100FV equals the closed-form end-of-month annuity at the effective monthly rate', () => {
    // Same convention as canonical §3: m = (1+r)^(1/12) − 1; FV = C × ((1+m)^n − 1) / m.
    // The engine value must match the independent closed form — a real cross-check, not an echo.
    inputs.setKey('annualReturn', 7);
    inputs.setKey('retYear', CURRENT_YEAR + 25);
    const m = Math.pow(1.07, 1 / 12) - 1;
    const closedForm = 100 * ((Math.pow(1 + m, 300) - 1) / m);
    expect(results.get().starter100FV).toBeCloseTo(closedForm, 4);
  });

  it('starter100FV is unaffected by the plan inputs it should ignore (principal, step-up, stop year)', () => {
    inputs.setKey('annualReturn', 7);
    inputs.setKey('retYear', CURRENT_YEAR + 25);
    const baseline = results.get().starter100FV;
    inputs.setKey('currentPortfolio', 500000);
    inputs.setKey('monthlyContrib', 2500);
    inputs.setKey('contribIncrease', 5);
    inputs.setKey('contribStopYear', CURRENT_YEAR + 10);
    expect(results.get().starter100FV).toBe(baseline);
  });
});

// ── §10.7 confidence-zone display quantities (errors.md row 33) ──
// Same math, new framing: the upside cue (p75) and the capability statement (p10 depletion year)
// must be exact derivations of the existing seeded Monte Carlo, never softer than it.
describe('§10.7 — p75AtRetirement + p10DepletionYear', () => {
  it('p75 at retirement sits between the median and the 90th percentile', () => {
    inputs.setKey('currentPortfolio', 100000);
    inputs.setKey('monthlyContrib', 1000);
    inputs.setKey('annualReturn', 7);
    inputs.setKey('retYear', CURRENT_YEAR + 25);
    const r = results.get();
    const atRet = r.mcCone[r.mcCone.length - 1];
    expect(r.p75AtRetirement).toBeGreaterThanOrEqual(atRet.p50);
    expect(r.p75AtRetirement).toBeLessThanOrEqual(atRet.p90);
  });

  it('textbook $1M / 4% / 30-yr: the p10 path depletes mid-retirement, exactly where the cone says', () => {
    // Mirrors the §10.4 reference setup (≈73% success → >10% of trials fail → p10 must hit $0).
    inputs.setKey('hasModifiedRetirement', true);
    inputs.setKey('currentPortfolio', 1_000_000);
    inputs.setKey('monthlyContrib', 0);
    inputs.setKey('retYear', CURRENT_YEAR);
    inputs.setKey('retDuration', 30);
    inputs.setKey('annualReturn', 7);
    inputs.setKey('inflation', 3);
    inputs.setKey('socialSecurity', 0);
    inputs.setKey('retHousing', 40000 / 12);
    const r = results.get();
    const y = r.p10DepletionYear;
    expect(y).not.toBeNull();
    expect(y!).toBeGreaterThan(CURRENT_YEAR);
    expect(y!).toBeLessThan(CURRENT_YEAR + 30);
    // Boundary exactness: a cone point is the balance entering that year, so the withdrawal that
    // fails in year y shows as $0 at y + 1 (math audit 2026-12-22, finding 6).
    const idx = r.mcNetWorthCone.findIndex((p) => p.year === y! + 1);
    expect(r.mcNetWorthCone[idx].p10).toBeLessThanOrEqual(0);
    expect(r.mcNetWorthCone[idx - 1].p10).toBeGreaterThan(0);
  });

  it('an over-funded plan never depletes the p10 path (capability statement reads "all years funded")', () => {
    inputs.setKey('hasModifiedRetirement', true);
    inputs.setKey('currentPortfolio', 1_000_000);
    inputs.setKey('monthlyContrib', 0);
    inputs.setKey('retYear', CURRENT_YEAR);
    inputs.setKey('retDuration', 30);
    inputs.setKey('annualReturn', 7);
    inputs.setKey('inflation', 3);
    inputs.setKey('socialSecurity', 0);
    inputs.setKey('retHousing', 500); // $6k/yr on $1M — a 0.6% draw
    const r = results.get();
    expect(r.successProbability).toBeGreaterThanOrEqual(0.99);
    expect(r.p10DepletionYear).toBeNull();
  });
});

// ════════════════════════════════════════════════════════════════════════════════════════════
// Perfect-app gap closure, Stage 1 (2026-12-01). Each block names the finding it guards.
// Expected values are closed forms written out in the test, or engine-verification artifacts.
// ════════════════════════════════════════════════════════════════════════════════════════════

// Step 1 spending fields, listed here independently of the engine's category table.
const FIXED_FIELDS = [
  'rent',
  'propTax',
  'utilities',
  'internet',
  'phone',
  'carPayment',
  'carIns',
  'gas',
  'carMaint',
  'metro',
  'groceries',
  'household',
  'healthIns',
  'otherIns',
  'debtMin',
  'childcare',
  'banking',
] as const;
const GUILT_FREE_FIELDS = [
  'dining',
  'ent',
  'travel',
  'hobbies',
  'personal',
  'clothes',
  'gifts',
  'dev',
  'tech',
  'homeImp',
  'subscriptions',
  'misc',
] as const;
const INVEST_FIELDS = [
  'k401',
  'employerMatch',
  'ira',
  'hsa',
  'taxable',
  'emergency',
  'edu529',
  'lifeIns',
  'shortTermGoals',
] as const;
const RET_KEYS = [
  'retHousing',
  'retTransport',
  'retGroceries',
  'retHealth',
  'retChild',
  'retIns',
  'retDebt',
  'retEnt',
  'retDining',
  'retPersonal',
  'retMisc',
] as const;

// Applies a whole plan in one write with both guards on, like the audit's engine driver.
function applyPlan(p: Partial<ReturnType<typeof inputs.get>>) {
  // Test plans name their retirement year, and pre-65 health is opted in per test (proxy-fixes R4, R5).
  inputs.set({
    ...BASE,
    hasModifiedRetirement: true,
    hasModifiedContrib: true,
    hasSetRetYear: true,
    preMedicareSet: true,
    ...p,
  });
}

describe('ENG-V-08: the contribution seed counts retirement-directed accounts only', () => {
  it('seeds 401(k) + match + IRA + HSA + taxable; emergency, 529 and life insurance stay out', () => {
    // The audit household: retirement-directed $1,850/mo of $2,700/mo invested.
    inputs.setKey('k401', 800);
    inputs.setKey('employerMatch', 400);
    inputs.setKey('ira', 300);
    inputs.setKey('hsa', 150);
    inputs.setKey('taxable', 200);
    inputs.setKey('emergency', 400);
    inputs.setKey('edu529', 300);
    inputs.setKey('lifeIns', 150);
    expect(inputs.get().monthlyContrib).toBe(1850);
    const r = results.get();
    expect(r.retirementContribMonthly).toBe(1850);
    expect(r.otherSavingsMonthly).toBe(850);
  });

  it('each retirement account moves the seed and each non-retirement line does not', () => {
    for (const f of INVEST_FIELDS) {
      inputs.set({ ...BASE });
      inputs.setKey(f, 100);
      const expected = ['emergency', 'edu529', 'lifeIns', 'shortTermGoals'].includes(f) ? 0 : 100;
      expect(inputs.get().monthlyContrib, f).toBe(expected);
    }
  });
});

describe('ENG-V-09 / QA-R-07: the two seed guards are independent', () => {
  it('touching a retirement slider, then entering Step 1 investments, still seeds monthlyContrib', () => {
    inputs.setKey('hasModifiedRetirement', true);
    inputs.setKey('retHousing', 3000);
    inputs.setKey('k401', 1000);
    expect(inputs.get().monthlyContrib).toBe(1000);
    inputs.setKey('ira', 500);
    expect(inputs.get().monthlyContrib).toBe(1500);
    expect(inputs.get().retHousing).toBe(3000); // the retirement guard still holds
  });

  it('a hand-entered contribution blocks only the contribution seed, never the spending seed', () => {
    inputs.setKey('hasModifiedContrib', true);
    inputs.setKey('monthlyContrib', 2500);
    inputs.setKey('rent', 2000);
    inputs.setKey('k401', 900);
    expect(inputs.get().retHousing).toBe(2000);
    expect(inputs.get().monthlyContrib).toBe(2500);
  });
});

describe('row 22: one category mapping, read by every screen', () => {
  it('every Step 1 spending field lands in exactly one category, at the seed ratio', () => {
    for (const f of [...FIXED_FIELDS, ...GUILT_FREE_FIELDS]) {
      inputs.set({ ...BASE });
      inputs.setKey(f, 100);
      const rows = results.get().categoryBreakdown;
      const hit = rows.filter((c) => c.todayMonthly !== 0);
      expect(hit.length, f).toBe(1);
      expect(hit[0].todayMonthly, f).toBe(100);
    }
  });

  it('breakdown totals reconcile with Step 1 and with annualRetSpend', () => {
    [...FIXED_FIELDS, ...GUILT_FREE_FIELDS].forEach((f, n) => inputs.setKey(f, 10 * (n + 1)));
    const r = results.get();
    expect(r.categoryBreakdown).toHaveLength(11);
    const today = r.categoryBreakdown.reduce((a, c) => a + c.todayMonthly, 0);
    const ret = r.categoryBreakdown.reduce((a, c) => a + c.retirementMonthly, 0);
    expect(today).toBe(r.currentFixed + r.currentGuiltFree);
    expect(r.currentMonthlySpend).toBe(today);
    expect(ret).toBeCloseTo(r.annualRetSpend / 12, 9);
    expect(r.retirementMonthlySpend).toBeCloseTo(r.annualRetSpend / 12, 9);
    // While unmodified, the suggestion is the seeded retirement value.
    for (const c of r.categoryBreakdown)
      expect(c.retirementMonthly, c.key).toBe(c.suggestedMonthly);
  });

  it('category sums match the documented Step 1 mapping (subscriptions in Misc, dev in Personal)', () => {
    inputs.setKey('tech', 50);
    inputs.setKey('subscriptions', 100);
    inputs.setKey('personal', 200);
    inputs.setKey('dev', 40);
    const byKey = Object.fromEntries(results.get().categoryBreakdown.map((c) => [c.key, c]));
    expect(byKey.misc.todayMonthly).toBe(150);
    expect(byKey.personal.todayMonthly).toBe(240);
    expect(byKey.misc.label).toBe('Other spending');
    expect(byKey.food.retKey).toBe('retGroceries');
  });

  it('retirementMonthly reads the ret* inputs once the user has taken over', () => {
    inputs.setKey('hasModifiedRetirement', true);
    RET_KEYS.forEach((k, n) => inputs.setKey(k, 100 * (n + 1)));
    const r = results.get();
    expect(r.categoryBreakdown.map((c) => c.retirementMonthly)).toEqual(
      RET_KEYS.map((_, n) => 100 * (n + 1))
    );
    expect(r.annualRetSpend).toBe(12 * 100 * 66); // 100 × (1 + … + 11) × 12
  });
});

describe('smart-default seed ratios (M41–M43)', () => {
  it('seeds all eleven categories at their documented ratios', () => {
    const set = (
      k: (typeof FIXED_FIELDS)[number] | (typeof GUILT_FREE_FIELDS)[number],
      v: number
    ) => inputs.setKey(k, v);
    set('rent', 1500);
    set('banking', 20); // → Misc
    set('carPayment', 300);
    set('gas', 101); // transport 401 × 0.7 = 280.7 → 281
    set('groceries', 500);
    set('healthIns', 400); // × 1.3 = 520
    set('childcare', 1000); // × 0.1 = 100
    set('otherIns', 100); // × 1.1 = 110
    set('debtMin', 500); // × 0.2 = 100
    set('ent', 300);
    set('travel', 200);
    set('hobbies', 100); // 600 × 0.86 = 516
    set('dining', 400); // × 0.7 = 280
    set('personal', 100);
    set('dev', 50); // 150 × 1
    set('tech', 50);
    set('homeImp', 100);
    set('subscriptions', 100);
    set('misc', 50); // (300 + 20 banking) × 0.8 = 256
    const v = inputs.get();
    expect([
      v.retHousing,
      v.retTransport,
      v.retGroceries,
      v.retHealth,
      v.retChild,
      v.retIns,
      v.retDebt,
      v.retEnt,
      v.retDining,
      v.retPersonal,
      v.retMisc,
    ]).toEqual([1500, 281, 500, 520, 100, 110, 100, 516, 280, 150, 256]);
  });
});

describe('budget identity (Step 1 "Allocated")', () => {
  it('allocated = fixed + investments + savings + guilt-free; the match is reported apart', () => {
    [...FIXED_FIELDS].forEach((f) => inputs.setKey(f, 10));
    [...GUILT_FREE_FIELDS].forEach((f) => inputs.setKey(f, 20));
    [...INVEST_FIELDS].forEach((f) => inputs.setKey(f, 30));
    inputs.setKey('employerMatch', 400);
    const r = results.get();
    expect(r.currentFixed).toBe(170);
    expect(r.currentGuiltFree).toBe(240);
    // Investments from take-home: 401(k), IRA, HSA, taxable, life insurance.
    expect(r.currentInvestFromTakeHome).toBe(5 * 30);
    // Savings (Sethi's fourth bucket): emergency, 529, short-term goals.
    expect(r.currentSavings).toBe(3 * 30);
    expect(r.employerMatchMonthly).toBe(400);
    expect(r.currentInvest).toBe(r.currentInvestFromTakeHome + r.employerMatchMonthly);
    expect(r.retirementContribMonthly + r.otherSavingsMonthly).toBe(
      r.currentInvest + r.currentSavings
    );
    expect(r.totalAllocated).toBe(170 + 150 + 90 + 240);
    expect(r.unallocated).toBe(5000 - 650);
  });

  it('an employer match alone allocates nothing from take-home pay (M45)', () => {
    inputs.setKey('employerMatch', 400);
    expect(results.get().totalAllocated).toBe(0);
    expect(results.get().unallocated).toBe(5000);
  });
});

describe('withdrawal-rate curve edges and custom rate (M08, M10)', () => {
  it.each([
    [14, 0.06],
    [15, 0.06],
    [24, 0.0452],
    [25, 0.044],
    [34, 0.036],
    [35, 0.035],
    [50, 0.03],
  ])('retDuration %i → %f', (duration, rate) => {
    inputs.setKey('withdrawalRate', 0);
    inputs.setKey('retDuration', duration);
    expect(results.get().withdrawalRate).toBeCloseTo(rate, 12);
  });

  it('a custom 4.5% rate divides the net need: ($60k − $18k) / 0.045 = $933,333.33', () => {
    applyPlan({
      retHousing: 5000,
      socialSecurity: 18000,
      retYear: CURRENT_YEAR,
      withdrawalRate: 4.5,
    });
    const r = results.get();
    expect(r.withdrawalRate).toBeCloseTo(0.045, 12);
    expect(r.requiredPortfolio).toBeCloseTo(933333.333333, 4);
  });
});

describe('deterministic drawdown (canonical §4; M02, M03, M27, M33, M34)', () => {
  it('grows first, then withdraws a CPI-grown draw: $1M, 5.95%, $30k at 3%', () => {
    applyPlan({
      currentPortfolio: 1_000_000,
      monthlyContrib: 0,
      retYear: CURRENT_YEAR,
      retDuration: 30,
      annualReturn: 7,
      inflation: 3,
      socialSecurity: 0,
      retHousing: 2500,
    });
    const ret = results.get().netWorthData.filter((d) => d.phase === 'Retirement');
    expect(ret[0].netWorth).toBeCloseTo(1_029_500, 6); // 1,000,000 × 1.0595 − 30,000
    expect(ret[1].netWorth).toBeCloseTo(1_059_855.25, 6); // × 1.0595 − 30,900
    // Closed form: B30 = P·a^30 − W·(a^30 − c^30)/(a − c), a = 1.0595, c = 1.03
    const a = 1.0595;
    const c = 1.03;
    const b30 = 1_000_000 * a ** 30 - (30_000 * (a ** 30 - c ** 30)) / (a - c);
    expect(ret[29].netWorth / b30).toBeCloseTo(1, 10);
  });

  it('the retirement return floor is 4% when 0.85 × return is lower (3% input)', () => {
    applyPlan({
      currentPortfolio: 1_000_000,
      monthlyContrib: 0,
      retYear: CURRENT_YEAR,
      retDuration: 30,
      annualReturn: 3,
      inflation: 3,
      socialSecurity: 0,
      retHousing: 2500,
    });
    const ret = results.get().netWorthData.filter((d) => d.phase === 'Retirement');
    expect(ret[0].netWorth).toBeCloseTo(1_010_000, 6); // 1,000,000 × 1.04 − 30,000
    expect(ret[1].netWorth).toBeCloseTo(1_019_500, 6); // 1,010,000 × 1.04 − 30,900
  });

  it('a pension pays its quoted amount from the retirement year, flat in nominal dollars (R2)', () => {
    applyPlan({
      currentPortfolio: 1_000_000,
      monthlyContrib: 0,
      retYear: CURRENT_YEAR + 10,
      retDuration: 25,
      annualReturn: 7,
      inflation: 3,
      socialSecurity: 0,
      pension: 12000,
      retHousing: 5000,
    });
    const mult = 1.03 ** 10;
    const atRet = 1_000_000 * 1.07 ** 10;
    const b1 = atRet * 1.0595 - (60000 * mult - 12000);
    const b2 = b1 * 1.0595 - (60000 * mult * 1.03 - 12000);
    const ret = results.get().netWorthData.filter((d) => d.phase === 'Retirement');
    expect(ret[0].netWorth / b1).toBeCloseTo(1, 10);
    expect(ret[1].netWorth / b2).toBeCloseTo(1, 10);
    expect(ret[0].year).toBe(CURRENT_YEAR + 11);
  });
});

describe('contribution stop year and past years (M30, M31, M32, QA-R-18)', () => {
  // FV of $1,000/mo end-of-month for 10 years with a 3% annual step-up, then 15 years of growth:
  // 1000 · s · (1.07^10 − 1.03^10)/(1.07 − 1.03) · 1.07^15, s = ((1+m)^12 − 1)/m = (0.07)/m.
  it('contributions stop at contribStopYear: closed form', () => {
    applyPlan({
      currentPortfolio: 0,
      monthlyContrib: 1000,
      contribIncrease: 3,
      annualReturn: 7,
      retYear: CURRENT_YEAR + 25,
      contribStopYear: CURRENT_YEAR + 10,
    });
    const m = 1.07 ** (1 / 12) - 1;
    const s = 0.07 / m;
    const expected = ((1000 * s * (1.07 ** 10 - 1.03 ** 10)) / 0.04) * 1.07 ** 15;
    const r = results.get();
    expect(r.yearsContributing).toBe(10);
    expect(r.projectedPortfolio / expected).toBeCloseTo(1, 10);
  });

  it('a stop year after retirement contributes through retirement only', () => {
    applyPlan({
      retYear: CURRENT_YEAR + 25,
      contribStopYear: CURRENT_YEAR + 30,
      monthlyContrib: 500,
    });
    expect(results.get().yearsContributing).toBe(25);
  });

  it('a stop year in the past means no contributions', () => {
    applyPlan({
      currentPortfolio: 100000,
      monthlyContrib: 1000,
      annualReturn: 7,
      retYear: CURRENT_YEAR + 25,
      contribStopYear: CURRENT_YEAR - 5,
    });
    const r = results.get();
    expect(r.yearsContributing).toBe(0);
    expect(r.projectedPortfolio).toBeCloseTo(542743.26, 1); // canonical §5 lump sum
  });

  it('a retirement year in the past is treated as this year, with consistent calendars', () => {
    applyPlan({ retYear: CURRENT_YEAR - 3, retDuration: 20, retHousing: 3000 });
    const r = results.get();
    expect(r.yearsToRet).toBe(0);
    expect(r.inflationMult).toBe(1);
    expect(r.netWorthData.map((d) => d.year)).toEqual(
      Array.from({ length: 21 }, (_, n) => CURRENT_YEAR + n)
    );
    expect(r.mcNetWorthCone.map((d) => d.year)).toEqual(
      Array.from({ length: 21 }, (_, n) => CURRENT_YEAR + n)
    );
  });
});

describe('gap solver on the simulated paths (M35, M36) and ENG-V-06', () => {
  const addItIn = () => {
    const { monthlyContrib } = inputs.get();
    inputs.setKey('monthlyContrib', monthlyContrib + results.get().monthlyShortfall);
    return results.get().medianGap;
  };

  it('adding the top-up brings the median to the Number (contributing to retirement)', () => {
    applyPlan({
      currentPortfolio: 100000,
      monthlyContrib: 1000,
      retYear: CURRENT_YEAR + 23,
      retDuration: 25,
      retHousing: 4000,
    });
    const r = results.get();
    expect(r.medianGap).toBeLessThan(0);
    expect(r.gapClosableByContributions).toBe(true);
    expect(Math.abs(addItIn())).toBeLessThan(1);
  });

  it('with an earlier stop year the top-up still closes the gap', () => {
    applyPlan({
      currentPortfolio: 50000,
      monthlyContrib: 800,
      retYear: CURRENT_YEAR + 25,
      contribStopYear: CURRENT_YEAR + 15,
      retDuration: 25,
      retHousing: 5000,
    });
    const r = results.get();
    expect(r.medianGap).toBeLessThan(0);
    expect(Math.abs(addItIn())).toBeLessThan(1);
  });

  it('a shortfall with no contributing years is not closable by contributions', () => {
    applyPlan({
      currentPortfolio: 0,
      monthlyContrib: 1000,
      retYear: CURRENT_YEAR,
      retHousing: 4000,
    });
    const r = results.get();
    expect(r.medianGap).toBeLessThan(0);
    expect(r.monthlyShortfall).toBe(0);
    expect(r.gapClosableByContributions).toBe(false);
  });

  it('a stop year at the current year also reports the gap as not closable', () => {
    applyPlan({
      monthlyContrib: 1000,
      retYear: CURRENT_YEAR + 20,
      contribStopYear: CURRENT_YEAR,
      retHousing: 6000,
    });
    const r = results.get();
    expect(r.yearsContributing).toBe(0);
    expect(r.medianGap).toBeLessThan(0);
    expect(r.gapClosableByContributions).toBe(false);
  });

  it('a surplus reports closable (nothing to close)', () => {
    applyPlan({ currentPortfolio: 5_000_000, retYear: CURRENT_YEAR + 10, retHousing: 2000 });
    expect(results.get().medianGap).toBeGreaterThan(0);
    expect(results.get().gapClosableByContributions).toBe(true);
  });
});

describe('ENG-V-01: a flat pension that covers only the early years never gives a $0 Number', () => {
  it('pension covers year 1 only: the Number counts the later shortfalls', () => {
    applyPlan({
      retHousing: 5000,
      socialSecurity: 18000,
      pension: 45000,
      retYear: CURRENT_YEAR,
      retDuration: 25,
      currentPortfolio: 50000,
      monthlyContrib: 0,
    });
    const r = results.get();
    // Σ max(0, 60,000 − 18,000 − 45,000 / cpi^k) over 25 years, retirement-year dollars.
    const cpi = 1 + inputs.get().inflation / 100;
    const need = Array.from({ length: 25 }, (_, k) => Math.max(0, 42_000 - 45_000 / cpi ** k));
    expect(r.netNeed).toBe(0);
    expect(r.requiredPortfolio).toBeCloseTo(
      need.reduce((a, b) => a + b),
      4
    );
    expect(r.planReady).toBe(true);
    expect(r.successProbability).toBeLessThan(0.75);
    expect(r.incomeCoversOnlyEarlyYears).toBe(false);
  });

  it('$200k saved falls short of that Number and has sub-75% odds; $400k clears both', () => {
    applyPlan({
      retHousing: 5000,
      socialSecurity: 18000,
      pension: 45000,
      retYear: CURRENT_YEAR,
      retDuration: 25,
      currentPortfolio: 200000,
      monthlyContrib: 0,
    });
    const r = results.get();
    expect(r.requiredPortfolio).toBeGreaterThan(200_000);
    expect(r.requiredPortfolio).toBeLessThan(400_000);
    expect(r.successProbability).toBeGreaterThan(0.5);
    expect(r.successProbability).toBeLessThan(0.75);
    applyPlan({
      retHousing: 5000,
      socialSecurity: 18000,
      pension: 45000,
      retYear: CURRENT_YEAR,
      retDuration: 25,
      currentPortfolio: 400000,
      monthlyContrib: 0,
    });
    expect(results.get().successProbability).toBeGreaterThanOrEqual(0.75);
    expect(results.get().incomeCoversOnlyEarlyYears).toBe(false);
  });

  it('Social Security (CPI-indexed) that covers spending does not raise the flag', () => {
    applyPlan({
      retHousing: 1000,
      socialSecurity: 18000,
      retYear: CURRENT_YEAR,
      currentPortfolio: 10000,
    });
    const r = results.get();
    expect(r.requiredPortfolio).toBe(0);
    expect(r.successProbability).toBe(1);
    expect(r.incomeCoversOnlyEarlyYears).toBe(false);
  });

  it('an empty plan (planReady false) does not raise the flag (M40)', () => {
    const r = results.get();
    expect(r.planReady).toBe(false);
    expect(r.incomeCoversOnlyEarlyYears).toBe(false);
    inputs.setKey('hasModifiedRetirement', true);
    inputs.setKey('retMisc', 1);
    expect(results.get().planReady).toBe(true);
  });
});

describe('ENG-40: non-finite or malformed inputs never reach a headline number', () => {
  const headline = (r: ReturnType<typeof results.get>) => [
    r.requiredPortfolio,
    r.medianPortfolio,
    r.medianGap,
    r.successProbability,
    r.monthlyShortfall,
    r.p75AtRetirement,
    r.projectedPortfolio,
    r.totalAllocated,
  ];

  it.each([
    ['inflation', Number.NaN],
    ['annualReturn', -150],
    ['annualReturn', Number.POSITIVE_INFINITY],
    ['retYear', 2049.5],
    ['retYear', Number.NaN],
    ['retDuration', 0],
    ['rent', 'abc'],
    ['currentPortfolio', null],
    ['withdrawalRate', -3],
    ['contribIncrease', 1000],
  ] as const)('%s = %s', (key, value) => {
    inputs.setKey('hasModifiedRetirement', true);
    inputs.setKey('retHousing', 4000);
    inputs.setKey('monthlyContrib', 1000);
    expect(() => inputs.setKey(key, value as unknown as number)).not.toThrow();
    const r = results.get();
    expect(r.resultsValid).toBe(true);
    for (const x of headline(r)) expect(Number.isFinite(x)).toBe(true);
    for (const p of r.mcNetWorthCone) expect(Number.isFinite(p.p50)).toBe(true);
  });

  it('a map emptied of keys still computes from the defaults', () => {
    inputs.set({} as ReturnType<typeof inputs.get>);
    const r = results.get();
    expect(r.resultsValid).toBe(true);
    expect(r.yearsToRet).toBe(Math.max(0, 2049 - CURRENT_YEAR));
  });
});

// ── Seeded Monte Carlo snapshot (M04, M15, M16, M18, M19, M20, M25, M27, M38 and the floor) ──
// Values were recorded by the 2026-12-01 engine verification (studio/audits/artifacts/
// engine-verification/engine_plans_mc.jsonl) and re-recorded on 2026-12-02 when saving years and
// retirement years moved to separate seeded streams (proxy audit). Each stays within sampling error
// of a 1,000,000-trial independent simulation (mc_summary.json), checked below. Years are
// stored as offsets from the current year, so the snapshot does not age.
describe('seeded Monte Carlo snapshot (canonical §10)', () => {
  const plans = [
    {
      id: '02-defaults',
      plan: {
        retHousing: 4000,
        retYear: 23,
        retDuration: 25,
        currentPortfolio: 100000,
        monthlyContrib: 1000,
      },
      success: 0.516,
      median: 1129358.0228158399,
      p10: 587429.5313988186,
      p90: 2210349.7880048826,
      p75: 1588624.5826990556,
      dep: 35,
      shortfall: 530.3137305757313,
      lastP50: 108901.71836675037,
    },
    {
      id: '06-pension',
      plan: {
        retHousing: 5500,
        retYear: 25,
        retDuration: 25,
        socialSecurity: 20000,
        // Recorded when a pension was entered in today's dollars and indexed to retirement. Under
        // R2 the same payments are the quote at retirement: $24,000 × 1.03^25.
        pension: 24000 * 1.03 ** 25,
        currentPortfolio: 150000,
        monthlyContrib: 1000,
      },
      success: 0.719,
      median: 1512321.0983194825,
      p10: 763358.0858349695,
      p90: 3157720.8476798567,
      p75: 2240772.6935576587,
      dep: 41,
      shortfall: 0,
      lastP50: 1533998.9246301875,
    },
    {
      id: '07-textbook',
      plan: {
        retHousing: 40000 / 12,
        retYear: 0,
        retDuration: 30,
        socialSecurity: 0,
        currentPortfolio: 1_000_000,
        monthlyContrib: 0,
      },
      success: 0.759,
      median: 1000000,
      p10: 1000000,
      p90: 1000000,
      p75: 1000000,
      dep: 25,
      shortfall: 0,
      lastP50: 832543.4530327831,
    },
    {
      id: '11-low-return-floor',
      plan: {
        retHousing: 3500,
        retYear: 25,
        retDuration: 25,
        currentPortfolio: 250000,
        monthlyContrib: 1500,
        annualReturn: 4,
      },
      success: 0.64,
      median: 1406167.0824206108,
      p10: 764351.7964210046,
      p90: 2895781.832600975,
      p75: 2067374.618002265,
      dep: 40,
      shortfall: 0,
      lastP50: 615773.8115422433,
    },
    {
      id: '13-stop-early',
      plan: {
        retHousing: 4000,
        retYear: 25,
        retDuration: 25,
        currentPortfolio: 200000,
        monthlyContrib: 2000,
        contribStopYear: 10,
      },
      success: 0.706,
      median: 1683825.084324855,
      p10: 666153.440441787,
      p90: 3921850.8651659084,
      p75: 2689507.0357991387,
      dep: 38,
      shortfall: 0,
      lastP50: 1821103.0180555086,
    },
  ];

  // The snapshot was recorded under the pre-2026-12 bracket table, so each plan pins the rate it
  // had then; the Monte Carlo itself does not depend on the withdrawal rate.
  const bracketRate = (d: number) => (d >= 35 ? 3.5 : d >= 25 ? 4 : d >= 15 ? 4.5 : 5);

  it.each(plans)('$id', (c) => {
    const { retYear, contribStopYear, ...rest } = c.plan as typeof c.plan & {
      contribStopYear?: number;
    };
    applyPlan({
      inflation: 3,
      contribIncrease: 3,
      annualReturn: 7,
      socialSecurity: 18000,
      withdrawalRate: bracketRate(c.plan.retDuration),
      ...rest,
      retYear: CURRENT_YEAR + retYear,
      contribStopYear: contribStopYear ? CURRENT_YEAR + contribStopYear : 0,
    });
    const r = results.get();
    const atRet = r.mcCone[r.mcCone.length - 1];
    expect(r.successProbability).toBe(c.success);
    expect(r.medianPortfolio / c.median).toBeCloseTo(1, 9);
    expect(atRet.p10 / c.p10).toBeCloseTo(1, 9);
    expect(atRet.p90 / c.p90).toBeCloseTo(1, 9);
    expect(r.p75AtRetirement / c.p75).toBeCloseTo(1, 9);
    // `dep` was recorded as the first cone year at $0; the failed withdrawal is the year before.
    expect(r.p10DepletionYear).toBe(CURRENT_YEAR + c.dep - 1);
    if (c.shortfall > 0) expect(r.monthlyShortfall).toBeGreaterThan(0);
    expect(r.mcNetWorthCone[r.mcNetWorthCone.length - 1].p50 / c.lastP50).toBeCloseTo(1, 9);
  });

  // Independent check: the same plans against a 1,000,000-trial simulation that shares no code
  // with the app (mc_summary.json). Bounds are 3.5 standard errors of a 1,000-trial estimate.
  it.each([
    [
      '01-reference',
      {
        retHousing: 3500,
        retYear: 25,
        retDuration: 30,
        currentPortfolio: 100000,
        monthlyContrib: 1000,
      },
      0.643405,
      0.015147,
      [1306322.0, 27225.9],
      [687753.1, 17383.0],
      [2662586.0, 84893.5],
    ],
    [
      '02-defaults',
      {
        retHousing: 4000,
        retYear: 23,
        retDuration: 25,
        currentPortfolio: 100000,
        monthlyContrib: 1000,
      },
      0.521499,
      0.015797,
      [1117578.2, 21785.8],
      [604073.7, 14765.6],
      [2214441.6, 65766.5],
    ],
  ] as const)(
    '%s sits within sampling error of the 1M-trial truth',
    (_id, p, succ, se, med, p10, p90) => {
      applyPlan({
        inflation: 3,
        contribIncrease: 3,
        annualReturn: 7,
        socialSecurity: 18000,
        ...p,
        retYear: CURRENT_YEAR + p.retYear,
      });
      const r = results.get();
      const atRet = r.mcCone[r.mcCone.length - 1];
      expect(Math.abs(r.successProbability - succ) / se).toBeLessThan(3.5);
      expect(Math.abs(r.medianPortfolio - med[0]) / med[1]).toBeLessThan(3.5);
      expect(Math.abs(atRet.p10 - p10[0]) / p10[1]).toBeLessThan(3.5);
      expect(Math.abs(atRet.p90 - p90[0]) / p90[1]).toBeLessThan(3.5);
    }
  );

  it('income above spending is never credited to the portfolio (M22)', () => {
    // A pension far above spending makes every net draw zero, so the drawdown paths must equal a
    // plan with no spending at all (same seed, same draws). Crediting a negative draw would differ.
    const base = {
      currentPortfolio: 300000,
      monthlyContrib: 0,
      retYear: CURRENT_YEAR + 5,
      retDuration: 30,
      socialSecurity: 0,
    };
    applyPlan({ ...base, retHousing: 3000, pension: 1_000_000 });
    const withPension = results.get().mcNetWorthCone.map((p) => [p.p10, p.p50, p.p90]);
    applyPlan({ ...base, retHousing: 0, pension: 0 });
    const noSpending = results.get().mcNetWorthCone.map((p) => [p.p10, p.p50, p.p90]);
    expect(withPension).toEqual(noSpending);
  });
});

// ── Stage 3 model upgrades, ratified 2026-12-01 (canonical §1, §2, §11) ──
describe('S2.3 fees: returns net of the yearly cost, and the safe rate lowered', () => {
  it('a 1% fee lowers the 30-year rate by 0.45 points: 4.0% → 3.55%', () => {
    applyPlan({ retDuration: 30, withdrawalRate: 0, annualFee: 1 });
    expect(results.get().withdrawalRate).toBeCloseTo(0.0355, 12);
  });

  it('the default 0.2% fee gives 3.91% at 30 years', () => {
    applyPlan({ retDuration: 30, withdrawalRate: 0, annualFee: 0.2 });
    expect(results.get().withdrawalRate).toBeCloseTo(0.0391, 12);
  });

  it('a custom rate ignores the fee adjustment', () => {
    applyPlan({ retDuration: 30, withdrawalRate: 4.5, annualFee: 1 });
    expect(results.get().withdrawalRate).toBeCloseTo(0.045, 12);
  });

  it('FV lump sum at 7% with a 1% fee equals 1.06^25 × $100k = $429,187.07', () => {
    applyPlan({
      currentPortfolio: 100_000,
      monthlyContrib: 0,
      annualReturn: 7,
      annualFee: 1,
      retYear: CURRENT_YEAR + 25,
    });
    expect(results.get().projectedPortfolio).toBeCloseTo(100_000 * Math.pow(1.06, 25), 4);
    expect(100_000 * Math.pow(1.06, 25)).toBeCloseTo(429_187.07, 1);
  });

  it('the retirement return is 0.85 × return minus the fee: $1M, 7%, 1% fee → 4.95%', () => {
    applyPlan({
      currentPortfolio: 1_000_000,
      monthlyContrib: 0,
      retYear: CURRENT_YEAR,
      retDuration: 30,
      annualReturn: 7,
      annualFee: 1,
      inflation: 3,
      socialSecurity: 0,
      retHousing: 2500,
    });
    const ret = results.get().netWorthData.filter((d) => d.phase === 'Retirement');
    expect(ret[0].netWorth).toBeCloseTo(1_000_000 * 1.0495 - 30_000, 6);
  });

  it('a higher fee never raises the success rate or lowers the required portfolio', () => {
    const plan = {
      retHousing: 4000,
      retYear: CURRENT_YEAR + 25,
      retDuration: 30,
      currentPortfolio: 100_000,
      monthlyContrib: 1000,
      withdrawalRate: 0,
    };
    applyPlan({ ...plan, annualFee: 0 });
    const lo = results.get();
    applyPlan({ ...plan, annualFee: 1 });
    const hi = results.get();
    expect(hi.successProbability).toBeLessThanOrEqual(lo.successProbability);
    expect(hi.requiredPortfolio).toBeGreaterThan(lo.requiredPortfolio);
  });
});

describe('S2.5 horizon: from current age to the plan-to age', () => {
  it('age 40, retiring in 25 years at 65, plan to 95 → 30 years', () => {
    applyPlan({ currentAge: 40, planToAge: 95, retYear: CURRENT_YEAR + 25, retDuration: 12 });
    const r = results.get();
    expect(r.retirementAge).toBe(65);
    expect(r.retDuration).toBe(30);
    expect(r.usingFallbackHorizon).toBe(false);
    expect(r.netWorthData.filter((d) => d.phase === 'Retirement')).toHaveLength(30);
  });

  it('RET-22: a 65-year-old retiring now is planned for at least 25 years by default', () => {
    applyPlan({ currentAge: 65, retYear: CURRENT_YEAR });
    expect(results.get().retDuration).toBeGreaterThanOrEqual(25);
  });

  it('with no age entered, the stored horizon applies (default 30 years)', () => {
    expect(BASE.retDuration).toBe(30);
    applyPlan({ currentAge: 0, retDuration: 22 });
    const r = results.get();
    expect(r.retDuration).toBe(22);
    expect(r.retirementAge).toBeNull();
    expect(r.usingFallbackHorizon).toBe(true);
  });

  it('a plan-to age at or below the retirement age still plans one year and flags it', () => {
    applyPlan({ currentAge: 70, planToAge: 75, retYear: CURRENT_YEAR + 10 });
    const r = results.get();
    expect(r.retDuration).toBe(1);
    expect(r.planToAgeTooLow).toBe(true);
    expect(r.resultsValid).toBe(true);
  });
});

describe('S2.7 health: Medicare floor and pre-65 gap', () => {
  it('the seeded health line is at least the Part B premium once the plan has spending', () => {
    inputs.setKey('rent', 1500);
    expect(inputs.get().retHealth).toBe(203); // $202.90, 2026
  });

  it('a blank plan stays blank: no health floor without spending', () => {
    expect(inputs.get().retHealth).toBe(0);
    expect(results.get().planReady).toBe(false);
  });

  it('flags a health line set below the floor', () => {
    applyPlan({ retHousing: 3000, retHealth: 50 });
    expect(results.get().healthBelowMedicareFloor).toBe(true);
    applyPlan({ retHousing: 3000, retHealth: 400 });
    expect(results.get().healthBelowMedicareFloor).toBe(false);
  });

  it('retiring at 60 leaves 5 years before Medicare', () => {
    applyPlan({ currentAge: 45, retYear: CURRENT_YEAR + 15 });
    expect(results.get().yearsBeforeMedicare).toBe(5);
    applyPlan({ currentAge: 45, retYear: CURRENT_YEAR + 22 });
    expect(results.get().yearsBeforeMedicare).toBe(0);
  });
});

describe('S2.8 Social Security reduced-benefit scenario', () => {
  const plan = {
    retHousing: 5000,
    socialSecurity: 18_000,
    retYear: CURRENT_YEAR + 25,
    retDuration: 30,
    inflation: 3,
    withdrawalRate: 4,
  };

  it('after the 2034 depletion year, 83% of the benefit is counted', () => {
    applyPlan({ ...plan, ssReduced: false });
    const full = results.get();
    applyPlan({ ...plan, ssReduced: true });
    const cut = results.get();
    const ssAtRet = 18_000 * cut.inflationMult;
    expect(cut.ssReducedShare).toBe(0.83);
    expect(cut.futureIncome).toBeCloseTo(ssAtRet * 0.83, 6);
    expect(cut.requiredPortfolio - full.requiredPortfolio).toBeCloseTo((ssAtRet * 0.17) / 0.04, 4);
    expect(cut.successProbability).toBeLessThanOrEqual(full.successProbability);
  });

  it('off by default', () => {
    expect(BASE.ssReduced).toBe(false);
  });
});

describe('S2.11 sequence risk: success split by the first five retirement years', () => {
  it('reports shares in [0, 1] and early losses fail more often than early gains', () => {
    applyPlan({
      retHousing: 4000,
      retYear: CURRENT_YEAR + 25,
      retDuration: 30,
      currentPortfolio: 100_000,
      monthlyContrib: 1000,
    });
    const r = results.get();
    expect(r.earlyLossShare).toBeGreaterThan(0);
    expect(r.earlyLossShare).toBeLessThan(1);
    expect(r.earlyLossSuccess).not.toBeNull();
    expect(r.earlyGainSuccess).not.toBeNull();
    expect(r.earlyLossSuccess as number).toBeLessThan(r.earlyGainSuccess as number);
  });
});

describe('pension cost-of-living and declining-spending options (canonical §2, 2026-12-01)', () => {
  // Retire now so inflationMult = 1 and every draw is checkable by hand.
  const base = {
    currentPortfolio: 2_000_000,
    monthlyContrib: 0,
    retYear: CURRENT_YEAR,
    retDuration: 30,
    annualReturn: 7,
    inflation: 3,
    socialSecurity: 0,
    otherIncome: 0,
    retHousing: 5000, // $60k a year
    pension: 24_000,
  };
  const draw = (year: number) => {
    const r = results.get();
    const ret = r.netWorthData.filter((d) => d.phase === 'Retirement');
    const prev = year === 1 ? r.projectedPortfolio : ret[year - 2].netWorth;
    return prev * 1.0595 - ret[year - 1].netWorth;
  };

  it('off: year-3 draw = 60,000 × 1.03² − 24,000 (flat pension)', () => {
    applyPlan({ ...base, pensionCola: false, spendingDecline: false });
    expect(draw(3)).toBeCloseTo(60_000 * 1.03 ** 2 - 24_000, 4);
  });

  it('pension COLA: year-3 draw = (60,000 − 24,000) × 1.03²', () => {
    applyPlan({ ...base, pensionCola: true });
    expect(draw(3)).toBeCloseTo(36_000 * 1.03 ** 2, 4);
  });

  it('spending decline: year-3 draw = 60,000 × (1.03 × 0.99)² − 24,000', () => {
    applyPlan({ ...base, spendingDecline: true });
    expect(draw(3)).toBeCloseTo(60_000 * (1.03 * 0.99) ** 2 - 24_000, 4);
  });

  it('neither option changes year 1; a pension COLA lowers the Number, a spending decline does not', () => {
    applyPlan({ ...base, withdrawalRate: 4 });
    const plain = results.get().requiredPortfolio;
    applyPlan({ ...base, withdrawalRate: 4, spendingDecline: true });
    expect(results.get().requiredPortfolio).toBe(plain);
    applyPlan({ ...base, withdrawalRate: 4, pensionCola: true, spendingDecline: true });
    expect(results.get().requiredPortfolio).toBeLessThan(plain);
    expect(draw(1)).toBeCloseTo(36_000, 4);
  });

  it('both options can only raise the success rate', () => {
    const plan = { ...base, currentPortfolio: 600_000 };
    applyPlan(plan);
    const off = results.get().successProbability;
    applyPlan({ ...plan, pensionCola: true, spendingDecline: true });
    expect(results.get().successProbability).toBeGreaterThanOrEqual(off);
  });
});

describe('return label: average year vs typical compound (canonical §2 note)', () => {
  it.each([
    [7, 0, 0.058234],
    [7, 0.2, 0.056213],
    [9, 0, 0.078443],
    [5, 0, 0.038018],
  ])('%f%% average, %f%% fee → %f compound', (ret, fee, expected) => {
    applyPlan({ annualReturn: ret, annualFee: fee });
    expect(results.get().typicalCompoundReturn).toBeCloseTo(expected, 5);
  });

  it('matches the simulated median: $100k, no contributions, 25 years', () => {
    applyPlan({
      annualReturn: 7,
      annualFee: 0,
      currentPortfolio: 100_000,
      monthlyContrib: 0,
      retYear: CURRENT_YEAR + 25,
      retHousing: 1000,
    });
    const r = results.get();
    const implied = Math.pow(r.medianPortfolio / 100_000, 1 / 25) - 1;
    expect(Math.abs(implied - r.typicalCompoundReturn)).toBeLessThan(0.006); // sampling error of 1,000 trials
  });
});

describe('a $0 portfolio whose income covers every year has not run out', () => {
  it('success is 100% and no depletion year is reported', () => {
    applyPlan({
      currentPortfolio: 0,
      monthlyContrib: 0,
      retHousing: 1000, // $12k a year
      socialSecurity: 18_000, // grows with CPI, so it always covers spending
      pension: 0,
      otherIncome: 0,
    });
    const r = results.get();
    expect(r.requiredPortfolio).toBe(0);
    expect(r.successProbability).toBe(1);
    expect(r.p10DepletionYear).toBeNull();
  });

  it('a $0 portfolio that must pay withdrawals still fails', () => {
    applyPlan({
      currentPortfolio: 0,
      monthlyContrib: 0,
      retHousing: 3000,
      socialSecurity: 0,
    });
    expect(results.get().successProbability).toBe(0);
  });
});

// ── Safety net (canonical §12, Stage 4.2, FAM-05 to FAM-09) ──────────────────────────────────
describe('emergency fund: two-stage target from essential expenses (FAM-05, FAM-06)', () => {
  const sn = () => results.get().safetyNet;

  it('essentials $3,000/mo → starter $2,000, full $9,000; income varies → $18,000', () => {
    inputs.setKey('rent', 3000);
    expect(sn().essentialsMonthly).toBe(3000);
    expect(sn().starterTarget).toBe(2000);
    expect(sn().fullMonths).toBe(3);
    expect(sn().fullTarget).toBe(9000);
    inputs.setKey('incomeVaries', true);
    expect(sn().starterTarget).toBe(2000);
    expect(sn().fullMonths).toBe(6);
    expect(sn().fullTarget).toBe(18000);
  });

  it('essentials $5,000/mo → starter $2,500, full $15,000', () => {
    inputs.setKey('rent', 2000);
    inputs.setKey('groceries', 1000);
    inputs.setKey('childcare', 2000);
    expect(sn().starterTarget).toBe(2500);
    expect(sn().fullTarget).toBe(15000);
  });

  it('essentials are Step 1 fixed costs only (savings, investing and guilt-free are left out)', () => {
    inputs.setKey('rent', 3000);
    inputs.setKey('dining', 800);
    inputs.setKey('emergency', 300);
    inputs.setKey('k401', 500);
    expect(sn().essentialsMonthly).toBe(results.get().currentFixed);
    expect(sn().essentialsMonthly).toBe(3000);
  });

  it('no fixed costs → starter is the $2,000 floor and the full target is unknown', () => {
    expect(sn().essentialsKnown).toBe(false);
    expect(sn().starterTarget).toBe(2000);
    expect(sn().fullTarget).toBeNull();
    expect(sn().monthsToFull).toBeNull();
  });
});

describe('emergency fund: months to each stage from the Step 1 deposit', () => {
  const sn = () => results.get().safetyNet;

  it('essentials $3,000, cash $500, $300/mo → starter in 5 months, full in 29', () => {
    inputs.setKey('rent', 3000);
    inputs.setKey('cashSavings', 500);
    inputs.setKey('emergency', 300);
    expect(sn().monthsToStarter).toBe(5);
    expect(sn().monthsToFull).toBe(29);
    expect(sn().progress).toBeCloseTo(0.25, 10); // $500 of the $2,000 starter
  });

  it('a target already met is 0 months; progress then tracks the full target', () => {
    inputs.setKey('rent', 3000);
    inputs.setKey('cashSavings', 4500);
    expect(sn().starterMet).toBe(true);
    expect(sn().monthsToStarter).toBe(0);
    expect(sn().progress).toBeCloseTo(0.5, 10); // $4,500 of $9,000
    inputs.setKey('cashSavings', 20000);
    expect(sn().fullMet).toBe(true);
    expect(sn().monthsToFull).toBe(0);
    expect(sn().progress).toBe(1);
  });

  it('no deposit and a target not met → null (not reached at this rate), never Infinity', () => {
    inputs.setKey('rent', 3000);
    inputs.setKey('cashSavings', 100);
    expect(sn().monthsToStarter).toBeNull();
    expect(sn().monthsToFull).toBeNull();
  });

  it('cash savings never enter the retirement projection', () => {
    const before = results.get().projectedPortfolio;
    inputs.setKey('cashSavings', 50000);
    expect(results.get().projectedPortfolio).toBe(before);
  });

  it('the emergency deposit never moves the contribution seed', () => {
    inputs.setKey('emergency', 400);
    inputs.setKey('shortTermGoals', 250);
    expect(inputs.get().monthlyContrib).toBe(BASE.monthlyContrib);
  });
});

// Stage 4.3 retired the single card balance into the debt list (canonical §13): the flag and the
// highRateDebt step now read results.debt. The §12 reference values are unchanged.
const card = (balance: number, apr: number, minPayment = 0) => ({
  id: 'card',
  name: 'Card',
  balance,
  apr,
  minPayment,
});

describe('high-rate debt flag and the next best dollar (FAM-08, FAM-09)', () => {
  const sn = () => results.get().safetyNet;
  const dt = () => results.get().debt;

  it('$5,000 at 22% → flag on, about $1,100 a year in interest', () => {
    inputs.setKey('debts', [card(5000, 22)]);
    expect(dt().highRateDebt).toBe(true);
    expect(dt().highRateTopApr).toBe(22);
    expect(dt().highRateBalance).toBe(5000);
    expect(dt().highRateYearlyInterest).toBeCloseTo(1100, 10);
  });

  it('the threshold is 8%: 7.99% is off, 8% is on, and no balance is off', () => {
    inputs.setKey('debts', [card(5000, 7.99)]);
    expect(dt().highRateDebt).toBe(false);
    inputs.setKey('debts', [card(5000, 8)]);
    expect(dt().highRateDebt).toBe(true);
    inputs.setKey('debts', [card(0, 8)]);
    expect(dt().highRateDebt).toBe(false);
  });

  it('only the high-rate debts count toward the flag', () => {
    inputs.setKey('debts', [
      card(2000, 24),
      { id: 'car', name: 'Car', balance: 9000, apr: 6, minPayment: 200 },
      { id: 'store', name: 'Store', balance: 1000, apr: 18, minPayment: 40 },
    ]);
    expect(dt().highRateBalance).toBe(3000);
    expect(dt().highRateTopApr).toBe(24);
    expect(dt().highRateYearlyInterest).toBeCloseTo(480 + 180, 10);
  });

  it('the sequence is starter, match, high-rate debt, full buffer, retirement, other goals', () => {
    expect(sn().orderOfOperations.map((s) => s.id)).toEqual([
      'starter',
      'match',
      'highRateDebt',
      'fullBuffer',
      'retirement',
      'otherGoals',
    ]);
  });

  it('the next step is the first unmet one the app can see', () => {
    inputs.setKey('rent', 3000);
    expect(sn().nextStep).toBe('starter');
    inputs.setKey('cashSavings', 2000);
    expect(sn().nextStep).toBe('fullBuffer'); // match is the user's to check, so it is skipped
    inputs.setKey('debts', [card(3000, 22.36)]);
    expect(sn().nextStep).toBe('highRateDebt');
    inputs.setKey('debts', []);
    inputs.setKey('cashSavings', 9000);
    expect(sn().nextStep).toBe('retirement');
    const done = Object.fromEntries(sn().orderOfOperations.map((s) => [s.id, s.done]));
    // An empty debt list is not yet known, so the debt step is never shown as done (proxy audit).
    expect(done).toEqual({
      starter: true,
      match: null,
      highRateDebt: null,
      fullBuffer: true,
      retirement: null,
      otherGoals: null,
    });
  });

  it('without fixed costs the full-buffer step is unknown, never done', () => {
    inputs.setKey('cashSavings', 5000);
    const full = sn().orderOfOperations.find((s) => s.id === 'fullBuffer');
    expect(full?.done).toBeNull();
  });
});

// ── Two-person household and survivor case (canonical §14, FAM-14, FAM-15) ──────────────────
describe('Stage 4.4 two-person household (canonical §14)', () => {
  // The canonical §14 drawdown example: inflation 0, no fee, 7% return (5.95% in retirement),
  // retire this year with $600,000, spending $60,000, you 65 with $24,000, partner 62 with $14,000.
  const couple = {
    currentAge: 65,
    partnerAge: 62,
    hasPartner: true,
    retYear: CURRENT_YEAR,
    planToAge: 95,
    inflation: 0,
    annualFee: 0,
    annualReturn: 7,
    currentPortfolio: 600_000,
    monthlyContrib: 0,
    retHousing: 5000,
    socialSecurity: 24_000,
    partnerSocialSecurity: 14_000,
    withdrawalRate: 0,
  };
  // Independent replay of canonical §4: grow by 5.95%, then subtract the year's draw.
  const replay = (draws: number[]) => {
    const out: number[] = [];
    let b = 600_000;
    for (const w of draws) {
      b = Math.max(0, b * 1.0595 - w);
      out.push(b);
    }
    return out;
  };
  const retirementPath = () =>
    results
      .get()
      .netWorthData.filter((d) => d.phase === 'Retirement')
      .map((d) => d.netWorth);

  it('off by default', () => {
    expect(BASE.hasPartner).toBe(false);
    expect(BASE.partnerSocialSecurity).toBe(0);
    expect(results.get().household.active).toBe(false);
  });

  it('FAM-15: benefits $24,000 and $14,000 leave $24,000 after the first death', () => {
    applyPlan(couple);
    const h = results.get().household;
    expect(h.benefitsBeforeToday).toBe(38_000);
    expect(h.benefitAfterToday).toBe(24_000);
    expect(h.incomeDropToday).toBe(14_000);
    // Same rule when the partner holds the larger benefit.
    applyPlan({ ...couple, socialSecurity: 14_000, partnerSocialSecurity: 24_000 });
    expect(results.get().household.benefitAfterToday).toBe(24_000);
  });

  // Both claim at 67 (proxy-fixes R1): you, 65 today, from year 3; your partner, 62, from year 6.
  // Draws: $60,000 for 2 years, $36,000 for 3, $22,000 to the first death, then $36,000.
  const coupleDraws = [
    ...Array(2).fill(60_000),
    ...Array(3).fill(36_000),
    ...Array(15).fill(22_000),
    ...Array(13).fill(36_000),
  ];
  it('the canonical drawdown example: horizon, rate, survivor year, Number and final balance', () => {
    applyPlan(couple);
    const r = results.get();
    expect(r.retDuration).toBe(33); // the younger partner, 62, to 95
    expect(r.withdrawalRate).toBeCloseTo(0.037, 12);
    expect(r.household.survivorYear).toBe(CURRENT_YEAR + 20); // you turn 85
    expect(r.household.survivorIsDefault).toBe(true);
    expect(r.futureIncome).toBe(38_000);
    expect(r.netNeed).toBe(22_000);
    // R3: $22,000 / 3.7% plus the lower-income years: 2 × $24,000 + 5 × $14,000 before both checks
    // start, and 13 × $14,000 after the first death = $300,000 (math audit finding 2).
    expect(r.bridge).toBeCloseTo(300_000, 6);
    expect(r.requiredPortfolio).toBeCloseTo(594_594.59 + 300_000, 1);
    const path = retirementPath();
    expect(path).toHaveLength(33);
    const expected = replay(coupleDraws);
    path.forEach((v, idx) => expect(v, `year ${idx + 1}`).toBeCloseTo(expected[idx], 4));
  });

  it('a partner who claims at 70 starts at 70 with 124% of their benefit (R1)', () => {
    applyPlan({ ...couple, partnerSsClaimAge: 70 });
    const r = results.get();
    expect(r.household.partnerStartYear).toBe(CURRENT_YEAR + 8);
    expect(r.household.partnerStartsLater).toBe(true);
    const partnerRow = r.incomeBreakdown.find((row) => row.label === "Partner's Social Security");
    expect(partnerRow?.today).toBe(14_000);
    expect(partnerRow?.atRetirement).toBeCloseTo(17_360, 6);
    expect(partnerRow?.startYear).toBe(CURRENT_YEAR + 8);
    expect(r.futureIncome).toBeCloseTo(24_000 + 17_360, 6);
  });

  it('one person alone: the same plan without a partner runs 30 years', () => {
    applyPlan({ ...couple, hasPartner: false });
    const r = results.get();
    expect(r.retDuration).toBe(30);
    expect(r.household.active).toBe(false);
    const expected = replay([...Array(2).fill(60_000), ...Array(28).fill(36_000)]);
    expect(retirementPath()[29]).toBeCloseTo(expected[29], 4);
  });

  it('the Step 5 rows sum to futureIncome and name both partners', () => {
    applyPlan({ ...couple, inflation: 3, retYear: CURRENT_YEAR + 10, currentAge: 55 });
    const r = results.get();
    const labels = r.incomeBreakdown.map((row) => row.label);
    expect(labels).toEqual([
      'Your Social Security',
      "Partner's Social Security",
      'Pension',
      'Other Income',
    ]);
    const sum = r.incomeBreakdown.reduce((acc, row) => acc + row.atRetirement, 0);
    expect(sum).toBeCloseTo(r.futureIncome, 6);
    expect(r.futureIncome).toBeCloseTo(38_000 * r.inflationMult, 6);
  });

  it('a survivor year at or before retirement leaves only the larger benefit from year 1', () => {
    applyPlan({
      ...couple,
      inflation: 3,
      retYear: CURRENT_YEAR + 5,
      survivorYear: CURRENT_YEAR + 5,
    });
    let r = results.get();
    expect(r.household.survivorAtOrBeforeRetirement).toBe(true);
    expect(r.futureIncome).toBeCloseTo(24_000 * r.inflationMult, 6);
    expect(r.incomeBreakdown[1].atRetirement).toBe(0);
    // The partner's larger benefit is the one kept.
    applyPlan({
      ...couple,
      partnerSocialSecurity: 30_000,
      retYear: CURRENT_YEAR + 5,
      survivorYear: CURRENT_YEAR + 2,
    });
    r = results.get();
    expect(r.futureIncome).toBe(30_000);
    expect(r.incomeBreakdown[0].atRetirement).toBe(0);
    expect(r.incomeBreakdown[1].atRetirement).toBe(30_000);
  });

  it('a survivor year after the plan ends pays both benefits throughout', () => {
    applyPlan({ ...couple, survivorYear: CURRENT_YEAR + 40 });
    const r = results.get();
    expect(r.household.survivorAfterPlan).toBe(true);
    const draws = [...Array(2).fill(60_000), ...Array(3).fill(36_000), ...Array(28).fill(22_000)];
    expect(retirementPath()[32]).toBeCloseTo(replay(draws)[32], 4);
  });

  it('a younger partner extends the horizon; an older partner sets the survivor year', () => {
    // Partner younger: you 66, partner 60, retiring next year → the partner is 61 then.
    applyPlan({ ...couple, currentAge: 66, partnerAge: 60, retYear: CURRENT_YEAR + 1 });
    let r = results.get();
    expect(r.retirementAge).toBe(61);
    expect(r.yourRetirementAge).toBe(67);
    expect(r.retDuration).toBe(34);
    expect(r.household.survivorYear).toBe(CURRENT_YEAR + 19); // you, the older, turn 85
    // Partner older: you 60, partner 66 → your own horizon; the partner turns 85 in 19 years.
    applyPlan({ ...couple, currentAge: 60, partnerAge: 66, retYear: CURRENT_YEAR + 5 });
    r = results.get();
    expect(r.retirementAge).toBe(65);
    expect(r.retDuration).toBe(30);
    expect(r.household.survivorYear).toBe(CURRENT_YEAR + 19);
    expect(r.household.olderAgeAtSurvivor).toBe(85);
  });

  it('the reduced-benefit scenario cuts both benefits', () => {
    // Retiring 10 years out puts every payment in or after the 2034 depletion year.
    const plan = { ...couple, currentAge: 55, partnerAge: 52, retYear: CURRENT_YEAR + 10 };
    applyPlan({ ...plan, ssReduced: true });
    const r = results.get();
    expect(r.futureIncome).toBeCloseTo(38_000 * 0.83, 6);
    expect(r.household.benefitAfterToday).toBeCloseTo(24_000 * 0.83, 6);
    expect(r.household.incomeDropToday).toBeCloseTo(14_000 * 0.83, 6);
    applyPlan({ ...plan, ssReduced: false });
    expect(results.get().successProbability).toBeGreaterThanOrEqual(r.successProbability);
  });

  it('the first death lowers the success rate against a plan that keeps both benefits', () => {
    applyPlan({ ...couple, currentPortfolio: 400_000, survivorYear: CURRENT_YEAR + 40 });
    const both = results.get().successProbability;
    applyPlan({ ...couple, currentPortfolio: 400_000 });
    expect(results.get().successProbability).toBeLessThan(both);
  });

  it('a partner switched on without both ages runs the one-person model', () => {
    applyPlan({ ...couple, hasPartner: false });
    const solo = results.get();
    applyPlan({ ...couple, partnerAge: 0 });
    const missing = results.get();
    expect(missing.household.active).toBe(false);
    expect(missing.household.needsAges).toBe(true);
    expect(missing.requiredPortfolio).toBe(solo.requiredPortfolio);
    expect(missing.netWorthData).toEqual(solo.netWorthData);
    expect(missing.successProbability).toBe(solo.successProbability);
  });

  it('no-partner identity: a same-age partner with no benefit changes nothing', () => {
    // max(a, 0) = a and the younger age is yours, so every output matches the one-person plan.
    const plan = {
      ...couple,
      currentAge: 40,
      partnerAge: 40,
      partnerSocialSecurity: 0,
      inflation: 3,
      retYear: CURRENT_YEAR + 25,
      currentPortfolio: 100_000,
      monthlyContrib: 1000,
    };
    applyPlan({ ...plan, hasPartner: false });
    const solo = results.get();
    applyPlan(plan);
    const pair = results.get();
    expect(pair.household.active).toBe(true);
    expect(pair.requiredPortfolio).toBe(solo.requiredPortfolio);
    expect(pair.netWorthData).toEqual(solo.netWorthData);
    expect(pair.mcNetWorthCone).toEqual(solo.mcNetWorthCone);
    expect(pair.successProbability).toBe(solo.successProbability);
  });
});

describe('quick-start seed after the Stage 4.2 Savings bucket', () => {
  it('money in the Savings bucket comes out of unitemized spending', () => {
    applyPlan({
      hasModifiedRetirement: false,
      currentAge: 35,
      takeHomePay: 5000,
      k401: 300,
      shortTermGoals: 200,
    });
    // 5,000 − (300 invested + 200 saved) = 4,500 a month spent, all carried into retirement
    expect(results.get().retirementMonthlySpend).toBeCloseTo(4500, 6);
  });
});

// ── Proxy-user fixes (studio/specs/proxy-fixes.md, R1–R6, R9) ───────────────────────────────
describe('proxy fixes: income timing, the bridge, the retirement-age default and the levers', () => {
  it('R1: the SSA claiming factors for a full retirement age of 67', () => {
    // 5/9 of 1% a month for 36 months, 5/12 of 1% beyond; +8% a year after 67.
    const expected: Record<number, number> = {
      62: 0.7,
      63: 0.75,
      64: 0.8,
      65: 1 - 24 * (5 / 900),
      66: 1 - 12 * (5 / 900),
      67: 1,
      68: 1.08,
      69: 1.16,
      70: 1.24,
    };
    for (const [age, factor] of Object.entries(expected)) {
      applyPlan({ currentAge: 60, ssClaimAge: Number(age), retYear: CURRENT_YEAR + 2 });
      expect(results.get().ssClaimFactor.you, `age ${age}`).toBeCloseTo(factor, 12);
    }
  });

  it('R1/R3: Social Security starts at the claim age; the years before are a bridge', () => {
    // Age 55, retire at 60, claim at 67; no inflation, so dollars are the same every year.
    applyPlan({
      currentAge: 55,
      retYear: CURRENT_YEAR + 5,
      inflation: 0,
      annualFee: 0,
      retHousing: 5000, // $60,000 a year
      socialSecurity: 24_000,
      withdrawalRate: 4,
    });
    const r = results.get();
    expect(r.ssStart.you).toBe(CURRENT_YEAR + 12);
    expect(r.futureIncome).toBe(24_000);
    expect(r.netNeed).toBe(36_000);
    // 7 years with no benefit (60 to 66) + 5 years of health before 65 at the suggested $800/mo.
    // applyPlan opts out of the suggestion (preMedicareSet), so only the income gap counts here.
    expect(r.bridge).toBe(7 * 24_000);
    expect(r.requiredPortfolio).toBeCloseTo(36_000 / 0.04 + 7 * 24_000, 6);
  });

  it('R5: health before 65 is suggested for anyone retiring before Medicare, and typed figures win', () => {
    applyPlan({
      currentAge: 55,
      retYear: CURRENT_YEAR + 5,
      inflation: 0,
      retHousing: 5000,
      socialSecurity: 0,
      withdrawalRate: 4,
      preMedicareSet: false,
    });
    let r = results.get();
    expect(r.preMedicare.you).toEqual({ gapYears: 5, monthly: 800, suggested: true });
    expect(r.bridge).toBe(5 * 12 * 800);
    applyPlan({
      currentAge: 55,
      retYear: CURRENT_YEAR + 5,
      inflation: 0,
      retHousing: 5000,
      socialSecurity: 0,
      withdrawalRate: 4,
      preMedicareSet: true,
      preMedicareHealth: 1_200,
    });
    r = results.get();
    expect(r.preMedicare.you.suggested).toBe(false);
    expect(r.bridge).toBe(5 * 12 * 1_200);
    // Retiring at 65 or later leaves no gap.
    applyPlan({ currentAge: 55, retYear: CURRENT_YEAR + 10, preMedicareSet: false });
    expect(results.get().preMedicare.you.gapYears).toBe(0);
  });

  it('R2: a pension starts at its own age, at its quoted amount, with no growth before', () => {
    applyPlan({
      currentAge: 55,
      retYear: CURRENT_YEAR + 5, // retire at 60
      pensionStartAge: 65,
      pension: 13_200,
      inflation: 3,
      socialSecurity: 0,
      retHousing: 4000,
    });
    const r = results.get();
    expect(r.pensionStartYear).toBe(CURRENT_YEAR + 10);
    const row = r.incomeBreakdown.find((x) => x.label === 'Pension');
    // In retirement-year dollars: the quote deflated over the 5 years until it starts.
    expect(row?.atRetirement).toBeCloseTo(13_200 / 1.03 ** 5, 6);
    expect(row?.startYear).toBe(CURRENT_YEAR + 10);
  });

  it('R4: an age sets the retirement year to 65 until the user picks one', () => {
    inputs.setKey('currentAge', 40);
    expect(inputs.get().retYear).toBe(CURRENT_YEAR + 25);
    inputs.setKey('currentAge', 59);
    expect(inputs.get().retYear).toBe(CURRENT_YEAR + 6);
    inputs.setKey('hasSetRetYear', true);
    inputs.setKey('retYear', CURRENT_YEAR + 3);
    inputs.setKey('currentAge', 45);
    expect(inputs.get().retYear).toBe(CURRENT_YEAR + 3);
  });

  it('R6: a payroll 401(k) counts toward the contribution seed but not the take-home budget', () => {
    inputs.setKey('k401Payroll', 1_200);
    inputs.setKey('employerMatch', 400);
    inputs.setKey('ira', 500);
    expect(inputs.get().monthlyContrib).toBe(2_100);
    const r = results.get();
    expect(r.outsideTakeHomeMonthly).toBe(1_600);
    expect(r.totalAllocated).toBe(500);
  });

  it('R8: life insurance need = debts + years of income + mortgage + education − savings', () => {
    applyPlan({
      takeHomePay: 6_000,
      lifeIncomeYears: 10,
      lifeMortgage: 250_000,
      lifeEducation: 80_000,
      currentPortfolio: 120_000,
      cashSavings: 10_000,
      debts: [{ id: 'car', name: 'Car', balance: 18_000, apr: 6.5, minPayment: 450 }],
    });
    const li = results.get().lifeInsurance;
    expect(li.income).toBe(720_000);
    expect(li.need).toBe(18_000 + 720_000 + 250_000 + 80_000 - 130_000);
  });

  it("the Safety Net's extra debt payment is part of the take-home budget", () => {
    inputs.setKey('rent', 1_000);
    const before = results.get().unallocated;
    inputs.setKey('debtExtra', 300);
    expect(results.get().unallocated).toBe(before - 300);
  });

  it('Step 2 suggests $0 for debt payments when the debt list is paid off before retirement', () => {
    inputs.setKey('currentAge', 30);
    inputs.setKey('debtMin', 200);
    expect(inputs.get().retDebt).toBeGreaterThan(0);
    inputs.setKey('debts', [{ id: 'cc', name: 'Card', balance: 5_000, apr: 22, minPayment: 200 }]);
    expect(inputs.get().retDebt).toBe(0);
  });

  it('the plan-to age never moves the projection at retirement (separate seeded streams)', () => {
    const plan = {
      currentAge: 34,
      retYear: CURRENT_YEAR + 11,
      currentPortfolio: 780_000,
      monthlyContrib: 9_970,
      retHousing: 5_833,
    };
    applyPlan({ ...plan, planToAge: 80 });
    const at80 = results.get().medianPortfolio;
    applyPlan({ ...plan, planToAge: 110 });
    expect(results.get().medianPortfolio).toBe(at80);
  });

  it('R9: levers re-run the same engine; none when the odds already reach 80%', () => {
    applyPlan({
      currentAge: 35,
      retYear: CURRENT_YEAR + 30,
      retHousing: 4000,
      currentPortfolio: 20_000,
      monthlyContrib: 300,
    });
    const r = results.get();
    expect(r.successProbability).toBeLessThan(0.8);
    const lv = r.levers!;
    expect(lv.retireLater.years).toBeGreaterThanOrEqual(1);
    expect(lv.retireLater.years).toBeLessThanOrEqual(8);
    expect(lv.spendLess.odds).toBeGreaterThan(r.successProbability);
    // The retire-later odds match a direct re-run with that year.
    const odds = lv.retireLater.odds;
    applyPlan({
      currentAge: 35,
      retYear: CURRENT_YEAR + 30 + lv.retireLater.years,
      retHousing: 4000,
      currentPortfolio: 20_000,
      monthlyContrib: 300,
    });
    expect(results.get().successProbability).toBe(odds);
    applyPlan({ retHousing: 2000, currentPortfolio: 2_000_000, monthlyContrib: 1000 });
    expect(results.get().levers).toBeNull();
  });
});

// ── Retirement savings rate (canonical §12): hand-computed reference values ──
describe('retirement savings rate', () => {
  const rate = (patch: Partial<ReturnType<typeof inputs.get>>) => {
    inputs.set({ ...BASE, ...patch });
    return results.get().savingsRate;
  };

  it('counts paycheck and match on both sides: 1,300 / 7,300 = 17.81%', () => {
    const r = rate({ takeHomePay: 6000, k401Payroll: 1000, employerMatch: 300 });
    expect(r.pct).toBeCloseTo(17.8082, 3);
    expect(r.basis).toBe('takeHomePlus');
  });

  it('a maxed paycheck 401(k) alone is 25.39%, while the take-home bucket stays $0', () => {
    expect(rate({ takeHomePay: 6000, k401Payroll: 24_500 / 12 }).pct).toBeCloseTo(25.3886, 3);
    expect(results.get().currentInvestFromTakeHome).toBe(0);
    expect(results.get().totalAllocated).toBe(0);
  });

  it('counts bank-funded accounts and Quick Start deposits, never savings or life insurance', () => {
    expect(
      rate({ takeHomePay: 5000, ira: 500, emergency: 400, edu529: 100, lifeIns: 50 }).pct
    ).toBeCloseTo(10, 10);
    expect(rate({ takeHomePay: 5000, monthlyContrib: 500 }).pct).toBeCloseTo(10, 10);
  });

  it('uses gross pay when entered: 1,300 / 10,000 = 13%', () => {
    const r = rate({ takeHomePay: 6000, k401Payroll: 1000, employerMatch: 300, grossPay: 10_000 });
    expect(r.pct).toBeCloseTo(13, 10);
    expect(r.basis).toBe('gross');
  });

  it('ignores and flags a gross figure below take-home plus paycheck contributions', () => {
    const r = rate({ takeHomePay: 6000, k401Payroll: 1000, grossPay: 6500 });
    expect(r.grossTooLow).toBe(true);
    expect(r.pct).toBeCloseTo(14.2857, 3);
  });

  it('is unavailable without pay, and gross pay never moves the plan', () => {
    expect(rate({ takeHomePay: 0, employerMatch: 300 }).pct).toBeNull();
    rate({ takeHomePay: 6000, k401Payroll: 1000 });
    const before = results.get();
    inputs.setKey('grossPay', 10_000);
    expect(results.get().medianPortfolio).toBe(before.medianPortfolio);
    expect(results.get().requiredPortfolio).toBe(before.requiredPortfolio);
    expect(results.get().unallocated).toBe(before.unallocated);
  });
});

// ── Planned changes in saving (canonical §3) ──
describe('contribution phases', () => {
  const Y = CURRENT_YEAR;
  const plan = (patch: Partial<ReturnType<typeof inputs.get>>) => {
    inputs.set({
      ...BASE,
      hasSetRetYear: true,
      retYear: Y + 10,
      monthlyContrib: 1000,
      hasModifiedContrib: true,
      contribIncrease: 3,
      inflation: 2,
      ...patch,
    });
    return results.get();
  };

  it('no change planned: the path is the stepped-up contribution, and the projection is unmoved', () => {
    const r = plan({});
    expect(r.monthlyByYear).toHaveLength(10);
    r.monthlyByYear.forEach((m, k) => expect(m).toBeCloseTo(1000 * 1.03 ** k, 8));
    expect(r.contribSegments).toEqual([{ from: Y, to: Y + 9, monthly: 1000, phaseId: null }]);
  });

  it('step-up stops at the first change; later amounts rise with inflation from today', () => {
    const r = plan({
      contribPhases: [
        { id: 'b', year: Y + 6, monthly: 0 }, // stored out of order on purpose
        { id: 'a', year: Y + 3, monthly: 400 },
      ],
    });
    expect(r.monthlyByYear[2]).toBeCloseTo(1000 * 1.03 ** 2, 8);
    expect(r.monthlyByYear[3]).toBeCloseTo(400 * 1.02 ** 3, 8);
    expect(r.monthlyByYear[5]).toBeCloseTo(400 * 1.02 ** 5, 8);
    expect(r.monthlyByYear[6]).toBe(0);
    expect(r.contribSegments.map((s) => [s.from, s.to, s.monthly])).toEqual([
      [Y, Y + 2, 1000],
      [Y + 3, Y + 5, 400],
      [Y + 6, Y + 9, 0],
    ]);
  });

  it('stopping saving through a $0 change equals the same stop year, in every headline', () => {
    const a = plan({ contribPhases: [{ id: 'a', year: Y + 4, monthly: 0 }] });
    const b = plan({ contribStopYear: Y + 4 });
    expect(a.projectedPortfolio).toBeCloseTo(b.projectedPortfolio, 6);
    expect(a.medianPortfolio).toBeCloseTo(b.medianPortfolio, 6);
    expect(a.successProbability).toBe(b.successProbability);
  });

  it('the stop year still wins, and a change past it does nothing', () => {
    const base = plan({ contribStopYear: Y + 4 });
    const r = plan({
      contribStopYear: Y + 4,
      contribPhases: [{ id: 'a', year: Y + 5, monthly: 9000 }],
    });
    expect(r.projectedPortfolio).toBe(base.projectedPortfolio);
  });

  it('saving less later lowers the outcome; saving more later raises it', () => {
    const base = plan({}).medianPortfolio;
    expect(
      plan({ contribPhases: [{ id: 'a', year: Y + 3, monthly: 200 }] }).medianPortfolio
    ).toBeLessThan(base);
    expect(
      plan({ contribPhases: [{ id: 'a', year: Y + 3, monthly: 4000 }] }).medianPortfolio
    ).toBeGreaterThan(base);
  });
});

// ── Math audit 2026-12-22: the Number and the levers (studio/audits/math-audit/README.md) ──
describe('math audit fixes', () => {
  const retiree = (patch: Partial<ReturnType<typeof inputs.get>>) => {
    inputs.set({
      ...BASE,
      annualFee: 0.2,
      hasSetRetYear: true,
      hasModifiedRetirement: true,
      hasModifiedContrib: true,
      retYear: CURRENT_YEAR,
      currentAge: 67,
      retMisc: 5000,
      socialSecurity: 0,
      ...patch,
    });
    return results.get();
  };
  const oddsHoldingTheNumber = (patch: Partial<ReturnType<typeof inputs.get>>) => {
    const { requiredPortfolio } = retiree(patch);
    return retiree({ ...patch, currentPortfolio: requiredPortfolio }).successProbability;
  };

  it('holding exactly the Number gives similar, never weaker, odds however income behaves', () => {
    const plain = oddsHoldingTheNumber({});
    for (const patch of [
      { pension: 40_000, pensionCola: true },
      { pension: 40_000 }, // was 17%
      { otherIncome: 20_000 },
      { socialSecurity: 40_000, ssReduced: true },
      { socialSecurity: 30_000, hasPartner: true, partnerAge: 67, partnerSocialSecurity: 15_000 },
    ]) {
      const odds = oddsHoldingTheNumber(patch);
      expect(odds).toBeGreaterThanOrEqual(plain - 0.02);
      expect(odds).toBeLessThan(plain + 0.12);
    }
  });

  it('testing the Social Security cut raises the Number by the benefits lost', () => {
    const full = retiree({ socialSecurity: 40_000 }).requiredPortfolio;
    const cut = retiree({ socialSecurity: 40_000, ssReduced: true });
    const yearsCut = CURRENT_YEAR + cut.retDuration - Math.max(CURRENT_YEAR, 2034);
    if (CURRENT_YEAR < 2034) {
      expect(cut.requiredPortfolio - full).toBeCloseTo(0.17 * 40_000 * yearsCut, 4);
      expect(cut.bridgeReasons.ssCut).toBe(true);
    }
  });

  it('having an income source never raises the Number (second review, 26 of 304 plans did)', () => {
    const older = {
      currentAge: 40,
      hasSetRetYear: false,
      hasPartner: true,
      partnerAge: 58,
      partnerSsClaimAge: 70,
    };
    const both = { ...older, socialSecurity: 18_000, partnerSocialSecurity: 30_000 };
    const plans = [
      [both, { ...both, socialSecurity: 0 }],
      [{ pension: 30_000 }, {}],
      [{ otherIncome: 20_000 }, {}],
      [{ currentAge: 50, pension: 9_000, pensionStartAge: 90 }, { currentAge: 50 }],
      [
        { currentAge: 50, retMisc: 3000, inflation: 8, pension: 40_000 },
        { currentAge: 50, retMisc: 3000, inflation: 8 },
      ],
    ];
    for (const [withIncome, without] of plans)
      expect(retiree(withIncome).requiredPortfolio).toBeLessThanOrEqual(
        retiree(without).requiredPortfolio + 0.01
      );
  });

  it('income above spending caps each year at what that year needs', () => {
    const r = retiree({
      currentAge: 60,
      retMisc: 1000,
      socialSecurity: 40_000,
      preMedicareSet: true,
    });
    expect(r.requiredPortfolio).toBeCloseTo(7 * 12_000, 6);
  });

  it('claiming at 70 is offered only to someone who has not reached their claim age', () => {
    const base = { currentPortfolio: 300_000, socialSecurity: 24_000 };
    expect(retiree({ ...base, currentAge: 72 }).levers).not.toBeNull();
    expect(retiree({ ...base, currentAge: 72 }).levers?.claimAt70).toBeNull();
    expect(retiree({ ...base, currentAge: 67 }).levers?.claimAt70).toBeNull();
    expect(retiree({ ...base, currentAge: 62 }).levers?.claimAt70?.who).toBe('you');
    const couple = { ...base, currentAge: 72, hasPartner: true, partnerSocialSecurity: 12_000 };
    expect(retiree({ ...couple, partnerAge: 60 }).levers?.claimAt70?.who).toBe('partner');
  });
});

describe('income tax in retirement and the Social Security effect', () => {
  const set = (patch: Partial<ReturnType<typeof inputs.get>>) => {
    inputs.set({
      ...BASE,
      annualFee: 0.2,
      currentAge: 40,
      takeHomePay: 6000,
      monthlySpend: 4500,
      ...patch,
    });
    return results.get();
  };
  const today = () => results.get().requiredPortfolio / results.get().inflationMult;

  it.each([
    [0, 956_716],
    [6, 1_044_870],
    [11, 1_127_411],
  ])('approved example at %s%% = $%s', (retTaxRate, expected) => {
    set({ retTaxRate });
    expect(Math.round(today())).toBe(expected);
  });

  it('a higher rate never lowers the Number or raises the odds', () => {
    let last = { required: 0, success: 2 };
    for (const retTaxRate of [0, 3, 6, 11, 16, 25, 40]) {
      const r = set({ retTaxRate, currentPortfolio: 200_000, k401Payroll: 1500 });
      expect(r.requiredPortfolio).toBeGreaterThan(last.required);
      expect(r.successProbability).toBeLessThanOrEqual(last.success);
      last = { required: r.requiredPortfolio, success: r.successProbability };
    }
  });

  it('holding exactly the Number gives similar odds at 0%, 6% and 11%', () => {
    const at = (retTaxRate: number) => {
      const base = { currentAge: 67, hasSetRetYear: true, retYear: CURRENT_YEAR, retTaxRate };
      const { requiredPortfolio } = set(base);
      return set({ ...base, currentPortfolio: requiredPortfolio }).successProbability;
    };
    expect(Math.abs(at(6) - at(0))).toBeLessThan(0.04);
    expect(Math.abs(at(11) - at(0))).toBeLessThan(0.04);
  });

  it('reports what each benefit does, and leaves the saved plan alone', () => {
    set({ socialSecurity: 24_000, currentPortfolio: 300_000, k401Payroll: 1000 });
    const before = inputs.get();
    const [yours] = socialSecurityImpact();
    expect(inputs.get()).toBe(before);
    const withIt = today();
    inputs.setKey('socialSecurity', 0);
    expect(yours.numberDrop).toBeCloseTo(today() - withIt, 4);
    expect(yours.oddsWithout).toBe(results.get().successProbability);
    expect(yours.oddsWith).toBeGreaterThan(yours.oddsWithout);
    expect(socialSecurityImpact()).toEqual([]);
  });

  it("a partner's benefit counts only once both ages are in", () => {
    set({ socialSecurity: 24_000, hasPartner: true, partnerSocialSecurity: 20_000 });
    expect(socialSecurityImpact().map((x) => x.who)).toEqual(['you']);
    inputs.setKey('partnerAge', 38);
    expect(socialSecurityImpact().map((x) => x.who)).toEqual(['you', 'partner']);
    expect(socialSecurityImpact()[1].numberDrop).toBeGreaterThan(0);
  });
});
