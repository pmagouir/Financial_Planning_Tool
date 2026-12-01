"""c_coherence.py — section C experiments (model coherence). Drives the REAL engine through
run_engine.mts for every app number, and mc_lib.py (independent, N=300,000) for large-sample truth.
Run from the repo root:  python3 studio/audits/artifacts/engine-verification/c_coherence.py > .../c_coherence_report.txt
"""
import json, os, subprocess, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from mc_lib import simulate, params_from_inputs

NOW = 2026
RET = ["retHousing", "retTransport", "retGroceries", "retHealth", "retChild", "retIns", "retDebt",
       "retEnt", "retDining", "retPersonal", "retMisc"]
ENV = dict(os.environ, PATH="/opt/homebrew/bin:" + os.environ.get("PATH", ""))
_n = [0]


def engine(cases):
    _n[0] += 1
    path = os.path.join(HERE, f"cases_c_{_n[0]:02d}.json")
    json.dump(cases, open(path, "w"), indent=1)
    out = subprocess.run(["node", "--no-warnings", os.path.join(HERE, "run_engine.mts"), path],
                         capture_output=True, text=True, env=ENV, check=True).stdout
    return {r["id"]: r for r in map(json.loads, out.strip().split("\n"))}


def plan(monthly_spend=5000, **kw):
    b = {k: 0 for k in RET}
    b["retHousing"] = monthly_spend
    b.update(retYear=NOW + 25, retDuration=25, inflation=3.0, socialSecurity=18000, pension=0,
             otherIncome=0, currentPortfolio=100000, monthlyContrib=1000, contribIncrease=3.0,
             annualReturn=7.0, contribStopYear=0, withdrawalRate=0)
    b.update(kw)
    return b


def truth_success(inp, start=None, N=300_000, seed=5, **kw):
    return simulate(params_from_inputs(inp), N=N, seed=seed, start_override=start, **kw)["success"]


def need_for(inp, target, N=200_000):
    """Starting balance at retirement giving `target` success (bisection, common random numbers)."""
    lo, hi = 0.0, 2e7
    for _ in range(40):
        mid = (lo + hi) / 2
        if truth_success(inp, start=mid, N=N, seed=5) >= target:
            hi = mid
        else:
            lo = mid
    return hi


H = lambda t: print(f"\n=== {t} ===")  # noqa: E731

# ── C1 ──
H("C1  monthlyContrib seed includes emergency fund, 529 and life-insurance premiums")
step1 = [["takeHomePay", 7500], ["k401", 800], ["employerMatch", 400], ["ira", 300], ["hsa", 150],
         ["taxable", 200], ["emergency", 400], ["edu529", 300], ["lifeIns", 150]]
base_c1 = {k: v for k, v in plan(5000, currentPortfolio=60000, monthlyContrib=0).items() if k not in RET}
after = [["hasModifiedRetirement", True], ["retHousing", 5000]]
r = engine([
    # Step 1 entered first (the subscriber seeds monthlyContrib), then the Step 2 spend is set.
    {"id": "seeded", "raw": True, "lite": True, "inputs": base_c1, "steps": step1 + after},
    {"id": "retirement-only", "lite": True, "inputs": {**plan(5000, currentPortfolio=60000, monthlyContrib=1850), **dict(step1)}},
    {"id": "ex-hsa", "lite": True, "inputs": {**plan(5000, currentPortfolio=60000, monthlyContrib=1700), **dict(step1)}},
    # Step 2 touched FIRST (hasModifiedRetirement = true), Step 1 investments entered afterwards.
    {"id": "step2-first", "raw": True, "lite": True, "inputs": base_c1, "steps": after + step1},
])
for k in r:
    x = r[k]["results"]; i = r[k]["inputs"]
    print(f"{k:16s} monthlyContrib {i['monthlyContrib']:>6,.0f} | median {x['medianPortfolio']:>12,.0f} (today's $ {x['medianPortfolio']/x['inflationMult']:,.0f}) | "
          f"required {x['requiredPortfolio']:,.0f} | success {x['successProbability']:.3f} | shortfall/mo {x['monthlyShortfall']:,.0f} | currentInvest {x['currentInvest']:,.0f} totalAllocated {x['totalAllocated']:,.0f}")
a, b = r["seeded"]["results"], r["retirement-only"]["results"]
print(f"overstatement of contribution: {2700/1850-1:+.1%}; of median portfolio: {a['medianPortfolio']/b['medianPortfolio']-1:+.1%} "
      f"(${a['medianPortfolio']-b['medianPortfolio']:,.0f} nominal); success {a['successProbability']:.3f} vs {b['successProbability']:.3f}")

# ── C2 ──
H("C2  pension / other income: what the engine does")
r = engine([
    {"id": "pension-24k", "inputs": plan(5000, socialSecurity=0, pension=24000)},
    {"id": "ss-24k", "inputs": plan(5000, socialSecurity=24000, pension=0)},
])
for k in r:
    x = r[k]["results"]; d = params_from_inputs(r[k]["inputs"])
    print(f"{k:12s} inflationMult {x['inflationMult']:.4f} | required {x['requiredPortfolio']:,.0f} | engine flatIncome (pension x inflationMult) {d['F']:,.0f} | inflatingNet {d['A']:,.0f} | success {x['successProbability']:.3f}")
d = params_from_inputs(plan(5000, socialSecurity=0, pension=24000))
w = [max(0, d['A'] * 1.03 ** (t - 1) - d['F']) for t in range(1, 26)]
print(f"pension plan net draw: year 1 {w[0]:,.0f}, year 25 {w[-1]:,.0f} (x{w[-1]/w[0]:.2f}); an all-CPI-indexed income gives x{1.03**24:.2f}")
print("=> pension is indexed at CPI for the 25 years BEFORE retirement (24,000 -> %s), then held flat in nominal dollars." % f"{d['F']:,.0f}")
print("   UI text 'held flat ... we do NOT inflation-adjust pensions' (Step 3) and 'held flat in today's dollars' (Methodology 02) do not describe this.")
for label, inp in [("exactly-funded, SS 24k   ", plan(5000, socialSecurity=24000, retYear=NOW, monthlyContrib=0)),
                   ("exactly-funded, pension 24k", plan(5000, socialSecurity=0, pension=24000, retYear=NOW, monthlyContrib=0))]:
    d = params_from_inputs(inp)
    print(f"{label}: required {d['required']:,.0f}; true success starting with exactly that: {truth_success(inp, start=d['required']):.3f}; "
          f"portfolio for the SS-plan's success level: see next line")
ss_inp = plan(5000, socialSecurity=24000, retYear=NOW, monthlyContrib=0)
pn_inp = plan(5000, socialSecurity=0, pension=24000, retYear=NOW, monthlyContrib=0)
tgt = truth_success(ss_inp, start=params_from_inputs(ss_inp)["required"])
eq = need_for(pn_inp, tgt)
print(f"pension plan needs {eq:,.0f} for the same {tgt:.1%} success the SS plan gets at the shared target {params_from_inputs(pn_inp)['required']:,.0f} -> target understated by {1-params_from_inputs(pn_inp)['required']/eq:.1%}")

# ── C3 ──
H("C3  clamps: SS above spending; pension pushes year-1 net need to zero")
cases = [
    {"id": "ss72k>spend60k", "inputs": plan(5000, socialSecurity=72000)},
    {"id": "ss18k+pension45k, no savings", "inputs": plan(5000, pension=45000, retYear=NOW, currentPortfolio=0, monthlyContrib=0)},
    {"id": "ss18k+pension45k, 50k saved", "inputs": plan(5000, pension=45000, retYear=NOW, currentPortfolio=50000, monthlyContrib=0)},
    {"id": "ss18k+pension45k, 200k saved", "inputs": plan(5000, pension=45000, retYear=NOW, currentPortfolio=200000, monthlyContrib=0)},
    {"id": "ss18k+pension45k, retire in 25y", "inputs": plan(5000, pension=45000)},
]
r = engine(cases)
for k in r:
    x = r[k]["results"]
    prog = min(100, x['medianPortfolio'] / max(1, x['requiredPortfolio']) * 100)
    print(f"{k:34s} required {x['requiredPortfolio']:>10,.0f} | medianGap {x['medianGap']:>12,.0f} | Step 5 progress {prog:.0f}% | success {x['successProbability']:.3f} | p10DepletionYear {x['p10DepletionYear']} | planReady {x['planReady']}")
pz = plan(5000, pension=45000, retYear=NOW, currentPortfolio=0, monthlyContrib=0)
d = params_from_inputs(pz)
w = [max(0, d['A'] * 1.03 ** (t - 1) - d['F']) for t in range(1, 26)]
print(f"net draws by year (retire now): first positive in year {next(i for i, v in enumerate(w, 1) if v > 0)}; year 10 {w[9]:,.0f}; year 25 {w[24]:,.0f}; 25-year total {sum(w):,.0f}")
print(f"portfolio actually needed at retirement: 75% success {need_for(pz, .75):,.0f}; 90% success {need_for(pz, .90):,.0f}  (app's 'Required Portfolio': $0)")

# ── C4 ──
H("C4  retirement return floor max(4%, 0.85r)")
for rr in [3.0, 3.5, 4.0, 4.7, 5.0, 7.0]:
    inp = plan(40000 / 12, socialSecurity=0, retYear=NOW, retDuration=30, currentPortfolio=1_000_000, monthlyContrib=0, annualReturn=rr)
    p = params_from_inputs(inp)
    s_floor = simulate(p, N=300_000, seed=5)["success"]
    p2 = dict(p, rho=0.85 * rr / 100)
    s_nofloor = simulate(p2, N=300_000, seed=5)["success"]
    print(f"return input {rr:.1f}%: accumulation mean {rr:.2f}% sigma 16% | retirement mean used {p['rho']:.2%} (0.85r = {0.85*rr:.2f}%) sigma 10% | "
          f"$1M/4%/30y success with floor {s_floor:.3f}, without floor {s_nofloor:.3f}")
r = engine([{"id": "inflation8-return3", "lite": True, "inputs": plan(5000, inflation=8, annualReturn=3)},
            {"id": "inflation8-return3-funded-now", "lite": True, "inputs": plan(5000, inflation=8, annualReturn=3, retYear=NOW, socialSecurity=0, currentPortfolio=1_500_000, monthlyContrib=0)}])
for k in r:
    x = r[k]["results"]
    print(f"{k}: required {x['requiredPortfolio']:,.0f} median {x['medianPortfolio']:,.0f} progress {min(100, x['medianPortfolio']/max(1,x['requiredPortfolio'])*100):.0f}% success {x['successProbability']:.3f} p10DepletionYear {x['p10DepletionYear']} (all finite: {all(np.isfinite(v) for v in x.values() if isinstance(v, float))})")

# ── C5 ──
H("C5  bracket cliffs, and target (25x-style) vs Monte Carlo success")
r = engine([{"id": f"dur{d}", "lite": True, "inputs": plan(5000, retDuration=d)} for d in [14, 15, 24, 25, 34, 35]])
for a_, b_ in [(14, 15), (24, 25), (34, 35)]:
    A, B = r[f"dur{a_}"]["results"], r[f"dur{b_}"]["results"]
    print(f"{a_} -> {b_} years: rate {A['withdrawalRate']:.3f} -> {B['withdrawalRate']:.3f}; required {A['requiredPortfolio']:,.0f} -> {B['requiredPortfolio']:,.0f} "
          f"({B['requiredPortfolio']/A['requiredPortfolio']-1:+.1%}, today's $ {(B['requiredPortfolio']-A['requiredPortfolio'])/A['inflationMult']:+,.0f}); "
          f"app success {A['successProbability']:.3f} -> {B['successProbability']:.3f}")
print("\ntrue success of a plan that starts retirement with EXACTLY the app's required portfolio (no income, 3% inflation):")
print("duration(rate)   " + "  ".join(f"r={x:>4.1f}%" for x in [3, 5, 7, 9, 12]))
for dur in [10, 14, 15, 20, 24, 25, 30, 34, 35, 40, 50]:
    row = []
    for rr in [3, 5, 7, 9, 12]:
        inp = plan(40000 / 12, socialSecurity=0, retYear=NOW, retDuration=dur, monthlyContrib=0, annualReturn=rr)
        d = params_from_inputs(inp)
        row.append(f"{truth_success(inp, start=d['required'], N=200_000):7.1%}")
    wr = 40000 / params_from_inputs(plan(40000 / 12, socialSecurity=0, retYear=NOW, retDuration=dur))["required"]
    print(f"{dur:>3d}y ({wr:.1%})     " + "  ".join(row))
cases = [
    {"id": "funded-but-fragile: 100% of target, 35y, return 4%, inflation 4%", "lite": True,
     "inputs": plan(40000 / 12, socialSecurity=0, retYear=NOW, retDuration=35, annualReturn=4, inflation=4, currentPortfolio=round(40000 / 0.035), monthlyContrib=0)},
    {"id": "funded-but-fragile: 100% of target, 30y, return 5%", "lite": True,
     "inputs": plan(40000 / 12, socialSecurity=0, retYear=NOW, retDuration=30, annualReturn=5, currentPortfolio=1_000_000, monthlyContrib=0)},
    {"id": "short-but-safe: 60% of target, 15y retirement", "lite": True,
     "inputs": plan(40000 / 12, socialSecurity=0, retYear=NOW, retDuration=15, currentPortfolio=round(0.6 * 40000 / 0.045), monthlyContrib=0)},
    {"id": "short-but-safe: 55% of target, 10y retirement", "lite": True,
     "inputs": plan(40000 / 12, socialSecurity=0, retYear=NOW, retDuration=10, currentPortfolio=round(0.55 * 40000 / 0.05), monthlyContrib=0)},
    {"id": "short-but-safe: 70% of target, 24y, return 10%", "lite": True,
     "inputs": plan(40000 / 12, socialSecurity=0, retYear=NOW, retDuration=24, annualReturn=10, currentPortfolio=round(0.7 * 40000 / 0.045), monthlyContrib=0)},
]
r = engine(cases)
print("\napp output for plans where the two verdicts disagree:")
for k in r:
    x = r[k]["results"]
    print(f"{k:66s} required {x['requiredPortfolio']:>10,.0f} | median {x['medianPortfolio']:>10,.0f} ({x['medianPortfolio']/x['requiredPortfolio']:.0%} of target, gap {x['medianGap']:+,.0f}) | app success {x['successProbability']:.3f} | p10DepletionYear {x['p10DepletionYear']}")

# ── C6 ──
H("C6  the clock: same inputs on 2026-12-31 and 2027-01-01")
b = plan(5000)
r = engine([{"id": "2026", "lite": True, "inputs": b}, {"id": "2027", "fakeYear": 2027, "lite": True, "inputs": b},
            {"id": "2026-defaults2049", "lite": True, "inputs": plan(4000, retYear=2049)}, {"id": "2027-defaults2049", "fakeYear": 2027, "lite": True, "inputs": plan(4000, retYear=2049)},
            {"id": "2026-near", "lite": True, "inputs": plan(4000, retYear=2031, currentPortfolio=900000, monthlyContrib=3000)}, {"id": "2027-near", "fakeYear": 2027, "lite": True, "inputs": plan(4000, retYear=2031, currentPortfolio=900000, monthlyContrib=3000)}])
for a_, b_ in [("2026", "2027"), ("2026-defaults2049", "2027-defaults2049"), ("2026-near", "2027-near")]:
    A, B = r[a_]["results"], r[b_]["results"]
    print(f"{a_} -> {b_}: yearsToRet {A['yearsToRet']} -> {B['yearsToRet']}; required today's$ {A['requiredPortfolio']/A['inflationMult']:,.0f} -> {B['requiredPortfolio']/B['inflationMult']:,.0f}; "
          f"median today's$ {A['medianPortfolio']/A['inflationMult']:,.0f} -> {B['medianPortfolio']/B['inflationMult']:,.0f} ({(B['medianPortfolio']/B['inflationMult'])/(A['medianPortfolio']/A['inflationMult'])-1:+.1%}); "
          f"success {A['successProbability']:.3f} -> {B['successProbability']:.3f}; add/mo {A['monthlyShortfall']:,.0f} -> {B['monthlyShortfall']:,.0f}")
r = engine([{"id": "retDuration-0", "lite": True, "inputs": plan(5000, retDuration=0)}, {"id": "retDuration-1", "lite": True, "inputs": plan(5000, retDuration=1)},
            {"id": "retDuration-60", "lite": True, "inputs": plan(5000, retDuration=60)},
            {"id": "retYear-now (yearsToRet 0)", "lite": True, "inputs": plan(5000, retYear=NOW)},
            {"id": "retYear-2024 (past)", "inputs": plan(5000, retYear=2024)},
            {"id": "stop-2020 (before now)", "lite": True, "inputs": plan(5000, contribStopYear=2020)},
            {"id": "stop-now", "lite": True, "inputs": plan(5000, contribStopYear=NOW)},
            {"id": "stop-2060 (after retirement)", "lite": True, "inputs": plan(5000, contribStopYear=2060)},
            {"id": "stop-0 (default)", "lite": True, "inputs": plan(5000)}])
for k in r:
    x = r[k]["results"]
    extra = ""
    if "netWorthData" in x:
        extra = f" | netWorthData years {[p['year'] for p in x['netWorthData']][:4]} vs mcNetWorthCone years {[p['year'] for p in x['mcNetWorthCone']][:4]}"
    print(f"{k:30s} yearsToRet {x['yearsToRet']:>2d} yearsContributing {x['yearsContributing']:>2d} rate {x['withdrawalRate']:.3f} required {x['requiredPortfolio']:>12,.0f} projected {x['projectedPortfolio']:>12,.0f} "
          f"median {x['medianPortfolio']:>12,.0f} success {x['successProbability']:.3f} dep {x['p10DepletionYear']} add/mo {x['monthlyShortfall']:,.0f}{extra}")

# ── C7 ──
H("C7  gap solver: after adding the suggested monthly amount")
gp = {
    "reference 25y": plan(5000),
    "defaults 2049": plan(4000, retYear=2049),
    "young 40y": plan(4500, retYear=NOW + 40, retDuration=30, currentPortfolio=10000, monthlyContrib=600),
    "late 12y": plan(4200, retYear=NOW + 12, currentPortfolio=50000, monthlyContrib=1500),
    "5y to go": plan(4000, retYear=NOW + 5, currentPortfolio=600000, monthlyContrib=2000),
    "high return 10%": plan(8000, annualReturn=10),
    "low return 4%": plan(3500, annualReturn=4, currentPortfolio=250000, monthlyContrib=1500),
    "stop in 10y": plan(5000, contribStopYear=NOW + 10),
    "step-up 8%": plan(6000, contribIncrease=8),
    "from zero 30y": plan(4000, retYear=NOW + 30, currentPortfolio=0, monthlyContrib=500),
}
r1 = engine([{"id": k, "lite": True, "inputs": v} for k, v in gp.items()])
r2 = engine([{"id": k, "lite": True, "inputs": dict(v, monthlyContrib=v["monthlyContrib"] + r1[k]["results"]["monthlyShortfall"])} for k, v in gp.items()])
print("plan | gap before | suggested add/mo | gap after (share of original gap left) | median/target after | success before -> after | amount that truly closes the median gap (ratio to suggestion)")
for k, v in gp.items():
    a, b = r1[k]["results"], r2[k]["results"]
    if a["medianGap"] >= 0:
        print(f"{k}: no shortfall"); continue
    # true closing amount under the app's own MC model: median is linear in C only approximately -> bisection on truth sim
    lo, hi = 0.0, 20 * a["monthlyShortfall"] + 1
    for _ in range(30):
        mid = (lo + hi) / 2
        p = params_from_inputs(dict(v, monthlyContrib=v["monthlyContrib"] + mid))
        med = float(np.median(simulate(p, N=100_000, seed=3)["accum"][-1]))
        if med >= a["requiredPortfolio"]:
            hi = mid
        else:
            lo = mid
    print(f"{k:16s} | {a['medianGap']:>12,.0f} | {a['monthlyShortfall']:>7,.0f} | {b['medianGap']:>11,.0f} ({b['medianGap']/a['medianGap']:.1%}) | {b['medianPortfolio']/b['requiredPortfolio']:.1%} | "
          f"{a['successProbability']:.3f} -> {b['successProbability']:.3f} | {hi:,.0f} ({hi/a['monthlyShortfall']:.2f}x)")

# ── C8 ──
H("C8  Step 3 four-row chain vs the displayed result")
r = engine([{"id": "canonical reference (5,000/mo, 25y)", "lite": True, "inputs": plan(5000)},
            {"id": "app defaults (retire 2049), 4,000/mo", "lite": True, "inputs": plan(4000, retYear=2049)}])
for k in r:
    x = r[k]["results"]; i = r[k]["inputs"]
    chain = x["futureAnnualNeed"] / x["withdrawalRate"]
    print(f"{k}: row 03 {x['futureAnnualNeed']:,.2f} / row 04 rate {x['withdrawalRate']:.1%} = {chain:,.2f} (${chain/1e6:.2f}M) but row 04 displays requiredPortfolio {x['requiredPortfolio']:,.2f} (${x['requiredPortfolio']/1e6:.2f}M); "
          f"gap {chain-x['requiredPortfolio']:,.2f} = SS {i['socialSecurity']:,} x {x['inflationMult']:.6f} / {x['withdrawalRate']} = {i['socialSecurity']*x['inflationMult']/x['withdrawalRate']:,.2f} (today's $ {i['socialSecurity']/x['withdrawalRate']:,.0f})")

# ── C9 ──
H("C9  the same quantity computed two ways")
r = engine([{"id": "100/mo", "lite": True, "inputs": plan(5000, currentPortfolio=0, monthlyContrib=100, contribIncrease=0)},
            {"id": "100/mo 40y", "lite": True, "inputs": plan(5000, currentPortfolio=0, monthlyContrib=100, contribIncrease=0, retYear=NOW + 40)},
            {"id": "small-shortfall", "lite": True, "inputs": plan(4000, retYear=2049)}])
for k in ["100/mo", "100/mo 40y"]:
    x = r[k]["results"]
    print(f"{k}: Step 3 'starter habit' starter100FV {x['starter100FV']:,.0f} vs Step 4/5 median for the identical $100/mo plan {x['medianPortfolio']:,.0f} ({x['medianPortfolio']/x['starter100FV']-1:+.1%}); deterministic projected {x['projectedPortfolio']:,.0f}")
x = r["small-shortfall"]["results"]
ms = x["monthlyShortfall"]
step5 = (f"${ms/1e6:.2f}M" if ms >= 1e6 else f"${round(ms):,}" if ms >= 1000 else "$" + subprocess.run(["node", "-e", f"console.log(String({ms!r}))"], capture_output=True, text=True, env=ENV).stdout.strip())
print(f"monthlyShortfall {ms!r}: Step 4 prints '${ms:,.0f}/mo' (formatCurrency); Step 5 formatLarge (Step5_Summary.tsx:36-40, value < 1000 -> `$${{value}}`) prints 'add {step5}/mo to close it'")
m = 1.07 ** (1 / 12) - 1
end = 500 * ((1.07 ** 30 - 1) / m); start = end * (1 + m)
print(f"$500/mo, 7%, 30y: TryItDemo / engine convention (end of month) {end:,.0f}; CompoundCalculator loop (contribution added BEFORE the month's growth) {start:,.0f} ({start/end-1:+.3%}); at 15% (slider max) the factor is {(1.15**(1/12)-1):+.3%}")
print("Step 1 percentages: take-home 5,000, fixed 2,500, 401(k) 500, match 250, guilt-free 1,750:")
r = engine([{"id": "s1", "lite": True, "inputs": {"takeHomePay": 5000, "rent": 2500, "k401": 500, "employerMatch": 250, "dining": 1750}}])
x = r["s1"]["results"]
print(f"  bar segments: fixed {x['currentFixed']/5000:.1%} + investing {x['currentInvest']/5000:.1%} + guilt-free {x['currentGuiltFree']/5000:.1%} = {(x['currentFixed']+x['currentInvest']+x['currentGuiltFree'])/5000:.1%}; "
      f"ribbon usage totalAllocated/takeHome = {x['totalAllocated']/5000:.1%}, 'Unallocated: ${5000-x['totalAllocated']:,.0f}'")
print("Category 'Today' sums: engine seed misc = tech+homeImp+subscriptions+misc (financialPlan.ts:164); Step 2 misc = tech+homeImp+misc (Step2_RetirementDesign.tsx:45).")
print("  tech 50 + subscriptions 100 -> engine seeds retMisc = round(150 x 0.8) = 120; Step 2 shows 'Today: $50' and '+140% vs today' (true relation: -20%).")
print("  engine/Step 2 personal = personal+clothes+gifts+dev; Step 5 chart 'Personal' today = personal+clothes+gifts (Step5_Summary.tsx:234) -> dev omitted.")
for pct in [4, 5, 44, 45, 65, 74, 75, 85, 94, 95, 99]:
    print(f"  oddsOutOfTen({pct}%) = {max(0, min(10, int(pct / 10 + 0.5)))} of 10", end=";")
print()

# ── C10 ──
H("C10  defaults")
for rr in [5, 7, 9]:
    s2 = np.log(1 + 0.16 ** 2 / (1 + rr / 100) ** 2)
    print(f"return chip {rr}%: arithmetic mean {rr}%, sigma 16% -> median compound growth {(1+rr/100)*np.exp(-s2/2)-1:.2%}; retirement mean {max(4, .85*rr):.2f}% sigma 10% -> implied bond return for a 60/40 mix {(max(4,.85*rr)-.6*rr)/.4:.2f}%")
r = engine([{"id": "early-retiree SS 18k", "lite": True, "inputs": plan(5000, retYear=NOW + 5, retDuration=45, currentPortfolio=1_300_000)},
            {"id": "early-retiree SS 0", "lite": True, "inputs": plan(5000, retYear=NOW + 5, retDuration=45, socialSecurity=0, currentPortfolio=1_300_000)}])
A, B = r["early-retiree SS 18k"]["results"], r["early-retiree SS 0"]["results"]
print(f"retire in 5 years for 45 years: default SS 18,000 is credited from retirement year 1 (no age input exists): required today's$ {A['requiredPortfolio']/A['inflationMult']:,.0f} vs {B['requiredPortfolio']/B['inflationMult']:,.0f} without it "
      f"(difference {(B['requiredPortfolio']-A['requiredPortfolio'])/A['inflationMult']:,.0f}); success {A['successProbability']:.3f} vs {B['successProbability']:.3f}")
