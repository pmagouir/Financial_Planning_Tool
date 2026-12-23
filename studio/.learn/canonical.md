# Canonical — Financial Planning Tool Studio
# Single source of truth for every formula, reference value, and design token in the app.
# If a formula or number is not here, it does not ship. If this file conflicts with the code, the code is wrong — fix the code.
# Every finance value below was independently recomputed in WolframAlpha before being locked. Every contrast ratio was computed by the WCAG 2.2 luminance formula.
# Engine under governance: src/stores/financialPlan.ts

---

## 0. The single-engine rule (read first)

The app currently computes a portfolio projection **three different ways** and they disagree for identical inputs (see `.learn/errors.md` row 2):

1. `financialPlan.ts:154` `projectedPortfolio` — annual contribution model (12× the monthly amount added once per year, compounded annually).
2. `financialPlan.ts:240` `netWorthData` — intra-year monthly compounding of contributions.
3. `Step4_InvestmentPath.tsx` — its own component-local monthly model.

**Rule going forward: there is exactly ONE projection engine, it lives in `financialPlan.ts`, and every screen reads from it.** No component recomputes a projection. The Step 4 cone, the Step 5 net-worth chart, and `projectedPortfolio` must all derive from the same function. The CFP ratifies the model; the Engineer implements the single source; QA locks its output as a reference value. Until that refactor lands, the contribution-projection reference value below is marked PROVISIONAL.

---

## 1. Withdrawal rate and plan horizon — RATIFIED 2026-12-01 (S2.1, S2.3, S2.5)

**Horizon.** With an age entered: `retirementAge = currentAge + yearsToRet`, `retDuration = max(1, planToAge − retirementAge)`, plan-to age default **95** (never median life expectancy: a 65-year-old reaches 95 with 8.0% / 14.4% / 21.3% probability for men / women / either of a couple, SSA 2023 period table). With no age entered, the stored `retDuration` applies, default **30 years** (Kitces: 30 years for a 65-year-old couple). With a partner entered (§14), the horizon runs to the younger partner's plan-to age.

**Rate.** Unless the user sets a custom rate, a continuous curve of retirement length, linearly interpolated and flat outside 15–50 years, then lowered for fees:

| Years | 15 | 20 | 25 | 30 | 35 | 40 | 50 |
|---|---|---|---|---|---|---|---|
| Rate before fees | 6.0% | 5.0% | 4.4% | 4.0% | 3.5% | 3.3% | 3.0% |

```
withdrawalRate = curve(retDuration) − 0.45 × annualFee      [percentage points]
```
**Sources:** Morningstar (2025) 30 yr 3.9%, 35 yr 3.5%, 40 yr 3.3%, 20 yr "more than 5%"; Bengen (1994) 4% at 30 yr, (1996) 5.1% at 20 yr; Blanchett (2007) and Pfau (2012) 20 yr 5.3–5.5%, 40 yr 3.3–3.5%; Bengen 3–3.5% lasted 50+ yr. Fee drag: Kitces (2010) 0.4 and Pye (2001) 0.5 points per 1% of cost; midpoint used. **Confidence:** high for 20–40 years; moderate for the 15- and 50-year points and the interpolation (research 01, F2, F5, F24). The rates rest mainly on US history; broader samples give lower rates (F3), and the screens say so.

Replaces the 2026-06 four-bracket table, whose 34→35-year cliff had no source. The steepest segment (15→20 years) falls 0.2 points a year.

## 2. The Number (required portfolio)

```
inflationMult       = (1 + inflation/100) ^ yearsToRet
annualRetSpend      = Σ(11 retirement spending categories) × 12
futureAnnualNeed    = annualRetSpend × inflationMult
futureIncome        = socialSecurity × inflationMult × ssShare(retYear) + (pension + otherIncome) × inflationMult
netNeed             = max(0, futureAnnualNeed − futureIncome)
requiredPortfolio   = netNeed / withdrawalRate
```
Source for `requiredPortfolio = annualNeed / withdrawalRate`: the 4% rule restated as the 25× rule (1 / 0.04 = 25). **Confidence: high.**

**Passive-income COLA treatment — RATIFIED 2026-06-07 (resolves `.learn/errors.md` row 9):**
- **Social Security → grows with CPI (COLA).** SS COLA is CPI-indexed (CPI-W), so inflating it at the same CPI multiplier is defensible — SS keeps its real value. (Source: SSA COLA methodology.) Shown **pre-tax** (SS is partially taxable; see tax note).
- **Pension + Other income → FIXED NOMINAL (no COLA).** Most private pensions have no cost-of-living adjustment, so they are held flat in nominal terms — their real value erodes over retirement. This is a **deliberately conservative** default (no per-pension toggle; stated plainly in the UI). It is the material correction: a flat pension loses ~half its real value over 25 years at 3%.
- **`requiredPortfolio` is unchanged** — still the year-1 net need (`netNeed`, with all income at its retirement-year value) ÷ withdrawal rate, the standard 25× heuristic. The COLA differentiation lives in the **drawdown**, where the portfolio's annual draw grows *faster* than CPI as the pension erodes (so the Monte Carlo success rate, not `requiredPortfolio`, carries the honest consequence).
- **Drawdown (per year t of retirement):** `withdrawal_t = max(0, inflatingNet × (1+inflation)^(t−1) − flatIncome)`, where `inflatingNet = futureAnnualNeed − ssRet` (spending minus COLA'd SS, both grow with CPI) and `flatIncome = (pension + other) × inflationMult` (held flat). Applies to BOTH the deterministic net-worth path and the §10 Monte Carlo. At t=1 this equals `netNeed` (consistent with `requiredPortfolio`).

**Pension cost-of-living option — RATIFIED 2026-12-01 (S2.12).** Optional, off by default. When on, the pension grows with CPI through retirement like Social Security; "other income" stays flat. Off keeps the conservative flat treatment above (most private pensions have no COLA; many public pensions do).

**Spending that declines with age — RATIFIED 2026-12-01 (option, never the default).** When on, retirement spending falls **1% a year in real terms** (Blanchett 2014, RAND HRS/CAMS: average −0.96% a year from 60 to 90). Default is constant real spending, which is conservative. Year-1 spending, and so `requiredPortfolio`, is unchanged; the option changes the drawdown and the success rate.

```
spend_t     = futureAnnualNeed × ((1 + inflation) × (1 − decline))^(t−1)      [decline = 0 or 0.01]
indexed_t   = (SS × ssShare_t + [pension if COLA]) at retirement × (1 + inflation)^(t−1)
flat        = ([pension if no COLA] + other) at retirement
withdrawal_t = max(0, spend_t − indexed_t − flat)
```
With both options off this equals the 2026-06-07 formula.

With a partner (§14), `SS × ssShare_t` becomes the household benefit `ssIncome_t`: both benefits until the survivor year, the larger one after.

**Return label (S2.2/RET-11, 2026-12-01; no formula change).** The return input is an **average yearly (arithmetic) return before fees**. The deterministic projection compounds the net return as the mean path (E[G] = 1 + r exactly under §10.1). The Monte Carlo median compounds at the lognormal median growth `exp(ν) − 1 = (1 + r) / sqrt(1 + σ²/(1 + r)²) − 1` (§10.1), σ = 16%: 7% → **5.82%**, 6.8% (after a 0.2% fee) → **5.62%**, 9% → 7.84%, 5% → 3.80%. These sit within 0.02 points of Horizon Actuarial's general conversion `sqrt((1 + r)² − σ²) − 1` (5.80% at 7%). Both views come from one assumption; the label states both.

**Social Security reduced-benefit scenario — RATIFIED 2026-12-01 (S2.8).** Optional, off by default. When on, Social Security paid in calendar year ≥ 2034 (retirement year t is paid in `retYear + t − 1`) counts at **83%** of scheduled: the 2026 Trustees Report projects the combined trust funds depleted in 2034 with about 83% payable after. The input asks for the user's own estimate from the SSA Statement first; the $18,000 default is labeled rough.

**Inflation default — RATIFIED 2026-12-01 (S2.4).** Stays **3%**, labeled "cautious, above current forecasts": Philadelphia Fed SPF 10-year CPI 2.49% (2026–2035); Trustees intermediate CPI-W 2.40% (2026). 3% matches long-run history (about 3% 1926–1992, Bengen).

**Health — RATIFIED 2026-12-01 (S2.7).** Once a plan has any spending, the seeded health line is at least the Medicare Part B standard premium, **$202.90/month (2026)**, $209.40 (2027), CMS. Retiring before 65 shows a coverage-gap flag (ACA marketplace ages 62–65 averaged $800–1,200/month in 2025). Long-term care is listed as unmodeled (43% of boomers incur paid care, average $242,373; Morningstar).

**Quick-start spending seed — RATIFIED 2026-12-01 by the owner (Stage 4.1; finplan-cfp; owner chose "Add a 4th question").** The Welcome quick start asks four questions: age, monthly take-home pay, monthly saving or investing (money taken from take-home pay), and current savings. No replacement ratio is introduced. The seed is the app's own Step 1 budget identity (take-home pay = spending + money saved from take-home), solved for spending:

```
savedFromTakeHome  = currentInvestFromTakeHome   if any Step 1 investment line (or the match) is non-zero
                   = monthlyContrib              otherwise (the quick start's fourth answer, or a Step 4 entry)
unitemizedSpending = max(0, takeHomePay − savedFromTakeHome)   [only while ALL Step 1 spending fields are 0 AND currentAge > 0]
retHealth          = min(unitemizedSpending, round(Medicare Part B))   (the ratified S2.7 floor, carved out of the same total)
retMisc            = unitemizedSpending − retHealth                     (labeled "Take-home pay, not itemized")
all other ret*     = 0          → annualRetSpend = unitemizedSpending × 12 exactly
```
- **Stated spending replaces the guess (approved by the owner 2026-12-22).** The quick start asks "About how much do you spend a month?" (`monthlySpend`, optional). When it is above 0, `unitemizedSpending = monthlySpend` and take-home pay no longer sets the number. Pay left after saving and spending is reported and counted as neither. Itemized Step 1 spending still takes over. While the guess is in use, the screen says so beside the number. Reference: age 40, retire at 65, $4,500/mo, defaults otherwise → (54,000 − 18,000) / 0.0391 + 2 × 18,000 = **$956,716** in today's dollars; the same person guessed at $6,000/mo → **$1,417,074**.
- **Basis.** Seeding retirement spending from actual current spending beats a flat replacement ratio, and default cuts should be modest: Ameriks, Caplin and Leahy via Blanchett (2014). Workers expect an 11.3% drop; retirees recall 4.6%. Vanguard's 79%-of-salary ratio is itself an assumption (research 01, F17; anchors E28h, E34c). The carry-forward ratio is therefore **1.0** (`TAKE_HOME_SEED` in parameters.ts), the same cautious choice the app makes for housing and groceries.
- **Saved from take-home (merged with Stage 4.2, 2026-12-02).** `savedFromTakeHome` is the Investments bucket paid from take-home pay plus the Savings bucket (emergency, 529, short-term goals) once any of those lines is itemized; before that, the quick start's fourth answer.
- **The fourth answer does two jobs.** The quick start writes it to `monthlyContrib` without setting `hasModifiedContrib`. So the projection credits the saving, and the same dollars are taken out of spending: the estimate neither counts saving as spending nor assumes saving the user has not stated. The contribution seed (§3) leaves it alone while no Step 1 investment line is entered; once one is, the itemized lines replace it in both places, unless the user has typed a Step 4 contribution (`hasModifiedContrib`), which always wins. Saving is treated as retirement-directed; emergency or 529 saving entered here is counted toward retirement until Step 1 separates it.
- **Scope guards.** Age entered (`currentAge > 0`) keeps a blank plan blank (errors.md row 16): the default plan has no age. The seed stops the moment any Step 1 spending field is non-zero (itemized seeding takes over) or the user edits Step 2 (`hasModifiedRetirement`). It is not a second engine: it only writes inputs the main engine already reads, so the quick start and the full flow give the same number for the same inputs (Step 1 take-home, Step 3 age, Step 4 savings and monthly contribution).
- **Reference (hand-checked 2026-12-01).** Take-home $5,000/mo, saving $500/mo, age 35, savings $20,000, retirement 23 years out, every other input default: retirement age 58 → 37-year horizon → curve rate 3.5 − 0.2 × 2/5 = **3.42%**, less 0.45 × 0.2 fee = **3.33%**. Spending $5,000 − $500 = $4,500/mo = $54,000/yr, less $18,000 Social Security = $36,000 net need (today's dollars) → required portfolio **$1,081,081.08 in today's dollars** (36,000 / 0.0333), × 1.03²³ nominal. Monthly contribution $500.

**Income tax in retirement (approved by the owner 2026-12-22; supersedes the caveat below).** `retTaxRate` x, percent of all retirement income, default 0. `need = (spending + health cover before 65) ÷ (1 − x)`, applied before every other step. Choices 0, 6 and 11% from Chen and Munnell (2020), CRR Issue in Brief 20-16, Table 3. Reference: $4,500/mo, age 40, retire at 65, defaults → 0% **$956,716**, 6% **$1,044,870**, 11% **$1,127,411** in today's dollars. Spec: `studio/specs/retirement-taxes.md`.

**Tax — caveated, NOT modeled (ratified 2026-06-07; superseded).** All figures are **pre-tax**. SS is partially taxable (up to 85% via provisional income) and traditional 401(k)/IRA withdrawals are ordinary income, so real spendable income is lower than shown. A full tax engine (brackets, account types, provisional income, RMDs) is a separate future loop — a half-modeled version would be its own false-rigor risk. State the caveat; do not pretend to model it.

**Display convention — RATIFIED 2026-06-07 (resolves `.learn/errors.md` row 15).** The engine computes in **nominal future dollars** (so the projected-vs-required comparison and the §10 success rate are internally consistent). But headline figures (Required, Projected, Surplus, Monthly Need) are **displayed in today's dollars** (nominal ÷ `inflationMult`) with the nominal "≈ $X in {retYear}" shown beside them. Rationale: a "what you need" figure shown only in nominal dollars *decreases* the earlier you retire (less inflation compounded to a nearer date), which is backwards and erodes trust. In today's dollars it is stable — driven by spending and retirement length, not the calendar. Charts remain nominal and are labeled "future dollars." Both denominations are always visible.

**Lower-income years — math audit fixes, approved by the owner 2026-12-22.** Supersedes the R3 bridge and the "first retirement year" rule above. `required = netNeed / w + bridge`. With `yearNeed(t) = max(0, need + health(t) − income actually paid in t)` in retirement-year dollars, `bridge = min over L ≥ netNeed of (L − netNeed)/w + Σ max(0, yearNeed(t) − L)`. It covers late starts, health cover before 65, flat income losing buying power, a tested Social Security cut and a benefit ending at a death. Also: the extra contribution is solved on the simulated paths; "claim at 70" goes only to people below their claim age; `p10DepletionYear` is the calendar year of the failed withdrawal. Full formulas: `studio/audits/math-audit/SPEC.md`.

## 3. Portfolio projection

**Planned changes in saving (approved by the owner 2026-12-22).** Up to three `{ year, monthly }` entries, `monthly` in today's dollars. For calendar year `c = currentYear + k`: before any change has started, the deposit is `monthlyContrib × (1 + contribIncrease)^k`; once one has, it is the latest started change's `monthly × (1 + inflation)^k`; at or after the stop year it is 0. One path feeds both the reference projection and the Monte Carlo. Full audit spec and blind recompute: `studio/audits/math-audit/`.

```
r           = annualReturn/100 − annualFee/100       [net of the yearly investment cost — RATIFIED 2026-12-01, S2.3; default fee 0.2%]
m           = (1 + r) ^ (1/12) - 1                   [effective monthly rate; (1+m)^12 = 1 + r]
fvPortfolio = currentPortfolio × (1 + m) ^ (12 × yearsToRet)     [lump sum — LOCKED]
fvContrib   = Σ_{k=1..12×yearsContributing} monthlyContrib × (1 + contribIncrease/100)^floor((k-1)/12) × (1 + m)^(monthsToRet - k)
              stopping at contribStopYear                                 [contributions end-of-month, annual step-up, stop at contribStopYear — RATIFIED & LOCKED 2026-06-06]
projectedPortfolio = fvPortfolio + fvContrib
```
Both terms compound at the same effective monthly rate `m`, so the engine is one month-by-month simulation. **RATIFIED 2026-06-06 (finplan-cfp):** the stated return is an effective annual rate (so `(1+m)^12 = 1+r` and "7%" means a true 7% annual), contributions post end-of-month, raises step up once per year. The lump-sum term is unchanged and stays locked at $542,743.26. Standard return rate chips: Conservative 5% / Moderate 7% / Aggressive 9% (`Step4_InvestmentPath.tsx`). Source for the simple-index-fund return premise: Collins, *The Simple Path to Wealth*; Bogleheads. **Confidence: high** as an educational assumption; these are nominal long-run equity-heavy estimates, not guarantees.

**Contribution seed composition, 2026-12-01 (finplan-cfp, classification fix; no formula or LOCKED value changes).** Until the user types a monthly contribution, `monthlyContrib` is seeded from the retirement-directed Step 1 lines only: 401(k) + employer match + IRA + HSA + taxable brokerage. Emergency savings, 529 deposits and life-insurance premiums stay in the Step 1 Investments bucket and the budget, but they are not projected as retirement assets: an emergency fund is meant to be spent, a 529 pays for education, and a premium buys cover. Counting them inflated the audit household's median by about 40% and flipped its verdict (engine verification ENG-V-08). The seed is guarded only by `hasModifiedContrib`; touching a retirement-spending slider no longer freezes it (ENG-V-09). In the same change, Step 1 "Banking Fees" joins the Misc retirement category (seed ratio 0.8), so every Step 1 spending field maps to exactly one of the 11 categories and the Step 2 "today" totals reconcile with Step 1.

## 4. Post-retirement drawdown

```
retirementReturnRate     = max(0.04, annualReturn × 0.85) − annualFee   [RATIFIED 2026-06-07; fee net-off 2026-12-01]
annualWithdrawal(year)   = max(0, (futureAnnualNeed − SS × ssShare) × (1 + inflation/100) ^ (year − 1) − flatIncome)   [see §2]
netWorth(year)           = max(0, netWorth(year−1) × (1 + retirementReturnRate) − annualWithdrawal(year))
```
Premise: conservative reallocation toward a ~60/40 mix in retirement (`financialPlan.ts`). **RATIFIED 2026-06-07 (Preston's call):** the multiplier changed `0.6 → 0.85` so the default 7% accumulation maps to ~5.95% nominal (~2.9% real after 3% inflation) — a realistic 60/40 retirement return, not the old ~4.2% which was a *deterministic-depletion artifact* far below any real expected return. The `4%` floor remains for very low return assumptions. **Confidence: medium** (educational). The deterministic path here is the smooth mean; the **sequence-of-returns risk and volatility now live in the Monte Carlo (§10)** — this smooth line is explicitly the "expected/mean" view, shown alongside the §10 percentile cone, never as the only story.

## 5. Reference values (LOCKED — QA asserts against these)

Independently computed in WolframAlpha 2026-06-06. QA writes one test per row. All rows are **before fees** (`annualFee = 0`); the Number row is defined at a 4% rate. Added 2026-12-01: FV lump sum $100k at 7% with a 1% fee over 25 yr = 1.06^25 × $100k = **$429,187.07**; 30-yr rate with a 1% fee = **3.55%**; with the 0.2% default = **3.91%**. Any code path that produces a different number for these inputs is a regression.

| Quantity | Inputs | Value | Status |
|---|---|---|---|
| Inflation multiplier | 3%, 25 yr | **2.093778** | LOCKED |
| 1.07^25 | — | **5.427433** | LOCKED |
| FV lump sum | PV $100,000, 7%, 25 yr | **$542,743.26** | LOCKED |
| Future annual need | $60,000/yr today, 3%, 25 yr | **$125,626.68** | LOCKED |
| Future SS income | $18,000/yr today, 3%, 25 yr | **$37,688.00** | LOCKED |
| Required portfolio | need above, SS above, 4% WR | **$2,198,466.83** | LOCKED |
| 25× rule | $40,000 × 25 | **$1,000,000** | LOCKED |
| 4% of $1M | — | **$40,000** | LOCKED |
| FV contributions (canonical monthly model) | $1,000/mo, g=3%, r=7%, 25 yr | **$1,031,790.90** | LOCKED 2026-06-06 — effective-monthly simulation, end-of-month |
| projectedPortfolio (canonical) | the two rows above | **$1,574,534.16** | LOCKED 2026-06-06 |

## 6–7. Design tokens and contrast — Aesthetic 3.0 "Paper and forest", RATIFIED 2026-12-02 (owner)

Supersedes the Aesthetic 2.0 tables below for values; the Aesthetic 2.0 palette lives on as the dark theme. Source of truth: the `--c-*` blocks in `src/styles/global.css` (light `:root`, dark `:root[data-theme='dark']`). Contrast is computed, not asserted: `src/design-system.test.ts` checks every text token against page, card, quiet fill and input fill (≥ 4.5:1), white on filled buttons (≥ 4.5:1), controls and chart marks (≥ 3:1), and the active-tab tint, in **both** themes. An in-browser scan of all 11 screens (2026-12-02) found zero failures in either theme.

Light values (contrast on #ffffff cards): ink #1f2a24 14.84:1 · ink2 #3a453f 9.99 · muted #5a635d 6.22 · interactive #1f5f7a 7.06 (white on it 7.06) · money #256b42 6.44 · warn #8a5a0b 5.92 · danger #a33a2a 6.57 · violet #5e3f99 7.93 · control #8c8577 3.66. Dark control border moved #5b6b82 → #63748b (it was 2.86:1 on the dark input fill; now 3.26).

Name: **Enough Plan** (owner, 2026-12-02), after Morgan Housel's "enough". Wordmark and h1/h2 in Source Serif 4, self-hosted.

## 6. Design tokens (the @theme system)

The palette is already specified in `tailwind.config.mjs`, but the project runs **Tailwind v4**, which does not auto-load the JS config. `global.css` has `@import "tailwindcss"` with no `@theme` block and no `@config` directive, so these tokens may not be active, and every `*-shiny-*` utility referenced in components resolves to nothing (`.learn/errors.md` row 4). Engineer + Designer task: migrate this palette into an `@theme` block in `global.css` (the v4 way) and replace all `*-shiny-*` references.

| Token | Hex | Role |
|---|---|---|
| `background.DEFAULT` | `#0f172a` | Slate 900 — main background |
| `background.paper` | `#1e293b` | Slate 800 — cards |
| `background.subtle` | `#334155` | Slate 700 — borders, input backgrounds |
| `text.primary` | `#f8fafc` | Slate 50 — body and headings |
| `text.secondary` | `#94a3b8` | Slate 400 — secondary text |
| `text.muted` | `#64748b` | Slate 500 — large/decorative text ONLY (see §7) |
| `accent.primary` | `#3b82f6` | Electric blue — CTAs, highlights |
| `accent.success` | `#10b981` | Emerald — positive values, on track |
| `accent.warning` | `#f59e0b` | Amber — approaching limits |
| `accent.danger` | `#ef4444` | Red — over budget, shortfall |
| `accent.retire` (violet) | `#8b5cf6` | **Secondary / data-viz accent — RATIFIED 2026-06-08 (designer, Wave 3).** The retirement / future-phase series and the Guilt-Free bucket, used consistently across Welcome, Step 1, Step 2, Step 5. It is the app's established "future you" hue, distinct from the four functional accents. **Charts and large accents only:** 4.22:1 on bg / 3.45:1 on cards passes AA for large text (≥3:1) but FAILS AA for normal text (§7). |
| `accent.retire.text` (violet) | `#a78bfa` | The AA-safe body-size violet — 6.56:1 on bg / 5.38:1 on cards. Use this, **not** `#8b5cf6`, whenever violet carries normal-size text. |

`#cbd5e1` (Slate 300) is an acceptable chart-axis / legend / secondary-label mid-tone (12.02:1 on bg, 9.85:1 on cards — passes §7); it sits between `text.primary` and `text.secondary` and is documented, not a drift violation. The off-canonical status hexes `#22c55e` (use `accent.success` `#10b981`) and `#f97316` (use `accent.warning` `#f59e0b` or `accent.danger` `#ef4444`) are NOT canonical — they pass contrast but break §6 and must be swapped on the standard glass cards.

**Lighter accent tints — RATIFIED 2026-06-08 (designer, Wave 3).** A lighter tint of an accent (`#34d399` emerald-400, `#fbbf24` amber-400, `#93c5fd`/`#60a5fa` blue-300/400, `#6ee7b7` emerald-300) is permitted **only** as text on a *same-hue tinted panel* (e.g. a green number on a `rgba(16,185,129,0.07)` panel), where the base accent would under-contrast against the tint. On the standard `#1e293b` glass cards, use the base accent. This is why `#34d399`/`#fbbf24` are correct on Step 4's tinted On-Track / Action panels but `#22c55e` is wrong on Step 5's glass MetricCards.

Type: Inter (sans). All financial numbers render in monospace (UI/UX standing rule). Motion is subtle; respect `prefers-reduced-motion`.

## 7. Contrast palette (LOCKED — computed, WCAG 2.2)

Ratios computed by the WCAG relative-luminance formula 2026-06-06. AA thresholds: **4.5:1** normal text, **3:1** large text (≥18.66px bold or ≥24px). AAA: 7:1.

| Foreground | On background | On cards (`#1e293b`) | Verdict |
|---|---|---|---|
| `#f8fafc` primary | 17.06:1 | — | Pass AAA. Use freely. |
| `#94a3b8` secondary | 6.96:1 | 5.71:1 | Pass AA (both). Smallest safe body text. |
| `#10b981` / `#f59e0b` accents | 7.04 / 8.31:1 | — | Pass AA. |
| `#3b82f6` / `#ef4444` accents | 4.85 / 4.74:1 | — | Pass AA normal (margin is thin — do not darken). |
| `#8b5cf6` violet | 4.22:1 | 3.45:1 | Pass AA **large text only** (≥3:1). **FAIL AA normal text.** Charts / large accents — for body-size violet use `#a78bfa`. |
| `#a78bfa` violet (light) | 6.56:1 | 5.38:1 | Pass AA (both). The body-size violet. |
| `#64748b` muted | 3.75:1 | 3.07:1 | **FAIL AA for body text.** Large text only. |
| `#475569` | 2.36:1 | — | **FAIL all.** Banned for text. Borders/decoration only. |
| `#334155` (Slate 700) | 1.72:1 | — | **FAIL all.** Banned for text (it is `background.subtle`). Borders/decoration only. (Caught carrying text on Welcome, Wave 3 — errors.md row 18.) |

Rules: body text uses `#94a3b8` or lighter. `#64748b` is permitted only for large text. `#475569` and `#334155` and below never carry text. Body-size violet uses `#a78bfa`, not `#8b5cf6`. White at reduced opacity (`rgba(255,255,255,α)`) is text only when the blended ratio clears §7 — `α≤0.45` over the dark bg computes below AA (≈4.2:1 and down), so use `#94a3b8` instead. Status must never be conveyed by color alone — pair every red/green/amber signal with text or an icon.

## 8. Honest-labeling rules (credibility)

- The Step 4 "Probability Cone" is **three deterministic lines** (base, base−2%, base+2%), not a stochastic simulation (`.learn/errors.md` row 1). Until the Quant agent ships a real Monte Carlo with a success probability, it may not be called a "probability cone," "confidence interval," or anything implying a distribution. Allowed framing: "scenario range" or "optimistic / expected / cautious paths." See `.learn/glossary.md`.
- Every projection is labeled an estimate. Never imply certainty.
- No personalized investment advice. Educational framing only.
- No category is labeled "bad spending" (Ramit Sethi framing).

## 9. Sources

- Bengen (1994), *Journal of Financial Planning* — the 4% rule.
- Cooley, Hubbard & Walz (1998) — the Trinity Study.
- Collins, *The Simple Path to Wealth* — index-fund return premise, simplicity.
- Sethi, *I Will Teach You To Be Rich* — three-bucket spending structure, non-judgmental framing.
- Housel, *The Psychology of Money* — behavior over math, anti-abandonment (persistence).
- Bogleheads wiki — SWR and variable withdrawal.
- IRS Pub 590-B (account taxation, RMDs), Pub 915 (SS taxation); SSA COLA history — for the Quant agent's tax/COLA work.
- W3C WCAG 2.2 — contrast (1.4.3, 1.4.6).
- The seven-book library in `src/components/bonus/Resources.tsx` is the curated starting bibliography.
- Volatility / capital-market assumptions (Monte Carlo, §10): macrotrends S&P 500 annual returns 1927–2026; NYU Stern V-Lab SPX GARCH volatility; CFA Institute, *The Performance of the 60/40 Portfolio* (2025).
- Display conventions (§10.7, verified 2026-06-09): MoneyGuidePro Confidence Zone (75–90% success target); Fidelity Retirement Score methodology ("significantly below average market" = 90% confidence, the score's headline scenario; fidelity.com/planning/retirement/pdf/rqc_methodology.pdf); Kitces, "Reframing Retirement Risk As Over- And Under-Spending" (kitces.com); Empower Retirement Planner (median + 10th-percentile display precedent).

---

## 10. Monte Carlo simulation (the stochastic layer — finplan-quant)

Purpose: replace the deterministic ±2% "scenario range" (`.learn/errors.md` row 1) with a real probability cone and a stated success probability, and give the drawdown genuine sequence-of-returns risk — the gap §4 flags. **Until this engine ships, "probability" / "confidence interval" / "Monte Carlo" language stays banned (§8, glossary).**

### 10.1 Return model — lognormal, moment-matched
Annual gross return `G = 1 + r` is drawn from a lognormal, so a draw can never fall below −100%:
```
Given target arithmetic mean M = 1 + μ and volatility σ (variance V = σ²):
  s² = ln(1 + V / M²)      [log-variance]
  ν  = ln(M) − s²/2        [log-mean]
  G  = exp( Normal(ν, s) )
```
Exact moment-matching: E[G] = exp(ν + s²/2) = M and Var[G] = (e^{s²} − 1)·e^{2ν+s²} = V. **Validated in WolframAlpha 2026-06-07:** μ=5%, σ=10% → Mean[G]=1.05, SD[G]=0.10 to machine precision.

### 10.2 Parameters (sourced — Confidence: medium, educational not guarantees)
| Phase | Mean μ | Volatility σ | Basis |
|---|---|---|---|
| Accumulation | user `annualReturn` (default 7%) | **0.16** | S&P 500 long-run annualized σ ≈ 18% (1926–2025), recent ≈ 17%; trimmed to 16% for a diversified equity-heavy index paired with the conservative 7% mean |
| Retirement | `max(0.04, annualReturn×0.85)` (§4, ratified 2026-06-07) | **0.10** | 60/40 historical σ ≈ 9.5–11%, consistent with §4's reallocation |

These miss fat tails, regime changes, and serial correlation — disclose, never imply otherwise.

### 10.3 Algorithm
- **Seeded** PRNG (mulberry32) with a fixed constant seed (`MC_SEED`), the same for every plan. Identical inputs give identical bands and success rate (reproducible, testable, no render flicker), and every plan is simulated on the same random stream (common random numbers), so a change to a dollar or rate input is compared on the same draws. A change to the years to retirement or the retirement length shifts which draw lands in which year, so those comparisons are not on matched paths (ENG-V-16). Reproducibility is correctness for a sampled claim. (Wording corrected 2026-12-01: earlier text said the seed came from the inputs; it never did.)
- **N = 1,000 trials** (stable percentiles). ±1.5pp is one standard error of the success rate at 50% (√(p(1−p)/N)); it is about 1.4pp at 75% and 0.9pp at 90%, and a 95% interval is roughly twice that.
- **Accumulation:** each year grow the balance by a sampled `G`, then add that year's contributions (stepped up by `contribIncrease`, stopping at `contribStopYear`).
- **Drawdown:** each retirement year **first** apply a sampled `G`, **then** subtract the inflation-adjusted withdrawal — in that order, so a bad early sequence permanently impairs the portfolio (**sequence-of-returns risk**).
- **Success** = every year's withdrawal is paid in full through the entire `retDuration` (corrected 2026-12-01: a trial fails when `balance × G − withdrawal < 0`; a $0 balance asked for $0, because income covers spending, does not fail). **Success probability** = fraction of the N trials that succeed. The p10 depletion year (§10.7) is the first year by which more than 10% of trials have failed.
- **Percentile cone** = 10th / 50th / 90th percentile of balance across trials at each year. The median (p50) **sits below** the deterministic mean path (§3) due to lognormal skew — show both; do not reconcile them.

### 10.4 Reference values
| Quantity | Inputs | Value | Status |
|---|---|---|---|
| Moment-match (μ=5.95%, σ=10%) | — | Mean 1.0595, SD 0.10 | **LOCKED** (Wolfram 2026-06-07) |
| Accumulation bands | $100k start; $12k/yr × (1.03)^(y−1); 25 yr; μ 7%, σ 16% | p10 ≈ $0.69M, **median ≈ $1.30M**, p90 ≈ $2.68M, mean ≈ $1.54M | REFERENCE (Wolfram 10k). Median **< mean** ($1.30M < $1.54M) and MC mean ≈ deterministic $1.574M (§5) ✓ |
| Drawdown success rate | $1,000,000; $40,000 × (1.03)^(y−1); 30 yr; μ_ret 5.95%, σ_ret 10% | ≈ **73%** (Wolfram, 10k trials) | REFERENCE ground-truth — QA locks the seeded in-app value (N=1000, mulberry32) within ±~2pp |

**FINDING — RESOLVED 2026-06-07 (Preston ratified "realistic real return").** §4's retirement multiplier moved `0.6 → 0.85` (~5.95% nominal / ~2.9% real). The textbook "$1M / 4% / 30-yr" plan now simulates at ~73% success — credible for full-COLA withdrawals with sequence-of-returns risk, and no longer the misleadingly-pessimistic 57% the old deterministic-depletion rate produced. The number is reported honestly; it was **not** tuned to hit a comforting target. This unlocks "probability" language (§10.5) once the engine ships.

### 10.5 Honest labeling (extends §8, once shipped)
Allowed: "probability," "X% of simulations succeed," "10th–90th percentile range" — always paired with the assumptions and an estimate disclaimer. Still banned: "guarantee," "ensures," and any implication the model captures crashes/fat tails it does not.

### 10.6 Headline projection = the median (not the mean) — ratified 2026-06-07
The user-facing **"Projected Portfolio," surplus/shortfall, progress-to-target, and additional-needed** all read the Monte Carlo **median** (`medianPortfolio`, `medianGap = medianPortfolio − requiredPortfolio`), matching the net-worth chart's median line and the success probability — one number, one story (Pattern 1). The deterministic `projectedPortfolio` (§3/§5) is the engine's mean compounding result and is **retained** (single-engine guard + LOCKED reference) but **not headlined**: returns are right-skewed, so the mean exceeds the median and headlining the mean overstates the typical outcome (`.learn/errors.md` row 13). The net-worth chart shows the median path + the 10th-percentile downside line; the explosive upper tail is reported via the success rate, not drawn.

### 10.7 Confidence-zone display convention — RATIFIED 2026-06-09 (resolves "too-drab downside" review)

The MATH is unchanged (same sampler, same percentiles — moving the band to look nicer would be Pattern 2 in reverse). What changed is how the existing numbers are FRAMED, adopting verified industry planning practice:

- **Healthy zone: 75–90% success.** Thresholds move 80→75 (green floor) and add a ≥90 "above the zone" message. Basis: MoneyGuidePro's Confidence Zone (75–90% is the professional planning target; >90% flags possible over-saving — Kitces' over/under-spending framing). Bands: ≥90 green "above the zone — can mean over-saving"; 75–89 green "in the healthy zone"; 60–74 amber "slightly below the zone"; <60 red "fragile". Status always paired with text (never color alone, §7).
- **Plain odds, not bare percentiles.** User-facing labels say "a 1-in-10 rough market" / "a 1-in-10 strong market", keeping the percentile in a parenthetical. Bare "10th percentile" reads clinical-doom to a first-timer.
- **Capability statement (Fidelity-style).** The downside is framed by what it FUNDS, the way Fidelity's Retirement Score judges plans in a "significantly below average market" (their headline IS the ~10th-percentile world, shown as a green score):
  - `p10DepletionYear` = the first retirement year where the p10 net-worth path ≤ $0, else null.
  - Because a depleted path stays at $0, `p10(year) > 0 ⟺ fewer than 10% of trials have run out by that year`. So: depletion at year Y ⇒ "9 in 10 outcomes stay funded through {Y−1}"; null ⇒ "even a 1-in-10 rough market funds all {retDuration} years". These statements are exact, not approximations.
- **Upside cue.** `p75AtRetirement` = 75th percentile of the final accumulation year. One stat — "1 in 4 outcomes reach retirement above $X" — restores symmetry without drawing the scale-breaking p90 area (row 12 stands). Shown in today's $ with nominal beside (§2 convention).
- **Verdict softening.** Step 4's outcome strip drops the "✗" glyph: below-target columns read "short of target" (amber, text-carried). The binary stamp overstated a percentile snapshot (row 23's cousin).

**Confidence: high** for the framing sources (verified 2026-06-09); the underlying percentiles unchanged. Exposed results: `p75AtRetirement`, `p10DepletionYear`.

### 10.8 PLANNED — block-bootstrap sampler (Option B, next quant loop — NOT YET SHIPPED)

The i.i.d. lognormal draw has no memory, so it misses mean reversion and overstates long-horizon dispersion: at defaults (μ 7%, σ 16%) the 25-yr p10 annualizes to ≈1.9% nominal — below the worst realized 25-yr US stretch (≈5–6%; survivorship caveat: Japan post-1989 was worse). Upgrade: sample multi-year BLOCKS (5–10 yr) of actual return history (S&P 1927–2026 / 60-40 series already in §9) with wraparound, preserving serial correlation and mean reversion; long-horizon p10 lifts for honest statistical reasons. Acceptance: (1) canonical §10.1–10.4 amended with the block design + sources; (2) moment sanity vs the lognormal model documented; (3) WolframAlpha (or equivalent independent) revalidation of the textbook $1M/4%/30-yr success rate; (4) all §10.4 reference values re-locked with dates; (5) seeded + reproducible as today. Until shipped, nothing in the app may claim mean reversion is modeled.

---

## 11. Parameter module (S2.9) — RATIFIED 2026-12-01

Every statutory, indexed or research-derived figure (curve points, fee drag, inflation forecasts, Medicare premiums, Trustees depletion year and payable share, life-table survival, spending multipliers) lives in `src/stores/parameters.ts` with its source and `PARAMS_REVIEWED` date. Review each November when CMS, SSA and the Trustees publish. Spending multipliers there are BLS CE 2022 ratios (65–74 vs 55–64): transport **0.7** (was 0.5) and entertainment **0.86** (was 1.2) moved to the data; housing and groceries stay at 1.0 as cautious choices; childcare, other insurance, debt and personal are labeled app assumptions.

## 12. Emergency fund and order of operations (Stage 4.2, FAM-05 to FAM-09) — RATIFIED 2026-12-01

A guideline, never a rule: the CFPB says the right amount "depends on your situation" and gives no months figure (research 03, F5, E12b). The screen says so.

**Essential expenses.** `essentials = currentFixed` (Step 1 Fixed Costs, which Sethi defines as the non-negotiables; F6). Savings, investments and guilt-free spending are left out.

**Two-stage target (F5, F6; FAM-05, FAM-06):**
```
starterTarget = max(2000, 0.5 × essentials)
fullMonths    = incomeVaries ? 6 : 3
fullTarget    = fullMonths × essentials          (only when essentials > 0)
```
Sources: Vanguard (2025), n = 12,443: at least $2,000 in emergency savings was associated with 21% higher CFPB well-being, most of the effect coming from the first $2,000; it recommends the larger of $2,000 or half a month of expenses, then three to six months (E16b, E16c, E15a, E15b). JPMorgan Chase Institute (2019; 6 million families): income dips every 9 months and spending spikes every 4 months on average, so volatile income needs a larger buffer (E14a, E14e). 36% of NFCS respondents say their income varies (E7j). **Confidence:** moderate. The staging is convergent across sources; the months figure is convention (Bogleheads says 3–12 months, Sethi 3–6).

**Progress (from the existing Step 1 `emergency` contribution, monthly):**
```
monthsTo(target) = 0                                      if cashSavings ≥ target
                 = ceil((target − cashSavings) / emergency)  if emergency > 0
                 = null ("not at this rate")              otherwise
```
No interest is credited on the cash (cautious; a savings account's yield is small against the deposits). Cash savings are not part of `currentPortfolio` and are never projected at the investment return.

**"Next best dollar" checklist (F7; FAM-08).** Labeled a general sequence that depends on interest rates. Sources: Bogleheads wiki "Prioritizing investments" (E22a, E22c, E22f), Sethi (E29i), CFPB (E12c).

| # | Step id | Done when | App can tell? |
|---|---|---|---|
| 1 | `starter` | cashSavings ≥ starterTarget | yes |
| 2 | `match` | the full employer match is captured | no: the user checks (the app has no match formula) |
| 3 | `highRateDebt` | no listed debt at or above the threshold (§13) | yes |
| 4 | `fullBuffer` | cashSavings ≥ fullTarget | yes once essentials > 0 |
| 5 | `retirement` | ongoing | no |
| 6 | `otherGoals` | ongoing | no |

`nextStep` = the first step whose done-state is `false`; when none is `false`, `retirement`.

**High-rate card-debt flag (F4, F9; FAM-09).** Threshold **8%**, the low end of the Bogleheads "about 8–10%" band (E22b, E49a). Flag on when `cardDebt > 0 and cardApr ≥ 8`; since Stage 4.3 it reads the debt list instead (§13). Copy: paying the card earns a guaranteed return equal to its APR, which a 7% expected stock return does not match. Shown on the Safety net step and above the Step 4 projection. The APR defaults to the Federal Reserve G.19 reference, **22.36%** on accounts assessed interest, August 2026 (E28b), dated in `parameters.ts` and reused by Stage 4.3. Yearly interest shown as `cardDebt × cardApr / 100`, labeled "about" (it ignores payments and monthly compounding).

**Reference values (QA asserts these; hand-checked 2026-12-01):**
| essentials | incomeVaries | starter | full |
|---|---|---|---|
| $3,000 | no | $2,000 | $9,000 |
| $3,000 | yes | $2,000 | $18,000 |
| $5,000 | no | $2,500 | $15,000 |
| $0 | no | $2,000 | n/a |

Progress: essentials $3,000, cash $500, emergency $300/mo → starter in ceil(1,500 / 300) = **5** months, full ($9,000) in ceil(8,500 / 300) = 28.33 → **29** months. Flag: $5,000 at 22% → on, about **$1,100** a year in interest; at 7.99% → off; at exactly 8% → on.

**Step 1 four buckets (FAM-20, FAM-21).** Sethi's Conscious Spending Plan: Fixed Costs 50–60%, Investments about 10%, Savings 5–10%, Guilt-Free 20–35% of take-home pay (E29a–E29d, E29m; "Conscious Spending Basics", December 2024). Savings = emergency + 529 + short-term goals. Investments from take-home = 401(k) + IRA + HSA + taxable + cash-value life insurance; the employer match is reported apart. Budget identity: `totalAllocated = currentFixed + currentInvestFromTakeHome + currentSavings + currentGuiltFree`. The contribution seed (401(k) + match + IRA + HSA + taxable) is unchanged.

**Retirement savings rate (approved by the owner 2026-12-22).** `savingsRate = retirementContribMonthly / base`, where the top is every retirement contribution (paycheck 401(k) + match + bank-funded accounts). Base = gross monthly pay when entered and at least take-home + paycheck contributions; otherwise take-home + paycheck contributions + match. Without gross pay, taxes are missing from the base, so the rate reads higher than a gross-pay rate, and the copy says so. It is the headline of the Step 1 Investments tile; the take-home share stays as the budget line. Context: 15% of income including employer money (T. Rowe Price, E34g; Fidelity, E35b), attributed, never a grade. Reference values: $6,000 take-home, $1,000 paycheck, $300 match → 1,300 / 7,300 = **17.81%**; same with $10,000 gross → **13.00%**; $6,000 take-home with $24,500 a year from the paycheck → **25.39%**.

## 13. Debt payoff (Stage 4.3, FAM-10, FAM-11) — RATIFIED 2026-12-02

One source of debt truth: the Safety net step's debt list. It replaces the single card balance and APR from §12 (`cardDebt`, `cardApr` are retired in schema 4). The §12 flag and the `highRateDebt` step now read the list.

**Inputs.** `debts`: up to 20 entries, each `{ id, name, balance, apr, minPayment }` (balance ≥ 0, APR 0–60%, minimum ≥ 0). `debtExtra`: one extra monthly amount. `debtSnowball`: the user's chosen order (false = highest rate first, the default).

**Month-by-month amortization (both orders, the same loop; F8; FAM-10).**
```
budget = Σ minPayment (of debts with a balance) + debtExtra     fixed for the whole run
each month t = 1, 2, … (cap 600):
  1. interest: every open balance grows by balance × APR / 12 / 100
  2. minimums: every open debt is paid min(minPayment, balance)
  3. target:   what is left of the budget goes to open debts in priority order,
               each paid min(left, balance), cascading within the month
  4. a balance at or below $0.000001 is closed; its payoff month is t
done = the first month every balance is closed
```
The rollover is implicit: the budget never shrinks, so a closed debt's minimum joins the extra amount on the next target. Priority is set once, from the starting list:
- **Highest rate first (avalanche, default):** APR descending; ties by smaller balance, then list order.
- **Smallest balance first (snowball):** starting balance ascending; ties by higher APR, then list order.

**When the payments never catch up.** A debt whose minimum is at or below its first month's interest is flagged (`minBelowInterest`). If any balance is still open after **600 months** (50 years), the run stops: payoff month and total interest are reported as `null` ("does not pay off at these payments"), never a number. No loop runs past the cap.

**Comparison shown.** Both orders' total interest and payoff month side by side; the difference is `snowball − avalanche` in dollars and months (avalanche is never worse on interest for a fixed budget; months can tie). The user picks; copy never calls either choice wrong. Sources: CFPB "How to reduce your debt" (highest rate saves money; snowball gives quick wins, may cost more; E8a–E8d); Amar et al. (2011), normative rule is highest rate first and "debt account aversion" (E19a–E19c); Gal and McShane (2012), accounts closed predicted finishing a program (E17a–E17d); Kettle et al. (2016) (E21a, E21b). **Confidence:** moderate (F8).

**High-rate debt (replaces §12's card test).** `highRateDebt = any debt with balance > 0 and APR ≥ 8` (`HIGH_RATE_DEBT_PCT`). The flag shows the highest such APR, the sum of those balances, and "about" `Σ balance × APR / 100` a year in interest (ignores payments and monthly compounding, as in §12). `highRateDebt` step done = no such debt.

**Pay down or invest (F9; FAM-11).** Paying a debt early earns its rate with no market risk, so the fair comparison is a safe bond's yield, not the plan's expected stock return. Reference yield: **4.6%**, J.P. Morgan 2027 Long-Term Capital Market Assumptions (October 2026), US intermediate Treasuries (research 01, F11), dated in `parameters.ts` as `SAFE_BOND_YIELD`. Bands for the explanation (Bogleheads "Paying down loans versus investing", E49a, E49b; "Prioritizing investments", E22b, E22g):
| APR | Band |
|---|---|
| ≥ 8% | usually paid down before investing beyond the match |
| ≥ 4.6% and < 8% | a closer call: paying it down beats the safe-bond yield |
| < 4.6% | below the safe-bond yield: many people pay the minimum and invest |

The copy notes that deductible interest (some mortgages and student loans) has a lower after-tax rate.

**Reference values (QA asserts these; hand-checked 2026-12-02 with an independent decimal implementation, month 1 by hand):**

Debts: Card $3,000 at 24%, min $90; Car loan $8,000 at 6%, min $200; Store card $1,000 at 18%, min $40. Extra $200, so budget = $530.

Month 1 by hand: interest 60.00 + 40.00 + 15.00 = **$115.00**. After minimums: 2,970.00 / 7,840.00 / 975.00. Avalanche puts $200 on the card → **2,770.00**; snowball puts it on the store card → **775.00**.

| Order | Priority | Payoff months (card, car, store) | Debt-free month | Total interest |
|---|---|---|---|---|
| Highest rate first | card, store, car | 12, 25, 14 | **25** | **$1,217.20** |
| Smallest balance first | store, card, car | 14, 26, 5 | **26** | **$1,267.24** |

Unrounded totals are $1,217.1957 and $1,267.2418, so snowball costs **$50.05** more (rounded from the exact difference, $50.0461) and finishes **1** month later. Same debts with no extra: both orders finish in month 46 with $3,035.52 interest (the rollover alone).

Minimums below interest: $10,000 at 24% (interest $200/mo), minimum $150, no extra → does not pay off (capped at 600 months, reported `null`). Same debt with $100 extra → paid off in month **82**, $10,318.98 interest. Zero debts → 0 months, $0 interest, no flag.

## 14. Two-person household and the survivor case (Stage 4.4, FAM-14, FAM-15) — RATIFIED 2026-12-02

A couple is two lives: two ages, two retirement years, two Social Security benefits, and a year in which one benefit stops (research 03, F12; research 02, TAX-14). Off by default. With no partner, every formula in §1 to §4 and every §5 reference value is unchanged.

**Inputs.** `hasPartner` (bool, default off); `partnerAge` (18–100, 0 = not entered); `partnerRetYear` (calendar year, 0 = the same year as yours); `partnerSocialSecurity` (today's dollars, default $0: the app does not invent a second benefit); `survivorYear` (calendar year, 0 = the default below). The household model is **active** only when `hasPartner` is on and **both** ages are entered; otherwise the engine runs the one-person model and the screen asks for both ages.

**Whose retirement year.** The portfolio stops growing from contributions and starts paying in **your** `retYear`, as today. Your benefit starts then. The partner's benefit starts in `partnerStart = max(retYear, partnerRetYear)`. A partner who retires after you keeps working in the gap, but that pay is not counted (cautious; Step 1 already holds the household's take-home pay).

**Horizon (§1 extended).** The plan runs to the **younger** partner's plan-to age:
```
youngerAge     = min(currentAge, partnerAge)
retirementAge  = youngerAge + yearsToRet        [the younger partner's age in your retirement year]
retDuration    = max(1, planToAge − retirementAge)
```
The withdrawal-rate curve (§1) reads this longer `retDuration`. Joint survival is the reason: either partner of a 65-year-old couple reaches 95 with 21.3% probability against 8.0% / 14.4% for a man / woman alone (SSA 2023 period table, research 01, F20).

**Survivor rule (SSA; research 03, F12; FAM-15).** At the first death the surviving spouse receives the larger of their own benefit and the deceased's, so the household keeps the larger of the two benefits and loses the smaller. Who dies first does not change the household figure, so the app does not ask. For retirement year t, paid in calendar year `c = retYear + t − 1`, in retirement-year dollars:
```
yours_t     = SS × inflationMult
partner_t   = partnerSS × inflationMult         if c ≥ partnerStart, else 0
household_t = yours_t + partner_t                if c < survivorYear
            = max(yours_t, partner_t)            if c ≥ survivorYear
ssIncome_t  = household_t × ssShare(t)           [the reduced-benefit scenario (§2) applies to both]
```
`ssIncome_t × (1 + inflation)^(t−1)` replaces `SS × ssShare_t` in the §2 drawdown formula; everything else in `withdrawal_t` (spending, pension, other income, both options) is unchanged. The deterministic path (§4) and the Monte Carlo (§10) read the same `withdrawals` array.

**Survivor year default: an app assumption for illustration.** It is not a life expectancy. The year the **older** partner turns 85: `survivorYear = currentYear + max(0, 85 − max(currentAge, partnerAge))`. Context: life expectancy at 65 is 18.1 years for men and 20.7 for women (to about 83 and 86), and either partner of a couple reaches 90 with 50.6% probability (SSA 2023 period table, research 01, F20). Nobody knows the year; the user moves it to see the effect. A survivor year at or before your retirement year means one benefit from the first year; a year after the plan ends means no drop inside the plan, and the screen says so.

**Spending after the first death: held constant (conservative).** Spending stays one household figure for the whole plan. Programs disagree on what a survivor needs (one assumes 62.5% of the couple's spending, another 80%; research 04, F5), and housing, the largest line, rarely halves. Holding it constant overstates the survivor's need, so the plan errs toward saving more. Stated on the screen.

**`requiredPortfolio` stays a year-1 figure (§2).** `futureIncome = ssIncome_1 + (pension + other) × inflationMult`. A partner who retires later is not in year 1 (cautious); a survivor year at or before retirement leaves only the larger benefit in year 1. A later drop is carried by the drawdown and the success rate, exactly as the flat pension is (§2).

**Not computed in v1 (stated in copy).** The spousal benefit: up to 50% of the worker's full-retirement-age benefit, as low as 32.5% if claimed at 62 (SSA; research 03, F12). Survivor benefits for a spouse caring for a child under 16 or for children under 18. Claiming-age rules: each benefit starts in that partner's retirement year as entered, so a retirement before 62 should enter the benefit expected at claiming. Taxes (§2).

**Income drop line (Step 3).** In today's dollars: `dropToday = min(SS, partnerSS) × ssShare(survivorYear)`; before = `(SS + partnerSS) × share`, after = `max(SS, partnerSS) × share`.

**Reference values (QA asserts these; hand-checked 2026-12-02 with an independent decimal loop):**

FAM-15: benefits $24,000 and $14,000 → before the first death $38,000; after, **$24,000** (the $14,000 stops). Same at 3% inflation in any year: both grow by the same factor, so the ratio holds.

Full drawdown (inflation 0%, fee 0, return 7% so the retirement return is 5.95%, retire this year with $600,000; spending $60,000 a year; you 65 with $24,000, partner 62 with $14,000, both retire this year, plan to 95):
| Quantity | Value |
|---|---|
| retDuration (younger partner 62 → 95) | **33** years (30 alone) |
| Withdrawal rate, curve(33) | **3.7%** |
| Default survivor year | you turn 85: this year + 20, retirement year **t = 21** |
| withdrawal_t, t = 1..20 | 60,000 − 38,000 = **$22,000** |
| withdrawal_t, t = 21..33 | 60,000 − 24,000 = **$36,000** |
| requiredPortfolio | 22,000 / 0.037 = **$594,594.59** |
| Deterministic balance after year 33 | **$1,656,972.21** |
| Partner retires 3 years later instead (t = 1..3 draw $36,000) | **$1,404,703.99** |
| One person alone (30 years at $36,000) | **$576,490.24** |

No-partner identity: `hasPartner` off, or on with either age missing, reproduces every §5 and §10 value and every snapshot exactly.

## 15. Insurance and estate checklist (Stage 4.5) — 2026-12-01

A checklist, never a calculator: no prices, coverage amounts or products (CFP Board treats tailored product recommendations as advice; research 03 F1). Tailoring (`src/stores/checklist.ts`, FAM-26): any dependent (children under 18, a partner who relies on the user's income, another adult the user supports) adds **life insurance**; children add **a guardian named in the will**. Disability, health, property and umbrella items and the will, beneficiaries, financial power of attorney and health-care directive always show. Ticks persist as booleans in the plan (schema v3). Figures, all in `src/stores/parameters.ts`:

| Figure | Value | Source (date) | Standard |
|---|---|---|---|
| Disability before normal retirement age, insured worker aged 20 in 2025 | **24%** (dying before it: 13%) | SSA Office of the Chief Actuary, Actuarial Note 2025.6, 2025 Trustees intermediate (E50b) | FAM-17 |
| No dependents + final expenses covered → usually no life insurance needed | rule | Insurance Information Institute, "How much life insurance do I need?" (fetched 2026-12-01, E46a) | FAM-16 |
| Umbrella: typical underlying liability insurers want | **$250,000** auto, **$300,000** home | Insurance Information Institute (fetched 2026-12-01, E48b) | F17 |
| Adults with a will ("a will that describes what to do with their assets and belongings after they die") | **32%** (living will or advance directive: 31%) | Pew Research Center, 8,750 U.S. adults, Sept 2–8 2025 (E51a, E51d) | FAM-18 |
| Federal estate-tax filing threshold | **$15,000,000** for 2026 ($13,990,000 for 2025) | IRS "Estate tax" page (E47a, E47b); reassurance line only, never computed | F18 |

## 16. Welcome story example — 2026-12-23

One example person, today's dollars, before income tax: age 40, retires at 67, plans to 95, spends $4,500 a month, saves $1,000 a month, has $100,000, takes home $5,500, app defaults otherwise. Figures live in `src/data/storyExample.ts` and are recomputed from the engine by `storyExample.test.ts`. Blind check, 400,000 paths: `studio/specs/scroll-story.md`.

| Case | Number | Middle savings | Lasts to 95 |
|---|---|---|---|
| Example | $884,521 | $655,284 | 43.7% |
| Spend $4,200, save $1,300 | $796,069 | $789,065 | 63.0% |
| The same, retiring at 70 | $751,740 | $916,925 | 75.9% |

At $4,000 and $5,000 a month the number is $737,101 and $1,031,941. The third case is 75.0% with 400,000 paths, so the page says "near the low end" of the healthy zone and never "inside" it. A gap under $20,000 between the number and middle savings reads "about even", since the middle result moves by about $17,000 from one draw of 1,000 to the next.

## Update protocol

1. Update this file FIRST when any formula, reference value, or token changes.
2. Re-run the WolframAlpha validation for any changed finance value; paste the new locked value with its date.
3. Update the QA reference-value fixtures to match.
4. Log the change in `.learn/errors.md` with date and reason.
5. Provisional values get re-locked (not silently promoted) once the underlying decision is ratified.

---

*Canonical v1.0 | 2026-06-06 | Single source of truth | Consumed by: all finplan-* skills. Finance values validated in WolframAlpha; contrast computed by WCAG 2.2 luminance formula.*
