# The Perfect Personal and Family Finance App — Standards v1
# Orchestrator synthesis | 2026-12-01 | Status: draft for owner ratification
# Evidence base: studio/research/01–09 (9 domains, 2,420 verbatim quote anchors across ~500 frozen sources, 0 verifier failures; `python3 studio/.verification/verify_anchors.py studio/research/anchors/`)

This document turns 360 candidate standards (222 Must, 123 Should, 15 Could) into one bar. Each standard below names the research IDs it consolidates; the anchors, quotes and sources live in the research files. A standard tagged **[RATIFY]** changes a formula, default or product scope and needs the owner's call before it binds (canonical.md update protocol). Everything else is the floor.

---

## 1. The blueprint: what the perfect app is

**One sentence.** A free, private, no-account coach that gets a nervous first-timer from "I have no idea" to a trustworthy personal number, an honest read on whether they're on track, and the two or three moves that matter most, then grows with their household.

**The shape.**
1. **A first answer in under two minutes.** Age, take-home pay, what you have saved, what you save each month, a rough monthly spend. The app shows a first estimate immediately, then invites refinement (UXB-04, UXB-05, CMP-01). Today's app asks for about 37 fields before any answer.
2. **Refine in layers, never re-asking.** Spending in Sethi's Conscious Spending Plan categories; retirement lifestyle; Social Security from the user's own SSA statement; a partner; children; debts (UXB-13, A11Y-44, FAM-14, TAX-09).
3. **One honest result.** Your number in today's dollars, a plain-odds read ("about 7 in 10 simulated futures last"), what the bad case costs in dollars, and two or more levers with their dollar effect, every assumption one tap away, every caveat beside the number it qualifies (UXB-24, UXB-27, RET-09, TRU-07).
4. **The order of operations.** Starter emergency fund, employer match, high-rate debt, full emergency fund, tax-advantaged accounts, taxable investing, presented as an educational sequence with sources and never as personalized advice (FAM-05, FAM-09, FAM-10, TAX-18, TRU-14).
5. **The household checklist.** Insurance needs, disability, estate documents, beneficiary designations: computed where the method is standard, checklist where it is not (FAM-01, FAM-17, FAM-18).
6. **Yours, on your device.** Autosaved locally, exportable, importable, deletable; zero third-party requests, proven in CI (CMP-21, ENG-29, ENG-31, TRU-31).
7. **Open about itself.** A methodology page a reviewer can reproduce, dated assumptions, a change log, a contact route, and a claims register behind every capability claim (TRU-01, TRU-02, TRU-20, TRU-25, TRU-26).

**Anti-features the perfect app refuses.** Account linking as a requirement, upsell walls, peer comparisons, streaks and loss alerts, grades of spending, a "failure" label on a simulated outcome, a forecast dressed as a fact, any named fund or security, titles it does not hold (UXB-23, UXB-31, UXB-43, UXB-44, CMP-26, TRU-14, TRU-29, TRU-35).

---

## 2. The standards (consolidated)

Priority: **M** = Must (cannot ship without), **S** = Should. Research IDs in brackets.

### P1. Numbers are correct and come from one engine
| ID | Standard | Pri | Sources |
|---|---|---|---|
| S1.1 | Every number on screen traces to canonical.md or the single engine; no component re-sums or recomputes an engine quantity. | M | HSE-50, errors.md P1 |
| S1.2 | Every displayed figure is rounded once, at display, by one shared formatter set; no raw float, NaN, Infinity or "undefined" can reach the screen. | M | HSE-41, ENG-40 |
| S1.3 | Every engine output passes a finiteness guard; non-finite results show a "check your inputs" state; each step sits inside an error boundary. | M | ENG-40 |
| S1.4 | Reference-value tests lock every canonical value; seeded Monte Carlo locks use a tolerance of at least two combined standard errors; property tests cover the invariants. | M | ENG-34, ENG-43, TAX-05 |
| S1.5 | A worked chain that claims "every number is traceable" shows every term, including income offsets. | M | HSE-12, TRU-20 |
| S1.6 | Contributions projected toward retirement include only retirement-directed accounts; emergency savings, college savings and insurance premiums are not projected as retirement assets. | M | FAM-01, FAM-05, HSE-50 |

### P2. The model is defensible, sourced, and current  [mostly RATIFY]
| ID | Standard | Pri | Sources |
|---|---|---|---|
| S2.1 | **[RATIFY]** Default withdrawal rate is a continuous, non-increasing function of retirement length (about 5.0% at 20 yr, 4.0% at 30, 3.5% at 35, 3.3% at 40) with no unsourced cliff. | M | RET-01 |
| S2.2 | The withdrawal rate is labeled an estimate for a balanced, inflation-adjusted portfolio, names its basis, and notes that non-US history gives lower rates. | M | RET-02, RET-03 |
| S2.3 | **[RATIFY]** Returns are stated before or after fees; the app offers an annual-cost input (default disclosed) or states that a 1% fee lowers the safe rate by about 0.4–0.5 points. | M | RET-11, RET-27, CMP-06 |
| S2.4 | **[RATIFY]** The inflation default cites its source and vintage; current forecasts sit at 2.4–2.5%, so 3% is labeled "cautious, above current forecasts" or the default moves to 2.5%. | M | RET-15 |
| S2.5 | **[RATIFY]** The plan horizon comes from current age and a plan-to age (default well past median life expectancy, e.g., 95), never from median life expectancy. | M | RET-22, CMP-01 |
| S2.6 | Each retirement-spending multiplier carries a source, or is revised toward BLS age-band data (entertainment ×1.2 and transport ×0.5 are contradicted). | M | RET-17 |
| S2.7 | Health care is its own retirement line with the Medicare Part B premium as a floor (2026 $202.90/mo; 2027 $209.40); a pre-65 coverage gap is flagged; long-term care is listed as unmodeled. | M | RET-18–RET-20 |
| S2.8 | Social Security asks for the user's own SSA estimate first, labels any fallback as rough, and offers a reduced-benefit scenario from the latest Trustees Report (about 83% of scheduled after 2034). | M | TAX-09, TAX-11, CMP-07 |
| S2.9 | Every statutory or indexed figure lives in one dated parameter module with its primary-source URL and tax year, shown "as of tax year YYYY", with an annual review each November. | M | TAX-01–TAX-04, TAX-23, HSE-53 |
| S2.10 | Every result screen states the figures are before tax and lists what is excluded (tax on traditional withdrawals, up to 85% of Social Security, state tax, IRMAA, RMDs). | M | TAX-06, TAX-21, CMP-10 |
| S2.11 | Next to any success probability: the simulation uses independent annual returns and omits momentum, mean reversion and regime shifts; a bad-first-years scenario is shown. | M | RET-05, RET-25 |
| S2.12 | **[RATIFY]** Pensions get a COLA yes/no per stream, or the flat treatment is described exactly as the engine computes it. | S | CMP disagreement, engine audit |

### P3. Results are communicated honestly to a first-timer
| ID | Standard | Pri | Sources |
|---|---|---|---|
| S3.1 | Probabilities are frequencies with a fixed denominator ("about 7 in 10 simulated futures"), percentage secondary, never more precise than the simulation supports; above 95% reads "more than 95 in 100", never "10 of 10". | M | UXB-27, RET-07, RET-08, ENG-43 |
| S3.2 | Every probability is paired with the size of the shortfall in the bad case, in dollars or years. | M | RET-09, UXB-31 |
| S3.3 | No simulated outcome is labeled "failure"; a shortfall is described as the spending adjustment it would require. | M | UXB-31, UXB-39 |
| S3.4 | Every percentile band is labeled as a range of possible balances, explains why it widens, and styles the median so it does not read as a forecast. | M | UXB-30 |
| S3.5 | Every shortfall shows at least two levers with their dollar effect on the same screen; every large figure shows its driver and a next action. | M | UXB-24, HSE-17, UXB-37 |
| S3.6 | The caveat that most changes the decision sits beside the headline number, at body size and AA contrast, never only in a footer or tooltip. | M | UXB-40, TRU-07 |
| S3.7 | Every projection screen says projections are hypothetical, not actual results, not guarantees, and change with inputs and updated assumptions. | M | TRU-04, TRU-05, CMP-04 |
| S3.8 | Headline amounts are in today's dollars; future dollars are labeled; no chart mixes the two bases on one axis. | M | CMP-15, HSE-12, HSE-42 |
| S3.9 | Result screens reached before inputs exist say what will appear and how to get it, and never show a status such as "on track" or "complete". | M | UXB-09, HSE-56 |
| S3.10 | Risk concepts are explained in one sentence where they first appear. | M | UXB-48, TRU-11 |

### P4. Trust, scope and claims
| ID | Standard | Pri | Sources |
|---|---|---|---|
| S4.1 | Every capability and factual claim in the UI is literally true of the shipped app, and a claims register maps each to its source or test. | M | TRU-26, TRU-30, TRU-10 |
| S4.2 | The app describes itself as educational, not personalized advice; carries a suitability statement (who it is for and not for) and a whole-picture statement; never uses "advisor", "planner", "fiduciary". | M | TRU-15, TRU-16, TRU-19, TRU-29, CMP-11 |
| S4.3 | No specific security, fund or product is recommended; illustrations of math name no investment. | M | TRU-08, TRU-14 |
| S4.4 | Author names appear only in attributed constructions with a no-affiliation statement; quoted ideas are verbatim from the source or presented as paraphrase. Budget benchmarks match the dated source (Sethi CSP: fixed 50–60%, investments about 10%, savings 5–10%, guilt-free 20–35%) and never grade. | M | TRU-27, HSE-19, FAM-20, FAM-22 |
| S4.5 | Any affiliate or compensated link is disclosed beside it. | M | TRU-28 |
| S4.6 | The site states who is responsible for it, offers a working contact route, shows a reviewed-on date and version on the methodology, and keeps a public change log. | M | TRU-23–TRU-25, ENG-48 |
| S4.7 | The methodology page lists every assumption with value, source and as-of date, is detailed enough to reproduce the reference values, and is linked from every result. | M | TRU-01, TRU-02, TRU-20, UXB-41 |
| S4.8 | Defaults are labeled as assumptions with a source and a one-line reason; "conservative" says relative to what and by how much. | M | UXB-17, TRU-41 |

### P5. Privacy and data ownership
| ID | Standard | Pri | Sources |
|---|---|---|---|
| S5.1 | A full session makes zero requests to any origin but the app's own (fonts self-hosted), enforced by an e2e test; the privacy claim is worded no broader than what that test proves. | M | ENG-11, ENG-20, ENG-31, ENG-32, TRU-31 |
| S5.2 | Persisted values are decoded in try/catch and validated for type, finiteness and range at load; invalid values fall back to defaults with a notice; a schema version allows migration. | M | ENG-27 |
| S5.3 | The user can export the full plan to a file, import it, and delete all stored data; erasing is confirmable or undoable. | M | CMP-21, ENG-29, A11Y-35, UXB-10 |
| S5.4 | No account, no data beyond what the calculation needs, no value asked for before value is delivered. | M | UXB-47, TRU-34, CMP-26 |

### P6. Inputs that a first-timer can use
| ID | Standard | Pri | Sources |
|---|---|---|---|
| S6.1 | Only the inputs needed for a first answer are required; a first estimate appears before detailed category spending; at most two disclosure levels. | M | UXB-04, UXB-05 |
| S6.2 | Every exact money or percentage value accepts typed entry; sliders are paired, approximate controls with a non-drag alternative. | M | UXB-11, A11Y-23 |
| S6.3 | Money inputs: type=text with inputmode, visible label with unit and period, currency cue, accept "$" and commas, sensible bounds, inline validation after the field, messages that name the fix. | M | UXB-07, UXB-15, UXB-16, A11Y-04, A11Y-07, CMP-12 |
| S6.4 | Every input has a one-sentence helper on the page saying what it is and why it matters; nothing task-vital lives only in a tooltip or placeholder. | M | UXB-08, HSE-16 |
| S6.5 | Personal facts are never pre-filled with suggested values; nothing already entered is asked again; a user-entered value is never silently overwritten. | M | UXB-13, A11Y-44, errors.md P5 |
| S6.6 | A household can enter two people with their own ages, incomes, retirement dates and Social Security, and the survivor case keeps the larger benefit. | M | FAM-14, FAM-15 |

### P7. Accessible to everyone (WCAG 2.2 AA, measured)
| ID | Standard | Pri | Sources |
|---|---|---|---|
| S7.1 | All text meets 4.5:1 (3:1 large) computed from rendered, composited colors; input boundaries, slider tracks, thumbs, focus rings and chart series meet 3:1. | M | A11Y-08–A11Y-12, A11Y-38, HSE-27 |
| S7.2 | Pointer targets are at least 24×24 CSS px; mobile touch targets 44 px (house). | M | A11Y-21, HSE-32 |
| S7.3 | Every chart has an accessible name, a visible sentence stating its finding, a keyboard-reachable data table, and series identifiable without hue. | M | A11Y-36–A11Y-38, UXB-34, UXB-35 |
| S7.4 | Each step with live results exposes one polite role="status" summary, updated after input settles; no assertive regions. | M | A11Y-30 |
| S7.5 | Reflow at 320 px with no horizontal page scroll; 200% text resize; portrait and landscape; no sticky element hides a focused control. | M | A11Y-16, A11Y-17, A11Y-19, A11Y-20 |
| S7.6 | Heading structure is logical (one h1 per view); focus order matches visual order; focus moves to the new view on navigation; no invisible focus stops. | M | A11Y-46, HSE-35 |
| S7.7 | Reduced motion renders final numbers and charts without movement; nothing waits on an animation. | M | A11Y-42, HSE-29 |
| S7.8 | CI runs axe (WCAG 2.2 A/AA) on every step in a real browser and fails on any violation; each release gets a manual keyboard and screen-reader pass. | M | A11Y-47, A11Y-48, ENG-36 |

### P8. Engineering, security and operations
| ID | Standard | Pri | Sources |
|---|---|---|---|
| S8.1 | Build, test and deploy on a Node LTS line declared once in package.json `engines` and matched by CI (Node 20 is end-of-life since 2026-04-30). | M | ENG-01 |
| S8.2 | CI runs a dedicated type check; installs use `npm ci`; no `legacy-peer-deps`; Actions are SHA-pinned with least-privilege permissions; Dependabot security updates on. | M | ENG-03, ENG-21, ENG-22, ENG-25 |
| S8.3 | Every response carries HSTS, nosniff, a restrictive Referrer-Policy, a Permissions-Policy and a CSP with frame-ancestors 'none' (strict CSP rolled out report-only first); unknown paths 404. | M | ENG-16, ENG-17, HSE-45 |
| S8.4 | LCP ≤ 2.5 s, CLS ≤ 0.1 and a TBT budget on the mobile profile; no input-triggered task over 50 ms on a 4× throttled CPU; Monte Carlo moves to a Web Worker before trials exceed 1,000. | M | ENG-08, ENG-09 |
| S8.5 | The deployed page carries complete meta and share tags, robots.txt and sitemap, and the server-rendered HTML shows real content (no zeros from count-up animations). | M | HSE-43, UXB-42 |
| S8.6 | Every errors.md row and every ruling is guarded by a class-wide test written before the fix; no red test is weakened to pass. | M | HSE-47, HSE-60 |

### P9. House craft (voice, design, charts)
| ID | Standard | Pri | Sources |
|---|---|---|---|
| S9.1 | No banned phrase, construction or AI vocabulary in user-facing copy; long-form pages pass `voice_lint.py`; "research shows" never appears without its source. | M | HSE-01–HSE-04, HSE-09, HSE-10, HSE-21 |
| S9.2 | Numbers appear with unit, dollar basis and a reference point; estimates say "about"; no intensifiers. | M | HSE-11, HSE-12 |
| S9.3 | Aesthetic 2.0 holds: tokens only, blue only for interactive, color encodes meaning, financial figures in Geist Mono tabular, no glow/glass/gradient text, no eyebrow labels, icons from the library. | M | HSE-23–HSE-26, HSE-30 |
| S9.4 | Chart titles name measure, population and dollar basis without a verdict; every chart shows its comparison; no gauges. | M | HSE-36, HSE-38, HSE-39 |
| S9.5 | Every interactive surface has designed hover, focus, disabled, loading, error and empty states; one card primitive; every prop changes output. | M | HSE-33, HSE-34 |
| S9.6 | Resources and Methodology cite in APA author-date with a linked References list. | M | HSE-55 |

### P10. The full household scope  [RATIFY — product scope]
| ID | Standard | Pri | Sources |
|---|---|---|---|
| S10.1 | Cover CFP Board's planning areas as modules or checklist items: cash flow, emergency savings, debt, insurance and risk, education, retirement, tax caveats, estate documents. | M | FAM-01 |
| S10.2 | Emergency fund: starter = max($2,000, half a month of essentials), full = 3–6 months of essentials, labeled a guideline. | M | FAM-05, FAM-07 |
| S10.3 | Debt: highest-rate-first by default with smallest-balance-first shown beside it; a flag before projecting investment growth while high-rate card debt exists. | M | FAM-09, FAM-10 |
| S10.4 | Family cost figures carry vintage and source; age-based savings multiples (if shown) carry provider, assumptions and a range; no peer comparison. | M | FAM-23, FAM-24, UXB-23 |

---

## 3. Corrections to the studio's own canon (found by the research)
1. canonical.md §6/§7 still list the pre-Aesthetic-2.0 slate palette; every locked ratio must be recomputed on Ink/Paper (verdicts mostly hold; the numbers do not). Non-text contrast rows are missing. [06, 09]
2. CLAUDE.md says Sethi uses three buckets and says the retirement multiplier is ×0.6; Sethi's plan has four categories and canonical ratified ×0.85. [01, 03]
3. canonical §9 cites Fidelity wording ("significantly below average market") that does not appear in the cited methodology, and an Empower precedent that is not confirmed. [04]
4. canonical §10.3 says the seed comes "from the inputs"; the code uses a fixed seed, which is the better design (common random numbers). The "±1.5pp" figure is one standard error, not a 95% band; a ±2pp test tolerance fails a correct engine about 1 time in 6. [07]
5. SR 11-7 was replaced by SR 26-2 on 2026-04-17. [08]

*Standards v1 | 2026-12-01 | Ratification pending: S2.1, S2.3, S2.4, S2.5, S2.12, P10 scope.*
