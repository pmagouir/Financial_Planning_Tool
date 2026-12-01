"""mc_lib.py — independent Monte Carlo (numpy, PCG64) of the model the app describes.

Written from canonical.md section 10 (lognormal annual gross returns, moment-matched; grow then
withdraw; success = balance > 0 after every retirement year). It shares no code and no random
generator with the app (the app uses mulberry32 + Box-Muller; this uses numpy's PCG64 normals).

contrib_mode:
  'annual'  — the app's Monte Carlo convention: 12 x monthly contribution added at year end.
  'monthly' — contributions posted at each month end with random growth inside the year
              (12 lognormal monthly factors whose product has the same annual distribution).
              This is the convention of the app's deterministic engine (canonical section 3).
  'geo'     — annual draw G, contributions credited sum_{k=0..11} G^(k/12) (a cheap correction).
withdraw_mode:
  'end'   — the app's convention: grow a full year, then withdraw (first withdrawal after year 1).
  'start' — withdraw at the start of each year, then grow.
"""
import numpy as np
from independent_model import deterministic

SIG_A, SIG_R = 0.16, 0.10


def ln_params(mu, sigma):
    M = 1 + mu
    s2 = np.log(1 + sigma * sigma / (M * M))
    return np.log(M) - s2 / 2, np.sqrt(s2)


def params_from_inputs(inp, year=2026):
    d = deterministic(inp, year)
    return dict(P=float(inp["currentPortfolio"]), C=float(inp["monthlyContrib"]),
                g=float(inp["contribIncrease"]) / 100, n=d["yearsToRet"], yc=d["yearsContributing"],
                r=float(inp["annualReturn"]) / 100, rho=d["retirementReturnRate"],
                dur=int(inp["retDuration"]), A=d["inflatingNet"], F=d["flatIncome"],
                infl=float(inp["inflation"]) / 100, required=d["requiredPortfolio"],
                projected=d["projectedPortfolio"], year=year)


def simulate(p, N=400_000, seed=12345, contrib_mode="annual", withdraw_mode="end",
             sig_a=SIG_A, sig_r=SIG_R, start_override=None):
    """Returns dict with accum (n+1, N) final column only kept per year percentiles on demand.
    To bound memory we keep the per-year balances as a list of arrays."""
    rng = np.random.default_rng(seed)
    nu_a, s_a = ln_params(p["r"], sig_a)
    nu_r, s_r = ln_params(p["rho"], sig_r)
    bal = np.full(N, p["P"], dtype=np.float64)
    accum = [bal.copy()]
    for y in range(1, p["n"] + 1):
        c = p["C"] * (1 + p["g"]) ** (y - 1) if y <= p["yc"] else 0.0
        if contrib_mode == "monthly" and c > 0:
            for _ in range(12):
                bal = bal * np.exp(nu_a / 12 + s_a / np.sqrt(12) * rng.standard_normal(N)) + c
        else:
            G = np.exp(nu_a + s_a * rng.standard_normal(N))
            if contrib_mode == "geo" and c > 0:
                lg = np.log(G)
                credit = sum(np.exp(lg * (k / 12)) for k in range(12))
                bal = bal * G + c * credit
            else:
                bal = bal * G + 12 * c
        accum.append(bal.copy())
    if start_override is not None:
        bal = np.full(N, float(start_override))
    ret = []
    alive = np.ones(N, dtype=bool)
    rb = bal.copy()
    for t in range(1, p["dur"] + 1):
        w = max(0.0, p["A"] * (1 + p["infl"]) ** (t - 1) - p["F"])
        G = np.exp(nu_r + s_r * rng.standard_normal(N))
        if withdraw_mode == "end":
            rb = rb * G - w
        else:
            rb = (rb - w) * G
            # a balance that cannot cover the start-of-year withdrawal has failed
        dead = rb <= 0
        rb[dead] = 0.0
        alive &= ~dead
        ret.append(rb.copy())
    return dict(accum=accum, ret=ret, success=float(alive.mean()), N=N)


def app_pct(sorted_rows, q):
    """The app's rule: sorted[min(n-1, floor(q*n))], applied along the last axis."""
    n = sorted_rows.shape[-1]
    return sorted_rows[..., min(n - 1, int(np.floor(q * n)))]


def batch_quantiles(x, q, batch=1000):
    """Sampling distribution at N=1000: quantile (app rule) within each batch of 1000."""
    b = np.sort(x[: (len(x) // batch) * batch].reshape(-1, batch), axis=1)
    return app_pct(b, q)


def depletion_year_truth(sim, p):
    """First retirement year whose population depletion probability exceeds 10%."""
    base = p["year"] + p["n"]
    for t, arr in enumerate(sim["ret"], start=1):
        if (arr <= 0).mean() > 0.10:
            return base + t
    return None


def depletion_year_batches(sim, p, batch=1000):
    """App rule per batch of 1000: first year where sorted[100] <= 0."""
    N = sim["N"]; nb = N // batch
    out = np.full(nb, -1)
    base = p["year"] + p["n"]
    for t, arr in enumerate(sim["ret"], start=1):
        dead = (arr[: nb * batch].reshape(nb, batch) <= 0).sum(axis=1)
        hit = (dead >= 101) & (out == -1)
        out[hit] = base + t
    return out
