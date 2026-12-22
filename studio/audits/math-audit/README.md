# Math audit, 22 December 2026

Run it: `npm run audit:math`

| File | What it is |
|---|---|
| `SPEC.md` | Every formula in the app, in plain language. Start here. |
| `recompute.R` | The whole model rebuilt in R from the spec |
| `run_engine.mts` | Exports the app's own answers. Contains no formulas |
| `make_cases.py` | 304 invented households: 54 edge cases, 250 random (fixed seed), plus 5 calculator cases |
| `compare.R` | Compares every value and fails on any difference above one part in a million |
| `sanity.R`, `sanity_round2.R`, `sanity_round3.R` | Checks against theory and brute force |
| `check_findings.mts`, `check_calibration.mts` | Small scripts that reproduce the findings in the app itself |

## Does the app do what the spec says?

The R version was written by a separate AI reviewer that was given the spec and the inputs, and told
not to open the app's code or answers. It did see the repo's `CLAUDE.md`, which lists older formulas,
and reported not using them.

| Round | What was tested | Values that matched |
|---|---|---|
| 1, blind | The app as it was, plus savings phases | 88,570 of 88,583 |
| 2 | Same, after the spec said the debt snowball order is set once | 88,583 of 88,583 |
| 3, blind | The five fixes below | 88,583 of 88,583 |
| 4, blind, new reviewer | The corrected formula for the Number | 88,583 of 88,583 |

A match shows the code follows the spec. It does not show the spec is right, so each reviewer also
challenged the spec.

## Fixed on 22 December 2026

1. **Flat pensions were treated as inflation-proof in the Number.** Retire at 65 on $5,000 a month
   with a $40,000 flat pension: holding exactly the Number gave 17% odds (at $500,000). It now gives
   83%, against 75% for a household with no other income.
2. **Later Social Security losses were missing from the Number:** the reduced-benefit scenario when
   benefits start before 2034, and a survivor's lost benefit.
3. **"Claim at 70" was offered to people already claiming.** It now needs an age below the claim age.
4. **"Invest $X more" was solved at the average return.** It is now solved on the simulated paths,
   rising with the yearly increase like the contribution. Adding it brings the median to the Number.
5. **The "runs short around" year was one year late.**

The first version of fixes 1 and 2 had its own error, found in round 3: in 26 of 304 households,
removing an income source lowered the Number. The formula now picks the cheapest valid mix of level
draw and extra years, which removed every case in the 304 households. This also caps the cost of a year at what that year needs.

## Still open

- **Taxes are not modeled.** Spending is after tax while income and most balances are pre-tax, so the
  Number is too low for households that will owe income tax in retirement. An earlier version of this
  file said "most people". Chen and Munnell (2020) find the opposite: about 0 to 2% of retirement income
  for the lower four-fifths of earners, 11% for the top fifth. See `studio/specs/retirement-taxes.md`.
- **Flat pensions and two-benefit couples get a cautious Number:** about 83% odds, against 75% for
  others, because extra years are not discounted.
- **One rare case still breaks that rule.** Reviewer 2 built a couple with a 15-year horizon, the survivor
  year before retirement and the reduced-benefit option on, where a second benefit adds about $16,500.
- **Withdrawal rates are flat under 15 years,** which overstates the need for short retirements.
- **One itemized bill replaces a stated spending total.** The app stops for a budget review first.
- **"Invest $X more" can be impractically large** close to retirement, and it targets a 50/50 outcome.
- **"Spending eases 1% a year"** lowers withdrawals but leaves the Number unchanged (cautious).
- Smaller: the full emergency target can fall below the starter target when essentials are very low;
  extra debt payments count as lifelong spending before a budget is itemized; with gross pay entered,
  the savings rate counts the match on top but not in the base, as the usual 15% guideline does.
