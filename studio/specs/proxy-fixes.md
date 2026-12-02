# Proxy-user fixes, Tiers 1–3 (2026-12-02)

Source: `studio/audits/proxy-users_v1.md`. Preston approved Tiers 1–3 in order. He added one direction: "it's an overcomplicated view; we need the detail but it must be cleaner and clearer." Every result screen therefore leads with one verdict and the key numbers. Supporting detail stays, collapsed under clear headings.

## CFP rulings (the math, before any code)

### R1. When Social Security starts
- The benefit the user enters is the yearly amount **at full retirement age (67)**, in today's dollars, as the SSA statement shows it.
- New input: a claim age for each person, 62–70, default 67.
- Adjustment for a full retirement age of 67 (SSA, "Benefit reduction for early retirement" and "Delayed retirement credits", born 1960 or later):
  - Before 67: minus 5/9 of 1% for each month up to 36 months, then 5/12 of 1% for each further month. That gives 62 = 70%, 63 = 75%, 64 = 80%, 65 = 86.7%, 66 = 93.3%.
  - After 67: plus 8% a year, up to 70. That gives 68 = 108%, 69 = 116%, 70 = 124%.
- The benefit is paid from the calendar year the person reaches their claim age. Before then the portfolio pays the whole spend.
- Without an age, the plan cannot place a claim age. It keeps the old rule (paid from the retirement year), and the screen says so.
- The partner field is treated as the partner's own benefit. Spousal-benefit math is not modeled; the existing note stays.
- The partner's "retirement year" input is retired. The partner's claim age replaces it.

### R2. Pension
- The user enters the yearly amount **as the plan statement quotes it when payments begin**. Most private plans quote a fixed nominal figure.
- New input: pension start age (0 = the year you retire).
- No growth before payments begin.
  - With "cost-of-living raise" on, it grows with CPI from the start year.
  - With it off, it stays flat in dollars.
- This replaces the old rule, which grew the pension with inflation up to retirement. That rule overstated a no-COLA pension by `(1 + inflation)^years`.

### R3. The number when income starts later (the "bridge")
- `requiredPortfolio = steadyNetNeed / withdrawalRate + bridge`.
- `steadyNetNeed`: year-one spending minus all guaranteed income at its full value, as if every source had started. Each source is in retirement-year dollars, using the same CPI convention as the withdrawals.
- `bridge`: for each retirement year before a source starts, the income not yet paid, plus the pre-Medicare health cost (R5) in those years. It is summed in retirement-year (real) dollars and not discounted. That is a little conservative: the real return in retirement is about 1%.
- This is the "Social Security bridge" approach: set aside the missing income for the gap years and draw on it before claiming (Munnell, Center for Retirement Research, 2019; the SSA claiming-age tables above).
- The Monte Carlo already pays each year's real shortfall, so its odds reflect the timing exactly. The bridge only makes the headline number agree with it.

### R4. Retirement age
- Once an age is entered, the retirement year defaults to the year you turn 65, until you move it yourself (new flag `hasSetRetYear`).
- Without an age, the year stays 2049.
- Screens show and edit an age wherever an age is known.

### R5. Health cover before Medicare
- New input: monthly premium and out-of-pocket cost for each person, in today's dollars.
- It is paid each retirement year while that person is under 65, and grows with CPI.
- Suggested starting figure: $800 a month per person (ACA marketplace, ages 62–65, 2025 average; `PRE_MEDICARE_MONTHLY.low`). It is pre-filled only when that person retires before 65 and has not entered their own figure.
- The Step 2 health line becomes "Healthcare from 65 (Medicare)".

### R6. Contributions taken out of the paycheck
- New Step 1 field: "Payroll 401(k) / 403(b)". This is money taken out before take-home pay.
- It counts toward retirement contributions but not toward the take-home budget.
- The Step 4 contribution seed becomes payroll 401(k) + 401(k) from take-home + match + IRA + HSA + taxable.

### R7. One verdict
- The status everywhere comes from the odds zone (`confidenceZone`).
- The median-vs-number gap is shown as information, never as "On track" or "surplus" while the odds sit below the healthy zone.
- The headline unit is today's dollars on every screen. The future-dollar figure is secondary.

### R8. Life insurance amount (Tier 2)
- The needs approach the Insurance Information Institute describes: what dependents would need, minus savings. Simplified to four parts: the debt list total, years of take-home pay to replace (default 10), a mortgage to pay off, and education to fund. Investments and cash are subtracted.
- Shown as "about this much cover", rounded to $1,000, and labeled an educational estimate.
- Existing cover through work and survivor benefits are named as things that would lower it; they are not modeled.

### R9. Next moves (Tier 2)
- Up to three moves, in order:
  - the first unmet step of the Safety Net ladder (starter fund, match, high-rate debt, full buffer);
  - then the cheapest realistic retirement lever, found by re-running the same engine:
    - retire *N* years later (smallest *N* ≤ 8 that reaches 80%);
    - claim Social Security at 70;
    - spend 10% less in retirement.
- A contribution ask is shown only if it fits within the unallocated budget plus the Safety Net's extra payment. Otherwise it is flagged as more than the budget allows.

## Tier 3 decisions made while building
- The Step 1 "status lags one edit" finding is the screen-reader sentence. It waits 0.7 s on purpose so it does not announce every keystroke; the visible figures update at once. No change.
- An empty debt list is "not known yet" on the Safety Net ladder, never "done".
- Auto insurance becomes its own checklist item, shown when Step 1 has any car cost.
- The Monte Carlo draws saving years and retirement years from separate seeded streams. The snapshot was re-recorded and still passes the independent 1,000,000-trial check.
