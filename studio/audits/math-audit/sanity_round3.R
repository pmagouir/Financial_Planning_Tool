# Checks on section 5 as revised in round 3 ("Lower-income years"). Run: Rscript sanity_round3.R
source("recompute.R")
y0    <- 2026
cases <- read_json("cases.json")
plans <- map(cases$plans, \(case) seed_inputs(case$inputs, y0)) |> set_names(map_chr(cases$plans, "id"))
out   <- read_json("recompute.json")$plans |> set_names(names(plans))
say   <- function(...) cat(..., "\n")

# Everything section 5 produces for one household
parts <- function(p) {
  tl <- timeline(p, y0); inc <- income_sources(p, tl); paid <- income_paid(p, tl, inc)
  number <- the_number(p, tl, inc, paid)
  list(tl = tl, inc = inc, paid = paid, number = number, w = number$withdrawalRate / 100,
       year_need = year_needs(tl, inc, paid, number$need),
       draws = withdrawals(p, tl, inc, paid, number$need))
}
required <- \(p) parts(p)$number$required

# Success from the first retirement year when holding a given amount on that day
success_holding <- function(p, amount) {
  a <- parts(p)
  growth <- growth_factors(Z_AFTER, a$tl$length, return_after(p), SIGMA_AFTER)
  balance <- rep(amount, TRIALS); failed <- rep(FALSE, TRIALS)
  for (t in a$tl$t) {
    left <- balance * growth[t, ] - a$draws[t]
    failed <- failed | left < 0
    balance <- pmax(0, left)
  }
  mean(!failed)
}

say("== (a) removing an income source never lowers `required`")
sources <- list(SS = "socialSecurity", partnerSS = "partnerSocialSecurity", pension = "pension", other = "otherIncome")
removals <- imap(plans, \(p, id) imap(sources, \(field, source) {
  before <- required(p)
  tibble(id, source, present = p[[field]] > 0, before, change = required(list_modify(p, !!field := 0)) - before)
}) |> list_rbind()) |> list_rbind()
removals |> filter(present) |> group_by(source) |>
  summarise(tested = n(), violations = sum(change < -0.01), unchanged = sum(abs(change) <= 0.01),
            smallest = min(change), median = median(change)) |> print()
print(removals |> filter(change < -0.01) |> arrange(change), n = 20)

say("== (b) bridge")
bridges <- map_dbl(out, \(q) q$number$bridge)
say("lowest", min(bridges), "| negative", sum(bridges < 0), "| zero", sum(bridges == 0), "of", length(bridges))

say("== (c) level L against brute force (4,001-point grid plus every yearNeed, all >= netNeed)")
brute <- imap(plans, \(p, id) {
  a <- parts(p); net <- a$number$netNeed
  cost <- \(level) level / a$w + sum(pmax(0, a$year_need - level))
  level <- level_draw(a$year_need, net, a$w)
  tries <- c(seq(net, max(net, a$year_need), length.out = 4001), a$year_need[a$year_need >= net])
  tibble(id, w = a$w, D = a$tl$length, raised = level > net + 0.01,
         excess = cost(level) - min(map_dbl(tries, cost)), identity = cost(level) - a$number$required,
         over_total = a$number$required - sum(a$year_need), required = a$number$required)
}) |> list_rbind()
say("chosen minus best: max", max(brute$excess), "min", min(brute$excess), "| L above netNeed in", sum(brute$raised),
    "| max |cost(L) - required|", max(abs(brute$identity)), "| lowest w", min(brute$w))

say("== (d) success holding exactly `required`, retiring now at 65 on $60k")
base <- list_modify(cases$plans[[2]]$inputs, currentAge = 65, monthlySpend = 5000, socialSecurity = 0)
two  <- list(hasPartner = TRUE, partnerAge = 65, socialSecurity = 30000, partnerSocialSecurity = 20000)
house <- list(
  "no income"            = list(),
  "pension 40k COLA"     = list(pension = 40000, pensionCola = TRUE),
  "pension 40k flat"     = list(pension = 40000),
  "SS 40k at 67, cut on" = list(socialSecurity = 40000, ssReduced = TRUE),
  "couple SS 30k + 20k"  = two,
  "couple 30k + 20k, cut" = c(two, ssReduced = TRUE)
)
b <- seed_inputs(base, y0)
say("spend", parts(b)$number$spendPerYear, "D", parts(b)$tl$length, "return", b$annualReturn, "fee", b$annualFee, "inflation", b$inflation)
iwalk(house, \(change, label) {
  p <- seed_inputs(list_modify(base, !!!change), y0); a <- parts(p); q <- a$number
  say(sprintf("%-22s w %.2f  netNeed %6.0f  L %6.0f  bridge %7.0f  required %8.0f  success %.3f", label,
              q$withdrawalRate, q$netNeed, level_draw(a$year_need, q$netNeed, a$w), q$bridge, q$required, success_holding(p, q$required)))
})

say("== review: `required` above the plain sum of every year's draw (short horizons)")
print(brute |> filter(over_total > 1) |> arrange(desc(over_total)), n = 15)
show <- \(label, p) { a <- parts(p); q <- a$number
  say(sprintf("%-42s D %d w %.2f netNeed %.0f required %.0f, sum of draws %.0f, success %.3f", label, a$tl$length,
              q$withdrawalRate, q$netNeed, q$required, sum(a$year_need), success_holding(p, q$required))) }
show("age 85, no income", seed_inputs(list_modify(base, currentAge = 85), y0))

say("== review: built to break (a): survivor before retirement, benefits starting either side of 2034")
odd <- seed_inputs(list_modify(base, hasPartner = TRUE, currentAge = 60, partnerAge = 67, ssReduced = TRUE, preMedicareSet = TRUE,
  hasSetRetYear = TRUE, retYear = 2026, survivorYear = 2026, ssClaimAge = 70, partnerSsClaimAge = 67,
  socialSecurity = 20000, partnerSocialSecurity = 23000), y0)
show("both benefits", odd)
show("without yours (the larger)", list_modify(odd, socialSecurity = 0))
short_odd <- list_modify(odd, planToAge = 75)
show("  short horizon, both benefits", short_odd)
show("  short horizon, without yours", list_modify(short_odd, socialSecurity = 0))

say("== review: halving a source, instead of removing it, never lowers `required`")
halved <- map(plans, \(p) map_dbl(sources, \(field) required(list_modify(p, !!field := p[[field]] / 2)) - required(p)))
say("smallest change", min(unlist(halved)), "| violations", sum(unlist(halved) < -0.01))

say("== review: capping `required` at the plain sum of the draws (allowing L below netNeed)")
for (age in c(75, 80, 85)) { p <- seed_inputs(list_modify(base, currentAge = age), y0); total <- sum(parts(p)$year_need)
  say("age", age, "spec", round(required(p)), "sum of draws", total, "success at the sum", success_holding(p, total)) }
