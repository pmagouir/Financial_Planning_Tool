# Enough Plan: independent recompute, written only from SPEC.md.
# Run:   Rscript recompute.R <dir>
# Reads: <dir>/cases.json        Writes: <dir>/recompute.json
#
# One function per spec section, in spec order. `p` is always one household's inputs (a named list).
# Readings of unclear wording are in the ambiguity log at the bottom of this file.

library(dplyr, warn.conflicts = FALSE)
library(purrr)
library(tibble)
library(jsonlite, warn.conflicts = FALSE)

# ---- Section 0. Constants ----------------------------------------------------------------------

CURVE <- tibble(
  years = c(15, 20, 25, 30, 35, 40, 50),
  rate  = c(6.0, 5.0, 4.4, 4.0, 3.5, 3.3, 3.0)
)
FEE_DRAG         <- 0.45
MEDICARE_AGE     <- 65
MEDICARE_PART_B  <- 203      # $202.90 as used, in whole dollars, in section 1.5
PRE_MEDICARE_COST <- 800
SS_CUT_YEAR      <- 2034
SS_CUT_SHARE     <- 0.83
FULL_RET_AGE     <- 67
SURVIVOR_AGE     <- 85
DEFAULT_RET_AGE  <- 65
TRIALS           <- 1000
SIGMA_BEFORE     <- 0.16
SIGMA_AFTER      <- 0.10
SUCCESS_TARGET   <- 0.80
MAX_DEBT_MONTHS  <- 600

# Section 1.2: each retirement line, the lines of today that feed it, and the ratio.
GROUPS <- tribble(
  ~key,           ~lines,                                                         ~ratio,
  "retHousing",   c("rent", "propTax", "utilities", "internet", "phone"),         1.0,
  "retTransport", c("carPayment", "carIns", "gas", "carMaint", "metro"),          0.7,
  "retGroceries", c("groceries", "household"),                                    1.0,
  "retHealth",    c("healthIns"),                                                 1.3,
  "retChild",     c("childcare"),                                                 0.1,
  "retIns",       c("otherIns"),                                                  1.1,
  "retDebt",      c("debtMin"),                                                   0.2,
  "retEnt",       c("ent", "travel", "hobbies"),                                  0.86,
  "retDining",    c("dining"),                                                    0.7,
  "retPersonal",  c("personal", "clothes", "gifts", "dev"),                       1.0,
  "retMisc",      c("tech", "homeImp", "subscriptions", "misc", "banking"),       0.8
)

# ---- Small helpers -----------------------------------------------------------------------------

round_half_up <- function(x) floor(x + 0.5)                     # R's round() is half-to-even
sum_of        <- function(p, keys) sum(unlist(p[keys]))         # add up named inputs
group_total   <- function(p, group_key) sum_of(p, GROUPS$lines[[match(group_key, GROUPS$key)]])
percentile    <- function(x, q) sort(x)[floor(length(x) * q) + 1]   # spec position is zero-based

# ---- Section 1. Suggested values ---------------------------------------------------------------

# 1.1 Retirement year
seed_ret_year <- function(p, y0) {
  if (p$currentAge > 0 && !p$hasSetRetYear) y0 + max(0, DEFAULT_RET_AGE - p$currentAge) else p$retYear
}

is_itemized <- function(p) any(unlist(p[unlist(GROUPS$lines)]) > 0)

# 1.3 Contributions
listed_contributions <- function(p) {
  sum_of(p, c("k401Payroll", "k401", "employerMatch", "ira", "hsa", "taxable"))
}

bank_quick <- function(p) {
  if (listed_contributions(p) > 0 || p$hasModifiedContrib) p$quickDeposit else p$monthlyContrib
}

saved_from_pay <- function(p) {
  sum_of(p, c("k401", "ira", "hsa", "taxable", "lifeIns", "emergency", "edu529", "shortTermGoals")) +
    bank_quick(p)
}

# 1.4 Spending when nothing is itemized
lump_spending <- function(p) {
  if (p$currentAge == 0 || is_itemized(p)) return(0)
  if (p$monthlySpend > 0) p$monthlySpend else max(0, p$takeHomePay - saved_from_pay(p))
}

# 1.5, first bullet: are the listed debts gone by retirement?
debts_gone_by <- function(p, ret_year, y0) {
  owed <- open_debts(p)
  if (nrow(owed) == 0 || sum(owed$min_payment) < p$debtMin) return(FALSE)
  months <- pay_off_debts(p, snowball = p$debtSnowball)$months
  !is.na(months) && y0 + ceiling(months / 12) <= ret_year
}

# 1.5 Retirement lines, returned as a named list
seed_retirement_lines <- function(p, y0) {
  if (p$hasModifiedRetirement) return(p[GROUPS$key])

  lump <- lump_spending(p)
  if (lump > 0) {
    lines <- set_names(rep(0, nrow(GROUPS)), GROUPS$key)
    lines["retHealth"] <- min(lump, MEDICARE_PART_B)
    lines["retMisc"]   <- lump - lines["retHealth"]
  } else {
    today <- map_dbl(GROUPS$key, \(key) group_total(p, key))
    lines <- if_else(GROUPS$ratio == 1, today, round_half_up(today * GROUPS$ratio)) |>
      set_names(GROUPS$key)
    if (is_itemized(p)) lines["retHealth"] <- max(lines["retHealth"], MEDICARE_PART_B)
  }
  if (debts_gone_by(p, p$retYear, y0)) lines["retDebt"] <- 0
  as.list(lines)
}

# 1.6 Monthly contribution
seed_monthly_contrib <- function(p) {
  listed <- listed_contributions(p)
  if (listed > 0 && !p$hasModifiedContrib) listed + p$quickDeposit else p$monthlyContrib
}

# All of section 1: the inputs with every suggestion filled in
seed_inputs <- function(p, y0) {
  p$retYear <- seed_ret_year(p, y0)
  p <- list_modify(p, !!!seed_retirement_lines(p, y0))   # needs retYear and the entered monthlyContrib
  p$monthlyContrib <- seed_monthly_contrib(p)
  p
}

# ---- Section 2. Timeline -----------------------------------------------------------------------

timeline <- function(p, y0) {
  n      <- max(0, p$retYear - y0)
  cpi    <- 1 + p$inflation / 100
  couple <- p$hasPartner && p$currentAge > 0 && p$partnerAge > 0
  young  <- if (couple) min(p$currentAge, p$partnerAge) else p$currentAge
  length <- if (p$currentAge > 0) max(1, p$planToAge - (young + n)) else p$retDuration
  list(
    y0 = y0, n = n, cpi = cpi, mult = cpi^n, couple = couple, length = length,
    t = seq_len(length), year = p$retYear + seq_len(length) - 1
  )
}

# ---- Section 3. Withdrawal rate (as a fraction) ------------------------------------------------

withdrawal_rate <- function(p, length) {
  if (p$withdrawalRate > 0) return(p$withdrawalRate / 100)
  curve <- approx(CURVE$years, CURVE$rate, xout = length, rule = 2)$y   # rule 2 = flat outside
  (curve - FEE_DRAG * p$annualFee) / 100
}

# ---- Section 4. Income in retirement -----------------------------------------------------------

claim_factor <- function(claim_age) {
  m <- 12 * (claim_age - FULL_RET_AGE)
  early <- max(0, -m)
  if (m >= 0) 1 + m * 0.08 / 12
  else 1 - min(36, early) * 5 / 900 - max(0, early - 36) * 5 / 1200
}

# One person's Social Security: first calendar year, and benefit in retirement-year dollars
benefit <- function(annual, age, claim_age, p, tl) {
  if (age > 0) {
    list(start = tl$y0 + claim_age - age, amount = annual * tl$mult * claim_factor(claim_age))
  } else {
    list(start = p$retYear, amount = annual * tl$mult)
  }
}

ss_share <- function(p, year) if_else(p$ssReduced & year >= SS_CUT_YEAR, SS_CUT_SHARE, 1)

survivor_year <- function(p, tl) {
  if (!tl$couple) Inf
  else if (p$survivorYear > 0) p$survivorYear
  else tl$y0 + max(0, SURVIVOR_AGE - max(p$currentAge, p$partnerAge))
}

pension_start <- function(p, tl) {
  if (p$pensionStartAge > 0 && p$currentAge > 0) {
    max(p$retYear, tl$y0 + p$pensionStartAge - p$currentAge)
  } else {
    p$retYear
  }
}

# Dollars of income needed to have $1 left after income tax at the average rate (sections 4 and 5)
tax_gross_up <- function(p) 1 / (1 - p$retTaxRate / 100)

# Yearly health cost before Medicare for one person, by retirement year t, including the income tax
# on the money that pays it (retirement-year dollars)
early_health <- function(age, typed, p, tl) {
  gap     <- if (age > 0) max(0, MEDICARE_AGE - (age + tl$n)) else 0
  monthly <- if (p$preMedicareSet) typed else if (gap > 0) PRE_MEDICARE_COST else 0
  (tl$t <= gap) * monthly * 12 * tl$mult * tax_gross_up(p)
}

income_sources <- function(p, tl) {
  you     <- benefit(p$socialSecurity, p$currentAge, p$ssClaimAge, p, tl)
  partner <- if (tl$couple) {
    benefit(p$partnerSocialSecurity, p$partnerAge, p$partnerSsClaimAge, p, tl)
  } else {
    list(start = p$retYear, amount = 0)
  }
  health <- early_health(p$currentAge, p$preMedicareHealth, p, tl)
  if (tl$couple) health <- health + early_health(p$partnerAge, p$partnerPreMedicareHealth, p, tl)

  list(
    you = you, partner = partner, health = health,
    survivor_year = survivor_year(p, tl),
    pension_start = pension_start(p, tl),
    other = p$otherIncome * tl$mult
  )
}

# Income actually paid in each retirement year, in the two forms sections 5 and 7 need:
#   benefits = Social Security after any trust-fund cut, in retirement-year dollars
#   nominal  = pension plus other income, in dollars of the year they are paid
income_paid <- function(p, tl, inc) {
  you     <- (tl$year >= inc$you$start) * inc$you$amount
  partner <- (tl$year >= inc$partner$start) * inc$partner$amount
  benefits <- if_else(tl$year >= inc$survivor_year, pmax(you, partner), you + partner)

  pension_growth <- if (p$pensionCola) tl$cpi^(tl$year - inc$pension_start) else 1
  pension        <- (tl$year >= inc$pension_start) * p$pension * pension_growth

  list(benefits = benefits * ss_share(p, tl$year), nominal = pension + inc$other)
}

# ---- Section 5. The number ---------------------------------------------------------------------

# Steady income: every source treated as started, in retirement-year dollars. If one partner has
# already died by retirement, only the larger benefit counts (a tie keeps yours).
steady_income <- function(p, tl, inc) {
  b1 <- inc$you$amount
  b2 <- inc$partner$amount
  survivor_only <- inc$survivor_year <= p$retYear
  s1 <- if (survivor_only && b2 > b1)  0 else b1 * ss_share(p, max(p$retYear, inc$you$start))
  s2 <- if (survivor_only && b1 >= b2) 0 else b2 * ss_share(p, max(p$retYear, inc$partner$start))
  pension <- p$pension / tl$cpi^(inc$pension_start - p$retYear)
  s1 + s2 + pension + inc$other
}

# yearNeed(t): what the portfolio must supply each year, in retirement-year dollars
year_needs <- function(tl, inc, paid, need) {
  paid_real <- paid$benefits + paid$nominal / tl$cpi^(tl$t - 1)
  pmax(0, need + inc$health - paid_real)
}

# The level draw L with the lowest total cost, never below net_need. $1 more of L costs 1/w for life
# and saves $1 in each year still above it, so L stops where about 1/w years remain above it.
level_draw <- function(year_need, net_need, w) {
  position <- floor(1 / w)                                             # zero-based, as in the spec
  ranked   <- sort(year_need, decreasing = TRUE)
  max(net_need, if (position < length(ranked)) ranked[position + 1] else 0)
}

# Lower-income years: the cost beyond net_need / w, undiscounted
lower_income_years <- function(year_need, net_need, w) {
  level  <- level_draw(year_need, net_need, w)
  bridge <- (level - net_need) / w + sum(pmax(0, year_need - level))
  if (bridge < 0.005) 0 else bridge
}

the_number <- function(p, tl, inc, paid) {
  spend    <- 12 * sum_of(p, GROUPS$key)                               # after tax, today's dollars
  need     <- spend * tl$mult * tax_gross_up(p)                        # before tax, retirement-year dollars
  w        <- withdrawal_rate(p, tl$length)
  income   <- steady_income(p, tl, inc)
  net_need <- max(0, need - income)
  bridge   <- lower_income_years(year_needs(tl, inc, paid, need), net_need, w)

  list(
    yearsToRetirement = tl$n, inflationMultiple = tl$mult, retirementLength = tl$length,
    withdrawalRate = w * 100, spendPerYear = spend, need = need, income = income,
    netNeed = net_need, bridge = bridge, required = net_need / w + bridge
  )
}

# ---- Section 6. Contributions each year --------------------------------------------------------

contributing_years <- function(p, tl) {
  stop <- if (p$contribStopYear > 0) p$contribStopYear else p$retYear
  max(0, min(tl$n, stop - tl$y0))
}

# C[k]: monthly deposit in each year before retirement
contributions <- function(p, tl) {
  paying  <- contributing_years(p, tl)
  k       <- seq_len(tl$n) - 1
  changes <- tibble(
    year    = map_dbl(p$contribPhases, "year"),
    monthly = map_dbl(p$contribPhases, "monthly")
  ) |>
    arrange(year)                                 # same year twice: the later in the list wins

  # Row of the latest change already in force each year; 0 when none has started
  in_force <- findInterval(tl$y0 + k, changes$year)
  changed  <- c(NA, changes$monthly)[in_force + 1] * tl$cpi^k
  steady   <- p$monthlyContrib * (1 + p$contribIncrease / 100)^k

  case_when(
    k >= paying  ~ 0,
    in_force > 0 ~ changed,
    TRUE         ~ steady
  )
}

# ---- Section 7. Projection without randomness --------------------------------------------------

return_before  <- function(p) (p$annualReturn - p$annualFee) / 100
return_after   <- function(p) (max(4, 0.85 * p$annualReturn) - p$annualFee) / 100
monthly_return <- function(annual) (1 + annual)^(1 / 12) - 1

# Balance today and at each year-end; `deposits` has one monthly amount per year
grow_monthly <- function(start, deposits, annual) {
  m <- monthly_return(annual)
  one_year <- function(balance, deposit) {
    reduce(1:12, \(b, month) b * (1 + m) + deposit, .init = balance)
  }
  accumulate(deposits, one_year, .init = start)
}

# W[t]: what the portfolio must pay in each retirement year, nominal
withdrawals <- function(p, tl, inc, paid, need) {
  decline     <- if (p$spendingDecline) 0.01 else 0
  since       <- tl$t - 1
  income_paid <- paid$benefits * tl$cpi^since + paid$nominal
  pmax(0, need * (tl$cpi * (1 - decline))^since + inc$health * tl$cpi^since - income_paid)
}

projection <- function(p, tl, contrib, w_by_year, required) {
  r  <- return_before(p)
  rr <- return_after(p)
  before    <- grow_monthly(p$currentPortfolio, contrib, r)
  projected <- last(before)
  after     <- accumulate(w_by_year, \(b, w) max(0, b * (1 + rr) - w), .init = projected)

  list(
    projected = projected,
    gap = projected - required,
    starter100 = last(grow_monthly(0, rep(100, tl$n), r)),
    typicalCompoundReturn = (1 + r) / sqrt(1 + SIGMA_BEFORE^2 / (1 + r)^2) - 1,
    contributions = I(contrib),                      # I() keeps short arrays as arrays in the JSON
    referenceSeries = I(c(before, after[-1]))
  )
}

# ---- Section 8. Random numbers -----------------------------------------------------------------
# 32-bit integers are held as doubles in [0, 2^32). Each is split into 16-bit halves so that no
# intermediate product loses precision.

hi16 <- function(x) x %/% 65536
lo16 <- function(x) x %% 65536
xor32 <- function(x, y) bitwXor(hi16(x), hi16(y)) * 65536 + bitwXor(lo16(x), lo16(y))
or32  <- function(x, y) bitwOr(hi16(x), hi16(y)) * 65536 + bitwOr(lo16(x), lo16(y))
shr32 <- function(x, bits) x %/% 2^bits
add32 <- function(x, y) (x + y) %% 2^32
imul32 <- function(x, y) {
  cross <- (hi16(x) * lo16(y) + lo16(x) * hi16(y)) %% 65536      # hi * hi only affects bits >= 32
  add32(cross * 65536, lo16(x) * lo16(y))
}

# The state only ever has a constant added, so draw i can be computed directly from i.
mulberry32 <- function(seed, draws) {
  a <- (seed + seq_len(draws) * 0x6d2b79f5) %% 2^32
  x <- imul32(xor32(a, shr32(a, 15)), or32(a, 1))
  x <- xor32(add32(x, imul32(xor32(x, shr32(x, 7)), or32(x, 61))), x)
  xor32(x, shr32(x, 14)) / 2^32
}

standard_normals <- function(seed, count) {
  u  <- mulberry32(seed, 2 * count)
  u1 <- u[c(TRUE, FALSE)]
  u2 <- u[c(FALSE, TRUE)]
  sqrt(-2 * log(pmax(u1, 1e-12))) * cos(2 * pi * u2)
}

# Same streams for every household; 100 years covers every case (checked in growth_factors).
MAX_YEARS <- 100
Z_BEFORE  <- standard_normals(0x9e3779b9, TRIALS * MAX_YEARS)
Z_AFTER   <- standard_normals(0x85ebca6b, TRIALS * MAX_YEARS)

# Growth factors, one row per year and one column per trial. Filling by column gives trial 1 its
# years in order, then trial 2, and so on, as the spec's generator order requires.
growth_factors <- function(z, years, mu, sigma) {
  stopifnot(years <= MAX_YEARS)
  s2 <- log(1 + sigma^2 / (1 + mu)^2)
  z_by_trial <- matrix(z[seq_len(years * TRIALS)], nrow = years, ncol = TRIALS)
  exp(log(1 + mu) - s2 / 2 + sqrt(s2) * z_by_trial)
}

# ---- Section 8. Simulation ---------------------------------------------------------------------

# Every trial moves forward one year at a time, together
run_trials <- function(p, tl, contrib, w_by_year) {
  growth_before <- growth_factors(Z_BEFORE, tl$n, return_before(p), SIGMA_BEFORE)
  growth_after  <- growth_factors(Z_AFTER, tl$length, return_after(p), SIGMA_AFTER)

  balances <- matrix(NA_real_, nrow = 1 + tl$n + tl$length, ncol = TRIALS)
  failed_by_year <- numeric(tl$length)
  balance <- rep(p$currentPortfolio, TRIALS)
  failed  <- rep(FALSE, TRIALS)
  balances[1, ] <- balance

  for (k in seq_len(tl$n)) {
    balance <- balance * growth_before[k, ] + 12 * contrib[k]
    balances[1 + k, ] <- balance
  }
  for (t in tl$t) {
    unfloored <- balance * growth_after[t, ] - w_by_year[t]
    failed    <- failed | unfloored < 0
    balance   <- pmax(0, unfloored)
    balances[1 + tl$n + t, ] <- balance
    failed_by_year[t] <- sum(failed)
  }

  first_years <- seq_len(min(5, tl$length))
  list(
    growth_before = growth_before, balances = balances, failed = failed, failed_by_year = failed_by_year,
    early_loss = apply(growth_after[first_years, , drop = FALSE], 2, prod) < 1
  )
}

share_true <- function(x) if (length(x) == 0) NA_real_ else mean(x)

# Gap to close: the first-year extra monthly amount x that lifts the median to `required`.
# x is stepped up by contribIncrease each year and paid in every contributing year of the same paths.
extra_monthly <- function(p, tl, growth_before, at_retirement, required) {
  paying <- contributing_years(p, tl)
  if (percentile(at_retirement, 0.50) >= required || paying == 0) return(0)

  # What $1 a month (stepped up yearly) grows to by retirement in each trial, starting from $0
  k      <- seq_len(tl$n) - 1
  dollar <- 12 * (1 + p$contribIncrease / 100)^k * (k < paying)
  value_of_dollar <- reduce(
    seq_len(tl$n),
    \(balance, year) balance * growth_before[year, ] + dollar[year],
    .init = rep(0, TRIALS)
  )

  # The 500th smallest need leaves 500 trials at or above `required`, which is what the median
  # (zero-based position 500 of 1,000) measures.
  needs <- (required - at_retirement) / value_of_dollar
  sort(needs)[TRIALS / 2]
}

simulation <- function(p, tl, contrib, w_by_year, required) {
  trials        <- run_trials(p, tl, contrib, w_by_year)
  at_retirement <- trials$balances[1 + tl$n, ]
  median_gap    <- percentile(at_retirement, 0.50) - required
  over_10_pct   <- which(trials$failed_by_year > 0.10 * TRIALS)
  cone          <- \(q) I(apply(trials$balances, 1, percentile, q = q))

  list(
    success = mean(!trials$failed),
    median = percentile(at_retirement, 0.50),
    p75 = percentile(at_retirement, 0.75),
    p10Depletion = if (length(over_10_pct) > 0) p$retYear + over_10_pct[1] - 1 else NA_real_,
    earlyLossShare = mean(trials$early_loss),
    earlyLossSuccess = share_true(!trials$failed[trials$early_loss]),
    earlyGainSuccess = share_true(!trials$failed[!trials$early_loss]),
    medianGap = median_gap,
    extraMonthly = extra_monthly(p, tl, trials$growth_before, at_retirement, required),
    cone10 = cone(0.10), cone50 = cone(0.50), cone90 = cone(0.90)
  )
}

# Sections 2 to 8 for one set of already-seeded inputs
run_plan <- function(p, y0) {
  tl      <- timeline(p, y0)
  inc     <- income_sources(p, tl)
  paid    <- income_paid(p, tl, inc)
  number  <- the_number(p, tl, inc, paid)
  contrib <- contributions(p, tl)
  w       <- withdrawals(p, tl, inc, paid, number$need)
  list(
    number     = number,
    projection = projection(p, tl, contrib, w, number$required),
    simulation = simulation(p, tl, contrib, w, number$required)
  )
}

# ---- Section 9. Debt payoff --------------------------------------------------------------------

open_debts <- function(p) {
  tibble(
    balance     = map_dbl(p$debts, "balance"),
    apr         = map_dbl(p$debts, "apr"),
    min_payment = map_dbl(p$debts, "minPayment")
  ) |>
    filter(balance > 0)
}

# Row numbers in the order extra money is applied
payment_order <- function(balance, apr, snowball) {
  if (snowball) order(balance, -apr) else order(-apr, balance)       # order() keeps list order on ties
}

pay_off_debts <- function(p, snowball) {
  debts    <- open_debts(p)
  balance  <- debts$balance
  budget   <- sum(debts$min_payment) + p$debtExtra
  months   <- 0
  interest <- 0
  priority <- payment_order(balance, debts$apr, snowball)     # set once, from today's balances

  while (any(balance > 0)) {
    if (months == MAX_DEBT_MONTHS) return(list(months = NA_real_, interest = NA_real_))
    months   <- months + 1
    accrued  <- balance * debts$apr / 100 / 12
    interest <- interest + sum(accrued)
    balance  <- balance + accrued

    minimums <- pmin(debts$min_payment, balance)
    balance  <- balance - minimums
    left     <- budget - sum(minimums)
    for (i in priority) {
      extra      <- min(left, balance[i])
      balance[i] <- balance[i] - extra
      left       <- left - extra
    }
    balance[balance <= 1e-6] <- 0
  }
  list(months = months, interest = interest)
}

# ---- Section 10. Today's budget (uses the seeded inputs) ---------------------------------------

savings_rate <- function(p, contributions_total) {
  use_gross <- p$grossPay > 0 && p$grossPay >= p$takeHomePay + p$k401Payroll
  if (!use_gross && p$takeHomePay == 0) return(NA_real_)
  base <- if (use_gross) p$grossPay else p$takeHomePay + p$k401Payroll + p$employerMatch
  100 * contributions_total / base
}

months_to <- function(target, p) {
  if (is.na(target)) NA_real_
  else if (p$cashSavings >= target) 0
  else if (p$emergency > 0) ceiling((target - p$cashSavings) / p$emergency)
  else NA_real_
}

life_insurance <- function(p) {
  max(0, sum(open_debts(p)$balance) + p$lifeIncomeYears * 12 * p$takeHomePay +
        p$lifeMortgage + p$lifeEducation - p$currentPortfolio - p$cashSavings)
}

budget <- function(p) {
  five_groups <- c("retHousing", "retTransport", "retGroceries", "retHealth", "retChild")
  fun_groups  <- c("retEnt", "retDining", "retPersonal")

  fixed <- sum(map_dbl(five_groups, \(g) group_total(p, g))) + sum_of(p, c("otherIns", "debtMin", "banking"))
  provisional     <- bank_quick(p)
  from_deposits   <- sum_of(p, c("k401", "ira", "hsa", "taxable")) + provisional
  invest_from_pay <- from_deposits + p$lifeIns
  savings         <- sum_of(p, c("emergency", "edu529", "shortTermGoals"))
  guilt_free <- sum(map_dbl(fun_groups, \(g) group_total(p, g))) +
    sum_of(p, c("tech", "homeImp", "subscriptions", "misc"))
  allocated <- fixed + p$debtExtra + invest_from_pay + savings + guilt_free
  contributions_total <- listed_contributions(p) + provisional

  starter <- max(2000, 0.5 * fixed)
  full    <- if (fixed > 0) (if (p$incomeVaries) 6 else 3) * fixed else NA_real_

  list(
    fixed = fixed, fromDeposits = from_deposits, investFromPay = invest_from_pay,
    savings = savings, guiltFree = guilt_free, allocated = allocated,
    unallocated = p$takeHomePay - allocated,
    contributionsTotal = contributions_total,
    savingsRate = savings_rate(p, contributions_total),
    lifestyle = if (p$monthlySpend > 0) p$monthlySpend
                else max(0, p$takeHomePay - saved_from_pay(p) - p$debtExtra),
    starter = starter, full = full,
    monthsToStarter = months_to(starter, p), monthsToFull = months_to(full, p),
    lifeInsurance = life_insurance(p)
  )
}

# ---- Section 11. Next moves --------------------------------------------------------------------

success_with <- function(p, y0, ...) run_plan(list_modify(p, ...), y0)$simulation$success

retire_later <- function(p, y0) {
  success_after <- \(extra) success_with(p, y0, retYear = p$retYear + extra)
  lo <- 1
  hi <- 8
  while (lo < hi) {
    mid <- floor((lo + hi) / 2)
    if (success_after(mid) >= SUCCESS_TARGET) hi <- mid else lo <- mid + 1
  }
  list(years = lo, success = success_after(lo))
}

# Waiting is possible only with a benefit, a claim age below 70, and that claim age still ahead
claim_at_70 <- function(p, y0) {
  can_wait <- \(annual, age, claim_age) annual > 0 && claim_age < 70 && age < claim_age
  you      <- p$currentAge > 0 && can_wait(p$socialSecurity, p$currentAge, p$ssClaimAge)
  partner  <- timeline(p, y0)$couple &&
    can_wait(p$partnerSocialSecurity, p$partnerAge, p$partnerSsClaimAge)
  if (!you && !partner) return(NA_real_)

  success_with(
    p, y0,
    ssClaimAge        = if (you) 70 else p$ssClaimAge,
    partnerSsClaimAge = if (partner) 70 else p$partnerSsClaimAge
  )
}

spend_less <- function(p, y0) {
  trimmed <- map(p[GROUPS$key], \(line) round_half_up(0.9 * line))
  success_with(p, y0, !!!trimmed)
}

levers <- function(p, y0, base) {
  has_money <- p$currentPortfolio > 0 || p$monthlyContrib > 0 || any(base$projection$contributions > 0)
  shown     <- base$number$spendPerYear > 0 && has_money && base$simulation$success < SUCCESS_TARGET
  if (!shown) return(NULL)

  later <- retire_later(p, y0)
  list(
    retireLaterYears = later$years, retireLaterSuccess = later$success,
    claimAt70Success = claim_at_70(p, y0),
    spendLessSuccess = spend_less(p, y0)
  )
}

# ---- Section 12. Standalone calculator ---------------------------------------------------------

calculator <- function(case) {
  list(id = case$id, balances = I(grow_monthly(case$initial, rep(case$monthly, case$years), case$rate)))
}

# ---- Assemble and run --------------------------------------------------------------------------

recompute_plan <- function(case) {
  y0   <- case$currentYear
  p    <- seed_inputs(case$inputs, y0)
  base <- run_plan(p, y0)
  c(
    list(id = case$id, seeded = p[c("retYear", "monthlyContrib", GROUPS$key)]),
    base,
    list(
      budget = budget(p),
      debt   = list(avalanche = pay_off_debts(p, snowball = FALSE),
                    snowball  = pay_off_debts(p, snowball = TRUE)),
      levers = levers(p, y0, base)
    )
  )
}

main <- function(dir) {
  cases  <- read_json(file.path(dir, "cases.json"), simplifyVector = FALSE)
  result <- list(
    plans      = map(cases$plans, recompute_plan),
    calculator = map(cases$calculator, calculator)
  )
  write_json(result, file.path(dir, "recompute.json"),
             auto_unbox = TRUE, digits = NA, null = "null", na = "null")
}

if (sys.nframe() == 0) main(commandArgs(trailingOnly = TRUE)[1])

# ---- Ambiguity log (readings that can change a number) -----------------------------------------
# [1] Section 1.5: round-half-up acts on the ordinary floating-point product. 175 x 0.7 is held as
#     122.4999... and rounds to 122, although exact decimals would give 122.5 and 123.
# [2] Section 5: paidReal(t) uses the withdrawal rule for a survivor (larger of the benefits already
#     being paid), while steady income compares the two full benefits, started or not.
# [3] Section 5: "a result under half a cent is 0" applies to the whole bridge, not to each year.
#     Every term is now 0 or more, so this only clears floating-point residue.
# [4] Section 5: spending in the bridge stays level in real terms even when spendingDecline is on.
# [5] Section 5: when 1/w is a whole number, positions 1/w - 1 and 1/w (and any level between) cost
#     the same, so floating-point error in floor(1/w) cannot change the result. No tolerance is used.
# [6] Section 5: with a horizon of 1/w years or fewer the position is past the end, so L = netNeed
#     even if a lower level would be cheaper; the spec's `L >= netNeed` is applied literally.
# [7] Section 8: extraMonthly is the first-year amount. It is counted from today (k = 0), and steps
#     up by contribIncrease even in years when a planned change sets the contribution itself.
# [8] Section 11: "a current age below that claim age" is strict, so age 67 with claim age 67 has
#     already claimed.
# [9] Sections 4 and 5: the tax rate applies to every dollar of need, so all income inputs (Social
#     Security, pension, other) are read as before-tax amounts and taxed at the same rate.
# [10] Section 5: the spec sets no limits on retTaxRate. It is used as entered; 100 or more has no
#     meaning (division by zero or a negative need) and is not guarded here.
# [11] Section 5: the reported spendPerYear stays after tax; the reported need is before tax.
