# Audit: perfect-app engine verification v1
# Auditor: Quant + CFP (independent recomputation) | Date: 2026-12-01

## Verdict
Revise before calling the engine trustworthy. The arithmetic is correct to floating-point precision and the Monte Carlo sits within sampling error of a 1,000,000-trial independent simulation. The defects are in coherence and description: six places where a screen shows a contradictory number or claims something the math does not do, and a test suite that lets 29 of 50 single-point engine mutations through.
**Composite: 5.5/10** (deterministic math 9.5, Monte Carlo sampling 8, model coherence 4, screen-to-engine agreement 4, test strength 4)

## errors.md regression scan
- Row 1 (false-rigor labeling of the cone): clean. The cone is a real simulation; percentiles match an independent simulation (max |z| 2.12 over 59 headline values).
- Row 2 (multi-engine divergence): TRIGGERED. The deterministic engine posts contributions monthly; the Monte Carlo that drives every displayed projection posts them once a year at year end (ENG-V-11). CompoundCalculator posts at the start of the month (ENG-V-24).
- Row 3 (persistence): clean in the product. The guarding test fails on Node 26 for an environment reason (ENG-V-21).
- Row 7 (monthlyContrib guard): TRIGGERED, new variant. The seed sits behind the `hasModifiedRetirement` early return, so touching any Step 2 slider permanently stops the Step 1 investment total from reaching `monthlyContrib` (ENG-V-09).
- Row 8 (r == g branch): clean. 402-case grid includes g = r, g > r; no discontinuity.
- Row 9 (passive-income COLA): TRIGGERED. The engine behaves as ratified; three user-facing descriptions contradict it (ENG-V-04), and the year-1 target reads $0 for plans the simulation fails (ENG-V-01).
- Row 11 (drawdown nets income): clean. Deterministic and Monte Carlo drawdowns use the same net draw; verified per year.
- Row 12 (mean-only chart): clean. `netWorthData` is no longer read by any component.
- Row 13 (mean headlined over median): TRIGGERED, partial. Step 3's `starter100FV` and the gap solver's growth factor use the deterministic mean path while the plan headline is the median (ENG-V-12, ENG-V-13).
- Row 14 (number shown without its driver): TRIGGERED. The Step 3 chain shows the drivers but omits the Social Security subtraction, so the last row does not follow from the one before (ENG-V-02).
- Row 15 (today's dollars): clean. Required, median, gap and p75 are all deflated by the same multiplier on Step 3, 4, 5 and the timeline.
- Row 16 (zero-target state): TRIGGERED, new variant. `planReady` is true and the target is $0 when a flat pension covers year 1 only (ENG-V-01).
- Row 21 (income table caveat): clean. The Step 5 caption matches the engine.
- Row 22 / 32 (component re-sums): TRIGGERED. Step 2 "Misc" omits subscriptions; Step 5 "Personal" omits personal development (ENG-V-22).
- Row 23 (two success definitions): TRIGGERED. Target attainment and simulated success still disagree by wide margins, and the on-screen explanation attributes the gap to sequence risk in cases where the cause is the return assumption (ENG-V-10).
- Row 24 (CompoundCalculator convention): TRIGGERED, residual. Rate convention is fixed; contribution timing still differs from the engine (ENG-V-24).
- Row 27 (stale public doc): TRIGGERED. README line 59 and Methodology section 02 misdescribe the pension treatment (ENG-V-04).
- Row 33 (confidence framing): TRIGGERED. "9 in 10 outcomes stay funded through {year}" is documented as exact; it is exact for one 1,000-path sample and moves by a year across seeds (ENG-V-16). "10 of 10 futures" appears at 95-99% success (ENG-V-05).
- Rows 4, 5, 6, 10, 17-20, 25, 26, 28-31, 34: outside this lens (tokens, contrast, motion, copy).

## Method
Everything below is reproducible from the repo root with `export PATH="/opt/homebrew/bin:$PATH"`. Artifacts live in `studio/audits/artifacts/engine-verification/`. Nothing under `src/`, the tests, the configs or `studio/.learn/` was edited.

| Step | Command | Output |
|---|---|---|
| Real engine driver (imports `src/stores/financialPlan.ts`, optional fake clock) | `node --no-warnings <A>/run_engine.mts <cases.json>` | one JSON line per case |
| Independent deterministic model: 50-digit decimal closed forms (lump sum, stepped-up monthly annuity as a geometric series, drawdown as a future value of withdrawals, gap-solver factor) | `<A>/independent_model.py` | module |
| 402-case grid (7 canonical, 240 typical, 155 edge / sweep / clock) plus 60 smart-default cases | `python3 <A>/make_cases_deterministic.py`, then the driver, then `python3 <A>/compare_deterministic.py` | `deterministic_report.txt` |
| Independent Monte Carlo (numpy PCG64, 1,000,000 trials; shares no code or generator with the app) on 15 plans | `python3 <A>/mc_stage1_plans.py`; driver on `plans_mc.json`; `python3 <A>/mc_stage2_compare.py` | `mc_report.txt`, `mc_summary.json` |
| Seed sweep: a labeled port of the app's algorithm, proven bit-exact against the engine on 15 of 15 plans at the app seed, then run with 200 seeds | `node <A>/seed_sweep.mjs` | `seed_sweep_report.txt` |
| Coherence experiments (section C) | `python3 <A>/c_coherence.py` | `c_coherence_report.txt`, `cases_c_*.json` |
| Test suite | `npm test` (51/52 on Node 26.3); `NODE_OPTIONS=--no-experimental-webstorage npx vitest run` (52/52) | console |
| Mutation test: 50 single-point mutants applied to a scratch copy, whole suite run per mutant | `python3 <A>/mutants/run_mutants.py` | `mutants/results.txt`, `results.json` |

Severity is applied as briefed. Critical is reserved for a wrong or contradictory figure, or a false statement of method, in a headline or decision-driving position. Wrong secondary figures are rated High or Medium.

## Findings

| ID | Severity | Finding | Evidence (numbers, file:line) | Failure scenario for a user | Recommended fix | Effort |
|---|---|---|---|---|---|---|
| ENG-V-01 | Critical | A flat pension that covers year 1 produces "Required Portfolio $0 ... no investment portfolio required" while the app's own simulation fails the plan. | Spend $60k, SS $18k, pension $45k, retire now, 25 years: `requiredPortfolio` 0; success 0.000 with $0 saved, 0.000 with $50k, 0.725 with $200k. Net draws start in year 4 and reach $40,377 in year 25 (total $411,471). Independent simulation: $204,432 needed for 75% success, $253,702 for 90%. Step 5 progress bar reads 100% with $50k and 0% success. `financialPlan.ts:408-409`; `Step5_Summary.tsx:337-342`. | A pensioner is told no portfolio is needed and stops saving; the plan runs dry about 12 years in. | Derive the target from the full draw schedule (present value of `withdrawal_t` at the retirement return, or the balance that reaches a chosen success rate). At minimum, suppress the "fully covers" sentence unless every year's draw is zero. | M |
| ENG-V-02 | Critical | Step 3's "exact chain" omits the Social Security subtraction, so row 04 does not equal row 03 divided by the rate. | Canonical inputs: row 03 $125,626.68 / 4.0% = $3,140,666.89 ($3.14M); row 04 displays $2,198,466.83 ($2.20M). Gap $942,200.07 = 18,000 x 2.093778 / 0.04 ($450,000 in today's dollars). App defaults (retire 2049, $4,000/mo): $2.37M vs $1.48M displayed, gap $888,113.93. `Step3_YourNumber.tsx:329-354`; same omission in `ResultMoment.tsx:298-300`. | Under the heading "Every number is traceable", a user who checks the division finds a $0.9M discrepancy and stops trusting the tool. | Add a row: "minus guaranteed income (SS, pension, other) = net annual need", and divide that. | S |
| ENG-V-03 | Critical | The landing page says the plan "adds inflation, taxes"; the engine models no taxes, and the same page says so. | `TryItDemo.tsx:152-153` vs `Welcome.tsx:470-471` ("do not model taxes or fees") and Methodology section 05. No tax term exists in `financialPlan.ts`. | A user believes the required portfolio is after tax and under-saves by their effective tax rate on withdrawals. | Remove "taxes" from the sentence. | S |
| ENG-V-04 | Critical | Three descriptions of the pension treatment contradict the engine. | Engine: pension x `inflationMult` to the retirement year, flat in nominal dollars after (`financialPlan.ts:407, 416`). $24,000 entered, 25 years, 3%: engine uses $50,251 per year. Step 3 helper: "Held flat - we do NOT inflation-adjust pensions" (`Step3_YourNumber.tsx:507, 513`). Methodology 02: "held flat in today's dollars" (`Methodology.tsx:177`), which describes full indexing. README:59 "held flat". Only the Step 5 caption is accurate. | A user with a fixed $24,000 nominal pension is credited $50,251; the target is understated by (50,251 - 24,000)/0.04 = $656,275 nominal ($313,000 today's dollars). | Decide which is intended. If the input is in today's dollars and indexed until retirement, say that in all three places. If pensions are fixed nominal amounts, stop multiplying by `inflationMult`. | S (copy) / M (engine) |
| ENG-V-05 | Critical | "You're on track in N of 10 futures" rounds half up; 95-99% success prints "10 of 10". | `confidence.ts:51-53`: 95% -> 10, 75% -> 8, 85% -> 9, 65% -> 7, 5% -> 1. Printed beside "95% of 1,000 market simulations" (`ResultMoment.tsx:132-137`). | A plan with a 1-in-20 failure rate is presented as certain, which canonical 8 and 10.5 prohibit. | Use floor, cap at 9 unless success is 100%, or print "about 9 in 10" / "more than 9 in 10". | S |
| ENG-V-06 | Critical | A shortfall is shown with "Additional monthly investment needed: $0/mo" whenever there are no contributing years. | `financialPlan.ts:538` returns 0 when `yearsContributing` is 0. 39 of 402 grid cases have `medianGap < 0` and `monthlyShortfall` 0 (for example stop year = current year: gap -$1,791,824, add $0). Reachable through the Step 4 stop-year slider minimum and the retirement-year slider minimum. `Step4_InvestmentPath.tsx:350-353`; `Step5_Summary.tsx:384`. A test locks the zero. | "Add $0/mo to close it" beside a seven-figure gap. | Return `null` when no contribution can close the gap and print a different sentence (retire later, lower spending). | S |
| ENG-V-07 | High | Step 5 prints the unrounded float for a top-up under $1,000. | `Step5_Summary.tsx:36-40` returns `$${value}` below 1,000. Default-style plan: "add $618.0382797860863/mo to close it"; Step 4 prints "$618/mo" for the same value. | Sixteen digits on the summary page. | Round in the sub-1,000 branch, or import `formatLarge` from `results/format.ts`. | S |
| ENG-V-08 | High | The contribution seed counts emergency savings, 529 deposits and life-insurance premiums as retirement investing. | `financialPlan.ts:181-192`. Household: 401(k) 800, match 400, IRA 300, HSA 150, taxable 200, emergency 400, 529 300, life insurance 150. Seed $2,700/mo; retirement-directed $1,850/mo (+45.9%). Median at retirement $2,591,689 vs $1,856,890 (+39.6%, $734,800). Success 0.828 vs 0.613. Verdict flips from a $436/mo shortfall to "On Track". | A family saving for college and an emergency fund is told it is in the healthy zone when the retirement-only plan is at 61%. | Seed from 401(k) + match + IRA + taxable (HSA optional, labeled). Show the excluded lines on Step 4. | S |
| ENG-V-09 | High | Adjusting any Step 2 slider permanently disconnects Step 1 investments from the projection. | `financialPlan.ts:152` returns before the contribution seed. Sequence: touch Step 2, then enter $2,700/mo of investments in Step 1 -> `monthlyContrib` stays 0, median $243,986, success 0.007 (`c_coherence_report.txt`, case `step2-first`). Same inputs in the other order: $2,700, success 0.828. | A user who tunes retirement spending and then fills in savings sees a near-zero success rate with no hint why. | Move the contribution seed above the `hasModifiedRetirement` return; it has its own guard. | S |
| ENG-V-10 | High | The target and the success rate come from unrelated assumptions and disagree by wide margins in both directions. | True success of a plan that retires holding exactly the app's required portfolio (no income, 3% inflation): 30 years: 38.3% at a 3% return input, 42.9% at 5%, 73.6% at 7%, 92.7% at 9%, 99.6% at 12%. 50 years at 7%: 49.5%. 10 years: 100.0% at every return. App output: 100% of target with success 0.200 (35 years, 4% return, 4% inflation) and 0.444 (30 years, 5%); 55% of target, "Action Required", with success 0.914 (10 years). With a pension the shared target is understated 15.6% relative to an equal-success SS plan ($900,000 vs $1,065,756; success 71.3% vs 87.8%). `Step4_InvestmentPath.tsx:386-392` explains every such gap as sequence of returns. | "100% of target reached" beside "Needs attention"; or a demand for more savings from a plan that succeeds 9 times in 10. | Pick one primary verdict. Either define the target as the balance that reaches a stated success rate under the user's assumptions, or keep 25x as a labeled rule of thumb and let success drive every verdict and the top-up. | L |
| ENG-V-11 | High | Every displayed projection uses year-end annual contributions; the Methodology describes monthly posting. | `financialPlan.ts:320` vs `:221-231` and `Methodology.tsx:196-198`. Analytic shortfall in contribution value: -1.35% at 3%, -3.07% at 7%, -5.11% at 12%. Simulated (300,000 trials): median -1.08% to -2.80% across 11 plans, success -0.4 to -2.0 points. Monte Carlo mean for the canonical plan is $1,542,999 vs the locked deterministic $1,574,534. Monthly posting is the correct convention for a monthly input. | Every median, gap and top-up is biased against the user by 1-3%. | Credit each year's contributions with `sum_{k=0..11} G^(k/12)` in place of 12. Verified here: medians within 0.4% of a true monthly simulation, success within 0.3 points. | S |
| ENG-V-12 | High | Step 3 says $100 a month "grows to about $78K"; Step 4 and 5 project the identical plan at $65K. | `starter100FV` 78,304 vs `medianPortfolio` 65,155 (-16.8%) at 25 years; 247,154 vs 185,314 (-25.0%) at 40 years. Step 3 uses the deterministic mean path the app stopped headlining in errors.md row 13. `Step3_YourNumber.tsx:271-276`. | Encouragement on one screen that the next screen does not honor. | Quote the median for the starter habit, or label the figure "at a steady 7%". | S |
| ENG-V-13 | High | The suggested top-up is miscalibrated in both directions and is unrelated to the success zone. | After adding the suggestion (10 plans): default step-up 3%: overshoots, leaving the median 2.3-8.8% above target; the amount that closes the gap is 0.80-0.94x the suggestion. Step-up 8%: suggestion $1,135, needed $560 (2.0x too high; median lands at 129.6% of target). Contributions stopping in 10 years: undershoots, 10.4% of the gap remains (needed 1.12x). Success after "closing": 0.642 to 0.890. The on-screen caveat says the typical outcome "may need a bit more" (`Step4_InvestmentPath.tsx:355-358`); in 7 of 8 cases it needs less. Cause: the solver assumes a flat extra amount at deterministic growth, and the amount is then stepped up by `contribIncrease` once entered. | A user with an 8% raise assumption is asked for twice the needed amount. A user who follows the advice exactly can land at 64% success, below the healthy zone. | Solve by bisection on the Monte Carlo itself (the paths are fixed, so the median is monotone in the contribution), against the success target. | M |
| ENG-V-14 | High | The suite does not test 29 of 50 engine mutations, including whole features. | See Mutation test results. Untested: the contribution stop year (M30, M31), custom withdrawal rate (M10), the 15-year bracket edge (M08), the return floor (M02, M03), accumulation volatility (M04), drawdown order and inflation timing (M19, M20), the entire deterministic drawdown (M33, M34), pension indexing (M27), percentile rule (M15), `planReady` (M40), five seed ratios and the contribution-seed composition (M41-M44), budget total (M45), the seed value (M25). | Any of these can regress with CI green. | Add reference-value tests: one per survivor, plus a snapshot of the seeded headline values for three plans. | M |
| ENG-V-15 | High | Social Security is credited from the first retirement year with no age or claiming-year input, and defaults to $18,000. | `FinancialInputs` has no age field; `financialPlan.ts:407, 415`. Retire in 5 years for 45 years: required $1,200,000 with the default vs $1,714,286 without (today's dollars, difference $514,286); success 0.731 vs 0.471 at a $1.3M start. | An early retiree is credited decades of benefits before eligibility. | Add a benefit start year; zero the benefit before it in the drawdown and present-value it in the target. | M |
| ENG-V-16 | High | Headlines are stated to more precision than 1,000 fixed paths support. | Standard error of the success rate: 1.58 points at 50%, 1.37 at 75%, 0.95 at 90%; median at retirement 1.3-2.6%; p10 1.7-3.6%. Over 200 seeds a plan with true success 74.9% is labeled "Healthy zone" on 118 seeds and "Just below" on 82; a 90% plan is "Above the zone" on 133 and "Healthy" on 67, and its downside line reads "funds all years" on 88 seeds and "runs short around 2055/2056" on 112; a 60% plan is "fragile" on 83. The depletion year differs from its most common value on 16-49% of seeds. The app seed sits low on the tested plans (mean z -0.28; 73.5% shown for the 74.9% plan). Changing a horizon input re-deals every path: success rises when retirement lengthens 38 -> 39 years (52.9% -> 53.0%) and 44 -> 45 (43.0% -> 43.6%), and falls when retiring one year later (2058 -> 2059: 78.8% -> 78.0%). Canonical 10.7 calls the depletion-year statement exact. | Two users one point apart get different colors and verdicts; a user nudging a slider sees success move the wrong way. | Raise trials to 10,000 (standard error 0.4 points), draw normals per (trial, year) so horizon changes reuse paths, and say "about" in the year statement. | M |
| ENG-V-17 | Medium | The drawdown grows the balance a full year before the first withdrawal, at start-of-year prices. This is the favorable ordering. | Withdrawing at the start of each year lowers success by 2.0 to 7.2 points across 15 plans (textbook $1M / 4% / 30 years: 73.9% -> 68.7%). `financialPlan.ts:331-332`; `Methodology.tsx:226-229` presents the order as the source of sequence risk. | Success rates read 2-7 points high relative to spending that happens during the year. | Use mid-year or start-of-year withdrawals, or disclose the convention and its size. | S |
| ENG-V-18 | Medium | Below a 4.7% return input the retirement return exceeds 0.85r; below 4.0% it exceeds the accumulation return while volatility drops from 16% to 10%. | `financialPlan.ts:450`. At a 3% input: accumulation 3% / 16%, retirement 4% / 10%. $1M / 4% / 30 years: success 38.2% with the floor, 16.2% without. Success is flat at 38.2% for every input from 3.0% to 4.7%. Slider minimum is 3% (`Step4_InvestmentPath.tsx:260`). | A user testing a pessimistic case gets a retirement more favorable than the working years; the slider has no effect on drawdown in that range. | Remove the floor or make it min(r, 4%). | S |
| ENG-V-19 | Medium | One extra year of retirement moves the target by 11-14% at three cliffs while success falls. The default duration, 25, sits on a cliff. | 14 -> 15 years: +11.1% (+$93,333 today's dollars). 24 -> 25: +12.5% (+$116,667). 34 -> 35: +14.3% (+$150,000). In the exactly-funded table, 24 years at 4.5% gives 80.5% success and 25 years at 4.0% gives 87.8%: the brackets do not hold success constant. Disclosed on Step 3 and in Methodology. | Dragging the duration slider one notch changes "your number" by six figures. | Interpolate the rate, or solve it for a constant success level. | M |
| ENG-V-20 | Medium | On January 1 every plan loses a year with no input change. | `financialPlan.ts:373-374`. Same inputs, clock 2026 -> 2027: median in today's dollars -1.6% (25 years out), -1.8% (defaults), -4.8% (5 years out); success 0.514 -> 0.487 on the defaults; top-up $618 -> $685. On December 1 the engine credits 12 months of contributions for the remaining one month of 2026. A retirement year that has passed is silently treated as "retire now", and `netWorthData` years run [2026, 2025, 2026, ...] while the cone runs [2026, 2027, ...]. | A user who revisits in January sees a worse plan and a larger ask with nothing changed. | Count months from the current date, or store a plan-start date. | M |
| ENG-V-21 | Medium | The row-3 persistence test fails on Node 26 because of the test setup. | Node 26 defines a `localStorage` accessor on the global that returns `undefined` without `--localstorage-file`. Vitest's jsdom setup skips keys already present on the global (`populateGlobal`), so jsdom's storage is not installed. `src/test-setup.ts` then installs a plain-object fallback. `@nanostores/persistent` writes by property assignment (`storageEngine[key] = value`), which that fallback does not route to `setItem`, so `getItem` returns null. With `NODE_OPTIONS=--no-experimental-webstorage` the suite is 52/52. CI pins Node 20. Production persistence is unaffected. | Contributors on current Node see a red suite; CI stays on an old runtime to stay green. | Make the fallback a `Proxy` with named-property semantics, or call `setPersistentEngine` in the setup file. | S |
| ENG-V-22 | Medium | Three current-spending figures are computed differently on different screens. | Step 1 bar: fixed 50.0% + investing 15.0% + guilt-free 35.0% = 100.0% while the ribbon shows 95.0% used and "$250 unallocated" (employer match is inside "% of income"; `Step1_CurrentReality.tsx:138` vs `financialPlan.ts:486-501`). Step 2 "Misc" omits subscriptions (`Step2_RetirementDesign.tsx:45` vs `financialPlan.ts:164`): tech $50 + subscriptions $100 shows "Today: $50" and "+140% vs today" for a seed that is -20%. Step 5 "Personal" omits personal development (`Step5_Summary.tsx:234`). Step 2 "Current Monthly" is `totalAllocated`, which includes investing, compared against retirement spending (`:157, 257`). | Reference figures that do not match what was typed. | Export the category sums from the store and read them everywhere. | S |
| ENG-V-23 | Medium | The return input is an arithmetic mean; the displayed median compounds 1.2 points lower. The Methodology says a stated 7% "is a true 7% annual return". | Median compound growth: 3.80% for the 5% chip, 5.82% for 7%, 7.84% for 9% (sigma 16%). Retirement: 5.95% mean -> 5.48% median. `Methodology.tsx:196-197`. | A user who enters a long-run compound return gets projections built on a lower one. | State that the input is the average annual return and show the implied typical compound rate. | S |
| ENG-V-24 | Low | CompoundCalculator adds the contribution before the month's growth; the engine and TryItDemo add it after. | $500/mo, 7%, 30 years: $588,032 vs $584,726 (+0.565%); +1.17% at the 15% slider maximum. `CompoundCalculator.tsx:51-60`. | Two calculators in one app give different answers for the same inputs. | Swap the two statements in the loop. | S |
| ENG-V-25 | Low | `projectedPortfolio`, `gap` and `netWorthData` are computed on every keystroke and read by no component; the `inflatingNet` clamp is redundant. | Grep of `src/components`: no reads. Mutant M29 (drop the clamp) is behaviorally identical because the outer `max(0, ...)` absorbs it. | Dead outputs with locked reference values give a false sense of what is verified on screen. | Remove them from `results` or mark them engine-internal. | S |
| ENG-V-26 | Low | Small conventions. | `Math.round(85 * 0.7)` gives 59 where exact arithmetic gives 60 (4 of 60 seed cases). The percentile rule takes the 501st of 1,000 as the median: +0.02% to +0.20% vs the conventional median. Step 4 re-implements the zone thresholds that `confidence.ts` says have one source. Canonical 10.3 says the generator is seeded from the inputs; the seed is a constant. Canonical 10.4 marks "MC mean = deterministic" as confirmed with a 2.0% gap. | None material. | Tidy when touching these lines. | S |

## What holds up
- **Deterministic layer: correct.** 402 cases, 21,222 per-year path values. Maximum relative difference against 50-digit closed forms: inflation multiplier 4.9e-15, future need 5.0e-15, required portfolio 1.0e-14, projected portfolio 5.8e-14 (max absolute $0.0001 on a $5bn case), accumulation path 5.8e-14, drawdown path 1.5e-9 (max absolute $0.0011, at a balance approaching zero), `starter100FV` 4.4e-14, gap-solver formula 4.4e-14. Zero cases beyond tolerance. Years, contributing years, budget sums and `planReady` match exactly.
- **Withdrawal-rate selection: correct** at every edge (0, 1, 9, 10, 14, 15, 16, 24, 25, 26, 34, 35, 36, 50, 60) and for ten custom rates.
- **Canonical section 5 values reproduce**: 2.093778, $542,743.26, $2,198,466.83, $1,031,790.90, $1,574,534.16.
- **Edge robustness:** no NaN or infinity in any case, including return 0, inflation above return, retirement duration 0 and 60, stop year before today and after retirement, $5bn and $1 magnitudes.
- **Smart-default seeding:** 56 of 60 cases exact; 4 differ by $1 from a floating-point tie.
- **Lognormal moment matching: exact.** Analytic mean and standard deviation equal the targets to 10 decimals for six parameter pairs; 4,000,000-draw samples agree to 2e-4.
- **Box-Muller and mulberry32:** 200,000 draws at the app seed: mean 0.0004, variance 0.998, skew 0.000, kurtosis 3.002, lag-1 autocorrelation -0.003, P(z < -1.2816) = 0.1000.
- **Percentile rule:** `sorted[floor(p x n)]`; "p10 > 0" is equivalent to at most 100 of 1,000 paths depleted, so the "9 in 10" sentence is exact for the sample.
- **Monte Carlo vs truth:** 15 plans, 59 headline values (success, median, p10, p90, p75). z-scores: mean -0.28, standard deviation 0.76, maximum 2.12, 3% beyond 2. Whole-cone maximum |z| 2.75 over about 1,500 year-percentile points. Depletion year equals the population value on 13 of 15 plans and is one year early on 2. Textbook $1M / 4% / 30 years: app 71.9%, truth 73.7%, canonical 73%.
- **Today's-dollar conversions** are consistent across Step 3, 4, 5, ResultMoment and LifetimeTimeline. TryItDemo's closed form equals the engine convention.

## Mutation test results
50 mutants, 21 killed, 29 survived (58%). M29 and M49 are equivalent mutants; excluding them, 27 of 48 survive (56%).

| ID | Mutation | Result |
|---|---|---|
| M01 | retirement multiplier 0.85 -> 0.8 | killed |
| M02 | drop the 4% retirement-return floor | **survived** |
| M03 | floor 4% -> 3% | **survived** |
| M04 | accumulation sigma 0.16 -> 0.20 | **survived** |
| M05 | retirement sigma 0.10 -> 0.15 | killed |
| M06 | bracket edge 35 -> 36 | killed |
| M07 | bracket edge >= 25 -> > 25 | killed |
| M08 | bracket edge >= 15 -> > 15 | **survived** |
| M09 | bracket rate 4.5% -> 4.25% | killed |
| M10 | custom withdrawal rate / 100 -> / 1000 | **survived** |
| M11 | start-of-month contributions | killed |
| M12 | remove annual step-up (deterministic) | killed |
| M13 | step-up one month early | killed |
| M14 | nominal r/12 monthly rate | killed |
| M15 | percentile index shifted by one | **survived** |
| M16 | MC step-up exponent y-1 -> y | **survived** |
| M17 | MC: remove step-up | killed |
| M18 | MC: one fewer contributing year | **survived** |
| M19 | MC drawdown: withdraw, then grow | **survived** |
| M20 | MC withdrawal inflated one extra year | **survived** |
| M21 | MC: withdrawals not inflated | killed |
| M22 | MC: drop max(0, .) on withdrawal | **survived** |
| M23 | lognormal: drop drift correction | killed |
| M24 | trials 1000 -> 100 | killed |
| M25 | seed changed | **survived** |
| M26 | drop max(0, .) on netNeed | killed |
| M27 | pension not indexed before retirement (drawdown) | **survived** |
| M28 | pension treated as COLA income (drawdown) | killed |
| M29 | drop max(0, .) on inflatingNet | survived (equivalent) |
| M30 | ignore contribStopYear | **survived** |
| M31 | drop min(yearsToRet, .) on contributing years | **survived** |
| M32 | drop max(0, .) on yearsToRet | **survived** |
| M33 | deterministic drawdown: no growth before withdrawal | **survived** |
| M34 | deterministic drawdown: withdrawals not inflated | **survived** |
| M35 | gap solver: start-of-month factor | **survived** |
| M36 | gap solver uses the deterministic gap | **survived** |
| M37 | gap solver doubled | killed |
| M38 | p75 -> 60th percentile | **survived** |
| M39 | depletion year keyed on the median | killed |
| M40 | planReady > 0 -> >= 0 | **survived** |
| M41 | seed ratio childcare 0.1 -> 0.5 | **survived** |
| M42 | seed ratio entertainment 1.2 -> 1.0 | **survived** |
| M43 | seed ratio misc 0.8 -> 1.0 | **survived** |
| M44 | emergency fund removed from contribution seed | **survived** |
| M45 | employer match counted in totalAllocated | **survived** |
| M46 | pension not inflated in the required portfolio | killed |
| M47 | inflation exponent + 1 | killed |
| M48 | Box-Muller cos -> sin (same distribution) | killed |
| M49 | success test <= 0 -> < 0 | survived (equivalent) |
| M50 | contribution seed ignores hasModifiedContrib | killed |

Two readings. M25 (new seed) survives and M48 (a distribution-preserving change) is killed by the gap-closure test: the suite neither locks the seeded values nor is robust to resampling. No test asserts a value of the deterministic drawdown, the stop year, a custom rate, or pension indexing.

## Residual risk
- No browser was used. Every statement about what a screen displays is derived from reading the component source and evaluating the same expressions on real engine output; rendered text, chart paint and animation states were not observed.
- The independent Monte Carlo validates the app against its own stated model (independent lognormal years). Whether that model fits markets (fat tails, mean reversion, inflation risk, correlation between inflation and returns) was not tested.
- The withdrawal-rate table and the 0.85 multiplier were checked for internal coherence only. No historical-return backtest was run, and no claim here about Bengen or the Trinity Study was verified against the papers.
- Taxes, fees, required distributions and longevity risk are absent from the engine and from this audit.
- Persisted-state corruption (malformed localStorage values, schema changes between releases) was not exercised.
- Seed sensitivity was measured on four plans with 200 seeds each; the low bias of the shipped seed (mean z -0.28) is an observation on 15 plans and may not generalize.
- The gap-solver "true closing amount" uses 100,000-trial bisection and carries about 0.5% noise.
