"""Build cases.json: hand-picked edge cases plus seeded random households. All people are invented."""
import json, random
random.seed(20261222)
BASE = dict(currentAge=40, takeHomePay=6000, currentPortfolio=200000)
D = lambda *rows: [dict(id=f"d{k}", name=f"Debt {k+1}", balance=b, apr=a, minPayment=m) for k, (b, a, m) in enumerate(rows)]
P = lambda *rows: [dict(id=f"p{k}", year=y, monthly=m) for k, (y, m) in enumerate(rows)]
edge = {
 "blank": {}, "guess": BASE, "stated-spend": {**BASE, "monthlySpend": 4500},
 "max-payroll": {**BASE, "k401Payroll": 24500/12}, "gross": {**BASE, "k401Payroll": 1000, "employerMatch": 300, "grossPay": 10000},
 "gross-too-low": {**BASE, "k401Payroll": 1000, "grossPay": 6500}, "no-pay": {**BASE, "takeHomePay": 0, "monthlySpend": 3000},
 "quick-bank": {**BASE, "monthlyContrib": 500}, "quick-bank-plus-payroll": {**BASE, "k401Payroll": 400, "quickDeposit": 250},
 "override": {**BASE, "ira": 300, "hasModifiedContrib": True, "monthlyContrib": 900, "quickDeposit": 100},
 "phase-down": {**BASE, "monthlySpend": 4500, "k401Payroll": 3000, "contribPhases": P((2029, 1000))},
 "phase-break-return": {**BASE, "k401Payroll": 1500, "contribPhases": P((2030, 0), (2032, 1500), (2040, 2500))},
 "phase-out-of-order": {**BASE, "k401Payroll": 1500, "contribPhases": P((2040, 900), (2030, 300))},
 "phase-same-year": {**BASE, "k401Payroll": 1500, "contribPhases": P((2030, 0), (2030, 700))},
 "phase-after-stop": {**BASE, "k401Payroll": 1500, "contribStopYear": 2035, "contribPhases": P((2036, 5000))},
 "phase-already-started": {**BASE, "k401Payroll": 1500, "contribPhases": P((2025, 200))},
 "phase-from-zero": {"currentAge": 30, "takeHomePay": 3000, "monthlySpend": 2800, "contribPhases": P((2031, 600))},
 "stop-now": {**BASE, "k401Payroll": 1500, "contribStopYear": 2026}, "retire-now": {**BASE, "hasSetRetYear": True, "retYear": 2026, "currentAge": 66},
 "over-65": {**BASE, "currentAge": 72}, "horizon-too-short": {**BASE, "currentAge": 70, "hasSetRetYear": True, "retYear": 2056, "planToAge": 95},
 "early-retire": {**BASE, "currentAge": 45, "hasSetRetYear": True, "retYear": 2036, "currentPortfolio": 1500000},
 "claim-62": {**BASE, "ssClaimAge": 62}, "claim-70": {**BASE, "ssClaimAge": 70}, "claim-64": {**BASE, "ssClaimAge": 64},
 "ss-cut": {**BASE, "ssReduced": True}, "ss-cut-before-2034": {**BASE, "currentAge": 63, "ssReduced": True},
 "pension-flat": {**BASE, "pension": 24000}, "pension-cola-later": {**BASE, "pension": 24000, "pensionCola": True, "pensionStartAge": 70},
 "pension-early-start": {**BASE, "pension": 12000, "pensionStartAge": 55}, "rich-income": {**BASE, "monthlySpend": 2000, "pension": 60000, "otherIncome": 20000},
 "custom-rate": {**BASE, "withdrawalRate": 4}, "spending-decline": {**BASE, "spendingDecline": True}, "high-fee": {**BASE, "annualFee": 1.5},
 "no-age": {"rent": 2000, "groceries": 600, "currentPortfolio": 100000, "k401": 500, "retDuration": 22},
 "health-typed": {**BASE, "hasSetRetYear": True, "retYear": 2041, "preMedicareSet": True, "preMedicareHealth": 650},
 "couple": {**BASE, "hasPartner": True, "partnerAge": 36, "partnerSocialSecurity": 14000},
 "couple-older-partner": {**BASE, "hasPartner": True, "partnerAge": 58, "partnerSocialSecurity": 30000, "partnerSsClaimAge": 70},
 "couple-early-death": {**BASE, "hasPartner": True, "partnerAge": 41, "partnerSocialSecurity": 25000, "survivorYear": 2045},
 "couple-tie": {**BASE, "hasPartner": True, "partnerAge": 40, "partnerSocialSecurity": 18000, "survivorYear": 2060},
 "couple-no-partner-age": {**BASE, "hasPartner": True, "partnerSocialSecurity": 20000},
 "debts": {**BASE, "rent": 1800, "debtMin": 250, "debtExtra": 200, "debts": D((8000, 22.36, 160), (12000, 6.5, 90))},
 "debts-snowball": {**BASE, "rent": 1800, "debtMin": 250, "debtExtra": 200, "debtSnowball": True, "debts": D((8000, 22.36, 160), (3000, 6.5, 90))},
 "debt-never": {**BASE, "rent": 1800, "debtMin": 50, "debts": D((20000, 25, 50))},
 "debt-tie": {**BASE, "rent": 1500, "debtMin": 200, "debtExtra": 50, "debts": D((5000, 9, 100), (2000, 9, 50), (2000, 9, 50))},
 "debt-default-year": {"currentAge": 62, "takeHomePay": 6000, "rent": 1500, "debtMin": 300, "debts": D((14000, 5, 300))},
 "debt-lump-paid": {**BASE, "debtMin": 0, "debts": D((1000, 10, 100))},
 "debt-zero-balance": {**BASE, "rent": 1500, "debts": D((0, 20, 100))},
 "saver": {**BASE, "cashSavings": 3000, "emergency": 300, "incomeVaries": True, "rent": 2500, "lifeIns": 60, "edu529": 200, "shortTermGoals": 100},
 "modified-ret": {**BASE, "rent": 2000, "hasModifiedRetirement": True, "retHousing": 1200, "retMisc": 1500, "retEnt": 700},
 "life": {**BASE, "lifeMortgage": 300000, "lifeEducation": 80000, "lifeIncomeYears": 12, "cashSavings": 15000},
 "zero-growth": {**BASE, "inflation": 0, "contribIncrease": 0, "k401": 500}, "hot-inflation": {**BASE, "inflation": 8, "annualReturn": 12, "k401": 500},
 "low-return": {**BASE, "annualReturn": 3, "k401": 500},
}
cases = [dict(id=k, currentYear=2026, inputs=v) for k, v in edge.items()]
def m(lo, hi, p=1.0, step=5): return round(random.uniform(lo, hi) / step) * step if random.random() < p else 0
for n in range(250):
    x = dict(currentAge=random.randint(22, 68), takeHomePay=m(2500, 16000), currentPortfolio=m(0, 1500000, .85, 1000),
             inflation=random.choice([2, 2.5, 3, 3.5, 4.2]), annualReturn=random.choice([4, 5, 6, 7, 8, 9]), annualFee=random.choice([0, .05, .2, .6, 1.1]),
             contribIncrease=random.choice([0, 2, 3, 5]), socialSecurity=m(0, 45000, .9, 100), ssClaimAge=random.randint(62, 70),
             planToAge=random.choice([88, 92, 95, 100]), k401Payroll=m(100, 2500, .5), employerMatch=m(50, 600, .5), ira=m(50, 600, .3),
             hsa=m(50, 350, .2), taxable=m(50, 2000, .2), quickDeposit=m(50, 900, .15), emergency=m(50, 500, .3), cashSavings=m(500, 60000, .5))
    kind = random.random()
    if kind < .45:
        for k, hi in dict(rent=4000, propTax=600, utilities=300, internet=90, phone=160, carPayment=700, carIns=250, gas=250, carMaint=120, metro=150, groceries=1300,
                          household=200, healthIns=900, otherIns=150, debtMin=600, childcare=2600, banking=20, dining=900, ent=300, travel=900, hobbies=250, personal=200,
                          clothes=250, gifts=150, dev=100, tech=120, homeImp=400, subscriptions=90, misc=300).items(): x[k] = m(0, hi, .6, 1)
    elif kind < .75: x["monthlySpend"] = m(1800, 12000)
    else: x["monthlyContrib"] = m(0, 2000, .7)
    if random.random() < .55: x.update(hasSetRetYear=True, retYear=2026 + random.randint(0, max(1, 70 - x["currentAge"])))
    if random.random() < .4: x.update(hasPartner=True, partnerAge=random.randint(22, 70), partnerSocialSecurity=m(0, 40000, .8, 100), partnerSsClaimAge=random.randint(62, 70))
    if "hasPartner" in x and random.random() < .4: x["survivorYear"] = random.randint(2028, 2075)
    if random.random() < .25: x.update(pension=m(3000, 60000, 1, 100), pensionCola=random.random() < .5, pensionStartAge=random.choice([0, 55, 62, 67, 70]))
    if random.random() < .15: x["otherIncome"] = m(1000, 30000, 1, 100)
    if random.random() < .5: x["contribPhases"] = P(*[(random.randint(2027, 2060), m(0, 4000, .8)) for _ in range(random.randint(1, 3))])
    if random.random() < .2: x["contribStopYear"] = random.randint(2027, 2055)
    if random.random() < .35: x.update(debts=D(*[(m(500, 40000, 1, 50), random.choice([3.5, 6.8, 8, 12.9, 22.36, 28]), m(25, 900)) for _ in range(random.randint(1, 4))]), debtExtra=m(0, 600, .6), debtSnowball=random.random() < .5)
    for flag, p in dict(ssReduced=.25, spendingDecline=.25, incomeVaries=.3).items(): x[flag] = random.random() < p
    if random.random() < .1: x["withdrawalRate"] = random.choice([3, 3.5, 4, 5])
    if random.random() < .15: x.update(preMedicareSet=True, preMedicareHealth=m(0, 1500), partnerPreMedicareHealth=m(0, 1500))
    if random.random() < .3: x["grossPay"] = m(3000, 26000)
    cases.append(dict(id=f"random-{n+1:03d}", currentYear=2026, inputs=x))
edge_tax = {f"tax-{x}": {**BASE, "monthlySpend": 4500, "retTaxRate": x} for x in (6, 11, 22.5)}
edge_tax["tax-early-couple"] = {**BASE, "hasSetRetYear": True, "retYear": 2041, "hasPartner": True, "partnerAge": 38,
                                "partnerSocialSecurity": 15000, "pension": 12000, "ssReduced": True, "retTaxRate": 11}
cases += [dict(id=k, currentYear=2026, inputs=v) for k, v in edge_tax.items()]
# Half of the random households also pay tax. Drawn last, so the earlier households do not change.
for c in cases:
    if c["id"].startswith("random-") and random.random() < .5: c["inputs"]["retTaxRate"] = random.choice([6, 11, 16, 25])
defaults = json.load(open("defaults.json"))
for c in cases: c["inputs"] = {**defaults, **c["inputs"]}
calc = [dict(id=f"calc-{k}", initial=a, monthly=b, rate=r, years=y) for k, (a, b, r, y) in enumerate([(10000, 500, .07, 20), (0, 500, .07, 30), (0, 0, .05, 10), (25000, 0, .09, 40), (1234.56, 78.9, .031, 7)])]
json.dump(dict(plans=cases, calculator=calc), open("cases.json", "w"), indent=1)
print(len(cases), "plans")
