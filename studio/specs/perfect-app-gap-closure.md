# Spec: Perfect-App gap closure
# Owner: orchestrator (bench: engineer, cfp, designer, a11y, content, qa) | Created: 2026-12-01 | Status: draft, awaiting owner approval

## Problem
`studio/audits/perfect-app-standards-audit_v1.md` scores the app 5.0/10 against `studio/standards/perfect-app-standards_v1.md`. Three audit lenses found 12 Critical issues and 17 High issues; the rendered-surface pass added more. Nine errors.md rows have recurred.

## The change, in four stages

### Stage 1: Correctness and trust (no product decisions; Criticals first)
Each item gets one commit, and each commit carries its class-wide test, written first (HSE-47, HSE-60).

1. **One formatter set.**
   - Delete the local formatters in Step1–5, CompoundCalculator and TryItDemo.
   - Move every call site to `results/format.ts`, with rounding for values under $1,000 and a finiteness guard.
   - Test: render every result screen across the fuzz corpus and assert no `\d\.\d{3,}`, NaN, Infinity or undefined appears.
2. **Step 3 chain shows every term.**
   - Add the "− guaranteed income (Social Security, pension, other)" row.
   - Fix the backwards note ("What $69K today buys").
   - Fix the bracket labels ("25–34 years"; no "Aggressive").
3. **Step 2 overwrite (row 7 recurrence).**
   - Set the flag before the value.
   - Split the guard: touching retirement sliders must not freeze the contribution seed.
   - The engine exposes a per-category breakdown that Step 2 and Step 5 read. This removes the local re-sums and the missing `subscriptions` and `dev` terms (row 22).
4. **Contribution seed counts retirement accounts only.**
   - Count 401(k), match, IRA, HSA and taxable only. Emergency, 529 and life insurance stay in the Step 1 budget.
   - Step 1 "Allocated" must equal the visible bucket sum, with the match labeled outside take-home.
5. **Storage that cannot brick the app.**
   - Decode each value in try/catch.
   - Validate type, finiteness and range against an input schema, and add a schema version.
   - Fall back to defaults with a notice.
   - Survive a cross-tab clear.
   - Add an error boundary around each step and lazy chunk, with a recover action.
6. **Truthful copy and status.**
   - Remove "adds taxes", "Proven since 1994", "constant returns", "three proven frameworks" and the unverified book quotes (replace them with attributed paraphrase).
   - Correct "Ramit's target" to Sethi's dated ranges.
   - Pension copy matches the engine.
   - Blank-plan "Complete" dots become truthful.
   - Success never shows "10 of 10": above 95% reads "more than 95 in 100".
   - "Add $0/mo" becomes "contributions have ended; adjust spending or retirement year".
   - A Required $0 with a flat pension is gated on the success rate.
7. **Tests and CI.**
   - Fix the Node 26 test environment (use jsdom's own localStorage).
   - Add `engines` and `.nvmrc`, and move CI and Vercel to Node 24 or 26 LTS.
   - Add a real `tsc --noEmit` step.
   - Use `npm ci` and drop `legacy-peer-deps` if peers resolve.
   - SHA-pin the Actions, declare least-privilege permissions, and enable Dependabot.
   - Add tests that kill the 29 surviving mutants: return floor, sigma, bracket edges, stop year, gap solver, percentiles and the other ones listed in the engine report.

### Stage 2: Access and privacy floor (design-token-level decisions, within the ratified system)
8. **Self-host Inter and Geist Mono** (WOFF2, served from the app's own origin). Add an e2e test that asserts zero third-party requests over a full session. Narrow the privacy claim to exactly what that test proves.
9. **Contrast fixes.**
   - Filled-button background goes to #2563eb (white text 5.17:1). Hover darkens.
   - Active-tab label goes to a lighter blue.
   - The danger warning uses the tint rule.
   - Violet text moves to #a78bfa.
   - Input border and slider track reach 3:1.
   - canonical §6/§7 gets re-locked on Ink/Paper.
10. **Targets and controls.**
    - Slider hit area becomes 24 px or more.
    - Step 2 dollar sliders get paired typed entry.
    - Money inputs get bounds and inline validation messages.
11. **Charts.** Each chart gets an accessible name, a one-sentence finding and a keyboard-reachable data table (a "Show as table" disclosure). Fix the "[object Object]" legend title, the duplicate axis ticks and the clipped labels.
12. **Structure.**
    - One h1 per view, with a logical heading order.
    - Remove the invisible tabpanel focus stop.
    - Add one polite live-status summary per step on Steps 1, 3 and 4.
    - Fix the Step 1 overflow at 1024 px and the budget-panel overlap.
    - Reset scroll position on step change.
13. **Ownership.** Add export, import and delete-all, with a confirm step and undo.
14. **Ship hygiene.**
    - Security headers in `vercel.json`: nosniff, Referrer-Policy, Permissions-Policy, frame-ancestors, and a CSP in report-only mode.
    - robots.txt and sitemap.
    - Prerendered HTML shows final numbers (CountUp starts at its target on the server).
    - Methodology gets a version, a reviewed-on date, a change log, a contact route and a responsible party.

### Stage 3: Model upgrades (each needs owner ratification, then canonical first)
**Owner ratification, 2026-12-01:**
- **S2.1:** continuous withdrawal-rate curve. Approved.
- **S2.3:** yearly fee input with a sourced low default. Approved.
- **S2.4:** keep 3% inflation, labeled "cautious, above current forecasts" with source and vintage. Approved.
- **S2.5:** current-age input, plan-to age default 95. Approved.
- **S2.12:** deferred. Stage 1 made the copy match the engine; a per-stream cost-of-living toggle can come later.
- **S2.6–S2.11:** Must-level standards with no ratify tag. Built as specified.
15. Continuous withdrawal-rate curve (S2.1).
16. Fee input or before-fees statement (S2.3).
17. Inflation default 2.5% with a source, or keep 3% labeled "cautious" (S2.4).
18. Age-based horizon: current age plus plan-to age (S2.5).
19. Social Security asks for the SSA statement figure first, plus a reduced-benefit toggle (S2.8).
20. A health and Medicare line, and a pre-65 gap flag (S2.7).
21. Sourced spending multipliers (S2.6).
22. A dated parameter module (S2.9).
23. Disclosures beside the success rate (S2.11): the independent-returns limitation, the size of the bad case in dollars, and the fact that the healthy zone assumes the user revisits the plan.

### Stage 4: The household app (product scope; separate sessions)
24. Quick-start first estimate.
25. Emergency-fund and order-of-operations module.
26. Debt module.
27. Two-person household with survivor case.
28. Insurance and estate checklist.

## Canonical references
canonical §1–§3, §5, §6, §7 and §10 are touched by Stages 1–3. Stage 1 changes no locked reference value. Item 4 changes the contribution seed composition: it is a classification fix, not a formula change, and it gets a CFP note in errors.md. Stage 3 items change canonical first, with re-validated values.

## Sources & Assumptions
- Source: `studio/research/01–09` (2,420 verified anchors), `studio/standards/perfect-app-standards_v1.md`, and the three audit reports plus the live-pass notes.
- Assumption: Stages 1–2 stay inside Aesthetic 2.0. The button-blue change is a contrast correction within the existing blue family.
- Assumption: no new npm dependency except a self-hosted font package (or the Astro Fonts API) and, in Stage 2, Playwright with axe for CI. Each is justified in its commit.

## Acceptance criteria
- [ ] Zero Critical findings on a re-audit with the same four lenses.
- [ ] Every errors.md row the audit TRIGGERED is closed, each with a class-wide test.
- [ ] Mutation kill rate of 90% or better on the engine.
- [ ] `tsc`, lint and the tests are green on Node LTS locally and in CI.
- [ ] Zero third-party requests over a full session.
- [ ] The measured scan shows no contrast failures and no unnamed charts.
- [ ] No horizontal overflow at 320, 375, 1024 or 1280 px.

## Out of scope
Stage 4 modules belong to their own specs and sessions. A full tax engine stays out of scope (canonical §2).
