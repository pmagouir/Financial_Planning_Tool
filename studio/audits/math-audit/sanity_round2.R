# Checks on the sections revised in round 2. Run: Rscript sanity_round2.R  (in the data folder)
source("recompute.R")
y0    <- 2026
cases <- read_json("cases.json")
plans <- map(cases$plans, \(case) seed_inputs(case$inputs, y0)) |> set_names(map_chr(cases$plans, "id"))
out   <- read_json("recompute.json")$plans |> set_names(names(plans))
say   <- function(...) cat(..., "\n")

parts <- function(p) {
  tl <- timeline(p, y0); inc <- income_sources(p, tl); paid <- income_paid(p, tl, inc)
  number <- the_number(p, tl, inc, paid)
  list(tl = tl, inc = inc, paid = paid, number = number, w = withdrawals(p, tl, inc, paid, number$need))
}
# Success from the first retirement year when holding a given amount on that day
success_holding <- function(p, amount) {
  a <- parts(p)
  growth <- growth_factors(Z_AFTER, a$tl$length, return_after(p), SIGMA_AFTER)
  balance <- rep(amount, TRIALS); failed <- rep(FALSE, TRIALS)
  for (t in a$tl$t) { left <- balance * growth[t, ] - a$w[t]; failed <- failed | left < 0; balance <- pmax(0, left) }
  mean(!failed)
}

say("== (a) extra monthly closes the median gap, re-run through the full model")
closing <- imap(plans, \(p, id) {
  x <- out[[id]]$simulation$extraMonthly
  if (x == 0) return(NULL)
  tl <- timeline(p, y0); k <- seq_len(tl$n) - 1
  path <- contributions(p, tl) + x * (1 + p$contribIncrease / 100)^k * (k < contributing_years(p, tl))
  med <- percentile(run_trials(p, tl, path, rep(0, tl$length))$balances[1 + tl$n, ], .5)
  tibble(id, x, miss = med - out[[id]]$number$required, required = out[[id]]$number$required,
         years = contributing_years(p, tl), n = tl$n, phases = length(p$contribPhases) > 0)
}) |> list_rbind()
print(closing |> group_by(phases) |> summarise(plans = n(), largest_miss = max(abs(miss)), rel = max(abs(miss) / required)))
direct <- closing |> filter(!phases) |> rowwise() |>
  mutate(m = { p <- plans[[id]]; run_plan(list_modify(p, monthlyContrib = p$monthlyContrib + x), y0)$simulation$medianGap }) |> ungroup()
say("no planned changes, raising monthlyContrib itself: largest miss", max(abs(direct$m)))
say("gap negative but x = 0:", names(keep(out, \(q) q$simulation$medianGap < 0 && q$simulation$extraMonthly == 0)))
print(closing |> arrange(desc(x)) |> select(id, x, years, n, required) |> head(6)); say("median x", median(closing$x))

say("== (b) success holding exactly `required`, retiring now at 65")
base <- list_modify(cases$plans[[2]]$inputs, currentAge = 65, monthlySpend = 5000, socialSecurity = 0)
house <- list(
  "no income"            = list(),
  "pension 40k flat"     = list(pension = 40000),
  "pension 20k flat"     = list(pension = 20000),
  "pension 40k COLA"     = list(pension = 40000, pensionCola = TRUE),
  "SS 30k at 67"         = list(socialSecurity = 30000),
  "SS 30k at 67, cut"    = list(socialSecurity = 30000, ssReduced = TRUE),
  "couple SS 30k + 20k"  = list(socialSecurity = 30000, hasPartner = TRUE, partnerAge = 65, partnerSocialSecurity = 20000),
  "couple, dies 2030"    = list(socialSecurity = 30000, hasPartner = TRUE, partnerAge = 65, partnerSocialSecurity = 20000, survivorYear = 2030),
  "couple SS, cut"       = list(socialSecurity = 30000, hasPartner = TRUE, partnerAge = 65, partnerSocialSecurity = 20000, ssReduced = TRUE)
)
iwalk(house, \(change, label) { p <- seed_inputs(list_modify(base, !!!change), y0); q <- parts(p)$number
  say(sprintf("%-22s netNeed %6.0f  /w %8.0f  bridge %7.0f  required %8.0f  success %.3f", label, q$netNeed, q$netNeed / q$withdrawalRate * 100, q$bridge, q$required, success_holding(p, q$required))) })
at_req <- map_dbl(plans, \(p) { r <- parts(p)$number$required; if (r > 0) success_holding(p, r) else NA })
kind <- map_chr(plans, \(p) { cp <- timeline(p, y0)$couple && p$socialSecurity > 0 && p$partnerSocialSecurity > 0
  if (p$pension > 0 && !p$pensionCola || p$otherIncome > 0) "flat income" else if (cp) "couple, two SS" else if (p$pension > 0) "COLA pension" else "none of these" })
print(tibble(kind, s = at_req) |> filter(!is.na(s)) |> group_by(kind) |> summarise(n = n(), min = min(s), q25 = quantile(s, .25), median = median(s), q75 = quantile(s, .75)))
say("lowest:"); print(sort(at_req)[1:8]); for (id in names(sort(at_req)[1:8])) { p <- plans[[id]]; say(id, "ret", p$annualReturn, "infl", p$inflation, "fee", p$annualFee, "custom w", p$withdrawalRate, "D", timeline(p, y0)$length) }

say("== (c) withdrawals agree with section 5 (bridge checks are in sanity_round3.R)")
say("identity W = paidReal form, no decline: max diff", max(map_dbl(plans, \(p) { if (p$spendingDecline) return(0); a <- parts(p); real <- a$number$need + a$inc$health - a$paid$benefits - a$paid$nominal / a$tl$cpi^(a$tl$t - 1); max(abs(a$w - pmax(0, real) * a$tl$cpi^(a$tl$t - 1))) })))

say("== single households: required and success when holding it")
try1 <- function(label, ...) { p <- seed_inputs(list_modify(base, ...), y0); q <- parts(p)$number; say(sprintf("%-46s required %9.0f bridge %8.0f D %d w %.2f success-at-required %.3f", label, q$required, q$bridge, q$retirementLength, q$withdrawalRate, success_holding(p, q$required))) }
for (ss in c(0, 30000)) try1(paste("retire 45, custom 5%, SS", ss), currentAge = 45, hasSetRetYear = TRUE, retYear = 2026, withdrawalRate = 5, socialSecurity = ss, preMedicareSet = TRUE)
for (ss in c(0, 30000)) try1(paste("retire 45, default rate, SS", ss), currentAge = 45, hasSetRetYear = TRUE, retYear = 2026, socialSecurity = ss, preMedicareSet = TRUE)
for (pn in c(0, 30000)) for (i in c(3, 6)) try1(paste("retire 50, flat pension", pn, "infl", i), currentAge = 50, hasSetRetYear = TRUE, retYear = 2026, pension = pn, inflation = i, preMedicareSet = TRUE)
for (s in c(FALSE, TRUE)) try1(paste("spendingDecline", s), spendingDecline = s)
try1("age 85, 10-year horizon", currentAge = 85)

say("== claim at 70"); L <- keep(out, \(q) !is.null(q$levers))
v <- map_dbl(L, \(q) q$levers$claimAt70Success %||% NA); b <- map_dbl(L, \(q) q$simulation$success)
say("shown", length(L), "null", sum(is.na(v)), "raises", sum(v > b, na.rm = TRUE), "lowers", sum(v < b, na.rm = TRUE), "largest drop", min(v - b, na.rm = TRUE), "largest rise", max(v - b, na.rm = TRUE)); print(sort((v - b)[!is.na(v)])[1:4])
one <- keep(names(L), \(id) { p <- plans[[id]]; timeline(p, y0)$couple && xor(p$socialSecurity > 0 && p$ssClaimAge < 70 && p$currentAge < p$ssClaimAge, p$partnerSocialSecurity > 0 && p$partnerSsClaimAge < 70 && p$partnerAge < p$partnerSsClaimAge) }); say("couples where only one can wait:", length(one))
say("depletion year in horizon:", all(map_lgl(names(out), \(id) { d <- out[[id]]$simulation$p10Depletion; is.null(d) || (d >= plans[[id]]$retYear && d <= plans[[id]]$retYear + out[[id]]$number$retirementLength - 1) })))

