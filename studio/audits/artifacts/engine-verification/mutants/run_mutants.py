"""run_mutants.py — manual single-point mutation test of src/stores/financialPlan.ts.

The real tree is never modified: src/ and the configs are COPIED to mutants/work/, node_modules is
symlinked, one mutation at a time is applied to the copy, and the whole Vitest suite is run there.
The suite is run with NODE_OPTIONS=--no-experimental-webstorage so the baseline is 52/52 on Node 26
(see the report, finding on the row-3 persistence test). A mutant is KILLED when any test fails.

Run from the repo root:  python3 studio/audits/artifacts/engine-verification/mutants/run_mutants.py
Writes mutants/results.txt and mutants/results.json; removes mutants/work/ when done.
"""
import json, os, re, shutil, subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
WORK = os.path.join(HERE, "work")
ENGINE = os.path.join(WORK, "src", "stores", "financialPlan.ts")
ENV = dict(os.environ, PATH="/opt/homebrew/bin:" + os.environ.get("PATH", ""),
           NODE_OPTIONS="--no-experimental-webstorage")

M = [  # (id, what it changes, exact old text, new text)
    ("M01", "retirement multiplier 0.85 -> 0.8", "Math.max(0.04, r * 0.85)", "Math.max(0.04, r * 0.8)"),
    ("M02", "drop the 4% retirement-return floor", "Math.max(0.04, r * 0.85)", "r * 0.85"),
    ("M03", "retirement-return floor 4% -> 3%", "Math.max(0.04, r * 0.85)", "Math.max(0.03, r * 0.85)"),
    ("M04", "accumulation sigma 0.16 -> 0.20", "const SIGMA_ACCUM = 0.16;", "const SIGMA_ACCUM = 0.2;"),
    ("M05", "retirement sigma 0.10 -> 0.15", "const SIGMA_RET = 0.1;", "const SIGMA_RET = 0.15;"),
    ("M06", "bracket edge 35 -> 36", "i.retDuration >= 35", "i.retDuration >= 36"),
    ("M07", "bracket edge >= 25 -> > 25", "i.retDuration >= 25", "i.retDuration > 25"),
    ("M08", "bracket edge >= 15 -> > 15", "i.retDuration >= 15", "i.retDuration > 15"),
    ("M09", "bracket rate 4.5% -> 4.25%", "withdrawalRate = 0.045;", "withdrawalRate = 0.0425;"),
    ("M10", "custom withdrawal rate /100 -> /1000", "withdrawalRate = i.withdrawalRate / 100;", "withdrawalRate = i.withdrawalRate / 1000;"),
    ("M11", "contributions start-of-month instead of end-of-month",
     "      balance *= 1 + m; // grow one month\n      if (globalMonth <= contributingMonths) {\n        // end-of-month contribution\n        const stepUps = Math.floor((globalMonth - 1) / 12);\n        balance += monthlyContrib * Math.pow(1 + contribGrowth, stepUps);\n      }",
     "      if (globalMonth <= contributingMonths) {\n        const stepUps = Math.floor((globalMonth - 1) / 12);\n        balance += monthlyContrib * Math.pow(1 + contribGrowth, stepUps);\n      }\n      balance *= 1 + m;"),
    ("M12", "remove the annual step-up (deterministic)", "balance += monthlyContrib * Math.pow(1 + contribGrowth, stepUps);", "balance += monthlyContrib;"),
    ("M13", "step-up one month early", "Math.floor((globalMonth - 1) / 12)", "Math.floor(globalMonth / 12)"),
    ("M14", "nominal monthly rate r/12 instead of effective", "const m = Math.pow(1 + annualRate, 1 / 12) - 1;", "const m = annualRate / 12;"),
    ("M15", "percentile index floor(p*n) -> floor(p*n) - 1", "Math.floor(p * sorted.length))", "Math.floor(p * sorted.length) - 1)"),
    ("M16", "MC contribution step-up y-1 -> y", "annualContrib * Math.pow(1 + contribGrowth, y - 1)", "annualContrib * Math.pow(1 + contribGrowth, y)"),
    ("M17", "MC: remove contribution step-up", "annualContrib * Math.pow(1 + contribGrowth, y - 1)", "annualContrib"),
    ("M18", "MC: contribute one year fewer (<= -> <)", "if (y <= yearsContributing) bal +=", "if (y < yearsContributing) bal +="),
    ("M19", "MC drawdown: withdraw first, then grow", "rbal = rbal * Math.exp(retP.nu + retP.s * normal()) - withdrawal;", "rbal = (rbal - withdrawal) * Math.exp(retP.nu + retP.s * normal());"),
    ("M20", "MC withdrawal inflated one extra year", "inflatingNet * Math.pow(1 + inflation, y - 1) - flatIncome)", "inflatingNet * Math.pow(1 + inflation, y) - flatIncome)"),
    ("M21", "MC: withdrawals not inflated at all", "inflatingNet * Math.pow(1 + inflation, y - 1) - flatIncome)", "inflatingNet - flatIncome)"),
    ("M22", "MC: drop max(0, .) on the withdrawal", "const withdrawal = Math.max(0, inflatingNet * Math.pow(1 + inflation, y - 1) - flatIncome);", "const withdrawal = inflatingNet * Math.pow(1 + inflation, y - 1) - flatIncome;"),
    ("M23", "lognormal: drop the -s2/2 drift correction", "nu: Math.log(M) - s2 / 2", "nu: Math.log(M)"),
    ("M24", "MC trials 1000 -> 100", "const MC_TRIALS = 1000;", "const MC_TRIALS = 100;"),
    ("M25", "MC seed changed", "const MC_SEED = 0x9e3779b9;", "const MC_SEED = 0x12345678;"),
    ("M26", "drop max(0, .) on netNeed", "const netNeed = Math.max(0, futureAnnualNeed - futureIncome);", "const netNeed = futureAnnualNeed - futureIncome;"),
    ("M27", "pension not CPI-indexed before retirement in the drawdown (flatIncome)", "const flatIncome = (i.pension + i.otherIncome) * inflationMult;", "const flatIncome = i.pension + i.otherIncome;"),
    ("M28", "pension treated as COLA income in the drawdown", "const ssRet = i.socialSecurity * inflationMult; // COLA'd", "const ssRet = (i.socialSecurity + i.pension + i.otherIncome) * inflationMult;"),
    ("M29", "drop max(0, .) on inflatingNet", "const inflatingNet = Math.max(0, futureAnnualNeed - ssRet);", "const inflatingNet = futureAnnualNeed - ssRet;"),
    ("M30", "ignore contribStopYear", "const contribStopYear = i.contribStopYear > 0 ? i.contribStopYear : i.retYear;", "const contribStopYear = i.retYear;"),
    ("M31", "drop min(yearsToRet, .) on yearsContributing", "Math.max(0, Math.min(yearsToRet, contribStopYear - currentYear))", "Math.max(0, contribStopYear - currentYear)"),
    ("M32", "drop max(0, .) on yearsToRet", "const yearsToRet = Math.max(0, i.retYear - currentYear);", "const yearsToRet = i.retYear - currentYear;"),
    ("M33", "deterministic drawdown: withdraw first, then grow",
     "    let netWorth = portfolioAtRetirement * (1 + retirementReturnRate);", "    let netWorth = portfolioAtRetirement;"),
    ("M34", "deterministic drawdown: withdrawals not inflated", "inflatingNet * Math.pow(1 + i.inflation / 100, yearOffset - 1) - flatIncome", "inflatingNet - flatIncome"),
    ("M35", "gap solver: start-of-month factor", "factorSum += Math.pow(1 + m, monthsToRet - k);", "factorSum += Math.pow(1 + m, monthsToRet - k + 1);"),
    ("M36", "gap solver closes the deterministic gap, not the median gap", "monthlyShortfall = Math.abs(medianGap) / factorSum;", "monthlyShortfall = Math.abs(gap) / factorSum;"),
    ("M37", "gap solver doubled", "monthlyShortfall = Math.abs(medianGap) / factorSum;", "monthlyShortfall = (2 * Math.abs(medianGap)) / factorSum;"),
    ("M38", "p75 -> 60th percentile", "pct(finalAccumSorted, 0.75)", "pct(finalAccumSorted, 0.6)"),
    ("M39", "p10DepletionYear keyed on the median path", "retCone.find((p) => p.p10 <= 0)", "retCone.find((p) => p.p50 <= 0)"),
    ("M40", "planReady > 0 -> >= 0", "planReady: annualRetSpend > 0,", "planReady: annualRetSpend >= 0,"),
    ("M41", "seed: retChild ratio 0.1 -> 0.5", "Math.round(child * 0.1)", "Math.round(child * 0.5)"),
    ("M42", "seed: retEnt ratio 1.2 -> 1.0", "Math.round(ent * 1.2)", "Math.round(ent * 1.0)"),
    ("M43", "seed: retMisc ratio 0.8 -> 1.0", "Math.round(misc * 0.8)", "Math.round(misc * 1.0)"),
    ("M44", "seed: emergency fund excluded from the contribution seed", "    val.taxable +\n    val.emergency +", "    val.taxable +"),
    ("M45", "budget: employer match counted in totalAllocated", "const totalAllocated = currentFixed + currentInvestForBudget + currentGuiltFree;", "const totalAllocated = currentFixed + currentInvest + currentGuiltFree;"),
    ("M46", "futureIncome: pension not inflated in the required portfolio", "const futureIncome = (i.socialSecurity + i.pension + i.otherIncome) * inflationMult;", "const futureIncome = i.socialSecurity * inflationMult + i.pension + i.otherIncome;"),
    ("M47", "inflation exponent yearsToRet -> yearsToRet + 1", "Math.pow(1 + i.inflation / 100, yearsToRet);", "Math.pow(1 + i.inflation / 100, yearsToRet + 1);"),
    ("M48", "Box-Muller cos -> sin (same distribution, different seeded values)", "Math.cos(2 * Math.PI * u2)", "Math.sin(2 * Math.PI * u2)"),
    ("M49", "success counts paths ending at exactly 0 (<= -> <)", "if (rbal <= 0) {", "if (rbal < 0) {"),
    ("M50", "contribution seed ignores hasModifiedContrib", "if (totalInvest > 0 && !val.hasModifiedContrib) {", "if (totalInvest > 0) {"),
]


def fresh():
    shutil.rmtree(WORK, ignore_errors=True)
    os.makedirs(WORK)
    shutil.copytree(os.path.join(ROOT, "src"), os.path.join(WORK, "src"))
    for f in ["package.json", "vitest.config.ts", "tsconfig.json"]:
        shutil.copy(os.path.join(ROOT, f), WORK)
    os.symlink(os.path.join(ROOT, "node_modules"), os.path.join(WORK, "node_modules"))


def run():
    p = subprocess.run(["npx", "vitest", "run", "--root", WORK], cwd=WORK, env=ENV, capture_output=True, text=True)
    out = re.sub(r"\x1b\[[0-9;]*m", "", p.stdout + p.stderr)
    m = re.search(r"Tests\s+(?:(\d+) failed \| )?(\d+) passed", out)
    failed = int(m.group(1) or 0) if m else -1
    names = re.findall(r"^\s*[×✗]\s+(.*?)(?:\s+\d+ms)?$", out, flags=re.M)
    return p.returncode, failed, names, out


fresh()
original = open(ENGINE).read()
rc, failed, _, out = run()
lines = [f"baseline (unmutated copy): exit {rc}, failed tests {failed}"]
assert rc == 0, out[-2000:]
results = []
for mid, what, old, new in M:
    assert original.count(old) == 1, f"{mid}: pattern occurs {original.count(old)} times"
    open(ENGINE, "w").write(original.replace(old, new))
    rc, failed, names, out = run()
    status = "KILLED" if rc != 0 else "SURVIVED"
    results.append(dict(id=mid, mutation=what, status=status, failed_tests=failed, killed_by=names))
    lines.append(f"{mid} | {status:8s} | {what} | failing tests: {failed}" + (f" | first: {names[0][:90]}" if names else ""))
    print(lines[-1], flush=True)
open(ENGINE, "w").write(original)
surv = [r for r in results if r["status"] == "SURVIVED"]
lines.append(f"\nmutants: {len(results)}; killed {len(results) - len(surv)}; survived {len(surv)} ({len(surv)/len(results):.0%})")
lines.append("survivors: " + ", ".join(r["id"] for r in surv))
open(os.path.join(HERE, "results.txt"), "w").write("\n".join(lines) + "\n")
json.dump(results, open(os.path.join(HERE, "results.json"), "w"), indent=1)
shutil.rmtree(WORK, ignore_errors=True)
print(lines[-2]); print(lines[-1])
