# Research: Accessibility and inclusive design standards
# Researcher: Accessibility researcher | Date: 2026-12-01 | Protocol: source-freezer | Status: complete

## Scope and questions

1. Which WCAG 2.2 Level A and AA success criteria bind a single-page React planner with tabs, money inputs, sliders, live results, SVG charts, motion, a dark theme, and a mobile bottom bar, and how is each tested?
2. What is the status, in December 2026, of WCAG 2.2, WCAG 3, ARIA 1.2 and 1.3, the ADA Title II web rule, Section 508, and the European Accessibility Act, and which of them reaches a free educational tool?
3. What do the ARIA Authoring Practices require for tabs, slider, disclosure, menu button, tooltip, modal dialog, alert, status, and meter, and when does native HTML replace ARIA?
4. What makes a chart accessible, and what does Recharts 3 supply?
5. What does W3C cognitive guidance ask of a tool built on numbers?
6. What governs mobile access: target size, orientation, zoom, reflow, numeric keyboards?
7. Which criteria govern count-ups, reveals, and reduced-motion preferences?
8. How is contrast established on a dark theme (computed colors, hairlines, focus rings), and what is APCA's standing?
9. What test method does a serious team run, and what do automated engines miss?

Reading note. A second researcher completed this file after the first was interrupted. All 21 sources the first researcher cited (E1-E21) were re-read first line to last before the findings were written. Extraction quirk: the cached WCAG 2.2 copy lost its success-criterion number headings and all of Guideline 2.4, so 2.4.x text is quoted from the Understanding pages.

## Findings

### Decision 1: the applicable WCAG 2.2 A and AA criteria

**F1. WCAG 2.2 Level AA is the correct conformance target, and AAA is a source of selected targets only.** W3C advises WCAG 2.2 over earlier versions and says AAA should not be a blanket policy; conformance covers every responsive variation of a page and every step of a process. **Confidence:** High. **Basis:** single-source (Tier 2 normative). **Anchors:** [E1aj, E1ac, E1ah, E1at, E22f]. **So what for a finance app:** test all five steps at mobile and desktop widths against A and AA, and adopt 2.5.5, 2.4.13, 2.3.3 and 3.1.5 as stretch targets.

**F2. Applicable criteria, requirement, and test.** The table is the audit checklist. **Confidence:** High. **Basis:** single-source (Tier 2). **Anchors:** in the table. **So what for a finance app:** each row is a pass/fail check on the running app.

| SC (level) | Requirement in one sentence | Techniques / failures that matter here | Auditor test | Anchors |
|---|---|---|---|---|
| 1.1.1 (A) | Non-text content has a text alternative with the same purpose | Chart with no alternative; F13 | Each chart exposes a name plus a summary or table | E1an, E12a |
| 1.3.1 (A) | Structure and relationships shown visually are in markup or text | Label association, headings, table markup | Inspect accessibility tree: every input named by its label; headings nested | E1a, E21a |
| 1.3.4 (AA) | No lock to portrait or landscape | - | Rotate a phone on every step | E1ab |
| 1.3.5 (AA) | Inputs about the user that match the input-purpose list carry that purpose | Scoped to data about the user; budget amounts are out of scope | Any future name, email, or birthday field has `autocomplete` | E1b, E16a, E16b |
| 1.4.1 (A) | Color is never the only visual cue | G14; F13 (charts), F81 (error fields) | View in grayscale: status, series, and errors still distinguishable | E1c, E12b, E12c, E12d, E12e |
| 1.4.3 (AA) | Text contrast at least 4.5:1, large text 3:1 | G18; F24, F83; covers placeholder and hover text; no rounding | Compute from rendered colors for every text token on every surface | E1d, E13a, E13b, E13c, E13g, E13f |
| 1.4.4 (AA) | Text resizes to 200% without loss | Works together with reflow | Browser zoom 200%: nothing clipped or overlapped | E1e, E11e |
| 1.4.10 (AA) | No two-dimensional scrolling at 320 CSS px wide | C34 un-fix sticky bars; charts stay in viewport; tables scroll in own container | 1280 px window at 400% zoom on each step | E1f, E11a, E11b, E11c, E11d, E11f, E11g |
| 1.4.11 (AA) | Visual information needed to identify controls, states, and graph parts has 3:1 against adjacent colors | Input boundary counts only when nothing else identifies the field; thumb, focus ring, each chart line count | Measure input edge or fill, slider track and thumb, focus ring, each series against its surround; test least-contrast area | E1g, E1h, E2a, E2b, E2e, E2f, E2g, E2n, E2m |
| 1.4.12 (AA) | No loss when users set line height 1.5, paragraph 2, letter 0.12, word 0.16 | Fixed-height cards clip text | Apply the text-spacing bookmarklet on each step | E1i |
| 1.4.13 (AA) | Hover or focus popups are dismissible, hoverable, persistent | SCR39; F95; applies to help and chart tooltips | Esc closes without moving pointer; pointer can enter the tooltip; keyboard focus opens it | E1j, E17a, E17b, E17c, E17d, E17e |
| 2.1.1 (A) | All functionality works from a keyboard | Sliders, tabs, menu, chart data | Complete the plan with keyboard only | E1k, E40b |
| 2.1.2 (A) | Focus can always leave a component | Menus, dialogs | Tab and Esc out of every widget | E1l |
| 2.2.2 (A) | Motion that starts automatically, lasts over five seconds, and runs beside other content can be paused | "Starts automatically" includes scroll-triggered | Time every animation; none loops or exceeds 5 s without a control | E1n, E1m, E9a, E9b, E9c, E9d, E9e |
| 2.3.1 (A) | Nothing flashes more than three times a second | - | Inspect animations | E1aq |
| 2.4.3 (A) | Focus order preserves meaning | G59; dialogs return focus | Tab through each step; open and close menu and dialogs | E20a, E20b, E20c |
| 2.4.6 (AA) | Headings and labels describe purpose | - | Read the heading list and label list out of context | E21a, E21b |
| 2.4.7 (AA) | Keyboard focus indicator is visible and persistent | Must also meet 1.4.11 | Tab to every control in both themes of state (hover, selected) | E7a, E7b, E7c |
| 2.4.11 (AA) | Focused component is not entirely hidden by author content | Sticky footers named; scroll-padding | On mobile, Tab through a long step with the bottom bar present | E4a, E4b, E4c, E4d |
| 2.5.3 (A) | Accessible name contains the visible label text | aria-label that differs from the visible label | Compare visible label and computed name for each slider and input | E1ar, E19e |
| 2.5.7 (AA) | Dragging has a single-pointer alternative | Track tap or a paired text input; keyboard alone does not satisfy | Tap the slider track; confirm value changes without dragging | E1p, E6a, E6b, E6c, E6d |
| 2.5.8 (AA) | Pointer targets are at least 24 by 24 CSS px or spaced | Slider counts as one target; dense chart points may be essential | Measure every icon button, tab, chip, tooltip trigger | E1q, E1r, E5a, E5b, E5d, E5f |
| 3.1.1 (A) | Page language is declared | - | `html[lang]` present | E1au |
| 3.2.2 (A) | Changing a control does not change context without warning | Live recalculation is a content change and passes; auto-advancing focus or step does not | Type in every field: focus and step stay put | E1t, E14a, E14b, E14c |
| 3.3.1 (A) | Detected input errors are identified in text | Silent clamping must be described | Enter out-of-range values; a text message names the field and the change | E1u, E18a, E18b, E18c |
| 3.3.2 (A) | Inputs have visible, persistent labels or instructions | aria-label alone can fail; placeholder-only fails | Every field shows a label and unit while filled | E1v, E19a, E19b, E19c, E19d |
| 3.3.3 (AA) | Known corrections are suggested | - | Error text says what to enter | E1w |
| 3.3.7 (A) | Data already entered in the process is not asked for again | G221 | Step 2 and later reuse Step 1 values | E1x, E15a, E15c |
| 4.1.2 (A) | Custom components expose name, role, state, value, and changes | Native controls already pass | Screen-reader pass over tabs, sliders, menu, disclosure | E1y, E1am |
| 4.1.3 (AA) | Status messages are exposed by role without taking focus | ARIA22 role=status; F103 | With a screen reader, change an input; the result summary is announced once, as a whole phrase | E1z, E1aa, E3c, E3d, E3e, E3f |

**F3. Removed and out-of-scope items.** 4.1.1 Parsing was removed in WCAG 2.2. 1.3.5 does not apply to budget amounts because they are not information about the user from the input-purpose list. 3.3.7 does not require storage between sessions, so the app's local persistence exceeds the criterion. **Confidence:** High. **Basis:** single-source (Tier 2). **Anchors:** [E22e, E16a, E15b]. **So what for a finance app:** do not add `autocomplete` tokens to money fields, and do not claim persistence as a WCAG duty.

**F4. Results that update as the user types are status messages when they report the result of the action.** Modified persistent text counts as a new status message; the whole phrase should be the live unit; the criterion does not ask for new messages, and over-announcing is a named risk that needs user testing. Tab switches are covered by 4.1.2, not 4.1.3. **Confidence:** High. **Basis:** single-source (Tier 2) plus Tier 3 role definition. **Anchors:** [E3a, E3b, E3c, E3d, E3g, E3j, E3k, E41a, E41c, E41d]. **So what for a finance app:** one polite, atomic summary region per step (for example "Your number: $1.2 million, on track in 8 of 10 futures"), debounced, and nothing else live.

### Decision 2: status of standards and law (December 2026)

**F5. WCAG 2.2 is a W3C Recommendation (5 October 2023, updated 12 December 2024) and an ISO standard.** ISO/IEC 40500:2025 equals the October 2023 text; W3C expects the December 2024 text as ISO/IEC 40500:2026 by late 2026; the 2026 edition of EN 301 549 uses WCAG 2.2. **Confidence:** High. **Basis:** consensus (spec plus WAI overview). **Anchors:** [E1ad, E1ae, E22a, E22b, E22c, E22d]. **So what for a finance app:** cite "WCAG 2.2 Level AA" as the stated target on the methodology or accessibility page.

**F6. WCAG 3 is an incomplete draft, updated September 2026, and W3C does not expect a finished standard for a few more years.** Its draft conformance model tags core requirements (physical harm, risk, barrier, friction) and aims to cover more cognitive needs. W3C says the best preparation is meeting WCAG 2.2 now. **Confidence:** High. **Basis:** single-source (W3C WAI). **Anchors:** [E23a, E23b, E23c, E23d, E23e, E23f]. **So what for a finance app:** build nothing to WCAG 3; review once a year.

**F7. WAI-ARIA 1.2 is the Recommendation (6 June 2023); ARIA 1.3 is a draft.** **Confidence:** High. **Basis:** single-source. **Anchors:** [E24a, E24b]. **So what for a finance app:** use only ARIA 1.2 features.

**F8. The ADA Title II web rule sets WCAG 2.1 Level AA for state and local governments, with compliance dates moved in April 2026 to 26 April 2027 (population 50,000 or more) and 26 April 2028 (smaller entities and special districts).** The rule reaches content a public entity makes available through an arrangement with someone else. **Confidence:** High. **Basis:** single-source (DOJ fact sheet, updated for the interim final rule). **Anchors:** [E25a, E25b, E25c, E25d]. **So what for a finance app:** a public library, college, or agency that adopts or embeds the tool will need WCAG 2.1 AA from it by those dates.

**F9. No regime read here names a free educational tool published by a private individual; the bar is chosen, not imposed.** The ADA covers state and local governments and businesses open to the public, and DOJ has no detailed web standard for the latter; Section 508 binds federal agencies and is harmonised with WCAG 2.0; the EAA covers a listed set of products and services and applied from 28 June 2025. This is a reading of published scope statements and is not legal advice. **Confidence:** Moderate. **Basis:** consensus of official summaries; statutes not read in full. **Anchors:** [E26a, E26b, E27a, E27b, E27c, E28a, E28b, E29a]. **So what for a finance app:** hold WCAG 2.2 AA because the audience skews older and nervous, and because it satisfies every regime above at once.

### Decision 3: ARIA Authoring Practices patterns

**F10. Native HTML comes first, and more ARIA correlates with more detected errors.** The first rule of ARIA use is to use a native element where one exists; ARIA roles add no keyboard behavior; home pages with ARIA averaged 59.1 detected errors against 42 without. **Confidence:** High. **Basis:** consensus. **Anchors:** [E40a, E40c, E38a, E38b, E1am, E53e]. **So what for a finance app:** `button`, `input type="range"`, `details` or `button[aria-expanded]`, and `table` before any custom widget.

**F11. Pattern requirements.** **Confidence:** High. **Basis:** single-source (APG, Tier 3) with MDN corroboration. **Anchors:** in the table. **So what for a finance app:** the table is the component contract.

| Pattern | Roles, states, properties | Keyboard | Notes for this product | Anchors |
|---|---|---|---|---|
| Tabs | `tablist` (labelled), `tab` with `aria-selected` and `aria-controls`, `tabpanel` labelled by its tab; `aria-orientation="vertical"` for a vertical list | Tab lands on the active tab; arrows move and wrap; Home/End optional; Space or Enter activate | Automatic activation only when panels show without noticeable latency; otherwise manual. Panel needs `tabindex="0"` when its first content is not focusable | E30a, E30b, E30c, E30d, E30e, E30f, E30g |
| Slider | `slider`, `aria-valuenow/min/max`, `aria-valuetext` when the number alone is unclear, accessible name | Arrows step; Home/End to limits; Page Up/Down larger step (optional) | Prefer native range input; put the unit in `aria-valuetext` and keep it in sync; test with touch screen readers | E31a, E31b, E31c, E31d, E31e, E31f, E31g, E42a, E42b, E42c, E42d, E42e, E42f, E39a |
| Disclosure | `button` with `aria-expanded`; optional `aria-controls` | Enter, Space | Use for "how we calculated this" and data tables | E32a, E32b |
| Menu button | `button` with `aria-haspopup` and `aria-expanded`; container `menu` | Enter/Space open and focus the first item | Mobile "More" menu | E33a, E33b, E33c |
| Tooltip | `tooltip`, referenced by `aria-describedby` | Esc dismisses; focus stays on trigger | APG marks the pattern as work in progress; tooltip never takes focus; stays open while pointer is over it | E34a, E34b, E34c, E34d, E34e |
| Modal dialog | `dialog`, `aria-modal="true"`, label | Focus moves in; Tab cycles; Esc closes; focus returns to invoker | Default focus on the least destructive action for irreversible steps; visible close button | E35a, E35b, E35c, E35d, E35e |
| Alert | `alert` | none | Brief and important only; never moves focus; no auto-dismiss; limit frequency | E36a, E36b, E36c, E36d, E36e, E3i |
| Status | `status` (polite, atomic) | none | Never focused; announced when the user is idle | E41a, E41b, E41c, E41d |
| Meter | `meter`, `aria-valuenow/min/max`, `aria-valuetext`, name | none | For a bounded gauge such as success rate; not for progress | E37a, E37b, E37c, E37d |

**F12. APG code needs assistive-technology testing before release, and mobile support is incomplete.** The guide says interoperability testing is essential, that some ARIA features work in no mobile browser, and that touch screen readers may fail to operate ARIA sliders. **Confidence:** High. **Basis:** single-source (APG), corroborated by MDN. **Anchors:** [E38c, E38d, E38e, E31a, E31b]. **So what for a finance app:** eleven sliders on Step 2 are the highest-risk components; pair each with a text input.

### Decision 4: accessible data visualization

**F13. A chart needs a short name, a visible summary of its takeaway, and a structured alternative for the data.** W3C says long descriptions should be available to everyone, should carry scales, values, relationships and trends, and that the surrounding text should state what the chart shows; `aria-describedby` flattens structure, so a data table must be real markup. **Confidence:** High. **Basis:** consensus (WCAG, WAI tutorial, DOJ guidance). **Anchors:** [E1an, E46a, E46b, E46c, E46d, E26f, E12a]. **So what for a finance app:** every chart gets a one-sentence finding above it and a "View as table" disclosure below it.

**F14. A table or direct labels also relieve the 3:1 burden on chart marks, but the default state must already be perceivable.** Graphics need no 3:1 when labels and values are in text or a table follows; otherwise each line is a graphical object needing 3:1, thin lines should exceed it, and hover-only emphasis does not count. **Confidence:** High. **Basis:** single-source (Tier 2). **Anchors:** [E2g, E2h, E2i, E2j, E2d, E2p, E12c]. **So what for a finance app:** direct-label the median and 1-in-10 lines and vary dash pattern, so no series depends on hue.

**F15. Recharts 3 turns its accessibility layer on by default; it adds ARIA labels, roles, and arrow-key navigation, with a documented VoiceOver limitation.** The chart is one tab stop with `role="application"`; VoiceOver users must turn QuickNav off. The layer supplies no text summary or data table. **Confidence:** Moderate. **Basis:** single-source (Recharts wiki, Tier 3). **Anchors:** [E48a, E48b, E48c, E48d, E48e, E49a]. **So what for a finance app:** treat the layer as a supplement; the summary and table carry the content for screen-reader users.

**F16. Chartability is the available audit instrument for charts.** It offers 14 quick tests (20 to 40 minutes) and 50 heuristics in full. **Confidence:** Moderate. **Basis:** single-source (Tier 4). **Anchors:** [E47a, E47b, E47c]. **So what for a finance app:** run the 14-test pass on the Step 4 and Step 5 charts each release.

**F17. Forced-colors mode strips shadows and gradients and recolors by native semantics.** `box-shadow` and non-URL `background-image` are forced to none; system colors follow native elements, not ARIA roles. **Confidence:** High. **Basis:** single-source (MDN, Tier 3). **Anchors:** [E44a, E44b, E44c, E44d, E44e]. **So what for a finance app:** focus rings must be outlines, slider fill must not be a gradient alone, and SVG charts need a forced-colors check.

### Decision 5: cognitive accessibility and numeracy

**F18. W3C cognitive guidance is supplemental to WCAG and speaks directly to number-heavy content.** It says some people cannot use percentages or math concepts, asks for a non-math textual explanation, and gives auditors the question "Is the content usable without understanding math concepts?". WCAG itself states that AAA conformance still leaves cognitive gaps. **Confidence:** High. **Basis:** consensus (W3C note plus WCAG). **Anchors:** [E57a, E57b, E57c, E57d, E57g, E1af]. **So what for a finance app:** every headline number carries a plain-words sentence, and natural frequencies sit beside percentages.

**F19. Memory and fatigue across steps are recognised barriers.** Recall demands cause abandonment or wrong re-entry; all users tire through a multi-step process; visible focus helps people with attention and memory limits; placeholder-as-label fails users with memory conditions. **Confidence:** High. **Basis:** consensus. **Anchors:** [E15a, E15d, E15e, E57f, E8g, E56c, E19b]. **So what for a finance app:** carry values forward, show a running summary, keep labels visible, and keep saving progress.

**F20. Error prevention means asking for less, accepting natural formats, and confirming destructive actions.** COGA says to ask only for what is needed; GOV.UK says to accept a typed prefix without an error; WCAG 3.3.4 names actions that delete user-controllable data; APG advises least-destructive default focus. **Confidence:** Moderate. **Basis:** consensus (Tier 2 to 4). **Anchors:** [E57e, E56d, E1ap, E35c, E18a]. **So what for a finance app:** "Start over" needs a confirm or undo, and money fields accept "$1,200".

**F21. Reading level has a AAA benchmark of lower secondary education.** **Confidence:** High. **Basis:** single-source. **Anchors:** [E1ao, E19d]. **So what for a finance app:** helper text targets roughly grades 7 to 9 and stays short, since too much instruction also harms.

### Decision 6: mobile access

**F22. The minimum target is 24 by 24 CSS px; 44 by 44 is the enhanced level W3C suggests for important controls.** The requirement ignores zoom; a slider is one target. Apple and Material guidance could not be frozen (JavaScript-rendered pages). **Confidence:** High for WCAG; platform figures unverified. **Basis:** single-source (Tier 2). **Anchors:** [E1q, E1s, E5a, E5b, E5c, E5d, E5e, E5g, E1r]. **So what for a finance app:** 44 px for step navigation, primary buttons, and slider thumbs; 24 px floor everywhere.

**F23. Reflow is tested at 320 CSS px (1280 px at 400%), with sticky bars un-fixed or dismissible at that size.** Fixed bars also threaten 2.4.11. **Confidence:** High. **Basis:** single-source. **Anchors:** [E11a, E11c, E11d, E11g, E4b, E4c]. **So what for a finance app:** the 375 px design floor is not the test width; the bottom bar needs scroll-padding and a 320 px rule.

**F24. Money entry on phones uses a text input with `inputmode`, and avoids `type="number"`.** `inputmode="decimal"` shows digits and a decimal separator; `numeric` shows digits; neither validates. GOV.UK advises against `type="number"` and says screen readers do not read prefixes or suffixes, so the unit belongs in the label. **Confidence:** High. **Basis:** consensus (MDN plus GOV.UK). **Anchors:** [E45a, E45b, E45c, E45d, E56a, E56b, E56e]. **So what for a finance app:** label reads "Rent, dollars per month"; the "$" and "/mo" adornments are decoration.

### Decision 7: motion

**F25. Short entrance and count-up animations pass Level A when they end within five seconds, but scroll-triggered ones count as automatic and touch the AAA criterion.** 2.2.2 covers motion that starts automatically, including on scroll into view; 2.3.3 (AAA) asks that interaction-triggered motion can be disabled, with `prefers-reduced-motion` as the sufficient technique. **Confidence:** High. **Basis:** single-source (Tier 2). **Anchors:** [E1n, E9a, E9b, E9c, E9f, E1o, E10a, E10d, E1av]. **So what for a finance app:** cap every animation well under five seconds and never loop.

**F26. Reduced motion means remove, reduce, or replace, and the final value must be present without animation.** Scaling and panning are the named triggers; a dissolve is an accepted replacement; vestibular harm can be severe. **Confidence:** High. **Basis:** consensus (W3C plus MDN). **Anchors:** [E43a, E43b, E43c, E43d, E10b, E10c, E10e]. **So what for a finance app:** under the preference, numbers render at their final value at once and charts draw without tweening.

### Decision 8: dark-theme contrast

**F27. Contrast is judged on the colors the browser renders, with no rounding.** The ratio is (L1 + 0.05) / (L2 + 0.05) on relative luminance, measured against the background the text sits on; W3C says to take colors from the user agent or stylesheets. A translucent color therefore has to be composited before it is measured. **Confidence:** High. **Basis:** single-source (Tier 2). **Anchors:** [E1ak, E1al, E13h, E2q, E13b, E2c, E1ai]. **So what for a finance app:** token tests must blend alpha layers over each real surface and assert the result.

**F28. Hairline borders are the weak point of a dark flat theme.** A boundary needs 3:1 only when nothing else identifies the control, but W3C encourages boundaries for cognitive reasons, warns that thin lines render fainter than specified, and shows a low-contrast unlabeled input border as a failing example. **Confidence:** High. **Basis:** single-source (Tier 2). **Anchors:** [E2b, E2l, E2d, E2m, E2a, E2f, E2k]. **So what for a finance app:** inputs must be identifiable by a fill or border at 3:1 against the card, and slider tracks and thumbs need 3:1.

**F29. Focus rings: AA requires visibility and 3:1 against adjacent colors; the AAA target is a solid 2 px outline with 3:1 change of contrast.** Changing the page background removes the browser-default exception; a two-color ring works on mixed backgrounds. **Confidence:** High. **Basis:** single-source (Tier 2). **Anchors:** [E7a, E7c, E2e, E2o, E8a, E8b, E8c, E8d, E8e, E8f, E4e]. **So what for a finance app:** one global 2 px outline with offset, verified on Ink and Paper surfaces and on colored buttons.

**F30. The WCAG formula has a stated blind spot for red on dark, and the 4.5:1 figure is tied to aging eyes.** W3C notes the luminance method holds except for long-wavelength colors on dark backgrounds for people with protanopia, and bases 4.5:1 on acuity typical around age 80. **Confidence:** High. **Basis:** single-source (Tier 2). **Anchors:** [E13i, E13d, E13j, E13e, E12f]. **So what for a finance app:** red shortfall text on near-black should clear the minimum with margin and always carry text or an icon.

**F31. APCA is not part of WCAG 2; its own readability criterion is a draft.** WCAG 2.2 defines only the luminance ratio. Whether the current WCAG 3 draft includes APCA was not verified. **Confidence:** Moderate. **Basis:** single-source each. **Anchors:** [E1ak, E54a, E54b, E23a]. **So what for a finance app:** APCA may inform design judgment on dark surfaces but cannot be the pass/fail gate.

### Decision 9: test method

**F32. Automated engines find a minority of criteria and roughly half of issues by volume.** Deque: 57.38% of issues across 13,000+ pages, from 16 of 50 WCAG 2.1 AA criteria; focus visibility, focus order, and non-text contrast issues were found only manually. UK GDS (2018): the best of 13 tools found 40% of 142 planted barriers. **Confidence:** High on direction; the two figures measure different things. **Basis:** contradiction explained by method. **Anchors:** [E50a, E50b, E50c, E50d, E51a, E51b, E51c]. **So what for a finance app:** a green axe run is a floor, and the criteria this product leans on most (1.4.11, 2.4.7, 2.4.3, 4.1.3) need manual checks.

**F33. Official and vendor guidance agree on automated plus manual plus user testing.** WCAG is written for both; DOJ says a clean report does not mean accessible; Playwright recommends all three and notes axe scans only the current state. **Confidence:** High. **Basis:** consensus. **Anchors:** [E1as, E26c, E26d, E55a, E55b, E55c, E55d, E53f, E3k]. **So what for a finance app:** CI scans every step and every open state (menu, tooltip, disclosure, error), not only the landing view.

**F34. WCAG-EM 2 (23 July 2026) gives the audit structure: scope, explore, sample, evaluate, report, with users with disabilities involved.** **Confidence:** High. **Basis:** single-source. **Anchors:** [E52a, E52b, E52c, E52d]. **So what for a finance app:** the audit report follows the five steps and lists the browser and assistive-technology pairs used.

**F35. Six failure types make up 96% of detected errors on the top million home pages (2026), led by low-contrast text on 83.9%.** 95.9% of pages had detected failures; a third of form inputs were unlabeled. **Confidence:** High. **Basis:** single-source (original study). **Anchors:** [E53a, E53b, E53c, E53d, E53g]. **So what for a finance app:** contrast and labels are the regression tests to keep permanent.

**F36. A public route to report accessibility problems is expected practice.** **Confidence:** Moderate. **Basis:** single-source (DOJ guidance). **Anchors:** [E26e]. **So what for a finance app:** the accessibility statement names the target, known gaps, and a contact route.

## Standards candidates

| ID | Standard | How to verify | Priority | Anchors |
|---|---|---|---|---|
| A11Y-01 | The app MUST meet every WCAG 2.2 Level A and AA criterion in table F2 on all steps at 320 px and 1280 px widths | Audit report with one pass/fail row per criterion per step | Must | E1aj, E1ah, E22f |
| A11Y-02 | Every form control MUST have a visible, persistent label programmatically associated with it | Accessibility tree shows a name for each input; label remains visible when the field is filled | Must | E1a, E1v, E19b |
| A11Y-03 | The accessible name of every control MUST contain its visible label text | For each control compare visible text with computed name (dev tools) | Must | E1ar, E19e |
| A11Y-04 | Money fields MUST state currency and period in the label or hint text | Screen reader reads "dollars per month" (or equivalent) for each field | Must | E56b, E19c |
| A11Y-05 | Money fields SHOULD be `type="text"` with `inputmode="decimal"` or `numeric`, never `type="number"` | grep for `type="number"`; open each field on iOS and Android and check the keypad | Should | E56a, E45b, E45c |
| A11Y-06 | Money fields MUST accept a typed "$" and commas without an error | Type "$1,200" in each field; value parses to 1200 | Should | E56d |
| A11Y-07 | Any clamped or rejected input MUST produce a text message naming the field and the corrected value | Enter values above max and below min in each field and slider-paired input | Must | E1u, E18a |
| A11Y-08 | All text MUST meet 4.5:1 (3:1 at 24 px, or 18.5 px bold) computed from rendered colors with alpha composited, unrounded | Unit test over every text token on every surface token; axe color-contrast in CI | Must | E1d, E13b, E13c, E13h, E1al |
| A11Y-09 | Placeholder text MUST meet 4.5:1 and MUST NOT be the only label | Inspect each placeholder color; remove placeholder and confirm a label remains | Must | E13a, E19b, E56c |
| A11Y-10 | Each input MUST be identifiable by a border or fill with 3:1 against the surface it sits on | Measure input edge or fill against card color for default, hover, and error states | Must | E1g, E2a, E2b, E2m |
| A11Y-11 | Slider track, filled portion, and thumb MUST each have 3:1 against adjacent colors | Measure in default and focused states | Must | E2f, E1g |
| A11Y-12 | Every focusable element MUST show a persistent focus indicator with 3:1 against adjacent colors | Keyboard pass on each step; measure ring against Ink, Paper, and button fills | Must | E7a, E7b, E2e |
| A11Y-13 | The focus indicator SHOULD be a solid outline at least 2 CSS px thick with 3:1 change of contrast (SC 2.4.13) | Inspect `:focus-visible` rule; measure focused versus unfocused pixels | Should | E8a, E8b, E8c |
| A11Y-14 | Focus indicators MUST be drawn with `outline` (or border), not `box-shadow` alone | grep focus styles; enable Windows forced colors and Tab through | Should | E44b |
| A11Y-15 | Status, gain or loss, and chart series MUST carry a non-color cue (text, icon, pattern, or direct label) | Grayscale screenshot of each step: all meanings recoverable | Must | E1c, E12b, E12c |
| A11Y-16 | A focused control MUST NOT be fully hidden by the mobile bottom bar or any sticky element | At 375 px and 320 px, Tab through each step; `scroll-padding-bottom` at least the bar height | Must | E4a, E4b, E4c |
| A11Y-17 | Content MUST reflow at 320 CSS px with no horizontal page scroll; charts stay inside the viewport; wide tables scroll in their own container | 1280 px window at 400% zoom on every step | Must | E1f, E11a, E11b, E11f |
| A11Y-18 | Sticky bars SHOULD become static or dismissible at 320 CSS px width | Inspect layout at 400% zoom | Should | E11c, E11d |
| A11Y-19 | Text MUST resize to 200% and survive WCAG text-spacing overrides without clipping | Zoom 200%; apply text-spacing bookmarklet | Must | E1e, E1i |
| A11Y-20 | The app MUST work in portrait and landscape | Rotate device on each step | Must | E1ab |
| A11Y-21 | Pointer targets MUST be at least 24 by 24 CSS px or pass the spacing exception | Measure all icon buttons, chips, tabs, tooltip triggers | Must | E1q, E5a |
| A11Y-22 | Step navigation, primary buttons, and slider thumbs SHOULD be at least 44 by 44 CSS px | Measure | Should | E5c, E1s |
| A11Y-23 | Every slider MUST change value by tapping the track and SHOULD be paired with a text input for the same value | Tap track without dragging; type an exact value | Must | E1p, E6a, E6b |
| A11Y-24 | Sliders MUST be native `input type="range"` unless a documented need rules it out | grep for `role="slider"` | Should | E42a, E40a |
| A11Y-25 | Every slider MUST expose an accessible name and an `aria-valuetext` with unit that updates with the value | Screen reader announces, for example, "Dining, $450 per month" while arrowing | Must | E42f, E31c, E42d, E39a |
| A11Y-26 | Sliders MUST be tested with VoiceOver on iOS and TalkBack on Android before release | Test log lists both, with pass/fail per slider | Should | E31a, E38d |
| A11Y-27 | Step navigation implemented as tabs MUST follow the APG tabs pattern, with `aria-orientation="vertical"` on a vertical list | Inspect roles and states; arrow, Home, End, Tab behavior | Must | E30c, E30d, E30e |
| A11Y-28 | Tabs whose panels are lazy-loaded MUST use manual activation (Space or Enter) | Arrow across tabs: panel does not change until activated, or changes with no visible delay | Should | E30a, E30b |
| A11Y-29 | Changing any input MUST NOT move focus or change step | Type in every field and move every slider | Must | E1t, E14a |
| A11Y-30 | Each step with live results MUST expose one `role="status"` summary containing the whole result phrase, updated after input settles | Screen reader: one announcement per pause in typing, full sentence | Must | E1z, E3c, E3d, E41c |
| A11Y-31 | `role="alert"` and `aria-live="assertive"` MUST be reserved for important, time-sensitive messages | grep; review each use | Should | E3i, E36a, E36d |
| A11Y-32 | Custom tooltips, including chart tooltips, MUST open on focus, close on Esc, stay open under the pointer, and persist until dismissed | Keyboard and pointer test on each tooltip | Must | E1j, E17c, E17e, E34d |
| A11Y-33 | Help that contains more than one sentence or any link SHOULD be a disclosure, not a tooltip | Review each help affordance | Should | E34a, E34b, E32a |
| A11Y-34 | Menus and dialogs MUST return focus to their trigger on close and close on Esc | Keyboard test | Must | E20b, E35b |
| A11Y-35 | Any action that erases the saved plan MUST be confirmable or undoable, with the safe choice focused by default | Activate "Start over"; observe confirm or undo | Must | E1ap, E35c |
| A11Y-36 | Every chart MUST have an accessible name and an adjacent visible sentence stating its main finding | Read page with charts hidden: findings still stated | Must | E1an, E46c |
| A11Y-37 | Every chart MUST offer its data as a real HTML table or text list reachable by keyboard | Open "View as table"; check `th` scope and values | Must | E46a, E46b, E46d, E2h |
| A11Y-38 | Chart series MUST be distinguishable without hue (direct labels, dash patterns, or markers) and have 3:1 against the plot background | Grayscale screenshot; measure each stroke | Must | E2g, E2j, E12a |
| A11Y-39 | Recharts `accessibilityLayer` SHOULD stay enabled, and the app MUST NOT depend on it for chart content | grep for `accessibilityLayer={false}`; confirm table and summary exist | Should | E48a, E48e |
| A11Y-40 | Charts and controls SHOULD remain usable in forced-colors mode | Windows High Contrast pass on each step | Should | E44a, E44c |
| A11Y-41 | No animation MAY run longer than five seconds or loop without a pause control | Time each animation | Must | E1n, E9c |
| A11Y-42 | Under `prefers-reduced-motion: reduce` the app MUST render final numbers and charts with no movement, and content MUST NOT depend on an animation finishing | Emulate the preference; screenshot at 0 ms | Must | E10a, E43a, E1o |
| A11Y-43 | Every key number SHOULD be accompanied by a plain-words sentence, and probabilities SHOULD be given as counts as well as percentages | Content review of Steps 3 to 5 | Should | E57b, E57c, E57d |
| A11Y-44 | Values entered in one step MUST be reused, not re-asked, in later steps | Walk the flow | Must | E1x, E15a |
| A11Y-45 | Helper and result copy SHOULD read at lower secondary level | Readability check on all strings | Could | E1ao |
| A11Y-46 | The page MUST declare its language and each view SHOULD have a descriptive heading structure | `html[lang]`; heading outline per step | Must | E1au, E21a |
| A11Y-47 | CI MUST run axe (WCAG 2 A, AA, 2.1, 2.2 tags) on every step and each open state, failing on any violation | Inspect the Playwright suite and CI log | Must | E55b, E55c, E1as |
| A11Y-48 | Each release MUST pass a manual keyboard pass and a screen-reader pass on a recorded browser and assistive-technology matrix | Signed checklist in the audit folder | Must | E26d, E38e, E50d |
| A11Y-49 | A full audit SHOULD follow WCAG-EM 2 and include Chartability's 14-test pass on each chart | Audit report structure | Should | E52d, E47b |
| A11Y-50 | The app SHOULD publish an accessibility statement with target (WCAG 2.2 AA), date, known gaps, and a contact route | Page exists and is linked from every view | Should | E26e, E1at |
| A11Y-51 | Testing with people with disabilities, including low numeracy, COULD be run before major releases | Research notes | Could | E52b, E3k |

## Perfect-app implications

- **One named target.** WCAG 2.2 AA everywhere, with four chosen AAA targets: 44 px primary targets, 2 px focus outline, reduced motion honoured, lower-secondary reading level [E1aj, E5c, E8c, E1o, E1ao].
- **Native controls.** Buttons, range inputs, tables, and disclosures; ARIA only for tabs, menu, status, and dialog [E40a, E38a, E53e].
- **Dual-control amounts.** Each slider has a labelled text field for the same value, satisfying dragging, precision, and touch screen-reader gaps at once [E6b, E31a].
- **Spoken units.** "$450 per month" in labels and `aria-valuetext`; visual "$" and "/mo" are extras [E56b, E31g, E37c].
- **Quiet live results.** One polite, atomic summary per step; no assertive regions; no announcement per keystroke [E3b, E3d, E41c].
- **Charts with three layers.** A sentence that states the finding, the picture with direct labels and non-hue encodings, and a data table [E46c, E2i, E46a].
- **Dark theme by measurement.** Tokens are tested as composited colors on each surface; inputs and tracks are visible at 3:1; one outline focus ring; red never stands alone [E13h, E2a, E8c, E13i].
- **Motion as garnish.** Under five seconds, never looping, absent under the reduced-motion preference, and never a gate on content [E1n, E43a].
- **Mobile at 320 px.** Reflow verified at 400% zoom; the bottom bar never covers focus; numeric keypads appear [E11a, E4b, E45a].
- **Numbers with words.** Counts beside percentages, a plain sentence beside each figure, and confirmation before the plan is erased [E57b, E57c, E1ap].
- **Proof.** CI axe scans of every state, a per-release manual matrix, an annual WCAG-EM audit, and a public statement with a contact route [E55c, E26d, E52d, E26e].

Anti-features: no accessibility overlay or "clean scan" claim as proof [E26c, E53f]; no tooltip-only help for essential information [E34a]; no placeholder-as-label [E56c]; no auto-advance on input [E14a]; no color-only status [E12b]; no custom slider where a native one works [E42a]; no auto-dismissing alerts [E36c]; no `type="number"` money fields [E56a].

## Where the evidence disagrees with this app's canonical.md

1. **Section 6 lists a palette the product no longer uses.** Canonical names `#0f172a`, `#1e293b`, `#334155`; the ratified design system and `src/styles/global.css` use Ink `#0a0f1e`, Paper `#101828`, Subtle `#1d2a44`. Every ratio in section 7 was computed on the old surfaces. WCAG judges the rendered pair [E1al, E13h], so section 7 must be recomputed. Researcher's own computation with the WCAG formula [E1ak], for the auditor to reproduce: on Paper, `#94a3b8` 6.92, `#3b82f6` 4.83, `#ef4444` 4.72, `#10b981` 7.00, `#f59e0b` 8.26, `#8b5cf6` 4.19, `#a78bfa` 6.52, `#64748b` 3.73. The text rules in section 7 survive the change; the margins on blue and red text stay thin.
2. **Section 7 covers text only.** It has no row for non-text contrast (SC 1.4.11). Computed: Subtle `#1d2a44` against Paper is 1.24:1 and against Ink 1.33:1. Where a hairline in that color is the only thing identifying an input, slider track, or card-bound control, the 3:1 requirement is not met [E1g, E2a, E2b, E2m, E2d]. Canonical needs a non-text table: input boundary or fill, slider track and thumb, focus ring, chart strokes.
3. **Section 7 gives accent ratios on the background only ("-" for cards).** Text sits on cards. The old card values were below 4.5:1 for blue (3.98) and red (3.89); on Paper they pass. Canonical should state both surfaces [E1al].
4. **Section 7 sets large text at "18.66px bold or 24px".** W3C's figure is approximately 18.5 px bold and 24 px [E13c, E1ag]. The canonical value is slightly stricter and safe; align the wording.
5. **Section 7 treats 4.5:1 as the bar without the no-rounding rule or the thin-font caution.** 4.499 fails, and W3C advises exceeding the minimum for thin strokes; Geist Mono numerals at small sizes deserve margin [E13b, E13e].
6. **Red on near-black.** Section 7 passes `#ef4444` at 4.74 (now 4.72 on Paper, 5.07 on Ink). W3C flags long-wavelength colors on dark backgrounds as the case its formula under-serves for protanopia [E13i]. Canonical's "never color alone" rule is confirmed and matters most here [E12c].
7. **Section 6 "respect prefers-reduced-motion" is confirmed** and can be made testable: final values present with no animation [E10a, E43a].
8. **Section 7 "status never by color alone" is confirmed** by SC 1.4.1 and should extend to chart series [E1c, E12a].
9. **Not in canonical at all:** focus-ring specification (2 px outline, 3:1), target sizes (24 px floor, 44 px primary), and the 320 px reflow width (the design floor of 375 px is not the WCAG test width) [E8c, E1q, E11a].
10. **White label on the blue primary button** computes to 3.68:1, below 4.5:1 for normal-size text; canonical has no row for text on accent fills [E1d].

## Contradictions and open questions

- **Automated coverage figures differ (57% versus 40%).** Deque counts issue volume in real audits with axe; GDS counted planted barriers in 2018 across 13 tools. Both support the same practice [E50a, E51a].
- **Tooltip pattern unsettled.** APG labels it work in progress, while SC 1.4.13 is normative; follow the SC and prefer disclosures [E34a, E1j].
- **Is a debounced result summary too chatty?** W3C defers to user testing [E3k]. Open.
- **Does `role="application"` on Recharts containers help or hinder screen-reader users of this app?** Only the vendor's account was read [E48d]. Needs a hands-on test.
- **APCA in the September 2026 WCAG 3 draft:** not verified.
- **EAA scope for a free tool offered to EU users, and its microenterprise treatment:** directive text could not be frozen.
- Cross-domain: natural-frequency and icon-array presentation of probabilities belongs to 05 (UX and risk communication); CI wiring of axe with Playwright belongs to 07 (engineering); the accessibility statement as a public representation touches 08 (trust).
- Housekeeping: the first researcher reported 24 stray WCAG anchors written by accident into `anchors/01-retirement-income-science.json` (ids E1k to E1aj with the WCAG cached path). They were not touched here; the owner of file 01 should remove them.

## Unverified leads

- Apple Human Interface Guidelines 44 pt and Material Design 48 dp touch targets (pages render thin; not frozen).
- Urban Institute "Do No Harm Guide: Centering Accessibility in Data Visualization" (HTTP 403).
- WebAIM Screen Reader User Survey #10 (probed, not read): headings as the main navigation method is quoted only via the WebAIM Million.
- ACT rule "Text has minimum contrast" and axe-core's handling of semi-transparent colors (ACT URL returned 404).
- Revised Section 508 E205.4 incorporating WCAG 2.0 A and AA by reference (the cached Access Board page held only the superseded 2000 appendix).
- The April 2026 interim final rule text in the Federal Register (frozen, not read; the DOJ fact sheet was used).
- British Dyslexia Association style guide and dedicated dyscalculia guidance (not located in a freezable form).
- Understanding pages for 1.3.1, 1.4.4, 1.4.12, 2.1.1, 2.1.2, 3.3.3, 4.1.2 (frozen by the first researcher, not read; the spec text is cited).

## Evidence

Cache root: `~/Desktop/BRAIN/.webread_cache/`. All fetched 2026-12-01 (exact times in the anchors file).

| ID | cached path | source_url | fetched_at | tier | level | what it supports |
|---|---|---|---|---|---|---|
| E1 | w3c.github.io/wcag-guidelines-22.md | https://w3c.github.io/wcag/guidelines/22/ | 2026-12-01 | 2 | full-text | Normative SC text, definitions, conformance |
| E2 | w3c.github.io/wcag-understanding-non-text-contrast.html.md | https://w3c.github.io/wcag/understanding/non-text-contrast.html | 2026-12-01 | 2 | full-text | 1.4.11 |
| E3 | w3c.github.io/wcag-understanding-status-messages.html.md | .../understanding/status-messages.html | 2026-12-01 | 2 | full-text | 4.1.3 |
| E4 | w3c.github.io/wcag-understanding-focus-not-obscured-minimum.html.md | .../understanding/focus-not-obscured-minimum.html | 2026-12-01 | 2 | full-text | 2.4.11 |
| E5 | w3c.github.io/wcag-understanding-target-size-minimum.html.md | .../understanding/target-size-minimum.html | 2026-12-01 | 2 | full-text | 2.5.8 |
| E6 | w3c.github.io/wcag-understanding-dragging-movements.html.md | .../understanding/dragging-movements.html | 2026-12-01 | 2 | full-text | 2.5.7 |
| E7 | w3c.github.io/wcag-understanding-focus-visible.html.md | .../understanding/focus-visible.html | 2026-12-01 | 2 | full-text | 2.4.7 |
| E8 | w3c.github.io/wcag-understanding-focus-appearance.html.md | .../understanding/focus-appearance.html | 2026-12-01 | 2 | full-text | 2.4.13 |
| E9 | w3c.github.io/wcag-understanding-pause-stop-hide.html.md | .../understanding/pause-stop-hide.html | 2026-12-01 | 2 | full-text | 2.2.2 |
| E10 | w3c.github.io/wcag-understanding-animation-from-interactions.html.md | .../understanding/animation-from-interactions.html | 2026-12-01 | 2 | full-text | 2.3.3 |
| E11 | w3c.github.io/wcag-understanding-reflow.html.md | .../understanding/reflow.html | 2026-12-01 | 2 | full-text | 1.4.10 |
| E12 | w3c.github.io/wcag-understanding-use-of-color.html.md | .../understanding/use-of-color.html | 2026-12-01 | 2 | full-text | 1.4.1 |
| E13 | w3c.github.io/wcag-understanding-contrast-minimum.html.md | .../understanding/contrast-minimum.html | 2026-12-01 | 2 | full-text | 1.4.3 |
| E14 | w3c.github.io/wcag-understanding-on-input.html.md | .../understanding/on-input.html | 2026-12-01 | 2 | full-text | 3.2.2 |
| E15 | w3c.github.io/wcag-understanding-redundant-entry.html.md | .../understanding/redundant-entry.html | 2026-12-01 | 2 | full-text | 3.3.7 |
| E16 | w3c.github.io/wcag-understanding-identify-input-purpose.html.md | .../understanding/identify-input-purpose.html | 2026-12-01 | 2 | full-text | 1.3.5 |
| E17 | w3c.github.io/wcag-understanding-content-on-hover-or-focus.html.md | .../understanding/content-on-hover-or-focus.html | 2026-12-01 | 2 | full-text | 1.4.13 |
| E18 | w3c.github.io/wcag-understanding-error-identification.html.md | .../understanding/error-identification.html | 2026-12-01 | 2 | full-text | 3.3.1 |
| E19 | w3c.github.io/wcag-understanding-labels-or-instructions.html.md | .../understanding/labels-or-instructions.html | 2026-12-01 | 2 | full-text | 3.3.2 |
| E20 | w3c.github.io/wcag-understanding-focus-order.html.md | .../understanding/focus-order.html | 2026-12-01 | 2 | full-text | 2.4.3 |
| E21 | w3c.github.io/wcag-understanding-headings-and-labels.html.md | .../understanding/headings-and-labels.html | 2026-12-01 | 2 | full-text | 2.4.6 |
| E22 | w3c.github.io/wai-website-standards-guidelines-wcag.md | https://w3c.github.io/wai-website/standards-guidelines/wcag/ | 2026-12-01 | 3 | full-text | WCAG 2.2 status, ISO, EN 301 549 |
| E23 | w3c.github.io/wai-website-standards-guidelines-wcag-wcag3-intro.md | .../wai-website/standards-guidelines/wcag/wcag3-intro/ | 2026-12-01 | 3 | full-text | WCAG 3 status |
| E24 | w3c.github.io/wai-website-standards-guidelines-aria.md | .../wai-website/standards-guidelines/aria/ | 2026-12-01 | 3 | full-text | ARIA 1.2, 1.3 status |
| E25 | www.ada.gov/resources-2024-03-08-web-rule.md | https://www.ada.gov/resources/2024-03-08-web-rule/ | 2026-12-01 | 2 | full-text | Title II rule and 2026 dates |
| E26 | www.ada.gov/resources-web-guidance.md | https://www.ada.gov/resources/web-guidance/ | 2026-12-01 | 3 | full-text | ADA scope; manual plus automated |
| E27 | www.section508.gov/manage-laws-and-policies.md | https://www.section508.gov/manage/laws-and-policies/ | 2026-12-01 | 3 | full-text | Section 508 |
| E28 | commission.europa.eu/strategy-and-policy-...-7aa6dadf.md | https://commission.europa.eu/.../european-accessibility-act-eaa_en | 2026-12-01 | 3 | full-text | EAA scope |
| E29 | accessible-eu-centre.ec.europa.eu/content-corner-news-eaa-comes-effect-june-2025-...md | https://accessible-eu-centre.ec.europa.eu/... | 2026-12-01 | 3 | full-text | EAA date |
| E30-E37 | w3c.github.io/wai-website-ARIA-apg-patterns-{tabs,slider,disclosure,menu-button,tooltip,dialog-modal,alert,meter}.md | https://w3c.github.io/wai-website/ARIA/apg/patterns/.../ | 2026-12-01 | 3 | full-text | APG patterns |
| E38 | w3c.github.io/wai-website-ARIA-apg-practices-read-me-first.md | .../apg/practices/read-me-first/ | 2026-12-01 | 3 | full-text | No ARIA is better than bad ARIA |
| E39 | w3c.github.io/wai-website-ARIA-apg-practices-range-related-properties.md | .../apg/practices/range-related-properties/ | 2026-12-01 | 3 | full-text (cached extraction is the introduction only) | aria-valuetext |
| E40 | w3c.github.io/using-aria.md | https://w3c.github.io/using-aria/ | 2026-12-01 | 3 | full-text (cached extraction holds rules 1-4) | Rules of ARIA use |
| E41 | developer.mozilla.org/...Roles-status_role.md | MDN ARIA: status role | 2026-12-01 | 3 | full-text | role=status |
| E42 | developer.mozilla.org/...Roles-slider_role.md | MDN ARIA: slider role | 2026-12-01 | 3 | full-text | native range first |
| E43 | developer.mozilla.org/...media-prefers-reduced-motion.md | MDN prefers-reduced-motion | 2026-12-01 | 3 | full-text | reduced motion |
| E44 | developer.mozilla.org/...media-forced-colors.md | MDN forced-colors | 2026-12-01 | 3 | full-text | forced colors |
| E45 | developer.mozilla.org/...Global_attributes-inputmode.md | MDN inputmode | 2026-12-01 | 3 | full-text | numeric keyboards |
| E46 | w3c.github.io/wai-website-tutorials-images-complex.md | https://w3c.github.io/wai-website/tutorials/images/complex/ | 2026-12-01 | 3 | full-text | chart descriptions |
| E47 | chartability.fizz.studio/index.md | https://chartability.fizz.studio/ | 2026-12-01 | 4 | full-text | chart audit heuristics |
| E48 | github.com/recharts-recharts-wiki-Recharts-and-accessibility.md | https://github.com/recharts/recharts/wiki/Recharts-and-accessibility | 2026-12-01 | 3 | full-text | Recharts accessibility layer |
| E49 | github.com/recharts-recharts-wiki-3.0-migration-guide.md | https://github.com/recharts/recharts/wiki/3.0-migration-guide | 2026-12-01 | 3 | full-text | Recharts 3 default |
| E50 | www.deque.com/automated-accessibility-coverage-report.md | https://www.deque.com/automated-accessibility-coverage-report/ | 2026-12-01 | 4 | full-text | automated coverage |
| E51 | alphagov.github.io/accessibility-tool-audit.md | https://alphagov.github.io/accessibility-tool-audit/ | 2026-12-01 | 4 | full-text | tool comparison (2018) |
| E52 | w3c.github.io/wai-website-test-evaluate-conformance-wcag-em.md | https://w3c.github.io/wai-website/test-evaluate/conformance/wcag-em/ | 2026-12-01 | 3 | full-text | WCAG-EM 2 |
| E53 | webaim.org/projects-million.md | https://webaim.org/projects/million/ | 2026-12-01 | 2 | full-text | WebAIM Million 2026 |
| E54 | raw.githubusercontent.com/Myndex-SAPC-APCA-master-README.md.md | https://raw.githubusercontent.com/Myndex/SAPC-APCA/master/README.md | 2026-12-01 | 3 | full-text | APCA standing |
| E55 | playwright.dev/docs-accessibility-testing.md | https://playwright.dev/docs/accessibility-testing | 2026-12-01 | 3 | full-text | axe in CI |
| E56 | design-system.service.gov.uk/components-text-input.md | https://design-system.service.gov.uk/components/text-input/ | 2026-12-01 | 4 | section-read (all guidance prose; code samples skipped) | numeric entry, prefixes |
| E57 | w3c.github.io/coga-content-usable.md | https://w3c.github.io/coga/content-usable/ | 2026-12-01 | 3 | section-read (summary, numeracy user stories and test questions; 18.7k words not read in full) | cognitive and numeracy guidance |
