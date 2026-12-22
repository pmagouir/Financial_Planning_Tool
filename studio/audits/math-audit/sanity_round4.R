# Independent checks on the average income tax rate (SPEC.md sections 4 and 5).
# Run from the folder holding recompute.R and cases.json:   Rscript sanity_round4.R
# Takes about one minute. Stops with an error if check (a) or (c) fails.

source("recompute.R")                      # functions only; its main() does not run when sourced
library(tidyr)

cases <- read_json("cases.json", simplifyVector = FALSE)$plans

# All pieces of one plan at a given tax rate
plan_at <- function(p, y0, rate) run_plan(list_modify(p, retTaxRate = rate), y0)

# ---- (a) More tax never lowers `required` and never raises success -----------------------------

RATES <- c(0, 6, 11, 16, 25, 40)

by_rate <- map(cases, \(case) {
  p <- seed_inputs(case$inputs, case$currentYear)      # tax plays no part in seeding, so seed once
  map(RATES, \(rate) {
    plan <- plan_at(p, case$currentYear, rate)
    tibble(id = case$id, rate = rate, required = plan$number$required, success = plan$simulation$success)
  }) |> list_rbind()
}) |> list_rbind()

steps <- by_rate |>
  group_by(id) |>
  mutate(required_step = required - lag(required), success_step = success - lag(success)) |>
  ungroup() |>
  filter(rate > 0)

a <- steps |> summarise(
  comparisons      = n(),
  required_fell    = sum(required_step < -1e-6 * pmax(1, required)),
  success_rose     = sum(success_step > 1e-12),
  required_rose    = sum(required_step > 0.01),
  success_fell     = sum(success_step < 0)
)
cat("\n(a) Each rate against the next lower one, all households\n"); print(a)

# ---- (b) Success when holding exactly `required` -----------------------------------------------
# Single, 65, retires today, plans to 95, $60,000 after-tax spending, default rates in the first case.

retiree <- list_modify(
  cases[[1]]$inputs,
  currentAge = 65, retYear = cases[[1]]$currentYear, planToAge = 95, hasSetRetYear = TRUE,
  hasModifiedRetirement = TRUE, retMisc = 5000, socialSecurity = 0, ssClaimAge = 65
)
incomes <- list(
  "no income"             = list(),
  "$40k Social Security"  = list(socialSecurity = 40000 / claim_factor(65)),   # pays $40,000 from year 1
  "$40k flat pension"     = list(pension = 40000)
)

b <- expand_grid(household = names(incomes), rate = c(0, 6, 11)) |>
  pmap(\(household, rate) {
    y0 <- cases[[1]]$currentYear
    p  <- list_modify(retiree, !!!incomes[[household]])
    required <- plan_at(p, y0, rate)$number$required
    held     <- plan_at(list_modify(p, currentPortfolio = required), y0, rate)
    untaxed  <- plan_at(p, y0, 0)$number$required
    ignoring <- plan_at(list_modify(p, currentPortfolio = untaxed), y0, rate)   # tax ignored when saving
    tibble(household, rate, need = held$number$need, netNeed = held$number$netNeed,
           bridge = held$number$bridge, required, vs_untaxed = required / untaxed - 1,
           success = held$simulation$success, success_with_untaxed_number = ignoring$simulation$success)
  }) |> list_rbind()

cat("\n(b) Success holding exactly `required`: annualReturn", retiree$annualReturn, " fee", retiree$annualFee,
    " inflation", retiree$inflation, "\n")
print(as.data.frame(b), digits = 5)

# ---- (c) Cash check ----------------------------------------------------------------------------
# After-tax spending and health are built here straight from the inputs, not from `need`.

cash_check <- map(cases, \(case) {
  y0   <- case$currentYear
  p    <- seed_inputs(case$inputs, y0)
  tl   <- timeline(p, y0)
  inc  <- income_sources(p, tl)
  paid <- income_paid(p, tl, inc)
  w    <- withdrawals(p, tl, inc, paid, the_number(p, tl, inc, paid)$need)

  people <- tibble(age = p$currentAge, typed = p$preMedicareHealth)
  if (tl$couple) people <- add_row(people, age = p$partnerAge, typed = p$partnerPreMedicareHealth)
  since  <- tl$t - 1
  health <- pmap(people, \(age, typed) {
    gap <- if (age > 0) max(0, 65 - age - tl$n) else 0
    (tl$t <= gap) * 12 * (if (p$preMedicareSet) typed else 800)
  }) |> reduce(`+`)
  bills <- 12 * sum(unlist(p[GROUPS$key])) * tl$cpi^(tl$n + since) * (if (p$spendingDecline) 0.99 else 1)^since +
    health * tl$cpi^(tl$n + since)

  income <- paid$benefits * tl$cpi^since + paid$nominal
  tibble(id = case$id, rate = p$retTaxRate, t = tl$t, withdrawal = w, bills = bills,
         left = (income + w) * (1 - p$retTaxRate / 100) - bills)       # cash left after tax and bills
}) |> list_rbind()

c_check <- cash_check |>
  mutate(year_type = if_else(withdrawal > 0, "withdrawing: must leave 0", "income covers it: must be >= 0")) |>
  group_by(taxed = rate > 0, year_type) |>
  summarise(years = n(), smallest_left = min(left / pmax(1, bills)),
            largest_left = max(left / pmax(1, bills)), .groups = "drop")
cat("\n(c) Cash left after tax and bills, as a share of bills (dollars if there are none)\n")
print(as.data.frame(c_check))

worst <- cash_check |> filter(withdrawal > 0) |> summarise(x = max(abs(left / pmax(1, bills)))) |> pull(x)
least <- cash_check |> summarise(x = min(left / pmax(1, bills))) |> pull(x)

# ---- Edge: very high rates, which the spec does not rule out (100 itself divides by zero) ------

edge <- map(c(90, 99, 110), \(rate) {
  plan <- plan_at(list_modify(retiree, currentPortfolio = 1000), cases[[1]]$currentYear, rate)
  tibble(rate, need = plan$number$need, required = plan$number$required, success = plan$simulation$success)
}) |> list_rbind()
cat("\nEdge: extreme rates, $1,000 portfolio, no income\n"); print(as.data.frame(edge))

stopifnot(
  "(a) required fell as tax rose" = a$required_fell == 0,
  "(a) success rose with tax"     = a$success_rose == 0,
  "(c) withdrawal misses bills"   = worst < 1e-9,
  "(c) a year falls short"        = least > -1e-9
)
cat("\nChecks (a) and (c) passed.\n")
