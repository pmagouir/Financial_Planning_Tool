# Research: House standards
# Researcher: House-standards researcher | Date: 2026-12-01 | Sources: internal skill and preference files | Status: complete

## Scope and questions

This file distills the owner's own written standards for copy, design, charts, web QA, evidence, audits and process into checkable rules for this product. Every source is a local file read in full, cited by skill or file name. Anchors live in `studio/research/anchors/09-house-standards.json` (180 anchors, all tier 1, all full-text; the gate passes 180 of 180). Rules that only make sense for another organization's brand (its palette, fonts, logo, audience names) were left out.

Questions answered, one line each:

1. Copy and voice. Which words, phrases and constructions are banned, which qualities are required, and how do the rules differ between interface microcopy and long-form pages?
2. Visual and interaction design. Which rules on hierarchy, type, spacing, color, motion, density and responsive behavior apply, what reads as templated or AI-made, and where do the general rules collide with the ratified Aesthetic 2.0 system?
3. Charts and data display. Which rules govern chart choice, titles, labels, color, annotation and honesty?
4. Web QA and launch gates. What does the pre-launch checklist contain, and which bug classes recur?
5. Evidence and citation. How are sources tiered, frozen, anchored, re-verified at ship time and cited in APA form?
6. Audit method. How should the coming audit of this app be structured, scored and reported?
7. Process. How should the gap get closed (approval, harvest, tests first, batched review, what "done" means)?

## Findings

**F1. Banned language in all prose.** The writing skill bans a fixed list of phrases ("doing the heavy lifting", "the real question is", "here's the thing nobody is talking about", "that's the real story", "what most people miss", "this is where it gets interesting", "load-bearing"), a vocabulary list (leverage, utilize, delve, metaphorical navigate and landscape, ecosystem, synergy, innovative, groundbreaking, transformative, game-changing, revolutionary, robust, holistic, stakeholders, unpack, deep dive), decorative transitions (However, Moreover, Furthermore, Additionally, That said), the "not X, it's Y" family and its preposition-flip cousin, phantom negation, empty balanced-clause maxims, rhetorical questions, staccato fragments of three words or fewer, machine metaphors as subjects, counted-item "drumroll" openers, "To be clear", "It's worth noting", superlatives used for emphasis, and more than two em-dashes per piece. The linter `voice_lint.py` encodes most of this as regexes. **Applies to:** copy. **Anchors:** [E3, E4, E6, E7, E8, E10, E11, E12, E20, E21, E22, E23, E24, E26, E31, E32, E33, E40, E173, E174, E175, E176, E177, E179, E180]

**F2. Numbers are stated bare, with their uncertainty visible.** Numbers carry no adjectives and come with comparison context; estimates carry "roughly" or "about" while exact figures stand bare; roundings are stated as roundings; every number names its place and population; a number without a reference point is noise. In this product every output is an estimate, the assumptions behind each projection are stated where the number appears, "guarantee" and "ensures" stay banned, claims state the mechanism instead of an absolute, and correlation is never written as causation. **Applies to:** copy, charts, evidence. **Anchors:** [E1, E2, E15, E16, E30, E34, E37, E43, E48, E110, E134, E136, E163]

**F3. Lists and prose.** Inline comma enumeration is the default in prose, with the serial comma; bullets are reserved for technical or structural content and stay short, parallel and unpunctuated. **Applies to:** copy. **Anchors:** [E9]

**F4. Long-form structure.** Lead with the main point; open on a declarative fact and on the reader's real problem, never on the institution or the mechanism; never point at something ("that gap", "the picture") before it is named nearby; keep the main text plain with rounded figures and push exact counts and method vocabulary one layer down. **Applies to:** copy (Welcome, Methodology, Resources, long helper panels). **Anchors:** [E13, E14, E17, E27, E28, E29, E171]

**F5. Product microcopy rules.** The product's own content rules add a glossary lock on load-bearing terms ("your number", "Guilt-Free Spending", "safe withdrawal rate", "gap to close"), Sethi non-judgment (no category is "bad", "too much", "wasteful"), plain odds over bare percentiles, one short "why" per input, a driver and a next action beside every scary number, author names only inside attributed constructions, controls that name their action, errors that name the problem and the recovery, and a reading level of grade 8 for copy aimed at a first-time reader (the owner's bar for student-facing copy, applied here by analogy). Copy that is clear but unsourced fails, and copy that is accurate but reads as AI also fails. **Applies to:** copy. **Anchors:** [E18, E35, E38, E39, E50, E63, E64, E65, E90, E112]

**F6. Mechanical voice gate.** Long-form prose is linted with `voice_lint.py` and must exit 0 (HARD and STAT violations block). Review panels add a standing rule against "AI one-liners" (staccato fragments, abstract-noun subjects, personification). **Applies to:** copy, QA. **Anchors:** [E19, E169]

**F7. What reads as templated or AI-made.** The owner's front-end skill names generic AI aesthetics (purple gradients on white, centered-everything, gratuitous glassmorphism). The adopted craft floor adds bans on eyebrow or kicker labels above headings (an absolute ban), gradient text, decorative glass and blur, colored side borders above 1px on cards and callouts, emoji or Unicode glyphs standing in for icons, and the default hero-metric template. Browser surfaces (selection, focus ring, scrollbars, tabular numerals) are themed from the palette. For an operate-and-read tool, "quieter" means fewer background accents, flatter cards, less color and less motion. The product direction the owner approved in June 2026 is "calm, confident, restrained." **Applies to:** design. **Anchors:** [E76, E83, E84, E85, E88, E91, E92, E168]

**F8. Color and tokens.** The ratified system (CLAUDE.md, Aesthetic 2.0) sets flat solid surfaces, hairline borders, no glow, glass, orbs or text-shadow; blue is for interactive elements only; color encodes meaning and never sequence; the step rainbow and glow were dropped in the approved modernization. A token is real only when it appears in the built CSS, and an accepted prop that does nothing is "a lie to the caller." **Applies to:** design. **Anchors:** [E54, E55, E56, E59, E66, E69, E167]

**F9. Numerals.** Every financial figure renders in Geist Mono with tabular figures, formatted with `Intl.NumberFormat` and a `$` prefix; Inter carries UI text. Monospace on non-data text is a costume and is banned. **Applies to:** design, charts. **Anchors:** [E36, E47, E57, E86]

**F10. Accessibility floor.** Contrast is computed: body and placeholder text at 4.5:1 or better, large text at 3:1, including inline styles and Recharts tick and fill colors. Status is never carried by color alone. Focus is managed on view change, keyboard order matches visual order, and a native element beats a `div` with ARIA attached. **Applies to:** design, QA. **Anchors:** [E41, E45, E70, E71, E72, E82, E98]

**F11. Motion.** Animations are quiet in a planning tool. Durations of 150 to 300 ms suit routine state changes; charts tween about 400 ms with ease-out on input change; exits run faster than entrances; no bounce or elastic easing; content is visible in the default state so a stalled animation never hides it; every animation has a `prefers-reduced-motion` path that reduces movement while keeping meaningful feedback. **Applies to:** design. **Anchors:** [E56, E67, E78, E93, E99, E100, E101, E102]

**F12. Type, spacing, density and layout.** Prose measure is 45 to 75 characters, body text is at least 16px, light text on dark surfaces gets compensated in line height, tracking and weight, spacing comes from a documented scale, and screens render correctly at 375px and 1280px. Density rules from the owner's other products set at most two primary actions per view, at most seven data points above the fold at 375px, 44px touch targets, no scroll position with more than six lines of continuous prose, and paragraphs of at most two sentences on task screens. A metric earns its place only if it changes the decision on that screen. Every interface state (hover, disabled, loading, error, empty) is designed. **Applies to:** design. **Anchors:** [E68, E89, E94, E95, E96, E97, E156, E161, E162, E164]

**F13. Chart rules.** A chart title names the measure and population with no verdict, and commentary lives outside the chart. One highlight per chart, with two colors never competing for attention. Every chart answers "compared to what?" with a target, reference line or total. Gauges and speedometers are banned, a table replaces a chart when the reader looks up values, lines carry end labels instead of legends, non-data ink (3D, gradient fills, drop shadows, redundant gridlines) is erased, figures round once at display, and two populations or dollar vintages never share one scale. **Applies to:** charts. **Anchors:** [E145, E146, E147, E148, E149, E150, E151, E152, E165]

**F14. Web launch gate.** The hard checks are UTF-8 with `<html lang>`, valid HTML (html-validate standard preset), complete head metadata (title, description, canonical, og:title, og:description, og:url, og:image, og:type, twitter:card, favicon, theme-color), an og:image of 1200 by 630 that returns 200, anchors that resolve, external links that answer, axe critical and serious at zero, security headers (HSTS, nosniff, referrer policy, CSP, frame options, permissions policy), a 404 for unknown paths, and an http to https redirect. Lighthouse mobile accessibility and SEO at 95 or better are advisory; performance is reported. Screenshots are taken per section at viewport size. Links that answer 401 or 403 are confirmed in a browser; a 5xx is re-probed three times. The owner's front-end rule of zero external requests applies to self-contained HTML files. **Applies to:** QA. **Anchors:** [E79, E103, E104, E105, E106, E107, E108, E109, E115, E116]

**F15. Deploy and recurring bug classes.** "Done" requires byte identity between the live page and the receipted build, and every rollback pairs with a `git revert` on main. The owner's site bug catalog records five recurring classes; two transfer to this React app as patterns: reveal animations firing on hidden panels, and tab changes that scroll the page to the top. **Applies to:** QA. **Anchors:** [E114, E117, E118, E119]

**F16. Verification means observation and tests.** An accessibility or rendering claim not observed in a browser is unverified; structural checks (type-check, page loads, grep) alone do not pass a visual gate; a stale screenshot is a false claim. Expected values are computed independently before a test asserts them, and a red test is never weakened to turn the suite green. A gate never loosens to pass. **Applies to:** QA, process. **Anchors:** [E73, E74, E75, E128, E139, E155]

**F17. Evidence tiers and anchors.** Any number a user sees traces to canonical (tier 1); tier 5 sources never ground a shipped claim. A snippet earns a fetch and never a citation; a finding without a verbatim anchor quote is a paraphrase awaiting verification; two outlets citing one study count as one source. Freshness binds to the ship date, receipts must be the newest ruling, superseded strings are asserted absent using full constructs (never bare numbers), and a figure without a file or URL, or an estimate without the word "estimate", does not ship. **Applies to:** evidence. **Anchors:** [E16, E44, E51, E52, E111, E129, E130, E131, E132, E135, E137, E138]

**F18. Sourced or absent.** When a figure is missing, the interface shows a plain one-line note naming the source's limit and never a silent gap or a substitute metric. Figures a user acts on link to a source the user can open. **Applies to:** copy, evidence. **Anchors:** [E153, E166]

**F19. APA author-date citations.** One identical in-text form per source, the author credited with the institution as publisher, no invented initials, titles, pages, DOIs or URLs, one alphabetized and linked APA entry per cited source with no orphans in either direction, method detail (n, design) in a source note instead of the parenthetical, a collapsible References block at page end, and a `validate_apa.py` pass before ship. **Applies to:** evidence, copy (Resources and Methodology pages). **Anchors:** [E140, E141, E142, E143, E144]

**F20. Adversarial audit method.** Three or four lenses run in strict isolation, each with a verdict, an X/10 score with a one-sentence reason, strengths and weaknesses with direct quotes, and critical flags. Findings quote the artifact and state the rule with no softening verbs. Severity is Catastrophic (blocks ship), Costly or Cosmetic. Any artifact with numbers or a rendered surface gets a "Preston's-Eyes" lens for magnitude plausibility and text density, and externally published pieces get a counter-brief lens that writes the strongest opposing case from the same sources. **Applies to:** audit. **Anchors:** [E120, E121, E122, E123, E124, E125, E126, E127]

**F21. The product's own audit rules.** The errors.md scan covers every row (out-of-scope rows marked N/A), a recurrence is Critical, convergence across lenses escalates a concern but does not confirm it, and an audit without a live browser pass is capped at "revise." Convergent findings are labeled "Convergent (N lenses)." **Applies to:** audit. **Anchors:** [E49, E53, E60, E61, E62]

**F22. Build discipline.** Every ruling becomes a class-wide test before code; reviewers run in parallel and every verdict is in before any fix; one fix pass lands as one commit per finding, each with a class test; routine gates get run, never offered as a menu; verification should cost less than production. **Applies to:** process. **Anchors:** [E154, E157, E158, E159, E172]

**F23. Approval and honesty in process.** Every plan goes to the owner before execution; before building anything new, check what adjacent mature projects already solve; when the record is silent, say UNKNOWN and never invent a monitor, runbook or operator; seed defaults and then let user input win. **Applies to:** process. **Anchors:** [E42, E58, E113, E160]

## Standards candidates

| ID | Standard (one testable sentence) | How to verify | Priority | Anchors |
|---|---|---|---|---|
| HSE-01 | The app MUST contain none of the forbidden phrases in any user-facing string. | `grep -rniE "heavy lifting\|the real question\|here'?s the thing\|real story\|what most people miss\|where it gets interesting\|load-bearing\|deep dive\|game-chang\|at the end of the day\|in today'?s\|as someone who" src/` returns nothing. | Must | E11, E175, E176, E177 |
| HSE-02 | User-facing copy MUST contain none of the banned AI vocabulary or emphatic superlatives (financial "equity" exempt, see Conflicts). | `grep -rniwE "leverag(e\|es\|ed\|ing)\|utiliz\w*\|delv(e\|es\|ed\|ing)\|synerg\w*\|groundbreaking\|transformative\|revolutionar\w*\|holistic\|stakeholders?\|unpack\w*\|robust\w*\|ecosystem\|innovative\|seamless\w*\|world-class" src/`; review each hit. | Must | E10, E12, E178 |
| HSE-03 | Prose MUST NOT define a thing by negation ("This isn't X, it's Y", "X, not Y", "not X, but Y", preposition flips). | Run the lexicon row 17 patterns over `src/`; each hit is rewritten or justified in the audit. | Must | E32, E40, E175 |
| HSE-04 | No sentence in copy MAY start with However, Moreover, Furthermore, Additionally or That said. | `grep -rnE "(^\|[.!?>\"'{]\s*)(However\|Moreover\|Furthermore\|Additionally\|That said)\b" src/` returns nothing. | Must | E3, E33 |
| HSE-05 | Each long-form page SHOULD carry at most two em-dashes in running prose, and microcopy strings SHOULD carry none. | Count `—` per page in rendered text (`document.body.innerText`) excluding numeric ranges. | Should | E6, E21 |
| HSE-06 | Running prose SHOULD NOT join clauses with colons (labels, list lead-ins, table cells, ratios, times and citations exempt). | `voice_lint.py` on extracted page text reports no colon violation. | Should | E4, E5 |
| HSE-07 | Running prose SHOULD contain no sentence of three words or fewer (labels, buttons and headings exempt). | `voice_lint.py` staccato check passes on extracted long-form text. | Should | E7, E169 |
| HSE-08 | Sentences in copy SHOULD have a person or the user as the active subject, never an abstract noun. | Lexicon row 31 regex over extracted text returns nothing. | Should | E8, E179 |
| HSE-09 | Long-form copy MUST contain no phantom negation, empty balanced maxims, rhetorical questions, counted "drumroll" openers or machine-metaphor subjects. | Lexicon rows 18, 26 to 29; reviewer reads every section opener and every semicolon sentence. | Must | E20, E22, E23, E24, E26, E31, E180 |
| HSE-10 | Copy MUST NOT say "research shows", "studies show" or similar without naming the source in the same sentence. | `grep -rniE "(research\|studies\|data\|experts) (shows?\|says?\|suggests?\|proves?)" src/`; each hit names author and year. | Must | E40, E133 |
| HSE-11 | Every displayed figure MUST appear without intensifying adjectives, estimates MUST carry "about" or "roughly" or a stated rounding, and no figure MAY show more precision than its model supports. | Grep copy for `(staggering\|impressive\|massive\|huge\|whopping)`; inspect every headline figure's decimals against canonical §10.3 precision (±1.5pp on success rates). | Must | E1, E2, E136 |
| HSE-12 | Every number on screen MUST state its unit, its dollar basis (today's or future dollars) and what it describes, and SHOULD sit beside a reference point. | Browser pass: for each headline figure, record the label, the dollar basis and the comparison; any figure lacking one fails. | Must | E15, E30, E163 |
| HSE-13 | Long-form pages SHOULD open with a declarative fact about the reader's problem, lead each section with its point, and name every referent before pointing back at it. | Read the first sentence of each section in order; circle every opening "this/that/the X" and confirm its referent appears earlier on the page. | Should | E13, E17, E27, E28, E29, E171 |
| HSE-14 | Task screens SHOULD show no more than six lines of continuous prose at any scroll position and keep paragraphs to two sentences, moving detail into disclosures. | At 375px, scroll each step and measure the longest run of prose lines; count sentences per paragraph. | Should | E14, E161, E162 |
| HSE-15 | Load-bearing terms MUST match glossary.md exactly, no banned synonym MAY appear, and no spending category MAY be judged. | Lexicon rows 21 and 22 over `src/`; diff glossary canonical phrases against screen text. | Must | E18, E35, E39 |
| HSE-16 | Every input MUST carry a one-sentence helper that says what it is and why it matters to the plan. | `grep -n "helperText\|label=" src/components`; list inputs lacking a helper; check each helper is one sentence. | Must | E65 |
| HSE-17 | Every large or alarming figure (required portfolio, shortfall, low success rate) MUST show its driver and a next action on the same card. | Browser pass with a high-spend plan; each such card names what drives it and what the user can change. | Must | E50, E64 |
| HSE-18 | Every projection MUST be labeled an estimate with its assumptions stated where it appears, and copy MUST NOT use "guarantee", "ensures", "you will have", absolute accuracy claims or causal language for correlational evidence. | Lexicon row 20 over `src/`; browser pass confirms an assumptions line on each projection screen. | Must | E34, E37, E43, E48, E110, E134 |
| HSE-19 | Author names MUST appear only inside attributed constructions ("Based on", "Inspired by", author plus book), never as a bare list or byline. | `grep -rnE "Sethi\|Collins\|Housel\|Bengen" src/`; each hit sits inside an attribution sentence or citation. | Must | E38 |
| HSE-20 | Buttons and links MUST name their action, and every error message MUST name the problem and the recovery. | Inventory all button labels (no "Submit", "OK", "Click here"); trigger each validation error and read it. | Must | E90 |
| HSE-21 | All long-form copy (Welcome, Methodology, Resources, results narrative) MUST pass `voice_lint.py` with exit 0 on its extracted text. | Extract text per page to `.md`; run `python3 ~/.claude/skills/preston-writing/lint/voice_lint.py <file>`. | Must | E19, E63, E169 |
| HSE-22 | Copy aimed at the first-time user SHOULD read at Flesch-Kincaid grade 8 or lower; the Methodology page SHOULD stay at grade 10 or lower. | Run a readability scorer on extracted helper text and per-page prose. | Should | E112 |
| HSE-23 | Every color, font and spacing value MUST resolve to a token defined in the ratified system and present in the built CSS. | Grep `src/` for raw hex outside `global.css` `@theme`; grep built `dist/_astro/*.css` for each token. | Must | E66 |
| HSE-24 | The interface MUST NOT use glow, text-shadow, decorative glass or blur, gradient text, gradient-mesh backgrounds or orbs. | `grep -rniE "text-shadow\|textShadow\|backdrop-filter\|backdropFilter\|bg-clip-text\|radial-gradient\|glow\|blur\(" src/` returns nothing outside documented exceptions. | Must | E55, E76, E85, E167 |
| HSE-25 | Accent blue MUST be used only on interactive elements, and color MUST encode meaning (success, warning, danger, retirement series), never sequence or decoration. | Computed-style sweep: every element using `#3b82f6` is a button, link, tab or focus ring; no step or list uses a color per index. | Must | E56, E59, E167 |
| HSE-26 | Every financial figure MUST render in Geist Mono with tabular figures, and monospace MUST NOT be used for non-data text. | Browser sweep: every `$` or `%` figure computes `font-family` Geist Mono and `font-variant-numeric: tabular-nums`. | Must | E36, E57, E86 |
| HSE-27 | Every text and chart-label color pair MUST clear 4.5:1 (3:1 for large text) on its actual surface, computed by the WCAG formula. | Contrast script over computed styles at runtime, including inline styles and Recharts `tick`/`fill`. | Must | E41, E70, E82 |
| HSE-28 | No status MAY be conveyed by color alone. | For each red, amber or green signal, confirm adjacent text or an icon in the DOM. | Must | E45 |
| HSE-29 | Every animation MUST have a reduced-motion path, content MUST be visible without animation, routine transitions SHOULD run 150 to 300 ms with charts near 400 ms ease-out, exits MUST be faster than entrances, and no bounce or elastic easing MAY be used. | Emulate `prefers-reduced-motion: reduce` and throttle rAF; confirm content renders; grep transitions for durations and `spring`/`bounce` settings. | Must | E56, E67, E78, E93, E99, E100, E101, E102 |
| HSE-30 | Headings MUST NOT carry eyebrow or kicker labels, cards MUST NOT use colored side borders over 1px, and icons MUST come from the icon library, never emoji or Unicode glyphs. | Visual sweep of every heading; `grep -rnE "border-l-[2-9]\|borderLeft:\s*['\"]?[2-9]" src/`; grep for `✓\|✗\|✔\|❌\|✅` and emoji ranges. | Must | E84, E88, E91 |
| HSE-31 | Body text SHOULD be at least 16px with prose measure of 45 to 75 characters, spacing SHOULD come from one documented scale, and browser surfaces (selection, focus ring, scrollbar) SHOULD be themed. | Computed-style check of body `font-size` and paragraph `max-width` in `ch`; grep for arbitrary `[NNpx]` spacing; check `::selection` and `:focus-visible` rules. | Should | E83, E94, E95, E97 |
| HSE-32 | Each screen MUST render without horizontal overflow at 375px and 1280px, MUST keep touch targets at 44px or more, and SHOULD show at most two primary actions and seven data points above the fold on mobile. | Viewport screenshots at both widths; script `scrollWidth > clientWidth`; measure button boxes. | Must | E68, E156, E164 |
| HSE-33 | Every accepted component prop MUST change the rendered output, and the app MUST keep one card primitive. | Render each `variant` value in a test and compare classes; `ls src/components/ui` shows one card source. | Must | E69 |
| HSE-34 | Every interactive surface MUST have designed hover, focus, disabled, loading, error and empty states. | State matrix per component, observed in the browser; empty plan state checked on every step. | Must | E89 |
| HSE-35 | Keyboard focus order MUST match visual order, focus MUST move to the new view on navigation, and native elements MUST be preferred to ARIA on generic elements. | Tab through each step; check `document.activeElement` after tab change; jsx-a11y lint clean. | Must | E71, E72, E98 |
| HSE-36 | Every chart title MUST name the measure, population and dollar basis without a verdict, and interpretive commentary MUST sit outside the chart. | Read each chart's title and subtitle; any evaluative phrase in the chart frame fails. | Must | E145 |
| HSE-37 | Each chart SHOULD carry one highlighted series, with all context series muted. | Count saturated series colors per chart in the rendered SVG. | Should | E146 |
| HSE-38 | Every chart MUST show what it is compared to (your number, a target line, or a reference band). | Inspect each chart for a reference mark or total. | Must | E149 |
| HSE-39 | The app MUST NOT use gauges, meters or speedometers, and MUST use a table where the reader looks up individual values. | Component inventory; grep for `gauge\|speedometer\|RadialBar`. | Must | E147, E148 |
| HSE-40 | Line charts SHOULD label series directly at line ends instead of a legend, and charts MUST carry no 3D, gradient fills, drop shadows or redundant gridlines. | Inspect Recharts config for `<Legend>`, `<defs><linearGradient>` fills and gridlines duplicated by labels. | Should | E151, E152 |
| HSE-41 | Displayed figures MUST be rounded once, at display, from the unrounded engine value. | Grep formatting code for chained `toFixed`/`Math.round` before `Intl.NumberFormat`; unit-test a value at a rounding boundary. | Must | E150 |
| HSE-42 | No chart MAY put two populations or two dollar bases (today's and future dollars) on one axis without a labeled transform. | Read every axis label and tooltip for the dollar basis. | Must | E165 |
| HSE-43 | The deployed page MUST carry title, description, canonical, og:title, og:description, og:url, og:image (1200 by 630, returns 200), og:type, twitter:card, favicon links and theme-color. | Run `launch_qa.py` from the web-launch-qa skill against the built `index.html` and the live URL. | Must | E103, E105 |
| HSE-44 | Every page MUST have zero axe critical or serious violations and SHOULD score 95 or better for Lighthouse mobile accessibility and SEO. | axe run per step in a browser; Lighthouse mobile run on the live URL. | Must | E104, E106 |
| HSE-45 | The live site MUST send HSTS, X-Content-Type-Options nosniff, a frame-options or frame-ancestors rule, Referrer-Policy, Permissions-Policy and a CSP, return 404 for unknown paths and redirect http to https. | `curl -sI https://<host>/`, `curl -sI https://<host>/nope`, `curl -sI http://<host>/`. | Must | E105, E116 |
| HSE-46 | A deploy MUST NOT be called done until the live build matches the receipted commit, and every rollback MUST pair with a `git revert` on main. | Compare the live asset hashes or commit marker with the release receipt; check git history after any rollback. | Must | E114, E117 |
| HSE-47 | Every ruling and every errors.md row MUST be guarded by a class-wide test written before the fix, with expected values computed independently, and no red test MAY be weakened to pass. | Map each errors.md row and ratified rule to a test file and line; diff test history for loosened assertions. | Must | E74, E75, E154 |
| HSE-48 | Every visual or behavioral claim in an audit or report MUST rest on browser observation with current viewport screenshots, never on code or structural checks alone. | Each claim in the audit cites a screenshot or `preview_eval` output dated after the last copy or layout change. | Must | E73, E107, E128, E155 |
| HSE-49 | The code MUST NOT scroll the page to the top on tab or step change, and MUST NOT run reveal animations on hidden panels. | `grep -rn "scrollTo({ *top: *0" src/`; check `IntersectionObserver` callbacks for a visibility guard. | Must | E118, E119 |
| HSE-50 | Every number a user sees MUST trace to canonical.md or to the single engine's output. | Claim census of rendered figures, each mapped to a canonical section or a `results` key. | Must | E44, E51, E166 |
| HSE-51 | Every external claim in copy MUST trace to a frozen source with a verbatim quote anchor, and a load-bearing claim MUST rest on two independent sources or one tier 2 primary. | Verification ledger over Methodology and Resources text; `verify_anchors.py` passes on the ledger's anchors. | Must | E52, E129, E130, E132, E135 |
| HSE-52 | Every figure in project documentation (README, Methodology, briefings) MUST cite a file or URL, and every derived figure MUST carry the word "estimate". | Grep documents for figures; check each has a cite cell or inline source. | Must | E111 |
| HSE-53 | Annually changing figures (contribution limits, Social Security parameters, inflation data) MUST be re-verified against the newest live primary source before each release that displays them. | Release checklist row per such figure with a fetch date on or after the release date. | Must | E131, E137 |
| HSE-54 | The build SHOULD include a gate that asserts current figure strings are present and superseded strings are absent, written as full phrases, and that gate MUST never be loosened to pass. | A test lists retired phrases and figures as full constructs and fails if any appears in built output. | Should | E138, E139 |
| HSE-55 | Resources and Methodology MUST cite in APA author-date with one form per source, an alphabetized and linked References list with no orphans, no invented elements, method detail outside the parenthetical, and a passing `validate_apa.py`. | `python3 ~/.claude/skills/apa-citations/scripts/validate_apa.py <extracted page>` exits 0. | Must | E140, E141, E142, E143, E144 |
| HSE-56 | When an input or figure is unavailable, the screen MUST show a one-line note saying why, never a blank, a zero or a substitute metric. | Load an empty plan and a plan with missing optional inputs; inspect every card for blanks or "$0" stand-ins. | Must | E153 |
| HSE-57 | Every audit of this app MUST include a rendered-surface lens for magnitude plausibility and text density, and a counter-brief lens that argues the app misleads. | The audit file contains both sections with what was rendered and checked. | Must | E122, E123, E124 |
| HSE-58 | Gap-closing work MUST start from an owner-approved plan, and each new build MUST first record what existing studio or project assets already cover. | The plan file shows an approval line and a "reuse" section before implementation commits. | Must | E58, E160 |
| HSE-59 | Status documents MUST mark unknowns as UNKNOWN and MUST NOT claim a test, monitor or process that the repo does not contain. | Every DONE or VERIFIED line in a checklist names a file, commit or command output. | Must | E113 |
| HSE-60 | Review rounds MUST collect all lens verdicts before fixing, land one commit per finding with its class test, re-review, and escalate any recurrence of an errors.md row to Critical. | Git log shows one commit per finding; the r2 review exists; recurrences are tagged Critical. | Must | E49, E157, E158, E159 |

## Banned-pattern lexicon

Run each pattern with `grep -rniE '<pattern>' src/` (add `-P` where noted). Hits inside code identifiers, comments or financial terminology are reviewed by hand; hits in user-facing strings are findings.

| # | Banned item | Class | Search pattern | Anchor |
|---|---|---|---|---|
| 1 | "doing the heavy lifting" | phrase | `heavy lifting` | E11 |
| 2 | "the real question is" | phrase | `the real question` | E11 |
| 3 | "here's the thing (nobody is talking about)" | phrase | `here'?s the thing` | E11 |
| 4 | "that's the real story" | phrase | `real story` | E175 |
| 5 | "what most people miss" | phrase | `what most people miss` | E175 |
| 6 | "this is where it gets interesting" | phrase | `where it gets interesting` | E175 |
| 7 | "load-bearing" (metaphorical) | phrase | `load-bearing` | E176 |
| 8 | "deep dive", "game-changing", "at the end of the day" | phrase | `deep dive\|game-chang\|at the end of the day` | E176 |
| 9 | "In today's...", "As someone who..." | opener | `in today'?s\|as someone who` | E177 |
| 10 | "To be clear", "Make no mistake" | throat-clearing | `to be clear\|make no mistake` | E173 |
| 11 | "It's worth noting", "It's important to recognize" | throat-clearing | `worth noting\|important to recognize\|important to note` | E174 |
| 12 | leverage, utilize, delve, synergy, ecosystem, unpack, robust, holistic, stakeholders | vocabulary | `\b(leverag(e\|es\|ed\|ing)\|utiliz\w*\|delv(e\|es\|ed\|ing)\|synerg\w*\|ecosystem\|unpack\w*\|robust\w*\|holistic\|stakeholders?)\b` | E10, E178 |
| 13 | innovative, groundbreaking, transformative, game-changing, revolutionary | vocabulary | `\b(innovative\|groundbreaking\|transformative\|revolutionar\w*)\b` | E10 |
| 14 | navigate, landscape (metaphorical) | vocabulary | `\b(navigat\w+\|landscape)\b` (review: literal navigation is fine) | E10 |
| 15 | equity, equitable (social-justice sense only) | vocabulary | `\bequit(y\|able)\b` (review: stock "equity" and "home equity" are financial terms, see Conflicts C8) | E178 |
| 16 | However, Moreover, Furthermore, Additionally, That said | transition | `(^\|[.!?>"'{]\s*)(However\|Moreover\|Furthermore\|Additionally\|That said)\b` | E3, E33 |
| 17 | "This isn't X, it's Y" / "X, not Y" / "not X, but Y" | construction | `\b(it'?s\|this is\|that'?s\|they'?re\|we'?re\|you'?re)\s+not\s+(about\s+\|just\s+)?[a-z ]{1,30}[,;.—–-]+\s*(it'?s\|but)\b` and `\bnot\s+\w+(\s\w+)?,\s+but\b` and `\w, not (a\|an\|the\|just)?\s?\w+[.,]` | E32, E40, E175 |
| 18 | Phantom negation | construction | `none of (it\|this) was\|(didn'?t\|did not) happen by accident\|wasn'?t luck\|wasn'?t inevitable\|didn'?t get here overnight` | E20 |
| 19 | "The research shows" (uncited) | attribution | `(research\|studies\|data\|experts) (shows?\|says?\|suggests?\|proves?)` | E40, E133 |
| 20 | Certainty claims | false rigor | `\b(guarantee[sd]?\|ensures?\|you will have\|will definitely\|risk-free\|always accurate\|never wrong)\b` | E34, E48 |
| 21 | Judging the user | non-judgment | `bad spending\|too much\|overspend\w*\|wasteful\|you'?re (failing\|losing\|behind)` | E35 |
| 22 | Glossary banned synonyms | glossary | `\b(discretionary\|fun money\|non-essential\|needs ?/ ?wants\|the required amount\|interest rate)\b` | E18 |
| 23 | Bare percentile as the only label | glossary | `\b(10th\|25th\|50th\|75th\|90th) percentile\b` (pass only when inside a parenthetical after plain odds) | E39 |
| 24 | Em-dash overuse | punctuation | count `—` per page of rendered prose; more than 2 fails | E6, E21 |
| 25 | Colon-joined clauses | punctuation | `voice_lint.py` colon check on extracted text | E4 |
| 26 | Rhetorical questions in body copy | construction | `[a-z]\?["'\s<]` in non-heading strings (headings phrased as the reader's question are allowed) | E22 |
| 27 | Emphatic superlatives | tone | `\b(best\|ultimate\|perfect\|world-class\|incredible\|amazing\|powerful\|seamless(ly)?)\b` | E12 |
| 28 | Counted "drumroll" openers | construction | `\b(one\|two\|three\|four\|five\|six\|seven\|eight\|nine\|ten\|[0-9]+) (things?\|moves?\|ways\|lessons?\|pillars?\|keys?\|reasons?\|takeaways?\|truths?)\b` | E180 |
| 29 | Staccato fragments | rhythm | `voice_lint.py` fragment check (three words or fewer, ratio above 4%) | E7 |
| 30 | Machine metaphor as subject | construction | `\b(the (engine\|machine\|spine\|plumbing)) (works\|holds\|runs)\b` | E26 |
| 31 | Abstract noun as active subject | agency | `^\s*(Clarity\|Accountability\|Leadership\|Strategy\|Alignment\|Momentum\|Culture\|Innovation\|Execution\|Success\|Change\|Trust\|Impact)\s+(is\|are\|drives?\|builds?\|creates?\|delivers?\|enables?)\b` | E179 |
| 32 | Glow, glass, gradient text | design | `text-shadow\|textShadow\|backdrop-filter\|backdropFilter\|bg-clip-text\|radial-gradient\|glow` | E55, E85 |
| 33 | Sub-AA white-alpha text | design | `rgba\(255, *255, *255, *0?\.[0-4][0-9]*\)` on `color` properties | E81, E82 |
| 34 | Emoji or glyph icons | design | `grep -rnP "[\x{2713}\x{2714}\x{2717}\x{274C}\x{2705}\x{1F300}-\x{1FAFF}]" src/` | E91 |
| 35 | Colored side borders over 1px | design | `border-l-[2-9]\|border-r-[2-9]\|border(Left\|Right): *['"]?[2-9]px` | E88 |
| 36 | Scroll-to-top on view change | bug class | `scrollTo\(\{ *top: *0` | E119 |
| 37 | Unguarded reveal observers | bug class | `isIntersecting` without `offsetParent` or a visibility check nearby | E118 |

## Audit method to use for this initiative

The coming audit follows `studio/audits/TEMPLATE.md` and the finplan-auditor skill, extended with the house adversarial-audit rules. The two sources agree on isolation, quoting, severity and convergence; the house skill adds two lenses and a scoring rule that the template leaves implicit.

**Lenses, each run in isolation with its own header.** The four template lenses stay: Lens 1 Nervous First-Timer, Lens 2 Skeptical CFP, Lens 3 Trust and Credibility, Lens 4 Regression-Across-Screens. The house rules add Lens 5, a rendered-surface lens that looks at each screen as rendered at 375px and 1280px for magnitude plausibility ("is this number the right order for its scope?") and text density, and Lens 6, a counter-brief that writes the strongest case that the app misleads a first-timer, using the app's own numbers and sources, then classifies each counter-point as answered, must-absorb or leave-alone. A voice check (HSE-21, `voice_lint.py` on extracted text) runs inside Lens 3. Lenses never read each other's output (E121, E122, E123, E124).

**Per-lens output.** A one-sentence verdict, a score X/10 with a one-sentence reason, three to five located findings (file:line or screenshot), each with a direct quote of the offending text, the rule it breaks (HSE, canonical, glossary or errors.md row), and a severity tag. No softening verbs. If a lens finds little, it says so (E120, E125, E127).

**Severity scale.** The template's Critical, Recommended and Polish map onto the house Catastrophic, Costly and Cosmetic. Critical blocks ship (a wrong or untraceable number, false certainty, a banned construction in public copy, an accessibility failure on a core path, a recurrence of an errors.md row, a semantic defect in a rendered chart or table). Recommended reduces effectiveness without blocking. Polish is optional, and Polish items are capped so they do not bury Criticals (E126, E49).

**Scoring.** Composite = the mean of the lens scores, stated at the top with the verdict (ship, revise, do not ship yet). An audit with no live browser pass is capped at "revise" and tags behavioral claims `[NEEDS-LIVE]` (E61).

**Regression scan.** All errors.md rows (1 to 34 today) are listed with clean, TRIGGERED or N/A. Silence is not acceptance (E60).

**Convergence.** Issues flagged by two or more lenses are labeled "Convergent (N lenses)" and escalated, then checked against ground truth (the primary source or a recomputation), because all lenses share canonical.md and a wrong canonical value would pass every lens (E53, E62).

**Report structure.** Stage 1 triage first (verdict, composite, critical flags), then Stage 2 (scorecard table, convergent findings, disagreements with a ruling on each, ranked actions Critical then Recommended then Polish, residual risk in plain words). The auditor surfaces and does not rewrite; rewrites are a separate step on request. The file must carry `## Verdict` and the errors.md regression scan section to pass the hook in `studio/.verification/check_gates.sh`.

**For the standards audit specifically.** Each HSE standard gets a row: PASS, FAIL (with location and quote), PARTIAL or N/A, plus the evidence (grep output, screenshot, computed value). Grep-checkable standards run as one batched script so the run is reproducible.

## Conflicts between general house rules and the ratified product design system

Where a general house rule conflicts with the ratified system in CLAUDE.md (Aesthetic 2.0, ratified 2026-06-12), the ratified system wins. Each conflict below names both sides.

**C1. canonical.md §6 and §7 are behind the ratified palette.** Canonical §6 still lists the slate surfaces (`#0f172a` background, `#1e293b` cards) and says "Type: Inter (sans)" with no numeral face, while CLAUDE.md ratifies the ink surfaces (`#0a0f1e` background, `#101828` paper, `#1d2a44` subtle) and Geist Mono tabular numerals. The live `src/styles/global.css` `@theme` block already uses the ink values and Geist Mono, so the code follows CLAUDE.md and canonical is the stale file. Under the house rule that canonical is updated first (Pattern 3), canonical §6 and the §7 contrast table need re-locking against the ink surfaces. A recomputation by this researcher with the WCAG luminance formula (derived here, not an anchored source) gives `#94a3b8` at 7.45:1 on `#0a0f1e` and 6.92:1 on `#101828`, `#64748b` at 4.01:1 and 3.73:1 (still large-text only on cards), and `#8b5cf6` at 4.51:1 and 4.19:1 (still not safe for body text on cards). The §7 verdicts hold, but the locked ratios are wrong for the current surfaces. **Anchors:** [E46, E47, E54, E57]

**C2. The front-end skill's dark theme conflicts with the flat ink system.** Its dark variant uses per-slide gradient meshes, glow tokens, translucent card fills and dim text at white 35% opacity. Aesthetic 2.0 bans glow, glass and orbs, and white at that opacity fails AA on dark surfaces (canonical §7 already bars it). The ratified system wins; nothing from the dark-theme reference transfers except "dark for screens." **Anchors:** [E55, E80, E81]

**C3. Self-contained single-file rule.** The front-end skill requires zero external requests, inline fonts as data URIs, `clamp()` on every size, no chart libraries, and CSS or Canvas charts only. This product is an Astro and React build with Recharts and a token scale, which CLAUDE.md ratifies. The transferable rule is narrower: the shipped app should make no third-party runtime requests (fonts and scripts self-hosted), which also serves the "no data leaving the browser" promise. The rest does not apply. **Anchors:** [E79]

**C4. Scroll-reveal animation.** The front-end skill builds pages around staggered IntersectionObserver reveals. CLAUDE.md asks for quiet motion with chart tweens near 400 ms on input change, the designer skill calls animations quiet, and the adopted craft floor warns against one identical entrance on every section. The ratified system wins: no scroll-reveal choreography on task screens, and if any reveal survives, it needs the hidden-panel guard from the bug catalog. **Anchors:** [E56, E67, E77, E118]

**C5. The hero-metric template.** The craft floor lists "big number, small label, supporting stats, accent" as a template to refuse. The approved modernization chose big tabular numbers and a flagship result moment at the top of the Summary. The owner's approval wins for the result moment; the refusal still applies to any new screen that reaches for the pattern by default. **Anchors:** [E87, E167, E168]

**C6. Eyebrow labels.** The craft floor bans eyebrows above headings outright. The glossary records a hero eyebrow that was changed from author names to "Spending · Investing · Behavior." CLAUDE.md does not mention eyebrows, so no ratified rule protects them; the audit should treat any remaining eyebrow as a finding under HSE-30 and let the owner rule. **Anchors:** [E38, E84]

**C7. Card accent borders.** CLAUDE.md ratifies `FintechCard` with colored top-border variants. The craft floor bans colored side borders over 1px and is silent on top borders. No conflict in substance; the audit should confirm the variants use the top edge only. **Anchors:** [E88]

**C8. "Equity" in a finance app.** The writing skill and its linter ban "equity" and "equitable" in the social-justice sense. In this product "equity" can mean stocks or home equity, which are standard financial terms. The financial sense is exempt; the lexicon row is review-only. **Anchors:** [E178]

**C9. Colons and em-dashes across house sources.** The agent framework says "Avoid em-dashes. Use commas, periods, or colons," and the rejected-patterns file once recommended colon expansion, while the writing skill's October 2026 ruling bans colons joining clauses in running prose. The writing skill's own recency rule says the most recent material wins, so the colon ban governs copy; both sources agree on limiting em-dashes. **Anchors:** [E4, E170]

**C10. Glossary drift on Monte Carlo language.** The glossary's first row still lists "Monte Carlo" and "probability cone" as banned because the chart was deterministic, while canonical §10.5 and errors.md row 1 record that a seeded Monte Carlo shipped and "probability" language is now allowed. This is drift inside the product's own house files; the Content owner should update the glossary row before the audit uses it as a check. **Anchors:** [E34, E48]

**C11. Prose density on task screens and long-form pages.** The eyeline rules (six lines of prose per scroll position, two-sentence paragraphs) come from a beginner-facing site. They fit the five step screens. The Methodology and Resources pages are long-form by design, so there the structure rules (HSE-13) and disclosure for detail apply instead of a hard line cap. **Anchors:** [E14, E161, E162]

## Evidence

All sources are local files read in full on 2026-12-01; all anchors are tier 1, level full-text. Paths in the anchors file use `~` for the home directory.

| ID | file | what it supports |
|---|---|---|
| E1–E19, E175 | preston-writing skill (SKILL.md) | number style, transitions, colons, em-dash ceiling, staccato, agency, bullets, banned vocabulary and phrases, tone, reader logic, lint gate |
| E20–E27, E173–E174 | preston-writing anti_ai_rules.md | phantom negation, em-dash overuse, rhetorical questions, empty maxims, drumroll, structural tell, machine metaphor, fact openers, throat-clearing |
| E28–E30 | preston-writing structure_principles_brian_2026-10.md | open on the reader's problem, pointer test, numbers with place |
| E31–E32 | preston-writing rejected_patterns_ewif.md | balanced-clause maxims, preposition-flip antithesis |
| E33, E176–E180 | preston-writing lint/voice_lint.py | regexes for transitions, forbidden phrases, banned vocabulary, abstract subjects, drumroll |
| E34–E40 | studio/.learn/glossary.md | estimate language, non-judgment, monospace, assumptions, author attribution, plain odds, uncited research |
| E41–E43 | studio/.learn/lessons.md | computed contrast, user input wins, credibility rule |
| E44–E48 | studio/.learn/canonical.md | canonical-first rule, color-alone ban, stale §6 palette and type, banned certainty words |
| E49–E50 | studio/.learn/errors.md | recurrence is Critical, scary numbers show their driver |
| E51–E52 | studio/VERIFICATION.md | tier rule for user-facing numbers |
| E53 | studio/audits/TEMPLATE.md | convergent findings |
| E54–E59 | CLAUDE.md (repo) | Aesthetic 2.0 palette, flat surfaces, motion, numerals, plan approval, interactive blue |
| E60–E62 | finplan-auditor skill and failure_modes.md | total errors scan, live-pass cap, convergence caveat |
| E63–E65 | finplan-content skill and learnings.md | unsourced or AI-sounding copy fails, scary numbers, one-line "why" |
| E66–E69 | finplan-designer skill and failure_modes.md | tokens real only in built CSS, quiet motion, 375/1280 check, no phantom props |
| E70–E73 | finplan-a11y skill and verification.md | inline and chart colors, focus management, native elements, browser observation |
| E74–E75 | finplan-qa skill | no weakened tests, independent expected values |
| E76–E79 | front-end-design skill | generic AI aesthetics, reveal choreography, reduced motion, zero external requests |
| E80–E81 | front-end-design dark-theme.md | gradient meshes, dim white text (conflicts) |
| E82–E91 | front-end-design impeccable craft-floor.md | contrast floor, browser surfaces, eyebrow ban, gradient text, monospace costume, hero-metric template, side borders, states, copy for controls and errors, icon glyphs |
| E92–E93 | impeccable quieter.md | quieter for operate-and-read tools, no bounce |
| E94–E96 | impeccable typeset.md | measure, body floor, light-on-dark compensation |
| E97–E98 | impeccable layout.md | spacing scale, focus order |
| E99–E102 | impeccable animate.md | durations, exit speed, visible default state, reduced motion |
| E103–E109 | web-launch-qa skill, failure_modes.md, learnings.md | hard and advisory launch checks, viewport screenshots, link re-probe, explicit user agent |
| E110–E113 | launch-readiness skill | mechanism over absolute, cited figures, reading level, UNKNOWN rule |
| E114–E117 | static-site-deploy skill | rollback with revert, trailing slash, security headers, byte identity |
| E118–E119 | ai-governance-site-qa bug-catalog.md | reveal on hidden panels, scroll-to-top on tab change |
| E120–E128 | adversarial-audit skill, failure_modes.md, verification.md | lens isolation, scoring, magnitude and density lens, counter-brief, quoting, severity, visual gate |
| E129–E130 | source-freezer skill | snippets never cited, anchor quotes |
| E131–E134 | researching-with-confidence skill | ship-time freshness, one-source rule, uncited research, correlation |
| E135–E136 | verification-ledger skill | quote-level verification, stated roundings |
| E137–E139 | provenance-gate skill | newest receipt, full-construct gates, gates never loosen |
| E140–E144 | apa-citations skill | APA form, no fabrication, linked references, collapsible block, method notes |
| E145–E152 | board-graphics skill, learnings.md, tufte_knaflic_few reference | chart titles, single highlight, no gauges, table vs graph, "compared to what", round once, end labels, data-ink |
| E153–E156 | feature-from-ruling skill | missing data says why, rules as tests first, stale screenshots, density and touch targets |
| E157–E159 | ship-release skill | batched verdicts, one commit per finding, gates run |
| E160 | harvest-before-build memory | reuse before building |
| E161–E162 | eyeline-design-standard memory | prose lines per screen, paragraph length |
| E163–E165 | card-ui-conventions memory | anchored numbers, metric earns its place, no mixed populations on one scale |
| E166 | aid-data-honesty-rules memory | clickable sources for figures |
| E167–E168 | finplan-modernization memory | dropped glow and rainbow, calm direction |
| E169 | panel-review-before-golive memory | no AI one-liners |
| E170–E172 | BRAIN FRAMEWORK.md (writing and evaluation standards) | em-dash guidance, lead with the answer, cheap verification |

Not cited (read in part, or with no rule that transfers to this product): challenging-thinking, references-build, vibe-coding-architect, the front-end-design html-components and html-presentation references, the impeccable critique, polish and visualize references, the ai-governance design-system reference, and BRAIN PLAYBOOK.md (organization-specific).
