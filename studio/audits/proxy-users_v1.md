# Proxy-user audit v1 (2026-12-02)

Five proxy users went through the whole app in headless browsers. Each had their own profile and entered their own data, and each read every screen. The build tested was branch `summary-need-vs-projection` (PR #19).

| Proxy | Profile | Confidence before → after | Comes back? |
|---|---|---|---|
| Maya | 24, first job, $9K card + $22K loans, no 401(k), phone | 1 → 2.5 | Probably, for the debt tracker |
| Jordan | 31, single, $6.5K card, wants to retire by 60, laptop | 2 → 2.5 | Maybe; only if it shows a path they can take |
| Priya & Dan | 42/44, two kids, mortgage, 529, small pension | 3 → 3.5 | Yes, sooner with claim ages and insurance sizing |
| Robert | 59, $920K pre-tax, retire at 62, spouse 57 | 3.5 → 3 | Yes, as a check before seeing an advisor; doesn't trust it over the advisor |
| Sam | 34, FIRE, $780K, retire at 45, checks the math | 5 → tool 3/5 | Would recommend to a beginner once SS timing is fixed |

The hand math matched to the dollar for Sam: number, projection, withdrawal rate and fee drag. Tracker, Step 3, Step 4 and Summary all agree.

## Tier 1: correctness (the numbers mislead)

1. **Social Security starts in the retirement year, at any age (5 of 5).** It is subtracted from year one even at 45, 47, 54 or 60, at the full age-67 amount. Sam's case: with SS at $30K the number falls from $2.41M to $1.37M and the odds rise from 65% to 93%. Fix: a claim age for each person (default 67, range 62–70), with SSA's reduction or credit applied. The portfolio funds the gap years.
2. **Pension timing and growth (family).** The pension starts in the retirement year, not at its own start age. It is also grown with inflation before it starts, so a no-COLA quote is overstated. Fix: a pension start age; keep a pension without COLA at its nominal figure.
3. **The retirement age is never asked (4 of 5).** It is a fixed 2049, so Maya is told "retire at 47", Jordan "54" and Robert "82". The quick start shows that age as if the user chose it. Fix: default to age 65 from the user's own age, and show and edit it as an age.
4. **Money gets lost between steps (4 of 5).**
   - A payroll 401(k)/HSA entered in Step 1 never reaches Step 4.
   - Step 4 is seeded with only the employer match, so Jordan was 60% low and Sam $2,320/mo low.
   - The quick start's contribution is dropped.
   - Checking cash from the quick start is counted as portfolio, double-counting the emergency fund.
5. **Two verdicts that disagree (4 of 5).**
   - "On track / 100% of target / surplus" appears beside "65%, just below".
   - The header tracker (today's dollars) sits beside body text in future dollars.
   - "Odds <5%" appears beside "9 in 10 stay funded through 2058".
   - Fix: one odds-based status everywhere, and today's dollars as the headline unit on every screen.

## Tier 2: "so what do I do?" (the coach is missing at the end)

6. **No next moves on the Summary (3 of 5).** The Safety Net ladder (match, card, starter fund) never reaches the end. The only lever with a number is "invest $7,187/mo more", which is more than Robert's whole take-home of $7,200. Fix:
   - a "Your next 3 moves" block drawn from Safety Net;
   - levers ranked by what's realistic (retire N years later → X%, claim SS later, spend $Y less);
   - flag any contribution ask larger than what's left in the budget.
7. **Healthcare before Medicare (4 of 5).** It is one flat line for the whole retirement, seeded at Medicare Part B ($203) even for someone retiring at 45. The Step 3 warning ($800–$1,200) doesn't say whether that is per person. Fix: a "coverage until 65" amount on its own line, per person, that stops at Medicare.
8. **No life-insurance amount (family).** Their biggest fear goes unanswered. The app already has income, the mortgage, kids and savings. Fix: a simple estimate of need on Insurance & Estate (DIME or income-replacement, sourced).

## Tier 3: bugs and copy (fast)

- "A guided five-step process" vs "6 Steps" vs 8 tabs (5 of 5).
- Disclaimers say "do not model taxes or fees", but a 0.2% fee is modeled (5 of 5).
- "/mo a month" in the quick start (4 of 5).
- Safety Net shows high-interest debt as "DONE" when no debts are entered (3 of 5).
- The tracker shows a red projection and "<5%" before any savings are entered (3 of 5). Fix: show "—" until savings exist, and label it.
- The sticky header is see-through, so text shows behind it.
- Labels are small: tracker labels 11px, card captions 10.4px.
- A custom withdrawal rate has no way back to automatic. The Summary still says "set for a 50-year retirement".
- The Summary's monthly-investing lever caps at $10K, snaps typed values ($9,970 → $9,900) and writes to the plan.
- Changing Plan-to age moves the projection *at retirement*: the random stream is shared between saving and retirement years.
- Safety Net's "extra each month" isn't reflected in Step 1's unallocated amount. Step 2's debt default ignores the debt-free date.
- On mobile, the More menu stays open after a bottom tab is tapped.
- Small copy fixes:
  - "Executive Summary";
  - "1 yrs";
  - "not a number" for negative entries;
  - Resources calls Bengen 1994 the Trinity Study;
  - the hero shows 4%/25× when the plan uses 2.9%/34×;
  - the Safety Net banner says "on the Safety Net step" while on that step;
  - the disability statistic is phrased for a 20-year-old;
  - home and auto insurance share one checkbox;
  - there is no home-insurance line in Step 1;
  - the "Partner's retirement year" label really means their SS start.
- The Step 1 status line lags one edit behind.

## Tier 4: bigger features (decide later)

- Taxes: a pre-tax gross-up on withdrawals, account types (pre-tax / Roth / taxable), withdrawal order. Raised by Robert, Sam and the family.
- College goal: 529 balance, kids' ages, cost (family).
- Spending that changes over time: early travel, mortgage payoff, childcare ending (family, Robert).
- Long-term care and Medicare enrollment items on the checklist (Robert).
- A collapsed "Advanced" panel for pros: tax drag, guardrails, historical backtest, return floor below 3% (Sam). Sam's advice: keep it out of the beginner path.

## Keep

- The Step 3 "How we calculated this" chain.
- The Safety Net debt module (avalanche/snowball, "Pay down or invest?").
- Couple mode and the survivor sentence.
- Plain odds and "How far to trust this".
- The Medicare-gap warning.
- Travel and dining treated as guilt-free, never judged.
- The adaptive insurance checklist.
- Table views and privacy.
