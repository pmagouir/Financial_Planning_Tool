# Audit: the app against Perfect-App Standards v1
# Auditor: orchestrator synthesis of four lenses | Date: 2026-12-01 | Branch: perfect-app/standards-audit-2026-12 @ 5de9ba9

Lenses and their reports:
- **Engine (Quant + CFP):** independent recomputation, 1,000,000-trial Monte Carlo and 50 mutants. Report: `perfect-app-engine-verification_v1.md` (5.5/10; 6 Critical, 10 High).
- **Break-it (QA):** fuzzing, corrupted storage and formatter inventory. Report: `perfect-app-qa-robustness_v1.md` (4.5/10; 6 Critical, 7 High).
- **Rendered surface:** live walkthrough of the production build at 375 px, 1024 px and 1280 px, plus a measured accessibility scan and a real Tab-key focus walk. Notes: the scratchpad `live-pass-notes.md`, summarized below.
- **Standards:** each pillar of `studio/standards/perfect-app-standards_v1.md` scored against the evidence.

## Verdict
**Do not call it perfect yet. Revise.** The arithmetic is right: 402 cases matched to 1.5e-9, and the Monte Carlo sits within sampling error of a million-trial truth. What reaches the user is not right. Screens show contradictory or unformatted numbers, false claims about what the model does, inputs that get silently dropped, and data that can brick the app. The access, privacy and engineering floors are also below standard.

**Composite: 5.0/10** (engine 5.5, break-it 4.5, rendered surface 5, standards coverage 5).

Stage 1 (correctness and trust) and Stage 2 (access and privacy floor) need no product decisions, and together they would bring the app to about 8/10. Stage 3 (model upgrades) needs owner ratification.

## errors.md regression scan
- Row 1 (false-rigor labeling): **TRIGGERED**. "10 of 10 futures" shows at 95–99.9% success. Welcome says the plan "adds taxes" and "Proven since 1994". Resources says projections "assume constant returns".
- Row 2 (multi-engine divergence): **TRIGGERED**. Step 2 re-sums retirement spend locally (`Step2_RetirementDesign.tsx:144-155`). The Compound calculator uses beginning-of-month timing while the engine uses end-of-month ($293,900 vs $292,472). The Monte Carlo adds contributions annually while the deterministic engine adds them monthly.
- Rows 3 and 5 (state loss / foot-gun): **TRIGGERED**.
  - One non-JSON stored value makes the store throw, and the app stays dead on every reload.
  - A cross-tab clear wedges the store.
  - There is no reset, export, import or schema version.
- Row 7 (overwrite ordering): **TRIGGERED** (recurrence, so Critical). Step 2 writes the slider value before setting its guard flag, so the first slider change is overwritten. Touching any Step 2 slider also freezes the contribution seed, so `monthlyContrib` stays 0 despite $2,700/mo entered.
- Row 9 (pension treatment): **TRIGGERED**.
  - Copy says pensions are not inflation-adjusted, but the engine indexes them to the retirement year ($24,000 becomes $50,251).
  - A flat pension that covers only year 1 shows "Required $0" while the plan's success is 0%.
- Row 13 (one headline number): clean. The median drives the headline.
- Row 14/17 (driver beside a scary number): partial. Step 3's chain omits the income term ($125,627 ÷ 4% shown as $2.20M, a $942,200 gap).
- Row 15 (today's dollars): **TRIGGERED**. Step 3's "starting small" panel quotes $117K in 2056 dollars only. Step 5's Net Worth chart shows a second lifetime path in future dollars beside the today's-dollar timeline.
- Row 16 (empty state): **TRIGGERED**. A blank plan shows green "Complete" dots on Step 1 and Step 3.
- Rows 18 and 20 (contrast and violet): **TRIGGERED**.
  - Violet #8b5cf6 is used as 11–12.8 px text (4.19:1).
  - New failures: white on blue buttons (3.68:1), the active tab (3.97:1) and the danger warning (4.33:1).
- Row 21 (income caveat): clean on Step 5.
- Row 22 (component recompute): **TRIGGERED**.
  - Step 2 Misc omits `subscriptions` ("Today: $0 $80").
  - Step 5 Personal omits `dev`.
  - Step 1 shows "Allocated $8,740" next to three buckets that sum to $9,040.
- Row 24 (compound calc): **TRIGGERED**, from timing drift.
- Row 25/32 (Sethi framing): **TRIGGERED**. "Ramit's target: ≥ 20%" for investing contradicts Sethi's published ranges.
- Row 26/34 (attribution): clean on the hero. However, the Resources "quotes" are presented in quotation marks without verified verbatim text.
- Row 28 (bundle): clean.
- Row 29 (CI gate): **TRIGGERED**.
  - The "type-checks" label in CI is false: `astro build` does not type-check.
  - CI pins Node 20, which reached end-of-life on 2026-04-30.
  - The deploy runs `npm install` with `legacy-peer-deps`.
- Row 30 (responsive): **TRIGGERED**. Step 1 scrolls horizontally at 1024 px when sections are open (scrollWidth 1039). The floating budget panel covers the take-home input.
- Row 31 (one card, one button): clean structurally. The primary button now fails contrast.
- Row 33 (confidence framing): partial. The healthy zone is shown without saying it assumes the user will revisit the plan.

## Scorecard by pillar
| Pillar | Score | Main gaps (evidence) |
|---|---|---|
| P1 One correct engine | 5 | The math is exact. Display fails S1.2: 15 Step 5 call sites print raw floats such as "$79.88498699869515/mo". The S1.5 chain is missing its income row. S1.6 contribution seed inflates the median by 39.6%. 29 of 50 mutants survive the tests. |
| P2 Defensible model | 4 | Withdrawal-rate cliff at 35 years. No fee term. 3% inflation default with no source or vintage. 25-year horizon with no age. Multipliers have no source. No health or Medicare line. Social Security defaults to $18k with no SSA-statement prompt and no reduced-benefit scenario. No parameter module. |
| P3 Honest communication | 6 | Plain odds are good. The "10 of 10" ceiling is wrong. No dollar size of the bad case. The healthy-zone caveat is missing. "Action Required" appears with a single lever that does not reach the zone. Two lifetime charts sit on one page. |
| P4 Trust and claims | 5 | False claims: taxes, "proven", "constant returns", Sethi targets. Unverified book quotes. Amazon links with no affiliate statement. No responsible party, contact route, version or change log. "Open source" with no link. |
| P5 Privacy and ownership | 3 | Google Fonts runs on every load, which contradicts "No data leaves your browser". No storage validation. No export, import or delete. |
| P6 Inputs | 4 | 37 fields before any answer. Dollar sliders with no typed entry (Step 2). No bounds or validation messages. No age. One combined income. Step 2 drops the first slider change. |
| P7 Accessibility | 5 | Five contrast failures. Input borders at 1.33:1. Slider targets 8 px tall. Four of five charts have no name or data table. Heading levels skip. Invisible tabpanel focus stop. No live status on Step 1 or Step 3. Overflow at 1024 px. What already works: focus rings, labels, lang, reduced motion. |
| P8 Engineering and operations | 4 | Node 20 is end-of-life. CI has no real type check. Local tests fail on Node 26 (1/52). No error boundary. Only HSTS is sent (no CSP, nosniff, Referrer-Policy or Permissions-Policy). No robots.txt or sitemap. The prerendered HTML shows "0%" and "0x". |
| P9 House craft | 7 | Calm look holds. Several banned constructions and "proven"-type copy. Local formatters in 7 files. Chart titles and comparisons mostly fine. |
| P10 Household scope | 2 | Retirement only. No emergency fund, debt, insurance, estate, partner or children modules. |

## Recommended next actions
See `studio/specs/perfect-app-gap-closure.md` for the staged plan. Stages 1 and 2 close every Critical finding and every Must standard that needs no ratification.

## Residual risk
- Lighthouse and axe in a real CI browser were not run, because the permission classifier blocked them. Contrast and focus were measured with a custom in-page scan and real key presses instead.
- No screen reader or real phone was used.
- Print output and mobile keyboards are unverified.
