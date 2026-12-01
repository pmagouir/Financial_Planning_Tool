# Spec: Stage 4 — the household app
# Owner: orchestrator (bench: cfp, engineer, designer, content, qa) | Created: 2026-12-01 | Status: APPROVED 2026-12-01

**Owner decisions, 2026-12-01:**
- Build all five modules (P10 scope ratified for this list; the out-of-scope items stay out).
- Emergency fund and debt go in a "Safety net" step after Step 1, before the retirement steps.
- Step 1 gets Sethi's fourth bucket, Savings.
- Separate sessions, one PR each. 4.1, 4.2 and 4.5 run in parallel; 4.3 and then 4.4 follow 4.2, one at a time.

## Problem
The app covers one of the eight planning areas CFP Board lists: retirement (research 03, F1). The typical first-timer has no emergency buffer, and 45% of card owners carry a balance at about 22% APR. Yet the app projects 7% investment growth without asking about either (F3, F4). Couples are modeled as one combined paycheck with one Social Security benefit, so the drop in income when the first spouse dies is invisible (F12). Standard P10 needs owner ratification of product scope.

## The change: five modules, in order of user impact

### 4.1 Quick-start estimate (spec item 24)
- **What:** on Welcome, three questions (age, take-home pay, current savings) give a first retirement estimate in under a minute.
- **Where the number comes from:** the main engine, with defaults filled in. It is labeled "a rough first look" and links into the full five steps.
- **Why:** the 37 inputs before any answer were the audit's largest friction point (P6).
- **Math:** no new formula. The quick start writes three inputs and leaves every other input at its default.
- **Done when:** a new user sees a number after three inputs, and the same inputs in the full flow give the same number.

### 4.2 Emergency fund and order of operations (FAM-05 to FAM-09)
- **Two-stage target, from essential monthly expenses** (Step 1 fixed costs):
  - starter = max($2,000, 0.5 × essentials)
  - full = 3 × essentials, or 6 × with "my income varies"
  - Sources: Vanguard 2025, JPMorgan Chase Institute, CFPB. Labeled a guideline.
- **Progress:** inputs are a cash-savings balance and the existing Step 1 emergency contribution. The output is months to each stage.
- **"Next best dollar" checklist**, labeled a general sequence that depends on interest rates:
  1. starter buffer
  2. the full employer match
  3. debt above about 8–10%
  4. the full buffer
  5. retirement accounts
  6. other goals
  - Sources: Bogleheads, Sethi, CFPB.
- **Flag:** shown in front of the retirement projection whenever card debt above the threshold exists. It says that paying the card earns a guaranteed return equal to its APR.
- **Reference values for tests:**
  - essentials $3,000/mo → starter $2,000, full $9,000 or $18,000
  - essentials $5,000/mo → starter $2,500

### 4.3 Debt payoff (FAM-10, FAM-11)
- **Inputs:** a list of debts, each with a balance, APR and minimum payment, plus one extra monthly amount.
- **Math:** a month-by-month amortization of both orders.
  - **Highest rate first** (avalanche) is the default.
  - **Smallest balance first** (snowball) is shown beside it, with its extra interest in dollars and the difference in payoff month.
  - The user chooses; the copy never moralizes.
- **Pay down or invest:** the explanation compares a debt's rate with a risk-free bond yield, not with the 7% expected stock return.
- **Card APR reference:** 22.36% (Fed G.19, August 2026), dated in `parameters.ts`.
- **Student loans:** out of scope here. A later item asks whether loans were made before or after July 1, 2026 (the new RAP plan); see Out of scope.
- **Tests:** three debts, hand-computed amortization for both orders.

### 4.4 Two-person household with survivor case (FAM-14, FAM-15)
- **Partner inputs:** age, retirement year and Social Security estimate. Spending stays one household figure.
- **Survivor rule (SSA):** at the first death the household keeps the larger benefit and loses the smaller.
  - The user picks a survivor year, defaulting to the older partner's expected age 85.
  - The simulation then shows the income drop.
- **Spousal benefit:** up to 50% of the worker's benefit, as low as 32.5% if claimed at 62. Noted in copy; not computed in v1.
- **Plan horizon:** runs to the younger partner's plan-to age.
- **Engine change:** this is the largest one. CFP defines the math first, and canonical gets a new section.
- **Test:** benefits $24,000 and $14,000 → after the first death the household benefit is $24,000.

### 4.5 Insurance and estate checklist (FAM-16 to FAM-18, FAM-26)
- **Format:** a checklist, with no pricing and no product recommendations.
- **Dependents question:** asks about children and adults the user cares for, and tailors the list to the answers.
- **Insurance items:**
  - Disability-income protection, for every earner. SSA: a 20-year-old worker has a 24% chance of disability before retirement age.
  - Life insurance if anyone depends on the user. A simple needs estimate (Triple-I method) is a Should, not v1.
  - Health, property and umbrella coverage, as yes/no items with plain explanations.
- **Estate items:**
  - a will naming a guardian for minors
  - beneficiary designations
  - a financial power of attorney
  - a health-care directive
  - Prevalence note: 32% of adults have a will (Pew 2025). The $15M 2026 estate-tax threshold appears as reassurance only.
- **Saving:** checklist state stays in the browser, like the rest of the plan.

### Also in scope: Step 1 gets Sethi's four categories (FAM-20, FAM-21)
- **Change:** Step 1 gains a Savings bucket for the emergency fund and short-term goals. Investments shows "about 10%", per Sethi's dated page.
- **Why it's here:** 4.2 needs a home for emergency savings, so it lands with that module.

## Sequence and sessions
Each module is its own session and its own PR, in the CLAUDE.md order: CFP math → canonical → engine and tests → UI → QA.

| Module | Depends on | Can run in parallel with |
|---|---|---|
| 4.1 Quick start | nothing | 4.2, 4.5 |
| 4.2 Emergency fund + Step 1 four categories | nothing | 4.1, 4.5 |
| 4.3 Debt | 4.2 (shares the order-of-operations checklist and the card flag) | 4.4 |
| 4.4 Two-person household | nothing in code, but it is the largest engine change: run it alone | 4.3 |
| 4.5 Checklist | nothing | 4.1, 4.2 |

Sessions that write the engine (4.2, 4.3, 4.4) never run at the same time, because they share `financialPlan.ts`.

## Sources & Assumptions
- Source: `studio/research/03-family-household-finance.md` (F1–F24, FAM-01 to FAM-27). Every figure above traces to an anchor there. Card APR, Medicare and SSA figures go into `src/stores/parameters.ts` with dates.
- Assumption: no account logins and no data leaving the browser. CFPB's well-being scale shows a plan can be useful without them (F2).
- Assumption: no new npm dependency.

## Out of scope (named so nothing is silently dropped)
- Rent-versus-buy (FAM-19)
- Student-loan RAP illustration (FAM-13)
- College target (FAM-25)
- Life-insurance needs calculator (FAM-16, beyond the checklist)
- CFPB well-being scale (FAM-04)
- Years-to-FI from savings rate (FAM-27)
- Age-based savings multiples (FAM-23)

Each is a candidate for a later stage.

## Acceptance criteria
- [ ] Each module's math is in canonical.md with hand-checked reference values before code.
- [ ] Each FAM Must standard in scope passes its "how to verify" check.
- [ ] No new third-party requests, and no contrast failures or horizontal overflow at 375 and 1280 px.
- [ ] Every figure carries its source and year.
