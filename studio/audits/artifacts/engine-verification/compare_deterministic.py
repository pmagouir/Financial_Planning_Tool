"""compare_deterministic.py — engine output vs independent_model.py, per quantity.

Run (after make_cases_deterministic.py and run_engine.mts):
  python3 studio/audits/artifacts/engine-verification/compare_deterministic.py > .../deterministic_report.txt
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from independent_model import deterministic, smart_defaults, RET_KEYS

HERE = os.path.dirname(os.path.abspath(__file__))
ABS_TOL, REL_TOL = 1e-6, 1e-9

stats = {}   # quantity -> [max_abs, max_rel, n, worst_id]
bad = []     # (id, quantity, engine, independent)
notes = []


def cmp(cid, name, eng, ind):
    if eng is None or ind is None:
        bad.append((cid, name, eng, ind)); return
    a = abs(eng - ind)
    rel = a / max(abs(ind), 1e-12) if ind != 0 else (0.0 if a == 0 else float("inf"))
    s = stats.setdefault(name, [0.0, 0.0, 0, ""])
    s[2] += 1
    if a > s[0]:
        s[0], s[3] = a, cid
    if ind != 0 and rel > s[1]:
        s[1] = rel
    if a > ABS_TOL and rel > REL_TOL:
        bad.append((cid, name, eng, ind))


n_cases = 0
for line in open(os.path.join(HERE, "engine_deterministic.jsonl")):
    rec = json.loads(line)
    cid, inp, res, year = rec["id"], rec["inputs"], rec["results"], rec["engineYear"]
    n_cases += 1
    ind = deterministic(inp, year)
    for k in ["yearsToRet", "inflationMult", "withdrawalRate", "annualRetSpend", "futureAnnualNeed",
              "requiredPortfolio", "projectedPortfolio", "gap", "yearsContributing", "starter100FV",
              "currentFixed", "currentInvest", "currentGuiltFree", "totalAllocated"]:
        cmp(cid, k, res[k], ind[k])
    if res["planReady"] != ind["planReady"]:
        bad.append((cid, "planReady", res["planReady"], ind["planReady"]))
    # netNeed is not exported; it is recovered as requiredPortfolio * withdrawalRate.
    cmp(cid, "netNeed (required x rate)", res["requiredPortfolio"] * res["withdrawalRate"], ind["netNeed"])
    nw = res["netWorthData"]
    pre = [p for p in nw if p["phase"] == "Pre-Retirement"]
    post = [p for p in nw if p["phase"] == "Retirement"]
    if len(pre) != len(ind["accumulation"]) or len(post) != len(ind["drawdown"]):
        bad.append((cid, "series length", (len(pre), len(post)), (len(ind["accumulation"]), len(ind["drawdown"]))))
    else:
        for p, v in zip(pre, ind["accumulation"]):
            cmp(cid, "accumulation path (per year)", p["netWorth"], v)
        for p, v in zip(post, ind["drawdown"]):
            cmp(cid, "drawdown path (per year)", p["netWorth"], v)
    # year labels: calendar-consistent labels are currentYear+idx, then currentYear+n+offset
    exp_years = [year + k for k in range(len(pre))] + [year + ind["yearsToRet"] + k for k in range(1, len(post) + 1)]
    got_years = [p["year"] for p in nw]
    if exp_years != got_years:
        notes.append(f"YEAR LABELS {cid}: netWorthData years {got_years[:3]}..{got_years[-1]} "
                     f"vs calendar-consistent {exp_years[:3]}..{exp_years[-1]}; "
                     f"mcNetWorthCone years {[p['year'] for p in res['mcNetWorthCone']][:3]}")
    # gap solver formula, given the engine's own median gap
    mg = res["medianGap"]
    cmp(cid, "medianGap = median - required", mg, res["medianPortfolio"] - res["requiredPortfolio"])
    exp_short = (-mg / ind["gapFactor"]) if (mg < 0 and ind["yearsContributing"] > 0 and ind["gapFactor"] > 0) else 0.0
    cmp(cid, "monthlyShortfall (formula)", res["monthlyShortfall"], exp_short)
    if mg < 0 and res["monthlyShortfall"] == 0:
        notes.append(f"ZERO TOP-UP WITH SHORTFALL {cid}: medianGap {mg:,.0f}, monthlyShortfall 0 "
                     f"(yearsContributing {res['yearsContributing']})")
    for k, v in res.items():
        if isinstance(v, float) and (v != v or v in (float("inf"), float("-inf"))):
            bad.append((cid, k, v, "finite"))

print(f"deterministic cases compared: {n_cases}")
print(f"tolerance for 'beyond floating-point noise': abs > {ABS_TOL} AND rel > {REL_TOL}\n")
print(f"{'quantity':40s} {'n':>6s} {'max abs diff':>14s} {'max rel diff':>14s}  worst case")
for k, (a, r, n, w) in stats.items():
    print(f"{k:40s} {n:6d} {a:14.6g} {r:14.3g}  {w}")
print(f"\ncases beyond tolerance: {len(bad)}")
for b in bad[:60]:
    print("  ", b)
print(f"\nnotes ({len(notes)}):")
for x in notes:
    print("  ", x)

# ── smart defaults ──
n_seed = 0; seed_bad = []
for line in open(os.path.join(HERE, "engine_smart_defaults.jsonl")):
    rec = json.loads(line); inp = rec["inputs"]; n_seed += 1
    exp = smart_defaults(inp)
    for k in RET_KEYS:
        if abs(inp[k] - exp[k]) > 1e-9:
            seed_bad.append((rec["id"], k, inp[k], exp[k]))
    seed = exp["monthlyContribSeed"]
    want = seed if seed > 0 else 0
    if abs(inp["monthlyContrib"] - want) > 1e-9:
        seed_bad.append((rec["id"], "monthlyContrib", inp["monthlyContrib"], want))
print(f"\nsmart-default cases: {n_seed}; mismatches: {len(seed_bad)}")
for b in seed_bad[:30]:
    print("  ", b)
