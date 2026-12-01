"""independent_model.py — an independent implementation of the deterministic layer of
src/stores/financialPlan.ts, written from the formulas (canonical.md sections 1-4), in
50-digit decimal arithmetic, using closed forms. It does not port the TypeScript loops.

Closed forms used
-----------------
* inflation multiplier      (1+i)^n
* lump-sum future value     P(1+r)^y
* stepped-up monthly annuity. Twelve end-of-month payments of c at the effective monthly
  rate m, where (1+m)^12 = 1+r, are worth  c * sum_{k=0..11}(1+m)^k = c * r/m  at year end
  (12c when r = 0). Year j pays c = C(1+g)^(j-1), so at the end of year y, with J = min(y, Yc)
  contributing years:
      FV = C * (r/m) * (1+r)^(y-1) * sum_{j=0..J-1} q^j ,   q = (1+g)/(1+r)
  and the sum is the geometric series (1-q^J)/(1-q)  (J when q = 1).
* drawdown as a future value of the withdrawal stream:
      W_T = max(0, W_0(1+rho)^T - sum_{t<=T} w_t (1+rho)^(T-t)),
      w_t = max(0, A(1+i)^(t-1) - F)
  (max(0, .) is exact for the floored path, because once the unfloored balance is <= 0 it
  stays <= 0 for every later year when w_t >= 0 and rho > -1).
* gap-solver growth factor  sum_{k=1..12Yc}(1+m)^(12n-k) = (1+r)^(n-Yc) * ((1+r)^Yc - 1)/m
  (12*Yc when r = 0).
"""

from decimal import Decimal as D, getcontext, ROUND_FLOOR

getcontext().prec = 50

RET_KEYS = [
    "retHousing", "retTransport", "retGroceries", "retHealth", "retChild", "retIns",
    "retDebt", "retEnt", "retDining", "retPersonal", "retMisc",
]
FIXED_KEYS = [
    "rent", "propTax", "utilities", "internet", "phone", "carPayment", "carIns", "gas",
    "carMaint", "metro", "groceries", "household", "healthIns", "otherIns", "debtMin",
    "childcare", "banking",
]
INVEST_KEYS = ["k401", "employerMatch", "ira", "hsa", "taxable", "emergency", "edu529", "lifeIns"]
GUILT_KEYS = [
    "dining", "ent", "travel", "hobbies", "personal", "clothes", "gifts", "dev", "tech",
    "homeImp", "subscriptions", "misc",
]


def d(x):
    """Exact-as-typed decimal from a JSON number."""
    if isinstance(x, bool):
        raise TypeError("bool is not a number here")
    if isinstance(x, int):
        return D(x)
    return D(repr(float(x)))


def js_round(x: D) -> D:
    """JavaScript Math.round: round half toward +infinity."""
    return (x + D("0.5")).to_integral_value(rounding=ROUND_FLOOR)


def bracket_rate(ret_duration: D) -> D:
    """Canonical section 1 table."""
    if ret_duration >= 35:
        return D("0.035")
    if ret_duration >= 25:
        return D("0.04")
    if ret_duration >= 15:
        return D("0.045")
    return D("0.05")


def geo(q: D, n: int) -> D:
    """sum_{j=0..n-1} q^j"""
    if n <= 0:
        return D(0)
    if q == 1:
        return D(n)
    return (1 - q ** n) / (1 - q)


def deterministic(inp: dict, current_year: int) -> dict:
    """Every deterministic output of the engine, from closed forms."""
    g = lambda k: d(inp.get(k, 0))  # noqa: E731

    ret_year = int(inp["retYear"])
    n = max(0, ret_year - current_year)
    infl = g("inflation") / 100
    mult = (1 + infl) ** n

    spend = sum(g(k) for k in RET_KEYS) * 12
    need = spend * mult
    ss, pension, other = g("socialSecurity"), g("pension"), g("otherIncome")
    income = (ss + pension + other) * mult
    net_need = max(D(0), need - income)

    custom = g("withdrawalRate")
    dur = int(inp["retDuration"])
    wr = custom / 100 if custom > 0 else bracket_rate(D(dur))
    required = net_need / wr if wr > 0 else D(0)

    r = g("annualReturn") / 100
    gr = g("contribIncrease") / 100
    stop_in = int(inp["contribStopYear"])
    stop = stop_in if stop_in > 0 else ret_year
    yc = max(0, min(n, stop - current_year))

    one_r = 1 + r
    m = one_r ** (D(1) / D(12)) - 1 if r != 0 else D(0)
    annuity = r / m if r != 0 else D(12)  # value at year end of 12 end-of-month $1 payments
    q = (1 + gr) / one_r
    P, C = g("currentPortfolio"), g("monthlyContrib")

    def balance(y: int) -> D:
        lump = P * one_r ** y
        if y == 0:
            return lump
        j = min(y, yc)
        return lump + C * annuity * one_r ** (y - 1) * geo(q, j)

    accumulation = [balance(y) for y in range(n + 1)]
    projected = accumulation[-1]

    # Drawdown: future value of the withdrawal stream.
    rho = max(D("0.04"), r * D("0.85"))
    ss_ret = ss * mult
    flat = (pension + other) * mult
    a_net = max(D(0), need - ss_ret)
    drawdown = []
    withdrawals = []
    fv_w = D(0)
    for t in range(1, dur + 1):
        w = max(D(0), a_net * (1 + infl) ** (t - 1) - flat)
        withdrawals.append(w)
        fv_w = fv_w * (1 + rho) + w
        drawdown.append(max(D(0), projected * (1 + rho) ** t - fv_w))

    starter = 100 * ((one_r ** n - 1) / m) if r != 0 else D(1200 * n)

    if r != 0:
        gap_factor = one_r ** (n - yc) * (one_r ** yc - 1) / m
    else:
        gap_factor = D(12 * yc)

    fixed = sum(g(k) for k in FIXED_KEYS)
    invest = sum(g(k) for k in INVEST_KEYS)
    invest_budget = invest - g("employerMatch")
    guilt = sum(g(k) for k in GUILT_KEYS)

    f = float
    return {
        "yearsToRet": n,
        "inflationMult": f(mult),
        "withdrawalRate": f(wr),
        "annualRetSpend": f(spend),
        "futureAnnualNeed": f(need),
        "futureIncome": f(income),
        "netNeed": f(net_need),
        "requiredPortfolio": f(required),
        "projectedPortfolio": f(projected),
        "gap": f(projected - required),
        "yearsContributing": yc,
        "retirementReturnRate": f(rho),
        "accumulation": [f(x) for x in accumulation],
        "drawdown": [f(x) for x in drawdown],
        "withdrawals": [f(x) for x in withdrawals],
        "starter100FV": f(starter),
        "gapFactor": f(gap_factor),
        "currentFixed": f(fixed),
        "currentInvest": f(invest),
        "currentGuiltFree": f(guilt),
        "totalAllocated": f(fixed + invest_budget + guilt),
        "planReady": spend > 0,
        "inflatingNet": f(a_net),
        "flatIncome": f(flat),
    }


def smart_defaults(step1: dict) -> dict:
    """Seeds described in financialPlan.ts lines 151-193 (Step 1 -> Step 2 / contribution)."""
    v = lambda k: d(step1.get(k, 0))  # noqa: E731
    housing = v("rent") + v("propTax") + v("utilities") + v("internet") + v("phone")
    transport = v("carPayment") + v("carIns") + v("gas") + v("carMaint") + v("metro")
    food = v("groceries") + v("household")
    ent = v("ent") + v("travel") + v("hobbies")
    personal = v("personal") + v("clothes") + v("gifts") + v("dev")
    misc = v("tech") + v("homeImp") + v("subscriptions") + v("misc")
    out = {
        "retHousing": housing,
        "retTransport": js_round(transport * D("0.5")),
        "retGroceries": food,
        "retHealth": js_round(v("healthIns") * D("1.3")),
        "retChild": js_round(v("childcare") * D("0.1")),
        "retIns": js_round(v("otherIns") * D("1.1")),
        "retDebt": js_round(v("debtMin") * D("0.2")),
        "retEnt": js_round(ent * D("1.2")),
        "retDining": js_round(v("dining") * D("0.7")),
        "retPersonal": personal,
        "retMisc": js_round(misc * D("0.8")),
    }
    total_invest = sum(v(k) for k in INVEST_KEYS)
    out["monthlyContribSeed"] = total_invest
    return {k: float(x) for k, x in out.items()}
