# Spec: Income tax in retirement
# Owner: finplan-cfp, then finplan-engineer | Created: 2026-12-22 | Status: approved 2026-12-22, built, awaiting release

## Problem
Spending in the app is what people pay from take-home pay, so it is after tax. Retirement income and
savings are counted before tax. For anyone who will owe income tax in retirement, the Number is too
low. The app says so in words and offers no way to fix it (standard CMP-10).

**Who this affects.** Chen and Munnell (2020) estimate lifetime federal and state tax at about 0% of
retirement income for the lower three-fifths of households by lifetime earnings, 2% for the next
fifth, 11% for the top fifth and 16% for the top 5%. So this is a large error for higher earners and
close to none for most others.

## The change
**One question, in Step 3:** "How much of your retirement income will go to income tax?"

| Choice | Rate | Basis |
|---|---|---|
| Little or none (default) | 0% | Lower four-fifths of earners |
| Some | 6% | Average across all households |
| A meaningful share | 11% | Top fifth of earners |
| Type my own | 0 to 40% | For people with an estimate |

**The math.** With rate `x`, each year must bring in enough to cover spending and its tax:

`need = (spending + health cover before 65) ÷ (1 − x)`

Everything downstream reads the larger need: the Number, yearly withdrawals, odds, gap and levers.
Social Security, pensions and savings stay as entered, before tax.

**Example.** Age 40, retiring at 65 on $4,500 a month with $18,000 of Social Security:

| Rate | Number, today's dollars |
|---|---|
| 0% | $956,716 (same as now) |
| 6% | $1,044,870 |
| 11% | $1,127,411 |

**On screen.** Step 3 adds one line to the chain: "+ Income tax at 11% of income". The Number
says whether tax is included. Quick Start keeps 0% and links to the question. Notes that say "before
tax" change once a rate is set.

**Code.** `storage.ts`: `retTaxRate`, default 0, schema 11. `financialPlan.ts`: the need formula only.
`parameters.ts`: the three rates and their source. No other formula changes.

## Why one question instead of two
The first idea was a pre-tax share of savings plus a tax rate. This version is better because:
- the published rates are shares of total retirement income, Social Security included, so they fit
  this formula directly;
- most people know their tax bracket, which is far higher than their average rate. Asking for a rate
  on withdrawals invites 22% where 6% is right;
- Roth savers are covered by choosing a lower rate, and the helper text says so.

## Canonical references
Replaces "Tax: caveated, NOT modeled" in §2. The new formula and the example go into canonical and
`math-audit/SPEC.md` before any code changes.

## Sources & Assumptions
- Source: Chen and Munnell, "How Much Taxes Will Retirees Owe on Their Retirement Income?", Center
  for Retirement Research, Issue in Brief 20-16 (December 2020), Table 3. High confidence on the
  pattern, moderate on the exact rates.
- Assumption: one average rate for every year of retirement. Real rates move with withdrawals, a
  partner's death and required distributions.
- Assumption: rates reflect 2018 dollars and 2020 law. The 2025 law kept the lower brackets and added
  a temporary senior deduction, so today's rates may be slightly lower.
- Limit: groups are by lifetime earnings. A modest earner with large pre-tax savings may owe more.

## Acceptance criteria
- [ ] At 0%, every value in the 304-household audit is unchanged
- [ ] The three example Numbers above match to the dollar
- [ ] A higher rate never lowers the Number or raises the odds
- [ ] Holding exactly the Number gives similar odds at 0%, 6% and 11%
- [ ] Blind recompute in R matches with the rate varied across households
- [ ] Old saved plans load at 0%
- [ ] No screen says "before tax" while a rate is set

## Out of scope
Brackets, required distributions, Roth conversions, withdrawal order, state rules, Medicare
surcharges, and capital gains. The app keeps listing these as not modeled.
