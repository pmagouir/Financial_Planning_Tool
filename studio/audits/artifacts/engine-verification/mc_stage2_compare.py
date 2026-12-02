"""mc_stage2_compare.py — app's seeded N=1,000 Monte Carlo vs an independent N=1,000,000 simulation.
Also: contribution-timing bias (annual year-end vs monthly) and withdrawal-timing sensitivity.
Run: python3 .../mc_stage2_compare.py > .../mc_report.txt
"""
import json, os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from mc_lib import simulate, params_from_inputs, batch_quantiles, depletion_year_truth, depletion_year_batches, ln_params

N = 1_000_000
recs = [json.loads(l) for l in open(os.path.join(HERE, "engine_plans_mc.jsonl"))]

# ── moment matching, numerically ──
print("== lognormal moment matching (independent check) ==")
rng = np.random.default_rng(1)
for mu, sig in [(0.07, 0.16), (0.0595, 0.10), (0.03, 0.16), (0.04, 0.10), (0.12, 0.16), (0.102, 0.10)]:
    nu, s = ln_params(mu, sig)
    mean = np.exp(nu + s * s / 2); sd = np.sqrt((np.exp(s * s) - 1) * np.exp(2 * nu + s * s))
    G = np.exp(nu + s * rng.standard_normal(4_000_000))
    print(f"mu={mu:.4f} sigma={sig:.2f}: analytic mean {mean:.10f} sd {sd:.10f}; sampled mean {G.mean():.5f} sd {G.std():.5f}; "
          f"median growth {np.exp(nu)-1:.4%}")

print(f"\n== app (seeded, N=1,000) vs independent truth (PCG64, N={N:,}), app's annual-contribution model ==")
hdr = "plan | success app / truth / z | median app / truth / z | p10 z | p90 z | p75 z | p10DepletionYear app / truth / batch distribution"
print(hdr)
zs = []
summary = {}
for rec in recs:
    inp, res = rec["inputs"], rec["results"]
    p = params_from_inputs(inp)
    sim = simulate(p, N=N, seed=2026)
    st = sim["success"]; se = np.sqrt(max(st * (1 - st), 1e-12) / 1000)
    z_s = (res["successProbability"] - st) / se if se > 1e-6 else 0.0
    final = sim["accum"][-1]
    out = [f"{rec['id']:28s} | {res['successProbability']:.3f} / {st:.4f} / {z_s:+.2f}"]
    row = {"success_app": res["successProbability"], "success_truth": st, "z_success": z_s, "se_success_pp": se * 100}
    if p["n"] > 0:
        cone = res["mcCone"][-1]
        for name, q, appv in [("median", .5, res["medianPortfolio"]), ("p10", .1, cone["p10"]), ("p90", .9, cone["p90"]), ("p75", .75, res["p75AtRetirement"])]:
            bq = batch_quantiles(final, q); truth = float(np.quantile(final, q)); sd = float(bq.std())
            z = (appv - truth) / sd
            zs.append(z)
            row[name] = dict(app=appv, truth=truth, sd_at_1000=sd, z=z, rel_se=sd / truth)
            if name == "median":
                out.append(f"{appv:,.0f} / {truth:,.0f} / {z:+.2f} (SE at N=1000 {sd/truth:.2%})")
            else:
                out.append(f"{z:+.2f} (SE {sd/truth:.2%})")
        # whole cone: z by year for p10/p50/p90
        worst = 0
        for yi in range(1, p["n"] + 1):
            a = sim["accum"][yi]
            for q, key in [(.1, "p10"), (.5, "p50"), (.9, "p90")]:
                bq = batch_quantiles(a[:200_000], q)
                sd = float(bq.std())
                if sd > 0:  # year 1 of a zero-start plan is deterministic (no spread)
                    worst = max(worst, abs((res["mcCone"][yi][key] - float(np.quantile(a, q))) / sd))
        row["cone_max_abs_z"] = worst
    else:
        out += ["n/a (retire now)", "-", "-", "-"]
    dt = depletion_year_truth(sim, p); db = depletion_year_batches(sim, p)
    vals, cnt = np.unique(db, return_counts=True)
    dist = ", ".join(f"{('none' if v == -1 else v)}:{c/len(db):.0%}" for v, c in zip(vals, cnt) if c / len(db) >= 0.01)
    out.append(f"{res['p10DepletionYear']} / {dt} / {{{dist}}}")
    row.update(dep_app=res["p10DepletionYear"], dep_truth=dt, dep_dist=dist, cone_note=row.get("cone_max_abs_z"))
    zs.append(z_s)
    summary[rec["id"]] = row
    print(" | ".join(out) + (f" | cone max|z| over all years {row['cone_max_abs_z']:.2f}" if "cone_max_abs_z" in row else ""))
zs = np.array(zs)
print(f"\nz-scores of app headline values vs truth: n={len(zs)}, mean {zs.mean():+.2f}, sd {zs.std():.2f}, max |z| {np.abs(zs).max():.2f}, share |z|>2: {(np.abs(zs)>2).mean():.0%}")
print("standard error of the success rate at N=1,000: " + ", ".join(f"p={q:.2f}: {100*np.sqrt(q*(1-q)/1000):.2f}pp" for q in [.5, .6, .75, .9, .95]))

print("\n== contribution timing: app MC (annual, year-end) vs monthly posting vs 'geo' correction (N=300,000 each, same seed) ==")
print("plan | deterministic projected | MC mean annual / monthly | median annual / monthly / geo | median bias annual vs monthly | success annual / monthly / geo")
for rec in recs:
    p = params_from_inputs(rec["inputs"])
    if p["n"] == 0 or p["C"] == 0:
        continue
    a = simulate(p, N=300_000, seed=7, contrib_mode="annual")
    m = simulate(p, N=300_000, seed=8, contrib_mode="monthly")
    g = simulate(p, N=300_000, seed=7, contrib_mode="geo")
    fa, fm, fg = a["accum"][-1], m["accum"][-1], g["accum"][-1]
    print(f"{rec['id']:28s} | {p['projected']:,.0f} | {fa.mean():,.0f} / {fm.mean():,.0f} | {np.median(fa):,.0f} / {np.median(fm):,.0f} / {np.median(fg):,.0f} | "
          f"{np.median(fa)/np.median(fm)-1:+.2%} | {a['success']:.3f} / {m['success']:.3f} / {g['success']:.3f}")
print("analytic contribution-FV ratio annual/monthly = 12 / (r/m): " + ", ".join(
    f"r={r:.0%}: {12/(r/((1+r)**(1/12)-1))-1:+.2%}" for r in [.03, .05, .07, .09, .12]))

print("\n== withdrawal timing: app convention (grow, then withdraw at year end) vs withdraw at start of year ==")
for rec in recs:
    p = params_from_inputs(rec["inputs"])
    e = simulate(p, N=300_000, seed=11, withdraw_mode="end")["success"]
    s = simulate(p, N=300_000, seed=11, withdraw_mode="start")["success"]
    print(f"{rec['id']:28s} | end-of-year {e:.3f} | start-of-year {s:.3f} | difference {100*(s-e):+.1f}pp")

json.dump(summary, open(os.path.join(HERE, "mc_summary.json"), "w"), indent=1, default=float)
