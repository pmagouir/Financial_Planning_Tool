"""make_cases_deterministic.py — builds the input grid for the deterministic differential test.

Writes cases_deterministic.json (engine cases) and cases_smart_defaults.json (seeding cases).
Run:  python3 studio/audits/artifacts/engine-verification/make_cases_deterministic.py
"""

import json
import os
import random

HERE = os.path.dirname(os.path.abspath(__file__))
NOW = 2026  # the real clock year on the audit date (2026-12-01)

RET_KEYS = [
    "retHousing", "retTransport", "retGroceries", "retHealth", "retChild", "retIns",
    "retDebt", "retEnt", "retDining", "retPersonal", "retMisc",
]

cases = []


def add(cid, inputs, fake_year=None, group=""):
    c = {"id": cid, "group": group, "inputs": inputs}
    if fake_year is not None:
        c["fakeYear"] = fake_year
    cases.append(c)


def base(**kw):
    """A complete, typical plan; keyword overrides replace fields."""
    b = {
        "retHousing": 2000, "retTransport": 300, "retGroceries": 600, "retHealth": 650,
        "retChild": 0, "retIns": 110, "retDebt": 0, "retEnt": 480, "retDining": 280,
        "retPersonal": 300, "retMisc": 280,  # 5,000/mo = 60,000/yr
        "retYear": NOW + 25, "retDuration": 25, "inflation": 3.0, "socialSecurity": 18000,
        "pension": 0, "otherIncome": 0, "currentPortfolio": 100000, "monthlyContrib": 1000,
        "contribIncrease": 3.0, "annualReturn": 7.0, "contribStopYear": 0, "withdrawalRate": 0,
    }
    b.update(kw)
    return b


def spend_only(monthly):
    z = {k: 0 for k in RET_KEYS}
    z["retHousing"] = monthly
    return z


# ── A. Canonical section 5 reference inputs ─────────────────────────────────────────────
add("canon-inflation-3pct-25y", base(), group="canonical")
add("canon-lump-100k-7pct-25y", base(monthlyContrib=0), group="canonical")
add("canon-need-60k-ss-18k", base(**spend_only(5000)), group="canonical")
add("canon-25x-40k", base(**spend_only(40000 / 12), socialSecurity=0, retYear=NOW, retDuration=30),
    group="canonical")
add("canon-contrib-1000-g3-r7-25y", base(currentPortfolio=0), group="canonical")
add("canon-projected-total", base(), group="canonical")
add("canon-app-defaults-with-spend", base(retYear=2049), group="canonical")

# ── B. Typical plans (seeded random draws inside the UI's slider ranges) ────────────────
rng = random.Random(20261201)
for k in range(240):
    yrs = rng.randint(1, 50)
    ret_year = NOW + yrs
    spend = {key: 0 for key in RET_KEYS}
    for key in RET_KEYS:
        if rng.random() < 0.8:
            spend[key] = rng.choice([0, 50, 100, 150, 250, 400, 600, 900, 1500, 2200, 3500])
    inp = dict(spend)
    inp.update(
        retYear=ret_year,
        retDuration=rng.randint(10, 50),
        inflation=round(rng.uniform(0, 8), 1),
        socialSecurity=rng.choice([0, 0, 12000, 18000, 24000, 30000, 36000, 48000, 60000]),
        pension=rng.choice([0, 0, 0, 6000, 12000, 24000, 40000]),
        otherIncome=rng.choice([0, 0, 0, 0, 3000, 9000, 18000]),
        currentPortfolio=rng.choice([0, 0, 5000, 25000, 80000, 150000, 400000, 900000, 2500000]),
        monthlyContrib=rng.choice([0, 100, 250, 500, 750, 1000, 1500, 2500, 4000, 10000]),
        contribIncrease=round(rng.uniform(0, 10), 1),
        annualReturn=round(rng.uniform(3, 12), 1),
        contribStopYear=0 if rng.random() < 0.6 else rng.randint(NOW, ret_year),
        withdrawalRate=0 if rng.random() < 0.7 else round(rng.uniform(2.5, 6.0), 1),
    )
    add(f"typical-{k:03d}", inp, group="typical")

# ── C. Edges ────────────────────────────────────────────────────────────────────────────
# C1 withdrawal-rate bracket edges and custom rates
for dur in [0, 1, 9, 10, 14, 15, 16, 24, 25, 26, 34, 35, 36, 50, 60]:
    add(f"edge-duration-{dur}", base(retDuration=dur), group="edge-duration")
for wr in [0.1, 1, 2.5, 3.5, 4, 4.5, 5, 6, 10, 100]:
    add(f"edge-customWR-{wr}", base(withdrawalRate=wr, retDuration=30), group="edge-wr")
for dur in [14, 15, 24, 25, 34, 35]:
    add(f"edge-customWR-3.7-dur-{dur}", base(withdrawalRate=3.7, retDuration=dur), group="edge-wr")

# C2 horizon edges, including a retirement year in the past
for ry in [NOW - 10, NOW - 1, NOW, NOW + 1, NOW + 2, NOW + 50, NOW + 60]:
    add(f"edge-retYear-{ry}", base(retYear=ry), group="edge-horizon")

# C3 contribution stop year
for stop in [0, NOW - 6, NOW - 1, NOW, NOW + 1, NOW + 12, NOW + 24, NOW + 25, NOW + 26, NOW + 40]:
    add(f"edge-stop-{stop}", base(contribStopYear=stop), group="edge-stop")
for stop in [NOW, NOW + 1, NOW + 5]:
    add(f"edge-stop-{stop}-retire-now", base(contribStopYear=stop, retYear=NOW), group="edge-stop")

# C4 rates: zero / floor region / g == r / g > r / extremes
for r in [0, 0.5, 3, 3.9, 4, 4.7, 4.71, 5, 9, 12, 20]:
    add(f"edge-return-{r}", base(annualReturn=r), group="edge-rates")
for g in [0, 3, 6.99, 7, 7.01, 10, 15]:
    add(f"edge-step-up-{g}", base(contribIncrease=g), group="edge-rates")
for infl in [0, 0.1, 3, 7, 8, 12]:
    add(f"edge-inflation-{infl}", base(inflation=infl), group="edge-rates")
add("edge-inflation-above-return", base(inflation=8, annualReturn=3), group="edge-rates")
add("edge-all-rates-zero", base(inflation=0, annualReturn=0, contribIncrease=0), group="edge-rates")
add("edge-negative-return", base(annualReturn=-2), group="edge-rates-out-of-ui-range")

# C5 income treatment
add("edge-ss-exceeds-spend", base(socialSecurity=72000), group="edge-income")
add("edge-ss-equals-spend", base(socialSecurity=60000), group="edge-income")
add("edge-ss-plus-pension-exceed", base(socialSecurity=18000, pension=45000), group="edge-income")
add("edge-pension-only", base(socialSecurity=0, pension=30000), group="edge-income")
add("edge-other-only", base(socialSecurity=0, otherIncome=30000), group="edge-income")
add("edge-pension-exceeds-alone", base(socialSecurity=0, pension=90000), group="edge-income")
add("edge-all-three-incomes", base(socialSecurity=20000, pension=15000, otherIncome=5000),
    group="edge-income")
add("edge-no-income", base(socialSecurity=0), group="edge-income")
for dur in [10, 25, 40, 60]:
    add(f"edge-flat-pension-long-{dur}", base(socialSecurity=10000, pension=40000, retDuration=dur,
                                               inflation=5), group="edge-income")

# C6 magnitudes and empties
add("edge-zero-spend", base(**{k: 0 for k in RET_KEYS}), group="edge-magnitude")
add("edge-zero-everything", base(**{k: 0 for k in RET_KEYS}, socialSecurity=0, currentPortfolio=0,
                                   monthlyContrib=0), group="edge-magnitude")
add("edge-no-savings", base(currentPortfolio=0, monthlyContrib=0), group="edge-magnitude")
add("edge-portfolio-only", base(monthlyContrib=0, currentPortfolio=750000), group="edge-magnitude")
add("edge-huge", base(currentPortfolio=5e9, monthlyContrib=2e6, **spend_only(4e6)),
    group="edge-magnitude")
add("edge-tiny", base(currentPortfolio=1, monthlyContrib=1, **spend_only(1), socialSecurity=0),
    group="edge-magnitude")
add("edge-cents", base(currentPortfolio=123456.78, monthlyContrib=987.65, **spend_only(4321.09),
                       socialSecurity=17999.99), group="edge-magnitude")
add("edge-app-defaults", {}, group="edge-magnitude")

# C7 depletion paths
add("edge-fast-depletion", base(retYear=NOW, currentPortfolio=100000, monthlyContrib=0,
                                socialSecurity=0, retDuration=30), group="edge-drawdown")
add("edge-never-depletes", base(retYear=NOW, currentPortfolio=5000000, monthlyContrib=0,
                                socialSecurity=0, retDuration=50), group="edge-drawdown")
add("edge-depletes-last-year", base(retYear=NOW, currentPortfolio=1000000, monthlyContrib=0,
                                    socialSecurity=0, retDuration=30, annualReturn=3,
                                    **spend_only(4500)), group="edge-drawdown")

# C8 a small factorial sweep over the dimensions that interact (horizon x stop x rates)
k = 0
for yrs in [1, 7, 23, 40]:
    for stop_off in [None, 0, 3, 100]:
        for r, g, infl in [(3.0, 0.0, 2.0), (7.0, 3.0, 3.0), (10.5, 8.0, 4.5)]:
            stop = 0 if stop_off is None else NOW + min(stop_off, yrs + 5)
            add(f"sweep-{k:03d}", base(retYear=NOW + yrs, contribStopYear=stop, annualReturn=r,
                                        contribIncrease=g, inflation=infl, pension=6000),
                group="sweep")
            k += 1

# C9 the same plan on a different clock (January 1 of next year, and five years on)
for fy in [NOW + 1, NOW + 5]:
    add(f"clock-{fy}-base", base(), fake_year=fy, group="clock")
    add(f"clock-{fy}-stop", base(contribStopYear=NOW + 10), fake_year=fy, group="clock")
    add(f"clock-{fy}-past-retYear", base(retYear=NOW + 2), fake_year=fy, group="clock")

with open(os.path.join(HERE, "cases_deterministic.json"), "w") as fh:
    json.dump(cases, fh, indent=1)

# ── Smart-default seeding cases (raw mode: the two hasModified* guards stay off) ─────────
STEP1 = [
    "rent", "propTax", "utilities", "internet", "phone", "carPayment", "carIns", "gas", "carMaint",
    "metro", "groceries", "household", "healthIns", "otherIns", "debtMin", "childcare", "banking",
    "k401", "employerMatch", "ira", "hsa", "taxable", "emergency", "edu529", "lifeIns",
    "dining", "ent", "travel", "hobbies", "personal", "clothes", "gifts", "dev", "tech",
    "homeImp", "subscriptions", "misc",
]
rng = random.Random(7)
seed_cases = []
for k in range(60):
    steps = []
    for key in STEP1:
        if rng.random() < 0.75:
            steps.append([key, rng.choice([0, 5, 15, 35, 55, 85, 115, 145, 333, 777, 1250, 2405])])
    seed_cases.append({"id": f"seed-{k:02d}", "raw": True, "lite": True, "inputs": {}, "steps": steps})
with open(os.path.join(HERE, "cases_smart_defaults.json"), "w") as fh:
    json.dump(seed_cases, fh, indent=1)

print(f"wrote {len(cases)} deterministic cases and {len(seed_cases)} smart-default cases")
