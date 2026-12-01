# Research: Competitive landscape and product teardown
# Researcher: Product analyst | Date: 2026-12-01 | Protocol: source-freezer | Status: complete

## Scope and questions

1. Who is best in class (December 2026) for (a) individual/household retirement planning, (b) budgeting, cash flow and net worth, (c) free calculators for first-timers, (d) advisor-grade planning software, (e) local-first and open-source tools, (f) AI-native entrants?
2. For the six strongest planning tools: onboarding and time to first result, inputs asked, presentation, methodology disclosure, household modeling, taxes, Social Security, scenarios, education, data model and privacy, price.
3. What did independent evaluators (SOA/Turner and Witte 2009; Dorman, Mulholland, Bi and Evensky 2016-2018; SSA Research Note 2016-03; InFRE/FPA 2011; Kotlikoff 2007) find, and which inputs and outputs separated adequate tools from inadequate ones? What do 2024-2026 comparative reviews add?
4. What do users praise and complain about (Tier 5 color only)?
5. Synthesis: table stakes for a first-timer retirement planner and for a holistic family-finance app; differentiators; white space for a free, no-account, local-only, coach-style tool; anti-features.

Vintage note: the academic evaluations are 2009-2018. Vendor facts are from pages frozen 2026-12-01 unless the evidence table says otherwise. Prices are as displayed on that date.

## Findings

**F1. Independent evaluations of planning software find a consistent pattern: tools got easier to use and adopted Monte Carlo, but still mishandle post-retirement risk.** The SOA-sponsored study (Turner and Witte, December 2009) examined 12 programs (5 free consumer, 1 paid consumer, 6 professional) against a 2003 SOA/LIMRA/InFRE baseline of 19 programs and 6 case studies, and recommended focusing on five key inputs: longevity, rates of return, Social Security, housing and target consumption. The 2011 FPA Journal summary adds that most programs treated retirement as an extension of accumulation planning.
**Confidence:** High. **Basis:** consensus (SOA primary report plus independent FPA summary). **Anchors:** [E1a, E1h, E9a, E9b, E58a]. **So what for a finance app:** the five SOA key inputs are the minimum input spine for a retirement planner.

**F2. Return assumptions are the most common source of error: defaults or user entries are too high, fees and taxes are ignored, and a deterministic return is read as risk-free.** SOA found default inflation ranging 2.3%-4.6% across programs, Monte Carlo models that under-represent extreme declines, and programs that advise taking more portfolio risk to close a shortfall.
**Confidence:** High. **Basis:** single Tier 2 primary, corroborated by Morningstar (most users never touch defaults) and vendor methodology pages that disclose fee exclusion. **Anchors:** [E1b, E1c, E1i, E1l, E1o, E1r, E1t, E40d, E31h, E39g]. **So what for a finance app:** returns need conservative defaults, a fee input or fee netting, a tax caveat, and a refusal to suggest "more risk" as the shortfall fix.

**F3. Social Security is poorly estimated by most tools; the remedy evaluators name is to let users enter the SSA's own estimate and point them to SSA.** SOA found most programs inadequate on SS and several indexed SS COLA below inflation, contrary to law. SSA's 2016 comparison of six free claiming tools found different benefit estimates for identical inputs (for one scenario, $2,240 to $2,750 at full retirement age). Schwab, Fidelity and AARP all offer manual entry of an SSA estimate.
**Confidence:** High. **Basis:** consensus (SOA, SSA, AARP Bulletin, vendor docs). **Anchors:** [E1d, E1s, E1x, E7l, E7q, E7r, E7s, E14j, E25c, E31j, E28a, E29a]. **So what for a finance app:** the SS input must accept the user's my Social Security figure, link to SSA, and grow SS with full CPI.

**F4. Evaluators want tools to state who they suit, check inputs, and educate.** SOA: programs usually lack a suitability statement, consumer programs should improve input-error checking, and consumer software should be an educational experience that flags inaccurate user entries. Fidelity's methodology includes a "Who Should Not Use the Tool" section; SSA says users must understand each tool's purpose and limits.
**Confidence:** High. **Basis:** consensus (SOA, SSA, Fidelity). **Anchors:** [E1e, E1g, E1k, E1n, E1w, E2b, E7m, E31k, E58a]. **So what for a finance app:** a "this tool is for / not for" statement and inline validation are table stakes.

**F5. Couples and survivors are a known weak spot.** SOA flags survivor income needs and couples; programs disagree on survivor cost (one assumes a single person needs 62.5% of a couple's spending, another 80%). AARP's 2024 test notes Fidelity's Retirement Score and Schwab's calculator model one person. ProjectionLab, Boldin, T. Rowe Price and MaxiFi model a spouse.
**Confidence:** High. **Basis:** consensus. **Anchors:** [E1f, E1y, E14d, E14e, E15d, E21c, E38e, E32j, E8g]. **So what for a finance app:** a household planner needs at minimum a second person's age and SS, and a survivor scenario.

**F6. Longevity handling varies widely; SOA recommends helping users pick a horizon and showing results at several ages of death.** SOA suggests outputs at three death ages (80/90/95) and a longevity calculator by age, sex and health. T. Rowe Price plans to 92 (men) / 94 (women) from SOA non-smoker data; AARP's own calculator suggests planning to the mid-80s or 90s; SSA offers a life-expectancy calculator; Engaging Data overlays mortality tables on portfolio outcomes. SOA also notes programs ignore the risk of retiring earlier than planned.
**Confidence:** High. **Basis:** consensus. **Anchors:** [E1j, E1m, E2a, E14k, E39e, E56e, E28c, E57e, E66c, E66e]. **So what for a finance app:** the horizon input should come with longevity guidance, and results should be checkable at more than one age.

**F7. The best-known adequacy study (Dorman, Mulholland, Bi and Evensky) found most public retirement tools misleading.** The SSRN abstract (latest revision) says the authors tested 41 tools and that most advice is "extremely misleading"; the 2016 co-author op-ed and SSA's summary say 36 tools and that only 30% gave adequate advice, with wildly different answers even among those. A summary reports tools used 57% of 10 theory-derived inputs and 36% of 24 inputs, and that 25 of 36 failed to warn a benchmark couple whose plan had a 53% success probability (MoneyGuidePro benchmark).
**Confidence:** Moderate (full paper paywalled; abstract-only plus three secondary summaries; tool count differs by version). **Basis:** consensus on direction, contradiction on count. **Anchors:** [E3a, E3b, E4a, E4b, E4c, E6a, E6b, E6c, E6d, E7b, E7n, E5b, E5c, E5d]. **So what for a finance app:** a tool that says "you're fine" on thin inputs is the documented failure mode; inputs and warnings matter more than polish.

**F8. For-profit tools carry a documented conflict of interest.** SSA notes for-profit tools may want to sell advice; PlanAdviser's summary of Dorman et al. says some defaults guide households toward products. Frozen pages show Schwab's calculator beside "Open an account in about 10 minutes", Empower and T. Rowe Price promoting paid advisory services, and Wealthfront leading with a savings APY.
**Confidence:** High. **Basis:** consensus (SSA Tier 2 plus vendor pages). **Anchors:** [E7g, E5a, E13e, E25d, E30b, E30c, E39p, E64a, E64b, E21g]. **So what for a finance app:** a free tool with nothing to sell can claim neutrality, and should never add a product CTA beside a result.

**F9. SSA's 2016 tool comparison is the most concrete Tier 2 checklist for consumer UX.** It praises tools that explain assumptions, prefill sample defaults so a user sees a result immediately, and let users enter SSA estimates; it criticizes future-dollar displays users misread, unexplained inflation and salary-growth inputs, a default claiming age of 70, and definitions placed far from inputs. It notes more inputs give more comprehensive results; SOA adds that more income detail can inflate success probability.
**Confidence:** High. **Basis:** single Tier 2 source, corroborated in part by SOA. **Anchors:** [E7a, E7c, E7d, E7e, E7f, E7h, E7i, E7j, E7k, E7o, E1v]. **So what for a finance app:** today's-dollar headlines, defaults that produce a sample result, and definitions beside each field.

**F10. Target-based planning ("your number") has a serious critique, and the leading tools now frame results as a chance of adjustment.** Kotlikoff (2007; he sells ESPlanner/MaxiFi, disclosed) argues conventional planning sets targets from current spending or replacement rates, that success probability hides how far living standards fall, and that households adjust spending yearly. ProjectionLab, Boldin and Income Lab now say a failed trial means you would adjust course; MaxiFi and Income Lab compute affordable spending instead of asking for a target. Rob Berger likes both approaches.
**Confidence:** Moderate. **Basis:** contradiction (economist vs. conventional practice), with convergent vendor reframing. **Anchors:** [E8a, E8b, E8c, E8d, E8e, E8f, E20c, E24a, E37a, E37b, E33a, E33d, E33f, E11i, E66m]. **So what for a finance app:** keep "your number" but pair the success rate with how bad and how early failures are, and model spending flexibility.

**F11. The Center for Retirement Research (Squared Away) picked three tools that were reliable, free and easy; their results landed near an adviser's analysis.** Many others were eliminated as indecipherable. NewRetirement (now Boldin) required an email address.
**Confidence:** Moderate. **Basis:** single Tier 4 source. **Anchors:** [E10a, E10b, E10c, E10d, E10e]. **So what for a finance app:** "free, easy, no barrier" is an evaluator criterion in its own right.

**F12. 2024-2026 comparative reviews agree on leaders and on usability as the main criterion.** AARP (Nov 2024) found the same profile gave $3,470-$3,880/month across calculators and weeded out tools asking too much personal data. The College Investor (2026) weighted usability at two-thirds of the score and excluded account-gated tools; it named T. Rowe Price best overall and Empower best free. White Coat Investor (2025) gave ProjectionLab a near-perfect score and could not proceed in Empower without banking data. Rob Berger (affiliate-disclosed) picks Empower, Boldin, ProjectionLab and MaxiFi.
**Confidence:** Moderate (Tier 4-5 reviews; convergent). **Basis:** consensus. **Anchors:** [E14a, E14b, E14c, E14i, E12a, E12b, E12c, E12d, E12h, E13a, E13b, E13d, E13f, E11a, E11c]. **So what for a finance app:** first-timer usability and no account gate are what reviewers reward.

**F13. ProjectionLab is the reviewer favorite for depth without account linking.** No account linking, real name optional, couples, tax targeting (brackets, IRMAA, ACA), home purchase, withdrawal strategies, historical/bootstrap/normal Monte Carlo with a fixed default seed, data in Google Cloud Firestore with export and delete.
**Confidence:** High for features (Tier 3 vendor docs). **Basis:** consensus with reviews. **Anchors:** [E15a, E15b, E15c, E15d, E15g, E17a, E17b, E17c, E17d, E20a, E20e, E11d]. **So what for a finance app:** the benchmark for privacy-respecting depth is cloud-with-no-linking; local-only remains open space.

**F14. Time to first result ranges from under a minute to hours, and the leaders layer depth.** Fidelity's Retirement Score asks six questions; Boldin offers a simple calculator taking under a minute and a full planner taking 10-20 minutes to set up (100+ inputs in Basic, 250+ paid); Empower and T. Rowe Price give a snapshot in under five minutes; FIRECalc needs three inputs.
**Confidence:** Moderate (times from Tier 4-5 reviews; input counts Tier 3). **Basis:** consensus. **Anchors:** [E14h, E14l, E14g, E21h, E11b, E12e, E57f]. **So what for a finance app:** a five-step guided flow fits the quick-result-then-depth pattern if step 1 to first result stays near five minutes.

**F15. Monte Carlo display conventions converge on 1,000 trials and a median plus downside line, but success targets differ.** 1,000 trials: Boldin, T. Rowe Price, MoneyGuidePro (via an adviser one-pager), ProjectionLab ("usually enough"); Fidelity's RQC uses at least 250. Median plus 10th percentile: ProjectionLab, Boldin. Targets: Fidelity suggests 90%+; T. Rowe Price's Confidence Zone is 80-95% (age 45+) or 70-95% (44 and under); MoneyGuidePro 75-90% (Tier 5 relay); Schwab 75-90% (via Morningstar); Boldin says 90%+ suggests room to spend more; Empower shows low/medium/high. Morningstar notes a 90% target is no more natural than the median. Seeds differ: ProjectionLab's default repeats paths; T. Rowe Price says results vary with each use.
**Confidence:** High for the convergence on 1,000 trials and median display; High that targets differ. **Basis:** consensus plus documented contradiction. **Anchors:** [E19a, E22a, E38a, E41b, E31a, E20b, E22c, E22d, E31c, E31d, E39a, E39b, E41a, E40a, E40b, E40c, E22e, E54a, E20a, E39j, E19c]. **So what for a finance app:** a single "healthy zone" should be presented as one convention among several, with the reason for the choice.

**F16. Consumer planners gate core rigor behind paywalls.** Boldin Basic is free but Monte Carlo, adjustable assumptions and export are paid ($168/yr after a 14-day trial; was $120 in 2024 reviews). ProjectionLab Premium is $129/yr per two reviewers (vendor page did not render the price). MaxiFi is $109-$359/yr. RightCapital offers a 14-day trial.
**Confidence:** High for Boldin and MaxiFi (vendor pages); Moderate for ProjectionLab price. **Anchors:** [E21a, E21i, E21j, E21l, E11f, E12g, E32a, E34b]. **So what for a finance app:** giving Monte Carlo, assumption control and export away free is a clear differentiator.

**F17. Advisor-grade software sets the ceiling: tax planning, SS optimization, goal prioritization, stress tests and aggregation.** Per RightCapital's summary of the 2025 Kitces AdvisorTech study, eMoney holds 31% share, RightCapital about 25%, MoneyGuide 18.6% (down from 30.3% in 2021); advisors want tools easier to use without losing depth. MoneyGuide prioritizes Needs/Wants/Wishes and offers "What Are You Afraid of?" stress tests; eMoney lets advisors set a target probability; Income Lab tests 9,000+ couple claiming combinations and replays historical crashes.
**Confidence:** Moderate (market share from a vendor summary of a Tier 4 study). **Anchors:** [E55a, E55b, E55c, E55d, E55e, E35a, E35b, E35c, E36a, E36b, E37c, E37e, E37f, E34c, E34d]. **So what for a finance app:** essential-vs-discretionary spending and named stress scenarios are the professional features most transferable to first-timers.

**F18. Free historical-sequence calculators are the open, no-frills tier.** FIRECalc tests every start year since 1871 with a default 75/25 portfolio and 0.18% fee; FI Calc reports in first-year dollars and is donation-funded; Engaging Data overlays mortality tables, models spending flexibility, a fee input and an average tax rate, and lets users share inputs via URL. cFIREsim's open-source rewrite notes the live site is now closed-source. Engaging Data warns that historical frequencies are not probabilities and logged a June 2025 tax bug fix that lowers some success rates.
**Confidence:** High (Tier 3 own pages). **Anchors:** [E57a, E57b, E57c, E57d, E57h, E27a, E27b, E27c, E27d, E65a, E66a, E66b, E66d, E66f, E66g]. **So what for a finance app:** a free tool can match the FIRE calculators on rigor and beat them on guidance for first-timers.

**F19. AI-native entrants split numbers from language.** Origin launched an SEC-regulated AI advisor (announced 2025-09-09) where LLMs interpret and deterministic engines compute, with a hallucination disclosure, a suitability questionnaire, and zero-retention agreements with model vendors. Boldin AI updates the plan; RightCapital has the Iris planning agent; Income Lab's "Penny" uses deterministic engines; Kubera and Ghostfolio expose data to AI agents (Ghostfolio via an experimental MCP server). Lunch Money advertises human support with no chatbots; Copilot says it does not train external AI models on user data.
**Confidence:** High for what vendors state; claims of quality are Tier 5 and unverified. **Anchors:** [E51a, E51b, E51c, E51d, E51e, E51f, E21b, E34a, E37d, E62d, E60c, E46b, E61a]. **So what for a finance app:** if AI is ever added, the math stays in the deterministic engine and the model only explains.

**F20. Almost every leading tool stores data in its cloud or requires account linking; no-account, local-only planning is rare.** Monarch says apps are only useful when synced to all accounts; Origin and Rocket Money are aggregation-first; Empower gates its dashboard on linking; ProjectionLab avoids linking but stores plans in Firestore. Actual Budget is the one tool in this set that calls itself a local app. SOA flagged security of financial data sent over the internet; AARP and The College Investor screened out tools asking too much data or requiring accounts; SSA praised tools needing no account.
**Confidence:** High. **Basis:** consensus. **Anchors:** [E42b, E51e, E63a, E13b, E11h, E17b, E18a, E47a, E1q, E14b, E12d, E7j, E33c]. **So what for a finance app:** local-only, no-account is a defensible differentiator that evaluators already value.

**F21. "You are not the product" is now a standard trust claim among paid tools.** ProjectionLab, Lunch Money, YNAB, Kubera, Copilot and MaxiFi each state they do not sell data or products and earn from subscriptions; White Coat Investor wants tools "devoid of nudging advertisements".
**Confidence:** High (vendor self-description; Tier 3 for the stated policy). **Anchors:** [E15h, E16a, E46c, E43g, E62e, E61a, E33b, E13a, E13c]. **So what for a finance app:** a free tool must state its business model (none) as plainly as paid tools state theirs.

**F22. Budgeting leaders cluster around $95-$110/yr subscriptions with bank sync.** Monarch Core $99.99/yr (Plus $199.99 adds forecasting); YNAB $109/yr with up to six sharers; Tiller $99/yr; Lunch Money $100/yr; Copilot $95/yr per NerdWallet, with "no tiers" per its own page; Rocket Money is free with a paid tier and a bill-negotiation concierge; Simplifi supports multiple budgeting methods and daily left-to-spend. Monarch's default Flex budgeting uses three buckets (fixed, non-monthly, flexible). Kiplinger names YNAB best overall and Honeydue best for couples.
**Confidence:** High for vendor prices; Moderate for review rankings. **Anchors:** [E42a, E42d, E42e, E43a, E43b, E45a, E46a, E53l, E61b, E63b, E63c, E63d, E44a, E44b, E53h, E52a, E52b]. **So what for a finance app:** a three-bucket spending model has mainstream precedent (Monarch Flex) beyond Sethi.

**F23. Open-source and local-first finance is active for budgeting and portfolio tracking, thin for planning.** Actual Budget (local app, optional end-to-end encryption, actively maintained), Firefly III (self-hosted manager), Ghostfolio (AGPLv3 portfolio tracker with import/export) are alive; Maybe's repository is no longer maintained; cFIREsim's live site is closed-source.
**Confidence:** High. **Anchors:** [E47a, E47b, E47f, E47h, E48a, E60a, E60b, E60d, E49a, E65a]. **So what for a finance app:** no maintained open, local-first retirement planner appeared in this sweep (see Unverified leads for tools not checked).

**F24. User sentiment (Tier 5 color only): stickiness, cost and plain-language gaps dominate.** NerdWallet's Reddit summary: the best app is the one you keep using, many quit within weeks or months, YNAB's main caveat is cost, spreadsheets remain the free alternative. Engaging Data commenters ask for couples, fixed (non-COLA) pensions, clarity on pre- vs post-tax spending, allocation validation, and color schemes that work for red/green color blindness, and praise spending flexibility.
**Confidence:** Low (Tier 5, self-selected). **Anchors:** [E53d, E53e, E53f, E53g, E66h, E66i, E66j, E66k, E66l, E66m, E61c]. **So what for a finance app:** these are hypotheses for the UX and accessibility domains, not standards on their own.

**F25. Income-stream flexibility separates capable tools: COLA vs. fixed pensions and time-bounded expenses.** SOA notes some programs cannot apply COLAs to pensions or handle expenses lasting a few years (such as college); Engaging Data added fixed-nominal streams and time-bounded income/expense streams after user requests.
**Confidence:** Moderate. **Basis:** SOA Tier 2 plus one Tier 3 tool. **Anchors:** [E1u, E1z, E66j, E11l]. **So what for a finance app:** pensions need a COLA toggle and the spending model needs dated streams.

**F26. A minority of vendors adopt explicitly behavioral, calm framing.** Kubera markets "do nothing" in downturns; Actual says it helps users learn instead of dictating; YNAB's method copy is "without guilt", while its pricing page says "You're bad at money (but not a bad person)".
**Confidence:** Low (marketing copy). **Anchors:** [E62c, E47c, E43d, E43e]. **So what for a finance app:** Housel-style calm framing has precedent but is not yet a category norm, so it can differentiate.

## Feature matrix

Legend: Y = vendor docs confirm (anchor); N = vendor docs say no or a reviewer reports absence; Paid = paid tier only; ? = not verified in frozen sources. Abbreviations: PL ProjectionLab; RQC Fidelity Retirement Quick Check methodology (2015); RIC T. Rowe Price Retirement Income Calculator; Adv = advisor platforms (RightCapital / MoneyGuide / eMoney).

| Capability | PL | Boldin | Empower | Fidelity RQC | T. Rowe RIC | Schwab | MaxiFi | FIRECalc / FI Calc | Income Lab | Adv | Monarch | YNAB | Actual | Origin |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Entry price (2026-12-01) | Free; $129/yr Premium (E11f, E12g) | Free; $168/yr (E21a) | Free (E53m) | ? | Free (E12h) | ? | $109/yr+ (E32a) | FI Calc donations (E27c) | ? | Trial (E34b) | $99.99/yr (E42a) | $109/yr (E43a) | Open source (E47a) | ? |
| No account linking needed | Y (E15a, E17a) | Y; linking paid (E21e) | N, gated (E13b, E11h) | Fidelity accounts default in (E31q) | ? | ? | Y, no SSN (E33c) | ? | ? | Linking offered (E34d, E35d) | N, sync-first (E42b) | Optional (E53p) | Y, local (E47a) | N (E51e) |
| Data location | Cloud Firestore (E17b) | ? | ? | Shared across Fidelity tools (E31r) | Saved profile (E39m) | ? | ? | ? | ? | ? | ? | ? | Local, optional E2E sync (E47f) | Cloud (E51f) |
| Export / delete | Y (E17c) | Paid (E21l) | ? | ? | ? | ? | PDF/Excel (E32g) | URL share (Engaging Data, E66f) | ? | ? | ? | ? | Y (E47b) | ? |
| Stochastic or historical success rate | Y (E20d, E20e) | Paid; 1,000 runs (E21i, E22a) | Y (E11c, E54d) | Y; 250+ runs (E31a) | Y; 1,000 runs (E38a) | ? | Premium (E32f) | Historical (E57a, E27a) | Guardrails (E37a) | Y (E36a, E41b) | Forecast, Plus (E42d) | N | N | ? |
| Headline display | Median + worst 10% (E20b) | Median, 10th/90th (E22c, E22d) | Low/med/high (E54a) | 90% "Poor" + 50% (E31d) | Above/In/Below zone (E39s) | Savings needed vs. shortfall (E25e) | Affordable spending (E33f) | % of history that worked (E57h, E27d) | Spending + triggers (E37a) | Target probability (E36a) | n/a | n/a | Net worth, cash flow (E47e) | Health Score (E50a) |
| Today's-dollar output | ? | ? | ? | Explained (E31f) | ? | ? | ? | First-year dollars (E27b) | ? | ? | n/a | n/a | n/a | ? |
| Couples / partner | Y (E15d) | Spouse SS (E21c) | ? | Partner (E31s); Score single (E14d) | Spouse (E38e) | Single (E14e) | Spouse death (E32j) | ? | Couple claiming (E37c) | ? | Household member (E53o) | Up to 6 (E43b) | ? | Partner (E50b) |
| Taxes modeled | Y (E15c, E15f) | Paid (E21f) | ? | Fed/state/local (E31i) | Fed/state; SS 85% taxable (E39c, E39f) | ? | Fed/state/FICA (E32b) | ? | ? | Y (E34c, E35e) | ? | ? | ? | ? |
| Social Security | Claim age input (E11g) | Explorer (E21c) | ? | Estimated or SSA figure (E31j, E31p) | Assumed at 70 (E39n) | Manual or auto (E25c) | Maximizer (E32e) | Entered by user (E57g) | 9,000+ combos (E37c) | Optimization (E34e, E35f) | n/a | n/a | n/a | ? |
| What-if scenarios | Y (E15b) | Y (E21k) | Side-by-side (E30a, E54b) | ? | Play Zone (E39l) | Y (E25f) | Unlimited (E33e) | Optional tabs (E57i) | Crash replays (E37e) | Sliders, stress (E35b, E35c) | ? | ? | ? | Life decisions (E51g) |
| Budget / spending tracking | ? | ? | Y (E53n) | n/a | n/a | n/a | Y (E32i) | n/a | n/a | Budgeting (E34g) | Y | Y (E43e) | Y (E47a) | Y (E50b) |
| AI assistant | ? | Y (E21b) | ? | ? | ? | ? | ? | N | Penny (E37d) | Iris (E34a) | ? | ? | ? | AI advisor (E51a) |
| Paid-advice upsell on tool | N stated (E15h) | Advisors $3,200 (E21g) | Y (E30b, E30c) | ? | Y (E39p) | Account CTA (E25d) | N (E33b) | N | n/a | n/a | N (E42c) | N (E43g) | N | AI RIA (E51a) |

Other tools checked (vendor page only): Lunch Money $100/yr, API, export, no chatbots (E46a, E46b, E46c); Tiller $99/yr spreadsheets (E45a); Simplifi multi-method budgets (E44a, E44b); Copilot no tiers, no data sale or AI training (E61a, E61b); Rocket Money free linking plus paid cancellation and bill negotiation (E63a-E63d); Kubera $250 or $2,500/yr net-worth balance sheet with AI-agent access (E62a, E62b, E62d, E62f); Firefly III (E48a); Ghostfolio (E60a-E60d); Maybe unmaintained (E49a); SSA calculators (E28a-E28e, E29a); AARP calculator (E56a-E56f); Vanguard disclaimers only (E26a, E26b); Wealthfront homepage shows savings and investing, no planning features in the frozen text (E64a, E64b).

## Tool teardowns

### ProjectionLab (consumer planner; reviewer favorite)
- Onboarding and price: free to start; Premium $129/yr reported by two reviewers (E15e, E11f, E12g). Vendor pricing page did not render a number.
- Inputs: income, expenses, investments, claim age, life expectancy (E11g, E11k); home purchase and goals (E15g).
- Presentation: Chance of Success with Line view showing median and worst 10% of trials; failures grouped by how early they occur (E20b, E20f). Copy says an 80% success rate means 20% of trials ran short "if you never changed course" (E20c).
- Methodology: historical replay, block bootstrap, or normal-distribution sampling; default seed repeats paths; ~1,000 trials usually enough; warns i.i.d. normal draws understate extremes (E20a, E20d, E20e, E19a, E19c, E19e).
- Household and tax: couples; federal brackets, IRMAA, ACA targeting; drawdown and contribution order (E15b, E15c, E15d, E15f).
- Data: no account linking, no account numbers, real name optional; cloud storage in Firestore; export and in-app delete; "never sell your data" (E17a-E17d, E16a, E18a). Help docs say tools should not be solely relied on (E59a).
- Gaps vs. first-timers: depth and jargon; WCI rated it near-perfect for DIY investors, a more experienced audience (E13f).

### Boldin (formerly NewRetirement)
- Onboarding and price: simple calculator under a minute; full planner 10-20 minutes (E14l, E14g). Basic free with 100+ inputs; PlannerPlus $168/yr after a 14-day trial with 250+ inputs (E21a, E21h). Boldin Advisors $3,200 flat fee (E21g).
- Presentation: Monte Carlo score = share of 1,000 runs with savings at or above $0 every year; median line with 10th and 90th percentiles; 90%+ suggests room to spend more, 20%+ failures suggest improving (E22a-E22f). Reframed as a "probability of needing to make adjustments" (E24a); recommends showing linear and Monte Carlo together (E24b).
- Methodology: monthly returns; switched to arithmetic mean to avoid double-counting volatility; single blended return and SD (E23b, E24c, E24d). Default withdrawal follows spending needs (E23a).
- Household, tax, SS: spouse claiming explorer; federal and state tax projection (paid) (E21c, E21f).
- Gating: Monte Carlo, adjustable assumptions and export are not in Basic (E21i, E21j, E21l). AI assistant can update the plan (E21b). Optional connected accounts (E21e).

### T. Rowe Price Retirement Income Calculator
- Onboarding and price: free, under five minutes, College Investor's best overall (E12e, E12h).
- Inputs: gender, age, marital status, state, income, balances, allocation; prefills for known clients (E39c, E39m).
- Presentation: Confidence Score from 1,000 simulations; Above / In / Below Confidence Zone, zone 80-95% (45+) or 70-95% (44 and under); Play Zone what-ifs (E38a, E39a, E39b, E39s, E39l). Advises aiming for good, not perfect (E38f).
- Methodology (doc code 2/25): inflation 3%; horizon to 92/94 from SOA data; SS assumed at 70, 85% taxable; federal and state progressive tax; no Roth modeling; returns exclude fees; results vary with each use; constant expenses (E39d, E39e, E39f, E39g, E39j, E39n, E39o, E38c). Success = all goals funded with at least $1 left (E39i).
- Upsell: suggests T. Rowe Price Advisory Services (E39p).

### Fidelity (Retirement Quick Check methodology, updated April 2015; the Retirement Score's own methodology was not frozen)
- Inputs: SS estimated from birth date, latest income and retirement age, or the user's SSA estimate (E31p, E31j). Retirement Score: six questions, one person only (E14h, E14d).
- Presentation: at least 250 simulations; shows 90% ("Poor market") and 50% confidence; suggests 90%+ success; red/yellow/green coding (E31a-E31e, E31o). Explains today's-dollar translation (E31f).
- Disclosure: "Who Should Not Use the Tool"; hypothetical, no guarantees; fees not reflected; federal/state/local taxes estimated (E31k, E31l, E31h, E31i).
- Data: Fidelity accounts included by default and shared with other Fidelity tools (E31q, E31r).

### Empower Retirement Planner
- Onboarding: free; reviewers name it best free tool but it pulls data from linked accounts and WCI could not proceed without banking information (E53m, E11h, E13b).
- Presentation: Monte Carlo with thousands of scenarios and a low/medium/high probability ranking; side-by-side scenario comparison (E54a, E54b, E54d, E30a).
- Methodology page: not frozen. Rule-of-thumb copy: 70-80% income replacement (E54c).
- Upsell: advisory services for a fee; professionals ready to create your plan (E30b, E30c).

### MaxiFi Planner (Kotlikoff)
- Price: $109/yr Standard; Premium adds Monte Carlo of living standard and Roth optimizer; up to $359/yr (E32a, E32f).
- Approach: computes affordable spending each year instead of a target (E33a, E33d, E33f).
- Coverage: federal, state and FICA taxes, 2025 tax law, SS maximization, 529s, life-insurance suggestions, budget tracking, PDF/Excel export (E32b-E32j).
- Data: no SSN or ID required; no data sale, no products (E33b, E33c).

## Standards candidates

| ID | Standard | How to verify | Priority | Anchors |
|---|---|---|---|---|
| CMP-01 | A retirement planner MUST ask for current age, retirement age, current savings, ongoing contributions, expected return, inflation, retirement spending, Social Security and pension income, and planning horizon. | Walk the flow; list every input; confirm each of the nine is present (default allowed). | Must | E1h, E10b, E25b, E56c, E39c |
| CMP-02 | The app SHOULD produce a first complete result within about five minutes for a new user using defaults, with deeper inputs optional. | Timed first-run test with three novice testers; median time to first "your number". | Should | E7a, E11b, E12c, E12e, E14l, E10c |
| CMP-03 | The app MUST display every assumption behind a result (return, inflation, fees, horizon, withdrawal rate, tax treatment) on or one click from the result screen. | On Steps 3-5, find each assumption's value from the result view. | Must | E7f, E7o, E4c, E12a, E19b, E31g, E14a |
| CMP-04 | Any success rate MUST define success in words, be labeled a model estimate, and never be called a guarantee. | Grep UI copy for "guarantee"/"will"; check success-rate label text includes definition. | Must | E1i, E19e, E22b, E39i, E66b |
| CMP-05 | Default return and claiming assumptions MUST be conservative, and user returns above a stated ceiling MUST trigger a visible caution. | Enter 12% return; confirm warning. Confirm default SS age is not 70. | Must | E1b, E7e, E7h, E14c, E40d, E56f |
| CMP-06 | Projections MUST net investment fees from returns or provide a fee (expense ratio) input, and say which. | Look for fee input or copy stating returns are net of fees; check engine applies it. | Must | E1c, E31h, E39g, E57b, E66d |
| CMP-07 | The Social Security input MUST accept the user's own SSA estimate and link to the SSA estimator. | Inspect SS field helper text for SSA link and "enter your estimate" copy. | Must | E1d, E1x, E7l, E14j, E25c, E31j, E28a |
| CMP-08 | The horizon input SHOULD offer longevity guidance (life-expectancy source by age and sex), and results SHOULD be viewable for at least two alternative end ages. | Check helper copy cites a longevity source; change horizon and confirm results show alternatives. | Should | E1j, E1m, E28c, E39e, E56e, E66c |
| CMP-09 | A household planner SHOULD model a second adult (age, income, SS) and a survivor scenario. | Look for partner inputs and a survivor case in results. | Should | E1f, E1y, E14d, E15d, E21c, E38e |
| CMP-10 | Every headline figure MUST state whether it is pre-tax or after-tax; the app SHOULD model at least an average tax rate on withdrawals. | Inspect Step 3/5 headline labels for "pre-tax"; look for tax-rate input. | Must | E1r, E5d, E14f, E31i, E39f, E32b, E66l |
| CMP-11 | The app MUST show a suitability statement (who it is for and not for) and an educational-not-advice disclaimer near results. | Find both texts on the landing or results screen. | Must | E1e, E7m, E31k, E26a, E56d, E9d, E39q |
| CMP-12 | Inputs MUST be validated with inline messages (age order, non-negative amounts, allocations summing to 100%). | Enter retirement age below current age, negative spending, 105% allocation; confirm messages. | Must | E1g, E1w, E66i |
| CMP-13 | The app SHOULD present named stress scenarios (early market crash, retiring earlier than planned, death of a spouse) without requiring the user to build them. | Results include at least one prebuilt stress case. | Should | E1k, E2a, E2b, E7t, E35c, E37e |
| CMP-14 | Each step SHOULD teach in context: link to a plain explanation and show historical ranges for return and inflation inputs. | Check each input group has an explanation and range. | Should | E1n, E9f |
| CMP-15 | Headline amounts MUST be shown in today's dollars with future dollars labeled as such. | Inspect Step 3/5 headlines for "today's dollars" and a labeled nominal value. | Must | E7d, E27b, E28b, E31f |
| CMP-16 | Definitions SHOULD sit beside the input they explain (tooltip or helper text), not on a separate page. | Every input has adjacent helper text. | Should | E7i, E12f |
| CMP-17 | The app SHOULD prefill sample defaults so a result is visible before entry, and offer live what-if controls on the result screen. | Load fresh (cleared storage); a result renders; adjust a slider on results and see update. | Should | E7k, E39l, E35b, E33e, E54b, E25f |
| CMP-18 | Beside any success rate the app SHOULD report how failures happen (earliest depletion year or shortfall size) and frame failure as needing adjustment. | Results show depletion timing or shortfall depth alongside the percentage. | Should | E8b, E20c, E20f, E24a, E37b |
| CMP-19 | The app COULD model spending flexibility (a percentage cut when the portfolio falls below a threshold). | Look for a flexibility input that changes the simulation. | Could | E8c, E33d, E37a, E66g, E11d |
| CMP-20 | The app COULD split retirement spending into essential and discretionary and report whether guaranteed income covers essentials. | Look for the split and an income-floor message. | Could | E35a, E9g |
| CMP-21 | Users MUST be able to export their full plan in an open format and delete all stored data from within the app. | Find export (JSON/CSV) and a "clear my data" control; confirm localStorage is empty after delete. | Must | E17c, E46a, E47b, E60b, E32g |
| CMP-22 | If AI features exist, all figures MUST come from the deterministic engine and the UI MUST disclose that AI text can be wrong. | Inspect AI responses for numbers not traceable to engine outputs; check disclosure copy. | Should | E37d, E51b, E51c |
| CMP-23 | Progress SHOULD persist across steps and sessions, with a reset and undo for destructive edits. | Reload mid-flow; confirm state; test reset/undo. | Should | E47d, E57d |
| CMP-24 | A family-finance app COULD let partners share a plan while keeping individual accounts private. | Look for per-person visibility controls. | Could | E52c, E53b, E43b, E62b |
| CMP-25 | Budget features SHOULD plan forward (future months, goals), not only categorize past transactions. | Confirm a forward plan view exists. | Should | E53a, E42d |
| CMP-26 | The app MUST work fully without linking any bank or brokerage account; any sync MUST be opt-in. | Complete the full flow with no external connections; inspect network calls. | Must | E17a, E53c, E53p, E13b, E12d, E14b |
| CMP-27 | The app COULD produce a printable or shareable plan summary that contains no data the user did not choose to include. | Generate summary; inspect contents. | Could | E21e, E32g, E66f |
| CMP-28 | Pension and other income SHOULD carry a per-stream COLA toggle (inflation-indexed or fixed nominal), with SS fixed to full CPI indexing. | Check income inputs for the toggle; verify SS grows with inflation in engine. | Should | E1u, E1s, E66j |
| CMP-29 | The spending model SHOULD support time-bounded income and expense streams (start and end ages). | Add a college expense for ages 50-54; confirm it affects only those years. | Should | E1z, E11l |
| CMP-30 | The app SHOULD publish a dated methodology page and log any change that alters results. | Find methodology page with a date and change log. | Should | E66a, E31m, E24c |

## Perfect-app implications

Capabilities and defaults:
- Input spine of nine fields (CMP-01) with sourced defaults: inflation 3% is the T. Rowe Price default (E39d) and inside SOA's observed 2.3-4.6% range (E1l); a fee default near FIRECalc's 0.18% (E57b) or an explicit fee input (CMP-06).
- Results in today's dollars with a labeled nominal value (E7d, E31f); a success rate from about 1,000 trials (E19a, E22a, E38a) shown with median and a 1-in-10 downside line (E20b, E22c, E22d), plus earliest-failure timing (E20f).
- SS: accept the user's SSA estimate, link to SSA, full CPI indexing (E1x, E7l, E1s).
- Horizon: longevity guidance and multiple end ages (E1j, E1m).
- Household: partner and survivor (E1f, E15d); COLA toggle per pension (E1u); dated streams (E1z).
- Stress cases prebuilt (E1k, E35c, E37e) and spending flexibility as the honest response to failure (E8c, E66g).
- Export and delete (E17c, E47b); no account and no linking (E17a, E14b).
- Free Monte Carlo, free assumption control and free export: the three things Boldin's free tier withholds (E21i, E21j, E21l).

Flow: quick result first (six-question and under-five-minute precedents, E14h, E12e), then depth; sample defaults render a result before entry (E7k); definitions beside inputs (E7i).

White space for a free, no-account, local-only, coach-style tool:
- Local-only planning: among the tools frozen, only Actual Budget describes itself as local, and it is a budgeting app (E47a); ProjectionLab is cloud-hosted (E17b).
- Neutral coaching: every brokerage tool frozen carries a product or advice upsell (E25d, E30b, E39p, E64b); a free tool with nothing to sell can be the neutral reference SSA describes as missing in for-profit tools (E7g).
- First-timer depth: reviewers reward usability (E12c) and the evaluators reward assumptions, SS accuracy and validation (E1, E7); the deep tools are built for experienced DIY investors (E13f).

Anti-features (refuse):
- Product or account CTAs beside results (E25d, E13c, E5a).
- Forced account aggregation or data-gated results (E13b, E12d, E14b).
- Suggesting more portfolio risk to fix a shortfall (E1o).
- Paywalling the risk view (E21i).
- False precision: deterministic single paths presented as the answer (E1i), unexplained success thresholds (E40c), or a bare pass/fail stamp (E24a).
- Default claiming at 70 or other optimistic defaults (E7h, E1b).
- Shame-based copy (contrast YNAB's "bad at money", E43d, with the calm framing of E62c and E47c).

## Where the evidence disagrees with this app's canonical.md

1. **§9 Sources, Fidelity citation.** The URL canonical cites (fidelity.com/planning/retirement/pdf/rqc_methodology.pdf) is the Retirement Quick Check methodology, "Updated April 2015" (E31m), not a Retirement Score methodology. The phrase "significantly below average market" does not appear in that document; it uses "Poor" market at the 90% confidence level (E31b, E31e) and suggests 90%+ success (E31c). The substance of §10.7 (headline judged in a ~10th-percentile market) holds; the citation and quoted phrase need correcting.
2. **§9 Sources, Empower precedent.** Canonical cites Empower as precedent for a median plus 10th-percentile display. Frozen Empower text shows a low/medium/high probability ranking and side-by-side scenarios (E54a, E54b) and no percentile display. ProjectionLab (E20b) and Boldin (E22c, E22d) do confirm the median-plus-10th display and can replace the Empower citation.
3. **§10.7 healthy zone 75-90%.** Supported by MoneyGuidePro (Tier 5 relay, E41a) and Schwab via Morningstar (E40a); Boldin's "90%+ suggests room to spend more" supports the "above the zone" message (E22e). But T. Rowe Price uses 80-95% for ages 45+ and 70-95% for 44 and under (E39a, E39b), Fidelity suggests 90%+ (E31c), and Morningstar argues any threshold is a convention (E40c). Canonical should present 75-90% as one professional convention and cite the range of practice.
4. **§10.3 N = 1,000, seeded.** Confirmed: 1,000 trials is the common standard (E19a, E22a, E38a, E41b), and ProjectionLab's default also repeats paths (E20a). T. Rowe Price takes the opposite choice (results vary with each use, E39j). Canonical holds.
5. **§10.1 i.i.d. lognormal and §10.8 bootstrap.** ProjectionLab's own glossary says independent normal draws understate extremes and it offers block bootstrap (E19c, E20e); SOA found extreme declines under-represented in Monte Carlo models (E1t). This supports shipping §10.8.
6. **§3 return chips and fees.** Canonical has no fee term. SOA lists ignored fees as overstating returns (E1c); T. Rowe Price discloses returns exclude fees (E39g); FIRECalc defaults to a 0.18% fee (E57b). Gap: add a fee input or state that the 5/7/9% chips are net of fees.
7. **§2 tax caveat.** Canonical states all figures are pre-tax and declines to model tax. That is honest labeling and passes CMP-10's MUST, but every leading planner frozen here models tax in some form (E31i, E39c, E32b, E15c), and SOA lists ignored taxes as a reason consumer tools overstate resources (E1r). A single average-tax-rate input (as Engaging Data uses, E66a) would close most of the gap without a full tax engine.
8. **§2 pension COLA.** Canonical holds pension and other income flat nominal with no toggle. SOA treats inability to apply pension COLAs as a program limitation (E1u), and users ask for both modes (E66j). The conservative default holds; a per-stream toggle is the evidence-backed refinement (CMP-28). Canonical's full-CPI SS indexing matches SOA's legal point (E1s).
9. **§2 inflation 3%.** Confirmed by T. Rowe Price's default (E39d) and within SOA's observed range (E1l).
10. **§2 display convention (today's dollars).** Confirmed by SSA's finding that users misread future dollars (E7d), FI Calc (E27b) and Fidelity (E31f).
11. **"Your number" framing.** The app's central metric is the target-based method Kotlikoff criticizes (E8a, E8b). The critique is from a vendor of the alternative (E8e), and Rob Berger keeps both approaches (E11i). Canonical can keep the number if results add failure depth and spending flexibility (CMP-18, CMP-19).
12. **§8 honest labeling and no advice.** Consistent with every consumer tool's disclaimers (E26a, E26b, E56d, E31l). Holds.

## Contradictions and open questions

- **Dorman et al. tool count:** SSRN abstract (latest revision) says 41 tools (E3b); the 2016 op-ed and SSA summary say 36 (E4a, E7b, E6b). The full paper is paywalled; treat 30% adequate as the 2016-version figure.
- **Success-rate target:** 75-90% (MoneyGuidePro, Schwab), 80-95% / 70-95% (T. Rowe Price), 90%+ (Fidelity), 95% default (one calculator per Morningstar, E40b). No independent study settles it (E9e, E40c).
- **Seeded vs. varying simulations:** ProjectionLab fixes paths (E20a); T. Rowe Price varies (E39j). Both are defensible; the app's choice should be stated in UI copy.
- **More inputs vs. accuracy:** SSA says more inputs give more comprehensive information (E7c), while SOA warns more income detail can inflate success rates (E1v). Open question for the UX domain: which extra inputs improve accuracy for first-timers.
- **Survivor spending ratio:** 62.5% vs. 80% across programs (E1y). Cross-domain lead for 03-family-household-finance.
- **Withdrawal rate vs. success target (Morningstar, E40e, E40g):** 4.0% at 90% success and 3.7% at 95% in one calculator. Cross-domain lead for 01-retirement-income-science to check canonical §1 brackets.
- **Accessibility:** a Tier 5 comment flags red/green-only charts in a popular calculator (E66h). Lead for 06-accessibility-inclusive-design.
- **AI advice regulation:** Origin's RIA structure and suitability questionnaire (E51a, E51d) are leads for 08-trust-regulation-disclosure.
- **Open question:** time-to-first-result figures come from reviewers, not vendor telemetry; no frozen source measured completion or abandonment rates for planning tools (NerdWallet's quitting claim is Tier 5, E53g).

## Unverified leads

- Pralana, Honeydue, Betterment retirement planning, Empower personal dashboard, Kubera pricing page, Rocket Money premium page, cfiresim.com: probe returned unusable content; not frozen.
- Wirecutter budgeting-app review, Kitces consumer-tool review, Morningstar US calculator review, Bogleheads wiki calculator page: probe unusable or not located; not frozen.
- Zeta and Playbook: not searched within budget.
- ProjectionLab price from the vendor page (JS-rendered; reviewer price used, Tier 5).
- Origin and Copilot prices from vendor pages (Copilot price from NerdWallet only, E53l).
- Fidelity's current Retirement Score methodology and Empower's Monte Carlo methodology: not located as frozen documents.
- Turner and Witte full report and Dorman et al. full paper (paywalled or not fetched); conclusions here rest on the highlights, executive summary, abstract and secondary summaries.
- Vanguard Retirement Income Calculator internals: tool is JS-rendered; only disclaimers frozen (E26a, E26b).
- Monarch household collaboration from vendor docs (only a review mentions household member at no extra cost, E53o; attribution in that review is unverified).
- Origin's claimed CFP-exam score (vendor claim, unverified).
- Copilot's App Store rating and Rocket Money member count appear on vendor pages; not used.

## Evidence

| ID | cached path | source_url | fetched_at | tier | level | what it supports |
|---|---|---|---|---|---|---|
| E1 | ~/Desktop/BRAIN/.webread_cache/www.soa.org/globalassets-assets-files-research-projects-research-pen-retire-planning-soft-hi-3d5b4c9a.md | https://www.soa.org/globalassets/assets/files/research/projects/research-pen-retire-planning-soft-highlights.pdf | 2026-12-01 | 2 | full-text | Turner and Witte 2009 highlights: 18 findings (F1-F6, F25) |
| E2 | ~/Desktop/BRAIN/.webread_cache/www.soa.org/globalassets-assets-files-research-projects-research-pen-retire-planning-soft-exec.pdf.md | https://www.soa.org/globalassets/assets/files/research/projects/research-pen-retire-planning-soft-exec.pdf | 2026-12-01 | 2 | full-text | early retirement risk, behavioral finance (F4, F6) |
| E3 | ~/Desktop/BRAIN/.webread_cache/web.archive.org/web-20261030233554-https-papers.ssrn.com-sol3-papers.cfm__abstract_id-2732927.md | https://papers.ssrn.com/sol3/papers.cfm?abstract_id=2732927 | 2026-12-01 | 2 | abstract-only | Dorman et al. abstract (F7) |
| E4 | ~/Desktop/BRAIN/.webread_cache/www.cnbc.com/2016-05-08-using-a-free-online-retirement-calculator-be-cautious.html.md | https://www.cnbc.com/2016/05/08/using-a-free-online-retirement-calculator-be-cautious.html | 2026-12-01 | 4 | full-text | co-author op-ed, 30% figure (F7) |
| E5 | ~/Desktop/BRAIN/.webread_cache/www.planadviser.com/how-reliable-are-common-retirement-planning-tools.md | https://www.planadviser.com/how-reliable-are-common-retirement-planning-tools/ | 2026-12-01 | 5 | full-text | recommended input list, conflicted defaults (F7, F8) |
| E6 | ~/Desktop/BRAIN/.webread_cache/www.cxoadvisory.com/strategic-allocation-adequacy-of-publicly-available-retirement-planning-tools.md | https://www.cxoadvisory.com/strategic-allocation/adequacy-of-publicly-available-retirement-planning-tools/ | 2026-12-01 | 5 | full-text | input-coverage statistics (F7) |
| E7 | ~/Desktop/BRAIN/.webread_cache/web.archive.org/web-20260608083949-https-www.ssa.gov-policy-docs-rsnotes-rsn2016-03.html.md | https://www.ssa.gov/policy/docs/rsnotes/rsn2016-03.html | 2026-12-01 | 2 | full-text | SSA comparison of six tools (F3, F8, F9) |
| E8 | ~/Desktop/BRAIN/.webread_cache/people.bu.edu/kotlikof-New-20Kotlikoff-20Web-20Page-Economics-20Approach-20to-20Fin-20Planning-d22c52a0.md | https://people.bu.edu/kotlikof/New%20Kotlikoff%20Web%20Page/Economics%20Approach%20to%20Fin%20Planning.pdf | 2026-12-01 | 2 | full-text | critique of conventional planning (F10) |
| E9 | ~/Desktop/BRAIN/.webread_cache/www.financialplanningassociation.org/article-journal-AUG11-how-improve-retirement-income-planning-software-mid-market.md | https://www.financialplanningassociation.org/article/journal/AUG11-how-improve-retirement-income-planning-software-mid-market | 2026-12-01 | 4 | full-text | InFRE studies, open questions (F1) |
| E10 | ~/Desktop/BRAIN/.webread_cache/crr.bc.edu/retirement-calculators-3-good-options.md | https://crr.bc.edu/retirement-calculators-3-good-options/ | 2026-12-01 | 4 | full-text | CRR picks (F11) |
| E11 | ~/Desktop/BRAIN/.webread_cache/robberger.com/best-retirement-calculators.md | https://robberger.com/best-retirement-calculators/ | 2026-12-01 | 5 | full-text | review, prices, affiliate disclosure (F12, F16) |
| E12 | ~/Desktop/BRAIN/.webread_cache/thecollegeinvestor.com/44829.md | https://thecollegeinvestor.com/44829/ | 2026-12-01 | 5 | full-text | 2026 review rubric (F12) |
| E13 | ~/Desktop/BRAIN/.webread_cache/www.whitecoatinvestor.com/best-retirement-calculators-2025.md | https://www.whitecoatinvestor.com/best-retirement-calculators-2025/ | 2026-12-01 | 5 | full-text | 2025 review rubric (F12, F21) |
| E14 | ~/Desktop/BRAIN/.webread_cache/www.aarp.org/publications-bulletins-aarp-bulletin-november-2024-page9.md | https://www.aarp.org/publications/bulletins/aarp-bulletin-november-2024/page9/ | 2026-12-01 | 4 | full-text | AARP test of 12+ calculators (F5, F12, F14) |
| E15-E20, E59 | ~/Desktop/BRAIN/.webread_cache/projectionlab.com/ (index, pricing, security, help-data-security, financial-terms-monte-carlo-simulation, help-run-chance-of-success, help) | https://projectionlab.com/ (and subpages) | 2026-12-01 | 3 | full-text | ProjectionLab teardown (F13, F15, F20) |
| E21 | ~/Desktop/BRAIN/.webread_cache/www.boldin.com/retirement-pricing.md | https://www.boldin.com/retirement/pricing/ | 2026-12-01 | 3 | full-text | Boldin tiers and gating (F16) |
| E22 | ~/Desktop/BRAIN/.webread_cache/help.boldin.com/en-articles-5805671-boldin-s-monte-carlo-simulation.md | https://help.boldin.com/en/articles/5805671-boldin-s-monte-carlo-simulation | 2026-12-01 | 3 | full-text | Boldin Monte Carlo display (F15) |
| E23 | ~/Desktop/BRAIN/.webread_cache/help.boldin.com/en-articles-11452478-financial-planning-methods.md | https://help.boldin.com/en/articles/11452478-financial-planning-methods | 2026-12-01 | 3 | full-text | Boldin methods |
| E24 | ~/Desktop/BRAIN/.webread_cache/www.boldin.com/retirement-understanding-boldins-monte-carlo-simulation-what-it-is-why-it-matter-67f164bd.md | https://www.boldin.com/retirement/understanding-boldins-monte-carlo-simulation-what-it-is-why-it-matters/ | 2026-12-01 | 3 | full-text | adjustment framing, arithmetic mean (F10, F15) |
| E25 | ~/Desktop/BRAIN/.webread_cache/www.schwab.com/retirement-planning-tools-retirement-calculator.md | https://www.schwab.com/retirement-planning-tools/retirement-calculator | 2026-12-01 | 3 | full-text | Schwab inputs and CTA (F8) |
| E26 | ~/Desktop/BRAIN/.webread_cache/investor.vanguard.com/tools-calculators-retirement-income-calculator.md | https://investor.vanguard.com/tools-calculators/retirement-income-calculator | 2026-12-01 | 3 | full-text | Vanguard disclaimers |
| E27 | ~/Desktop/BRAIN/.webread_cache/ficalc.app/index.md | https://ficalc.app/ | 2026-12-01 | 3 | full-text | FI Calc (F18) |
| E28 | ~/Desktop/BRAIN/.webread_cache/web.archive.org/web-20261130113423-https-www.ssa.gov-benefits-calculators.md | https://www.ssa.gov/benefits/calculators/ | 2026-12-01 | 2 | full-text | SSA calculators (F3, F6) |
| E29 | ~/Desktop/BRAIN/.webread_cache/web.archive.org/web-20261121105059-https-www.ssa.gov-OACT-quickcalc.md | https://www.ssa.gov/OACT/quickcalc/ | 2026-12-01 | 2 | full-text | Quick Calculator rough estimate (F3) |
| E30 | ~/Desktop/BRAIN/.webread_cache/www.empower.com/retirement-planner.md; .../tools-retirement-planner.md | https://www.empower.com/retirement-planner | 2026-12-01 | 3 | full-text | Empower upsell, scenarios (F8) |
| E31 | ~/Desktop/BRAIN/.webread_cache/web.archive.org/web-20250303191208-https-www.fidelity.com-planning-retirement-pdf-rqc_methodology.pdf.md | https://www.fidelity.com/planning/retirement/pdf/rqc_methodology.pdf | 2026-12-01 | 3 | full-text | Fidelity RQC methodology 2015 (F15, canonical) |
| E32 | ~/Desktop/BRAIN/.webread_cache/www.maxifi.com/pricing.md | https://www.maxifi.com/pricing | 2026-12-01 | 3 | full-text | MaxiFi tiers (F16) |
| E33 | ~/Desktop/BRAIN/.webread_cache/www.maxifi.com/index.md | https://www.maxifi.com/ | 2026-12-01 | 3 | full-text | MaxiFi approach and data stance (F10, F21) |
| E34 | ~/Desktop/BRAIN/.webread_cache/www.rightcapital.com/pricing.md; .../features.md | https://www.rightcapital.com/pricing/ | 2026-12-01 | 3 | full-text | RightCapital modules (F17) |
| E35 | ~/Desktop/BRAIN/.webread_cache/www.moneyguidepro.com/ifa.md | https://www.moneyguidepro.com/ifa/ | 2026-12-01 | 3 | full-text | MoneyGuide features (F17) |
| E36 | ~/Desktop/BRAIN/.webread_cache/emoneyadvisor.com/products.md | https://emoneyadvisor.com/products/ | 2026-12-01 | 3 | full-text | eMoney (F17) |
| E37 | ~/Desktop/BRAIN/.webread_cache/incomelaboratory.com/index.md | https://incomelaboratory.com/ | 2026-12-01 | 3 | full-text | Income Lab guardrails, AI (F10, F17, F19) |
| E38 | ~/Desktop/BRAIN/.webread_cache/www.troweprice.com/en-us-insights-how-monte-carlo-analysis-could-improve-your-retirement-plan.md | https://www.troweprice.com/en/us/insights/how-monte-carlo-analysis-could-improve-your-retirement-plan | 2026-12-01 | 3 | full-text | T. Rowe Price RIC (F15) |
| E39 | ~/Desktop/BRAIN/.webread_cache/www.troweprice.com/content-dam-iinvestor-Forms-retirement-income-calculator-methodology.pdf.md | https://www.troweprice.com/content/dam/iinvestor/Forms/retirement-income-calculator-methodology.pdf | 2026-12-01 | 3 | full-text | RIC methodology (F15, canonical) |
| E40 | ~/Desktop/BRAIN/.webread_cache/www.morningstar.com.au/personal-finance-the-hidden-assumptions-of-financial-calculators.md | https://www.morningstar.com.au/personal-finance/the-hidden-assumptions-of-financial-calculators | 2026-12-01 | 4 | full-text | hidden success-rate assumption (F15) |
| E41 | ~/Desktop/BRAIN/.webread_cache/foolwealth.com/hubfs-one-pager-retirement-plan-be-successful.pdf.md | https://foolwealth.com/hubfs/one-pager/retirement-plan-be-successful.pdf | 2026-12-01 | 5 | full-text | MoneyGuidePro Confidence Zone relay (F15) |
| E42 | ~/Desktop/BRAIN/.webread_cache/www.monarch.com/pricing.md | https://www.monarch.com/pricing | 2026-12-01 | 3 | full-text | Monarch (F20, F22) |
| E43 | ~/Desktop/BRAIN/.webread_cache/www.ynab.com/pricing.md; .../ynab-method.md | https://www.ynab.com/pricing | 2026-12-01 | 3 | full-text | YNAB (F22, F26) |
| E44 | ~/Desktop/BRAIN/.webread_cache/www.quicken.com/products-simplifi.md | https://www.quicken.com/products/simplifi/ | 2026-12-01 | 3 | full-text | Simplifi (F22) |
| E45 | ~/Desktop/BRAIN/.webread_cache/tiller.com/pricing.md | https://tiller.com/pricing/ | 2026-12-01 | 3 | full-text | Tiller (F22) |
| E46 | ~/Desktop/BRAIN/.webread_cache/lunchmoney.app/pricing.md | https://lunchmoney.app/pricing | 2026-12-01 | 3 | full-text | Lunch Money (F19, F21, F22) |
| E47 | ~/Desktop/BRAIN/.webread_cache/actualbudget.org/index.md; .../docs.md | https://actualbudget.org/ | 2026-12-01 | 3 | full-text | Actual Budget (F20, F23) |
| E48 | ~/Desktop/BRAIN/.webread_cache/www.firefly-iii.org/index.md | https://www.firefly-iii.org/ | 2026-12-01 | 3 | full-text | Firefly III (F23) |
| E49 | ~/Desktop/BRAIN/.webread_cache/github.com/maybe-finance-maybe.md | https://github.com/maybe-finance/maybe | 2026-12-01 | 3 | full-text | Maybe unmaintained (F23) |
| E50 | ~/Desktop/BRAIN/.webread_cache/useorigin.com/index.md | https://useorigin.com/ | 2026-12-01 | 3 | full-text | Origin (F19) |
| E51 | ~/Desktop/BRAIN/.webread_cache/useorigin.com/resources-blog-introducing-the-first-sec-regulated-ai-financial-advisor.md | https://useorigin.com/resources/blog/introducing-the-first-sec-regulated-ai-financial-advisor | 2026-12-01 | 3 | full-text | Origin AI advisor (F19) |
| E52 | ~/Desktop/BRAIN/.webread_cache/www.kiplinger.com/personal-finance-how-to-save-money-best-budgeting-apps.md | https://www.kiplinger.com/personal-finance/how-to-save-money/best-budgeting-apps | 2026-12-01 | 5 | full-text | Kiplinger picks (F22) |
| E53 | ~/Desktop/BRAIN/.webread_cache/www.nerdwallet.com/finance-learn-best-budget-apps.md | https://www.nerdwallet.com/finance/learn/best-budget-apps | 2026-12-01 | 5 | full-text | NerdWallet 2026 criteria and sentiment (F22, F24) |
| E54 | ~/Desktop/BRAIN/.webread_cache/www.empower.com/the-currency-money-how-much-do-i-need-to-retire.md | https://www.empower.com/the-currency/money/how-much-do-i-need-to-retire | 2026-12-01 | 3 | full-text | Empower display (F15, canonical) |
| E55 | ~/Desktop/BRAIN/.webread_cache/www.rightcapital.com/blog-kitces-report-technology.md | https://www.rightcapital.com/blog/kitces-report-technology/ | 2026-12-01 | 5 | full-text | Kitces 2025 share data via vendor (F17) |
| E56 | ~/Desktop/BRAIN/.webread_cache/www.aarp.org/money-retirement-retirement-calculator.md | https://www.aarp.org/money/retirement/retirement-calculator/ | 2026-12-01 | 3 | full-text | AARP calculator (F6, F14) |
| E57 | ~/Desktop/BRAIN/.webread_cache/www.firecalc.com/index.md | https://www.firecalc.com/ | 2026-12-01 | 3 | full-text | FIRECalc (F18) |
| E58 | ~/Desktop/BRAIN/.webread_cache/www.soa.org/globalassets-assets-library-newsletters-the-actuary-magazine-2010-june-act-2010--9061c7a8.md | https://www.soa.org/globalassets/assets/library/newsletters/the-actuary-magazine/2010/june/act-2010-vol7-iss3-turner.pdf | 2026-12-01 | 2 | full-text | summary of E1 study (not independent) |
| E60 | ~/Desktop/BRAIN/.webread_cache/github.com/ghostfolio-ghostfolio.md | https://github.com/ghostfolio/ghostfolio | 2026-12-01 | 3 | full-text | Ghostfolio (F19, F23) |
| E61 | ~/Desktop/BRAIN/.webread_cache/www.copilot.money/index.md | https://www.copilot.money | 2026-12-01 | 3 (5 for reviews) | full-text | Copilot data stance, pricing structure (F21, F22) |
| E62 | ~/Desktop/BRAIN/.webread_cache/www.kubera.com/index.md | https://www.kubera.com/ | 2026-12-01 | 3 | full-text | Kubera prices, AI, framing (F19, F26) |
| E63 | ~/Desktop/BRAIN/.webread_cache/www.rocketmoney.com/index.md | https://www.rocketmoney.com/ | 2026-12-01 | 3 | full-text | Rocket Money (F22) |
| E64 | ~/Desktop/BRAIN/.webread_cache/www.wealthfront.com/index.md | https://www.wealthfront.com/ | 2026-12-01 | 3 | full-text | Wealthfront homepage (F8) |
| E65 | ~/Desktop/BRAIN/.webread_cache/github.com/boknows-cFIREsim-open.md | https://github.com/boknows/cFIREsim-open | 2026-12-01 | 3 | full-text | cFIREsim closed-source (F18, F23) |
| E66 | ~/Desktop/BRAIN/.webread_cache/engaging-data.com/will-money-last-retire-early.md | https://engaging-data.com/will-money-last-retire-early/ | 2026-12-01 | 3 (5 for comments) | full-text | Engaging Data calculator and user comments (F18, F24, F25) |
