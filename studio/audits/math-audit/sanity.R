# Independent checks on recompute.R, plus size of effect for ambiguities and review points.
source("recompute.R")
x <- read_json("cases.json"); names(x$plans) <- map_chr(x$plans, "id")
out <- read_json("recompute.json"); names(out$plans) <- map_chr(out$plans, "id")
S <- map(x$plans, \(c) seed_inputs(c$inputs, 2026))
say <- function(...) cat(..., "\n")

say("== mulberry32"); u <- mulberry32(0x9e3779b9, 2e5); u2 <- mulberry32(0x85ebca6b, 2e5)
say("mean", mean(u), mean(u2), "var*12", 12*var(u), 12*var(u2), "range", range(u), range(u2), "lag1", cor(u[-1], u[-2e5]), "between", cor(u,u2))
say("seed0:", format(mulberry32(0, 2), digits = 17), " first seedA:", format(u[1:3], digits=17), " last:", format(u[2e5], digits=17))
say("Z mean/sd", mean(Z_BEFORE), sd(Z_BEFORE), mean(Z_AFTER), sd(Z_AFTER))
say("== lognormal target 1.068/.16"); g <- growth_factors(Z_BEFORE, 100, .068, .16); say(mean(g), sd(g), "se", .16/sqrt(1e5), "median", median(g), "geo", 1.068/sqrt(1+.16^2/1.068^2))

say("== calculator vs closed form")
for (k in x$calculator) { m <- monthly_return(k$rate); N <- 12*k$years
  cf <- k$initial*(1+m)^N + k$monthly*((1+m)^N-1)/m; say(k$id, last(calculator(k)$balances) - cf) }
say("== level-contribution projections vs closed form, max rel err")
errs <- map_dbl(names(S), \(id) { p <- S[[id]]; tl <- timeline(p, 2026); C <- unlist(out$plans[[id]]$projection$contributions); if (tl$n==0) return(0)
  r <- return_before(p); m <- monthly_return(r); year_fv <- ((1+m)^12-1)/m
  cf <- p$currentPortfolio*(1+r)^tl$n + sum(C*year_fv*(1+r)^(tl$n-seq_len(tl$n))); abs(out$plans[[id]]$projection$projected/cf-1) })
say(max(errs, na.rm=TRUE))
say("== drawdown: PV of withdrawals leaves zero")
p <- S$couple; tl <- timeline(p,2026); inc <- income_sources(p,tl); w <- withdrawals(p,tl,inc,the_number(p,tl,inc)$need); rr <- return_after(p)
pv <- sum(w/(1+rr)^tl$t); say("end balance", reduce(w, \(b,x) b*(1+rr)-x, .init=pv), "of", pv)
say("== mean simulated retirement balance vs theory (guess/couple)")
for (id in c("guess","couple","saver")) { p <- S[[id]]; tl <- timeline(p,2026); C <- contributions(p,tl); tr <- run_trials(p,tl,C,rep(0,tl$length)); r <- return_before(p)
 b <- tr$balances[1+tl$n,]; say(id, mean(b), p$currentPortfolio*(1+r)^tl$n+sum(12*C*(1+r)^(tl$n-seq_len(tl$n))), "se", sd(b)/sqrt(1000)) }
say("== scalar trial-by-trial loop vs vectorised")
for (id in c("couple","early-retire","debts","random-050")) { p <- S[[id]]; tl <- timeline(p,2026); inc <- income_sources(p,tl); w <- withdrawals(p,tl,inc,the_number(p,tl,inc)$need); C <- contributions(p,tl)
 i <- j <- 0; ok <- 0; ret <- numeric(1000); r <- return_before(p); q <- return_after(p)
 G <- \(z,mu,s) {v <- log(1+s^2/(1+mu)^2); exp(log(1+mu)-v/2+sqrt(v)*z)}
 for (k in 1:1000) { b <- p$currentPortfolio; f <- FALSE
  for (y in seq_len(tl$n)) { i <- i+1; b <- b*G(Z_BEFORE[i],r,.16)+12*C[y] }; ret[k] <- b
  for (y in tl$t) { j <- j+1; b <- b*G(Z_AFTER[j],q,.10)-w[y]; if (b<0) {f <- TRUE; b <- 0} }; ok <- ok+!f }
 say(id, ok/1000, out$plans[[id]]$simulation$success, sort(ret)[501]-out$plans[[id]]$simulation$median) }
say("== debt closed form"); d <- \(b,a,m,e=0) list(debts=list(list(balance=b,apr=a,minPayment=m)),debtExtra=e)
for (z in list(d(10000,12,300),d(20000,6.5,250,100),d(8000,22.4,160))) { q <- z$debts[[1]]; i <- q$apr/1200; pay <- q$minPayment+z$debtExtra
 N <- -log(1-i*q$balance/pay)/log(1+i); k <- ceiling(N); lastp <- (q$balance*(1+i)^(k-1)-pay*((1+i)^(k-1)-1)/i)*(1+i)
 res <- pay_off_debts(z,FALSE); say(res$months,k,res$interest,(k-1)*pay+lastp-q$balance) }
bad <- keep(out$plans, \(q) !is.null(q$debt$avalanche$interest) && !is.null(q$debt$snowball$interest) && q$debt$avalanche$interest > q$debt$snowball$interest+1e-6)
say("avalanche costs more than snowball in:", names(bad))

say("== AMBIGUITY SIZE")
same <- keep(S, \(p) {y <- map_dbl(p$contribPhases,"year"); any(duplicated(y))}); say("same-year phases:", names(same))
live <- payment_order
diffs <- c(); for (id in names(S)) { p <- S[[id]]; dd <- open_debts(p); if (nrow(dd)<2) next
 for (s in c(TRUE,FALSE)) { a <- pay_off_debts(p,s); fixed <- live(dd$balance, dd$apr, s); payment_order <- \(b,ap,sn) fixed; b <- pay_off_debts(p,s); payment_order <- live
  if (!identical(a,b) && !isTRUE(all.equal(a,b))) diffs <- c(diffs, sprintf("%s/%s %s->%s mo, int %.2f->%.2f", id, if(s)"snow" else "aval", a$months,b$months,a$interest,b$interest)) } }
say("fixed vs live order differs:", length(diffs)); print(diffs)
hr <- 0; hl <- c(); for (id in names(S)) { q <- x$plans[[id]]$inputs; tv <- map_dbl(GROUPS$key, \(k) group_total(q,k)); ex <- floor(round(tv*GROUPS$ratio*100)/100+.5); if (any(ex != round_half_up(tv*GROUPS$ratio))) hl <- c(hl,id) }
say("decimal vs float half-rounding differs in seeds:", hl)
f <- keep(S, \(p) any(abs((unlist(p[GROUPS$key])*0.9)%%1-.5)<1e-9 & floor(round(unlist(p[GROUPS$key])*9)/10+.5)!=round_half_up(.9*unlist(p[GROUPS$key])))); say("0.9 float halves:", names(f))

say("== LEVERS"); L <- keep(out$plans, \(q) !is.null(q$levers)); say("shown", length(L), "of", length(out$plans))
nonmin <- c(); for (id in names(L)) { p <- S[[id]]; s <- map_dbl(1:8, \(e) success_with(p,2026,retYear=p$retYear+e)); m <- which(s>=.8)[1]; if (is.na(m)) m <- 8; if (m!=L[[id]]$levers$retireLaterYears) nonmin <- c(nonmin,id); if(any(diff(s)<0)) hr <- hr+1 }
say("bisection not smallest:", nonmin, "| success not monotone in years:", hr)
old <- keep(names(L), \(id) {p <- S[[id]]; !is.null(L[[id]]$levers$claimAt70Success) && (p$currentAge>p$ssClaimAge || p$currentAge>70 || (p$partnerAge>p$partnerSsClaimAge && p$hasPartner))})
for (id in old) say("  already claiming:", id, S[[id]]$currentAge, S[[id]]$ssClaimAge, S[[id]]$partnerAge, S[[id]]$partnerSsClaimAge, L[[id]]$simulation$success, "->", L[[id]]$levers$claimAt70Success)

say("== REVIEW SIZE")
say("projected/median, median over plans with n>=20:", median(unlist(map(names(S), \(id) if (out$plans[[id]]$number$yearsToRetirement>=20 && out$plans[[id]]$simulation$median>0) out$plans[[id]]$projection$projected/out$plans[[id]]$simulation$median))))
res <- map(names(S), \(id) { q <- out$plans[[id]]$simulation; if (q$extraMonthly<=0) return(NULL); p <- S[[id]]; tl <- timeline(p,2026); C <- contributions(p,tl); C2 <- C+q$extraMonthly*(seq_len(tl$n)<=contributing_years(p,tl)); b <- run_trials(p,tl,C2,rep(0,tl$length))$balances[1+tl$n,]; c(n=tl$n, left=(out$plans[[id]]$number$required-percentile(b,.5))/-q$medianGap) }) |> compact()
R <- do.call(rbind,res); say("share of medianGap still open after extraMonthly: median all", median(R[,2]), "n>=20", median(R[R[,1]>=20,2]), "count", nrow(R), "still short", sum(R[,2]>0))
st <- map_dbl(names(S), \(id) { p <- S[[id]]; tl <- timeline(p,2026); inc <- income_sources(p,tl); w <- withdrawals(p,tl,inc,the_number(p,tl,inc)$need); C <- contributions(p,tl)
 b <- run_trials(p,tl,C,w)$balances[1+tl$n,]; g <- growth_factors(Z_AFTER,tl$length,return_after(p),.10); fl <- rep(FALSE,1000); for (t in tl$t) { a <- b-w[t]; fl <- fl|a<0; b <- pmax(0,a)*g[t,] }; out$plans[[id]]$simulation$success-mean(!fl) })
mid <- map_dbl(out$plans, \(q) q$simulation$success); say("start-of-year withdrawals lower success by: mean", mean(st), "max", max(st), "mean where .2<s<.95", mean(st[mid>.2&mid<.95]))
say("rr > pre-ret return:", names(keep(S, \(p) return_after(p)>return_before(p))) |> length())
suc_at_req <- map_dbl(names(S), \(id) { p <- S[[id]]; q <- out$plans[[id]]$number; if (q$netNeed<=0) return(NA); p$currentPortfolio <- q$required; tl <- timeline(p,2026); inc <- income_sources(p,tl); w <- withdrawals(p,tl,inc,q$need)
 g <- growth_factors(Z_AFTER,tl$length,return_after(p),.10); b <- rep(q$required,1000); fl <- rep(FALSE,1000); for (t in tl$t) { b <- b*g[t,]-w[t]; fl <- fl|b<0; b <- pmax(0,b) }; mean(!fl) })
names(suc_at_req) <- names(S); say("success if you retire holding exactly `required`:"); print(quantile(suc_at_req, c(0,.05,.1,.25,.5,.75,.9,1), na.rm=TRUE)); print(sort(suc_at_req)[1:12])
one <- function(label, ...) { p <- list_modify(x$plans$guess$inputs, ...); q <- recompute_plan(list(id="t",currentYear=2026,inputs=p)); say(label, "| spend", q$number$spendPerYear, "need", round(q$number$need), "income", round(q$number$income), "w", q$number$withdrawalRate, "bridge", round(q$number$bridge), "required", round(q$number$required), "success", q$simulation$success, "D", q$number$retirementLength); invisible(q) }
one("monthlySpend 5000", monthlySpend=5000); one("  + internet 60", monthlySpend=5000, internet=60)
one("ss full, retire 2030 age 61", monthlySpend=5000, currentAge=63, socialSecurity=30000, hasSetRetYear=TRUE, retYear=2030)
one("ss cut, same", monthlySpend=5000, currentAge=63, socialSecurity=30000, hasSetRetYear=TRUE, retYear=2030, ssReduced=TRUE)
for (cola in c(FALSE,TRUE)) one(paste("pension 40k cola",cola), currentAge=65, monthlySpend=5000, socialSecurity=0, pension=40000, pensionCola=cola, currentPortfolio=500000)
one("horizon 5y", currentAge=90, planToAge=95, monthlySpend=5000, socialSecurity=0, currentPortfolio=300000)
one("SS exceeds need, retire 60 claim 67", currentAge=60, hasSetRetYear=TRUE, retYear=2026, monthlySpend=1000, socialSecurity=40000, preMedicareSet=TRUE)
for (a in c(3,5,7)) say("annualReturn",a,"after",max(4,.85*a))
w <- x$plans$guess$inputs; w <- list_modify(w,currentAge=72,ssClaimAge=67,monthlySpend=5000,socialSecurity=30000,currentPortfolio=500000,planToAge=95); q <- recompute_plan(list(id="t",currentYear=2026,inputs=w)); say("age 72 claimed 67: success",q$simulation$success,"claim70",q$levers$claimAt70Success)
o <- function(id) unlist(out$plans[[id]]$number); print(o("guess"))
