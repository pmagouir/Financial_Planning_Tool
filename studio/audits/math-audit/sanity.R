# Checks on the parts of recompute.R that did not change in round 2. See also sanity_round2.R.
source("recompute.R")
x <- read_json("cases.json"); names(x$plans) <- map_chr(x$plans, "id")
out <- read_json("recompute.json"); names(out$plans) <- map_chr(out$plans, "id")
S <- map(x$plans, \(c) seed_inputs(c$inputs, 2026))
yearly_draws <- \(p, tl, inc) withdrawals(p, tl, inc, income_paid(p, tl, inc), 12 * sum_of(p, GROUPS$key) * tl$mult)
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
p <- S$couple; tl <- timeline(p,2026); inc <- income_sources(p,tl); w <- yearly_draws(p,tl,inc); rr <- return_after(p)
pv <- sum(w/(1+rr)^tl$t); say("end balance", reduce(w, \(b,x) b*(1+rr)-x, .init=pv), "of", pv)
say("== mean simulated retirement balance vs theory (guess/couple)")
for (id in c("guess","couple","saver")) { p <- S[[id]]; tl <- timeline(p,2026); C <- contributions(p,tl); tr <- run_trials(p,tl,C,rep(0,tl$length)); r <- return_before(p)
 b <- tr$balances[1+tl$n,]; say(id, mean(b), p$currentPortfolio*(1+r)^tl$n+sum(12*C*(1+r)^(tl$n-seq_len(tl$n))), "se", sd(b)/sqrt(1000)) }
say("== scalar trial-by-trial loop vs vectorised")
for (id in c("couple","early-retire","debts","random-050")) { p <- S[[id]]; tl <- timeline(p,2026); inc <- income_sources(p,tl); w <- yearly_draws(p,tl,inc); C <- contributions(p,tl)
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

