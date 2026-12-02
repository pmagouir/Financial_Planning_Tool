"""mc_stage1_plans.py — defines the Monte Carlo test plans and tunes three retire-now plans so the
large-sample success rate sits on a zone boundary (75%, 90%, 60%). Writes plans_mc.json.
Run: python3 studio/audits/artifacts/engine-verification/mc_stage1_plans.py
"""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from mc_lib import simulate, params_from_inputs

NOW = 2026
RET = ["retHousing", "retTransport", "retGroceries", "retHealth", "retChild", "retIns", "retDebt",
       "retEnt", "retDining", "retPersonal", "retMisc"]


def plan(monthly_spend, **kw):
    b = {k: 0 for k in RET}
    b["retHousing"] = monthly_spend
    b.update(retYear=NOW + 25, retDuration=25, inflation=3.0, socialSecurity=18000, pension=0,
             otherIncome=0, currentPortfolio=100000, monthlyContrib=1000, contribIncrease=3.0,
             annualReturn=7.0, contribStopYear=0, withdrawalRate=0)
    b.update(kw)
    return b


plans = {
    "01-reference-accumulation": plan(3500, retDuration=30),
    "02-defaults-2049": plan(4000, retYear=2049),
    "03-young-saver-40y": plan(4500, retYear=NOW + 40, retDuration=30, currentPortfolio=10000, monthlyContrib=600),
    "04-late-starter-12y": plan(4200, retYear=NOW + 12, currentPortfolio=50000, monthlyContrib=1500),
    "05-high-saver-15y-35yr-ret": plan(7000, retYear=NOW + 15, retDuration=35, currentPortfolio=400000, monthlyContrib=3000),
    "06-pension-plan": plan(5500, socialSecurity=20000, pension=24000, currentPortfolio=150000),
    "07-textbook-1M-4pct-30y": plan(40000 / 12, retYear=NOW, retDuration=30, socialSecurity=0, currentPortfolio=1_000_000, monthlyContrib=0),
    "11-low-return-4pct": plan(3500, annualReturn=4.0, currentPortfolio=250000, monthlyContrib=1500),
    "12-high-return-10pct": plan(6000, annualReturn=10.0),
    "13-stop-contrib-early": plan(4000, contribStopYear=NOW + 10, currentPortfolio=200000, monthlyContrib=2000),
    "14-short-retirement-12y": plan(5000, retDuration=12, retYear=NOW + 20, currentPortfolio=80000, monthlyContrib=800),
    "15-contrib-only-30y": plan(4000, retYear=NOW + 30, retDuration=30, currentPortfolio=0, monthlyContrib=1200),
}

# Tune retire-now plans ($1M, 30 years, no income) so the true success rate = target.
for name, target in [("08-boundary-75", 0.75), ("09-boundary-90", 0.90), ("10-boundary-60", 0.60)]:
    lo, hi = 20000.0, 70000.0
    for _ in range(22):
        mid = (lo + hi) / 2
        inp = plan(mid / 12, retYear=NOW, retDuration=30, socialSecurity=0, currentPortfolio=1_000_000, monthlyContrib=0)
        s = simulate(params_from_inputs(inp), N=400_000, seed=99)["success"]  # common random numbers
        if s > target:
            lo = mid
        else:
            hi = mid
    spend = round((lo + hi) / 2)
    plans[name] = plan(spend / 12, retYear=NOW, retDuration=30, socialSecurity=0, currentPortfolio=1_000_000, monthlyContrib=0)
    print(name, "annual spend", spend)

cases = [{"id": k, "inputs": v} for k, v in sorted(plans.items())]
json.dump(cases, open(os.path.join(HERE, "plans_mc.json"), "w"), indent=1)
print("wrote", len(cases), "plans")
