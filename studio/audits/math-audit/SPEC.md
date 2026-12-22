# Enough Plan: every formula, in one place

This is the audit specification. It states what the app should compute, in plain formulas, so a
person can check the logic and a second program can recompute it without seeing the app's code.
Sources for each rule are in `studio/.learn/canonical.md`.

**Conventions.** Percent inputs are divided by 100 before use. `Y0` = `currentYear`. "Today's
dollars" have buying power of `Y0`. "Nominal" means dollars of the year they occur. `round()` is
round-half-up to whole dollars. `[cond]` is 1 when true, otherwise 0.

## 0. Constants

| Name | Value |
|---|---|
| Withdrawal curve (years: %) | 15: 6.0, 20: 5.0, 25: 4.4, 30: 4.0, 35: 3.5, 40: 3.3, 50: 3.0 |
| Fee drag | 0.45 points of withdrawal rate per 1% yearly fee |
| Medicare | starts at 65; Part B premium $202.90 a month |
| Health cover before 65 (suggested) | $800 a month per person |
| Social Security trust fund | from 2034 pays 83% (only if the reduced-benefit option is on) |
| Full retirement age | 67; claim ages 62 to 70 |
| Default survivor year | when the older partner turns 85 |
| Default retirement age | 65 |
| Starter emergency fund | larger of $2,000 and half a month of essentials |
| Full emergency fund | 3 months of essentials, 6 if income varies |
| High-rate debt | APR 8% or more |
| Simulation | 1,000 trials; volatility 16% before retirement, 10% after |

## 1. Suggested values (filled in before anything else)

**1.1 Retirement year.** If `currentAge > 0` and not `hasSetRetYear`:
`retYear = Y0 + max(0, 65 − currentAge)`.

**1.2 Spending groups.** Each retirement line is seeded from today's lines times a ratio.

| Key | Today's lines | Ratio |
|---|---|---|
| retHousing | rent, propTax, utilities, internet, phone | 1.0 |
| retTransport | carPayment, carIns, gas, carMaint, metro | 0.7 |
| retGroceries | groceries, household | 1.0 |
| retHealth | healthIns | 1.3 |
| retChild | childcare | 0.1 |
| retIns | otherIns | 1.1 |
| retDebt | debtMin | 0.2 |
| retEnt | ent, travel, hobbies | 0.86 |
| retDining | dining | 0.7 |
| retPersonal | personal, clothes, gifts, dev | 1.0 |
| retMisc | tech, homeImp, subscriptions, misc, banking | 0.8 |

`itemized` = any of today's lines above is greater than 0.

**1.3 Contributions listed.**
`listed = k401Payroll + k401 + employerMatch + ira + hsa + taxable`.
`bankQuick = quickDeposit` if `listed > 0` or `hasModifiedContrib`; otherwise `monthlyContrib` (as entered).
`savedFromPay = k401 + ira + hsa + taxable + lifeIns + emergency + edu529 + shortTermGoals + bankQuick`.

**1.4 Spending when nothing is itemized.** `lump = 0` if `currentAge = 0` or `itemized`. Otherwise
`lump = monthlySpend` if it is above 0, else `max(0, takeHomePay − savedFromPay)`.

**1.5 Retirement lines** (only if not `hasModifiedRetirement`; otherwise keep the inputs):
- `retDebt = 0` if the listed debts are gone by retirement: there is at least one debt with a
  balance, their minimums add up to at least `debtMin`, and the chosen payoff (section 9) finishes
  with `Y0 + ceil(months / 12) ≤ retYear`. This rule comes first, in every case below.
- If `lump > 0`: `retHealth = min(lump, 203)`, `retMisc = lump − retHealth`, all others 0.
- Otherwise each line = `round(today × ratio)`, except that a ratio of exactly 1 keeps the unrounded
  amount. If `itemized`, `retHealth` is at least 203.

**1.6 Monthly contribution.** If `listed > 0` and not `hasModifiedContrib`:
`monthlyContrib = listed + quickDeposit`. Otherwise keep the input.

## 2. Timeline

- `n = max(0, retYear − Y0)` years to retirement. `cpi = 1 + inflation`. `mult = cpi^n`.
- `couple` = `hasPartner` and both ages above 0. `young` = younger age for a couple, else `currentAge`.
- Retirement length `D`: with an age, `max(1, planToAge − (young + n))`; with no age, `retDuration`.
- Retirement year `t = 1..D` falls in calendar year `retYear + t − 1`.

## 3. Withdrawal rate

`w = withdrawalRate` if above 0 (reported as a percent). Otherwise `w = curve(D) − 0.45 × annualFee`, in percent, where
`curve` interpolates linearly between the table points and is flat outside 15 to 50 years.

## 4. Income in retirement

- **Claim factor** for whole-year age `a` with `m = 12 × (a − 67)`: if `m ≥ 0`, `1 + m × 0.08/12`.
  If early by `e = −m` months: `1 − min(36, e) × 5/900 − max(0, e − 36) × 5/1200`.
- **Start year:** with an age, `Y0 + (claimAge − age)`, factor as above. With no age: `retYear`, factor 1.
  The partner's benefit counts only for a couple and uses the partner's age and claim age.
- `B1 = socialSecurity × mult × factor`; `B2` likewise for the partner. (Retirement-year dollars.)
- `share(year) = 0.83` if `ssReduced` and `year ≥ 2034`, else 1.
- **Survivor year** (couples): the input if above 0, else `Y0 + max(0, 85 − older age)`. From that
  year on, only the larger benefit is paid (a tie keeps yours). "Larger" compares the amounts being
  paid that year.
- **Pension:** starts in `retYear`, or in `max(retYear, Y0 + pensionStartAge − currentAge)` when
  both ages are given. Pays the stated nominal amount from its start; with `pensionCola` it grows by
  `cpi` each year after its start.
- **Other income:** `otherRet = otherIncome × mult`, then flat in nominal dollars.
- **Health before Medicare,** per person (you; partner if couple): `gap = max(0, 65 − age at retirement)`
  years (0 with no age). Monthly cost = the typed figure if `preMedicareSet`, else $800 if `gap > 0`, else 0.
  `health(t) = Σ over people [t ≤ gap] × monthly × 12 × mult / (1 − x/100)` (retirement-year dollars; `x = retTaxRate`,
  section 5).

## 5. The number

- `spend = 12 × sum of the 11 retirement lines` (after tax). With `x = retTaxRate` in percent,
  `need = spend × mult / (1 − x/100)`: enough to cover spending and its income tax.
  The app accepts 0 to 40. `x` is a share of all income before tax, Social Security included.
- **Steady income** treats every source as already started, in retirement-year dollars:
  `S1 = B1 × share(max(retYear, start1))`, `S2 = B2 × share(max(retYear, start2))`,
  `P = pension / cpi^(pensionStart − retYear)`, and `otherRet`. If a couple's survivor year is at or
  before `retYear`, the smaller of `B1`, `B2` counts as 0 (tie keeps yours).
  `income = S1 + S2 + P + otherRet`.
- `netNeed = max(0, need − income)`: the steady yearly draw.
- **Lower-income years** (`bridge`): what the years above that steady draw cost, no discounting.
  `paidReal(t) = (benefits being paid that year) × share(year) + (pension(year) + otherRet) / cpi^(t−1)`,
  using section 4's rules for start years, the survivor and the pension.
  `yearNeed(t) = max(0, need + health(t) − paidReal(t))`.
  A level draw `L` for life costs `L / w`, and a year above it costs the difference in full. Choose the
  level `L ≥ netNeed` with the lowest total: sort `yearNeed` from high to low and take the element at
  zero-based position `floor(1/w)` (0 if there are not that many years); `L` is the larger of that and
  `netNeed`. Then `bridge = (L − netNeed) / w + Σ over t max(0, yearNeed(t) − L)`.
  This keeps an income source from raising the number (one rare exception is in the README).
  This covers income that has not started, flat income losing buying power, a Social Security cut, a
  benefit that ends at a death, and health cover before Medicare. A result under half a cent is 0.
- **`required = netNeed / w + bridge`.**

## 6. Contributions each year

For `k = 0..n−1`, calendar year `c = Y0 + k`. `stop = contribStopYear` if above 0, else `retYear`.
`contributing years = max(0, min(n, stop − Y0))`.
- 0 if `k ≥ contributing years`.
- If a planned change has `year ≤ c`, use the one with the latest year (same year: the later in the list): `monthly × cpi^k`.
- Otherwise `monthlyContrib × (1 + contribIncrease)^k`.

Call this `C[k]`, a monthly amount.

## 7. Projection without randomness (reference)

`r = annualReturn − annualFee`; monthly rate `m = (1 + r)^(1/12) − 1`. Each month: grow by `m`, then
add `C[k]`. `projected` = the balance after `12n` months. `gap = projected − required`.

**Retirement:** `rr = max(4%, 0.85 × annualReturn) − annualFee`. Each year: grow by `rr`, subtract
`W[t]`, floor at 0. `referenceSeries` = balances for today and each year-end to retirement, then
after each retirement year.

**Yearly withdrawal**, nominal:
`W[t] = max(0, need × (cpi × (1 − d))^(t−1) + health(t) × cpi^(t−1) − incomePaid(t))`, with
`d = 1%` if `spendingDecline`, else 0, and
`incomePaid(t) = (benefits being paid that year) × share(year) × cpi^(t−1) + pension(year) + otherRet`.

`starter100 = value at retirement of $100 a month for n years at r, no increases`.

## 8. Simulation

**Yearly growth** is lognormal with mean `1 + μ` and standard deviation `σ`:
`s² = ln(1 + σ²/(1+μ)²)`, `growth = exp(ln(1+μ) − s²/2 + s·Z)`. Before retirement `μ = r`, `σ = 0.16`;
after, `μ = rr`, `σ = 0.10`.

**One trial.** Start at `currentPortfolio`. Each year to retirement: multiply by growth, then add
`12 × C[k]`. Each retirement year: `next = balance × growth − W[t]`. If `next < 0` the trial has
failed from that year: balance becomes 0. A $0 balance that owes nothing has not failed.

**Random numbers** (so the result can be matched exactly). Two independent mulberry32 generators:
seed `0x9e3779b9` for years before retirement, `0x85ebca6b` for retirement years. All steps are
32-bit integer arithmetic with wraparound; `>>>` is an unsigned shift; `imul` keeps the low 32 bits:
```
a = a + 0x6d2b79f5
x = imul(a XOR (a >>> 15), 1 OR a)
x = (x + imul(x XOR (x >>> 7), 61 OR x)) XOR x
u = (x XOR (x >>> 14)) as unsigned / 2^32
```
One normal uses two draws in order: `Z = sqrt(−2 ln(max(u1, 1e-12))) × cos(2π u2)`. Trials run one
after another; within a trial, years run in order. Each generator continues across trials. A failed
trial still draws for its remaining years.

**Results.** Percentile `p` of 1,000 values = sorted ascending, element at zero-based position
`floor(1000p)`.
- `success` = share of trials that never failed.
- `median`, `p75` = 50th and 75th percentile of the balance at retirement.
- `cone` = 10th, 50th and 90th percentile for today, each year to retirement, and each retirement year.
- `p10Depletion` = `retYear + t − 1`, the calendar year of the failed withdrawal, for the first `t` by which more than 100 trials have failed, else null.
- Early losses: a trial had one if the product of its first five (or fewer) retirement growth
  factors is below 1. `earlyLossShare`; success rate within that group and within the rest (null if empty).

**Gap to close.** `medianGap = median − required`. If negative and there are contributing years, the
extra monthly amount is the smallest `x` that brings the median to `required` when `x`, stepped up
by `contribIncrease` each year like the contribution, is added in every contributing year of the same
simulated paths. For each trial let `F` be its balance at retirement if it started at 0 and only
deposited `12 × (1 + contribIncrease)^k` in contributing year `k`; the trial needs
`(required − balance) / F`. `x` is the 500th smallest of the 1,000 needs. Otherwise 0.

**Typical compound return** `= (1 + r)/sqrt(1 + 0.16²/(1 + r)²) − 1`.

## 9. Debt payoff

Only debts with a balance. Budget = their minimums + `debtExtra`, held level. Each month, in order:
1. every open debt accrues `balance × APR / 12`;
2. each open debt gets its minimum (or its balance if less);
3. what is left of the budget goes to open debts in priority order until used up;
4. a balance at or below 0.000001 closes that month.

Priority: *avalanche* = highest APR, ties by smaller balance, then list order. *Snowball* = smallest
balance, ties by higher APR, then list order. The order is set once, from today's balances, and does
not change as balances move. Stop at 600 months: `months` and `interest` are null.
No debts: 0 and 0. The chosen order is snowball if `debtSnowball`, else avalanche.

## 10. Today's budget

- `fixed` = the first five groups' lines in 1.2 (housing, transport, groceries, health, childcare) + otherIns + debtMin + banking.
- `provisional` = `bankQuick` (1.3), using the final `monthlyContrib`.
- `fromDeposits = k401 + ira + hsa + taxable + provisional`; `investFromPay = fromDeposits + lifeIns`.
- `savings = emergency + edu529 + shortTermGoals`.
- `guiltFree` = lines of retEnt, retDining, retPersonal, plus tech, homeImp, subscriptions, misc.
- `allocated = fixed + debtExtra + investFromPay + savings + guiltFree`; `unallocated = takeHomePay − allocated`.
- `contributionsTotal = listed + provisional`.
- **Savings rate** (percent): `contributionsTotal / base`. `base = grossPay` if `grossPay > 0` and
  `grossPay ≥ takeHomePay + k401Payroll`; else `takeHomePay + k401Payroll + employerMatch`. Null if
  `takeHomePay = 0` and gross is not used.
- `lifestyle = monthlySpend` if above 0, else `max(0, takeHomePay − savedFromPay − debtExtra)`, with
  `savedFromPay` from 1.3 using the final `monthlyContrib`.

**Safety net.** `starter = max(2000, 0.5 × fixed)`; `full = (3 or 6) × fixed`, null if `fixed = 0`.
Months to a target = 0 if `cashSavings` covers it, `ceil(remaining / emergency)` if `emergency > 0`,
else null.

**Life insurance** `= max(0, debt balances + lifeIncomeYears × 12 × takeHomePay + lifeMortgage +
lifeEducation − currentPortfolio − cashSavings)`.

## 11. Next moves (levers)

Shown (else null) only if `spend > 0`, there is a balance or some contribution (`monthlyContrib > 0`
or any `C[k] > 0`), and `success < 0.80`. Each re-runs sections 2 to 8 with one change to the
**final seeded inputs** and no re-seeding:
- **Retire later:** smallest whole number of extra years from 1 to 8 with `success ≥ 0.80`, found by
  bisection on [1, 8] (`mid = floor((lo+hi)/2)`; keep `hi = mid` if it reaches 0.80, else
  `lo = mid + 1`). If 8 years does not reach it, report 8. Report years and success at that year.
- **Claim at 70:** a person can wait if they have a Social Security amount, a claim age below 70, and
  a current age below that claim age (you need an age entered; the partner counts only in a couple).
  Move to 70 only the people who can wait. Report success, or null if nobody can.
- **Spend 10% less:** each retirement line becomes `round(0.9 × line)`. Report success.

## 12. Standalone calculator

`initial`, `monthly`, `rate`, `years`: section 7's monthly loop with a level deposit. Report the
balance at each year-end, starting with today.
