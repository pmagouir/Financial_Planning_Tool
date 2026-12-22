# Math audit, 22 December 2026

Run it: `npm run audit:math`

| File | What it is |
|---|---|
| `SPEC.md` | Every formula in the app, in plain language. Start here. |
| `recompute.R` | The whole model rebuilt in R from the spec |
| `run_engine.mts` | Exports the app's own answers. Contains no formulas |
| `make_cases.py` | 304 invented households: 54 edge cases, 250 random (fixed seed), plus 5 calculator cases |
| `compare.R` | Compares every value and fails on any difference above one part in a million |
| `sanity.R` | Checks against theory: annuity, lognormal and loan closed forms |

## Does the app do what the spec says?

The R version was written by a separate AI reviewer that was given the spec and the inputs, and told
not to open the app's code or answers. It did see the repo's `CLAUDE.md`, which lists older formulas,
and reported not using them.

- **Round 1, blind:** 88,570 of 88,583 values matched. All 13 differences were in the debt snowball,
  in 8 households. The spec did not say whether the order is set once or re-ranked monthly.
- **Round 2, after clarifying that line:** all 88,583 values match. The spec and the R script changed; the
  app did not.

This shows the code follows the spec. It does not show the spec is right. The reviewer also
challenged the spec, below.

## Open findings about the model (not fixed yet)

Findings 1 to 4 were reproduced in the app's own engine.

1. **Flat pensions are treated as inflation-proof in the Number (section 5).** Retire at 65 on
   $5,000 a month with a $40,000 pension and $500,000: the Number is $511,509 with or without a
   cost-of-living raise, but the odds are 73% with one and 17% without. Understates the need.
2. **Later Social Security losses are missing from the Number (section 5).** With benefits starting
   before 2034, switching on the 83% scenario lowers the odds but leaves the Number unchanged. A
   survivor's lost benefit after retirement has the same problem. Understates the need.
3. **"Claim at 70" is offered to people already claiming (section 11).** Age 72, claimed at 67: the
   lever shows odds rising from 69% to 94%, which is impossible to act on.
4. **One itemized bill replaces a stated spending total (section 1.4).** Stating $5,000 a month and
   then adding a $60 bill cuts modeled spending to $263. The app stops and asks for a budget review
   first, which limits the harm.
5. **"Invest $X more" falls short of its own gap (section 8).** The gap is on the median path, but the
   extra deposits are grown at the higher average return. The reviewer found about 10% of the gap
   typically remains.
6. **The "runs short around" year is one year late (section 8).** Retirement year `t` is calendar year
   `retYear + t − 1`; the app reports `retYear + t`.
7. **Withdrawal rates are flat under 15 years (section 3).** Overstates the need for short retirements.
8. **The bridge can exceed actual spending (section 5).** It should be capped at each year's unmet need.

Smaller: the full emergency target can fall below the starter target when essentials are very low;
extra debt payments count as lifelong spending before a budget is itemized; with gross pay entered,
the savings rate counts the match on top but not in the base, as the usual 15% guideline does.

**Taxes are not modeled.** Spending is after tax while most balances are pre-tax, so the Number is
too low for most people. The app discloses this. It is the largest known omission.
