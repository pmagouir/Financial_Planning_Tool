# Spec: Scroll-story opening for the Welcome page
# Owner: finplan-designer, with finplan-cfp and finplan-content | Created: 2026-12-23 | Status: approved 2026-12-23 (all six recommended answers), built, awaiting release

The storyboard below is the plan as approved. "Changes made while building" at the end lists where the page differs.

## In brief

The Welcome page asks a first-time visitor for nine money figures before it explains what "your number" is. This plan puts a four-chapter story between the headline and the quick estimate. One example person goes from what they spend to what closes their gap, and the form follows. Every figure comes from the app's own engine.

## Problem

Checked on enoughplan.com, 2026-12-23, at 1280, 1024, 844x390, 704 and 390 wide, in light and dark.

**What works now**
- The headline is short, and the first screen holds the promise, one main button and the privacy line at 1280 and 390.
- Paper, forest green and the serif headings look calm and trustworthy. Dark mode holds together.
- The quick estimate uses the full engine and states its assumptions.

**What a first-time visitor misses**
- **What the number is.** The page says "find your number" and never says what it is or where it comes from.
- **A reason to do the work.** The form starts right after the headline. It is 1,610px tall on desktop and 2,658px on a phone (about three phone screens), with 473 words and nine visible inputs. A pay-conversion table comes before the first question.
- **What an answer looks like.** The only result on show is a compound-growth demo ($500 a month for 30 years becomes $585K). It ignores inflation, while the plan itself reports today's dollars, so the first big number they see is on a different basis from their own.
- **That a gap can be closed.** Nothing says so until Step 4.
- **One set of step names.** The page counts seven steps and calls the last one "Protect." The menu numbers four of them and calls it "Insurance & Estate."

## Purpose and audience

**Reader:** someone who has never made a retirement plan and suspects the answer is bad news.
**What they should be able to say afterward:** "My number comes from what I spend. If I'm short, there are moves that help."
**Next action:** fill in the quick estimate.

## Where it goes

1. **Headline and buttons** stay first. "Get a quick estimate" still jumps straight to the form, and a second link starts the story.
2. **The story**, four chapters.
3. **The quick estimate**, introduced by one line that hands over from the example to the reader.
4. **The step list, the three authors and the disclaimer**, as now.

The growth demo and the four-number strip leave the page. Chapter 3 does the demo's job on the right basis, and Compound Calc stays in the menu.

The app always opens on Welcome, so people with a saved plan would meet the story on every visit. For them it closes to one button, "See how the number works."

The story never writes to the plan. The example is not copied into anyone's inputs.

## Storyboard

**Example person, the same one throughout:** age 40, spends $4,500 a month, takes home $5,500, has $100,000 saved, adds $1,000 a month, retires at 67, plans to age 95. All results are in today's dollars, before income tax. Always "they," with no name.

**What stays the same across chapters:** the $36,000 block from chapter 1 is stacked in chapter 2. The stack's total becomes the line to reach in chapter 3. The distance to that line becomes the gap in chapter 4.

| Chapter | Question | What changes in the figure | What they now know |
|---|---|---|---|
| 1 | What will retirement cost? | A year of spending splits into the part Social Security pays and the part savings must pay | The number starts with spending |
| 2 | How much is enough? | That one block becomes a stack of about 25 | Enough is a finite amount, and spending sets it |
| 3 | Will I get there? | Savings grow toward that amount and land in a range below it | Savings today plus time gives odds, and there can be a gap |
| 4 | What if I'm short? | The gap narrows, closes, then becomes room to spare | A gap can be closed |

### Opening (no figure)

> **Find your number. Know what's enough.**
>
> Your number is what you need saved before you can stop working. See how it's made, then find yours.
>
> No accounts. Nothing leaves your browser.
>
> [Get a quick estimate] · See how it works

"Build a detailed plan" moves to the end of the form, where "Skip to the full plan" already does the same thing. The small "Spending · Investing · Behavior" label goes.

### 1. What will retirement cost?

> Start with what you spend. Our example is 40, spends $4,500 a month and wants to retire at 67.
>
> That is $54,000 a year. Social Security covers $18,000 of it, and their savings have to cover the other $36,000.

**Figure:** one bar, a year of spending. The outline and all three labels show from the start. The Social Security part fills first, then the $36,000 in violet, the app's color for retirement years.
**Caption:** One year of retirement spending, today's dollars. Example.
**Note under it:** $18,000 is the app's cautious starting figure. The average retired worker received $2,092 a month in October 2026, about $25,100 a year (SSA). Your own estimate is on your Social Security statement.

### 2. How much is enough?

> Enough is about 25 of those years, or $885,000. It is planned to last the 28 years from 67 to 95, because the money still invested keeps growing.
>
> Spending sets the size of every block. At $4,000 a month, the number drops to $737,000.

**Buttons:** $4,000 a month · **$4,500 a month (opens here)** · $5,000 a month
**Figure:** 25 blocks, each one year of what savings must cover, the last one partly filled (24.6). They fill in order over pale outlines. The buttons change the height of every block and the total. The count stays the same.
**Totals:** $737,000 · $885,000 · $1.03 million
**Caption:** Savings needed at 67, today's dollars. Each block is one year. Example.
**Note under it:** Based on a 4.07% first-year withdrawal for 28 years, after a 0.2% yearly cost. The rate draws on Bengen (1994) and Morningstar (2025). A longer retirement needs more years of savings.

### 3. Will I get there?

> They have $100,000 saved and add $1,000 a month, which grows to $655,000 by 67 in the middle of 1,000 simulated markets.
>
> A 1-in-10 rough market leaves them with $338,000 or less. A 1-in-10 strong one leaves $1.3 million or more. The plan lasts to 95 in about 44 of 100, so there is a gap to close.

**Figure:** age 40 to 67 across, savings up. The $885,000 line from chapter 2 is there from the start, in ink and labeled "Their number." The range opens and the green middle line draws from left to right as the chapter arrives.
**Caption:** Retirement savings by age, today's dollars. The shaded range covers 8 in 10 simulations. Example.
**Note under it:** Assumes a 7% average yearly return before a 0.2% cost, 3% inflation, and contributions that rise 3% a year. An estimate, since real markets will differ.

### 4. What if I'm short?

> Move $300 a month from spending to saving and it counts twice. The number falls to $796,000 and the savings rise to $789,000. The plan lasts in about 63 of 100.
>
> Work until 70 as well, and it lasts in about 76 of 100, which is inside the app's 75 to 90 target range.

**Figure:** three rows on one dollar scale, each with a mark for the number and a mark for the savings. The rows arrive one at a time. In the first the gap is $229,000, in the second $7,000, and in the third the savings are $165,000 past the number.

| Row | Number | Savings, middle result | Lasts to 95 |
|---|---|---|---|
| Today's plan | $885,000 | $655,000 | about 44 in 100 |
| Move $300 a month to saving | $796,000 | $789,000 | about 63 in 100 |
| And work to 70 | $752,000 | $917,000 | about 76 in 100 |

**Caption:** Number and savings at retirement, today's dollars. Example.
**Note under it:** Moving $300 means spending $4,200 a month now and in retirement. Social Security still starts at 67 in both cases. These are two of several moves, and your plan will test them on your own figures.

### Handover

> **Your first retirement estimate**
>
> Now use your own numbers. A rough figure beats a blank, and nothing you type leaves this browser.

### Storyboard tests

- **The last column alone makes the case:** the number starts with spending, it is finite, there are odds of reaching it, and a gap can be closed.
- **Removing a chapter breaks it.** Without 1 the block has no meaning. Without 2 there is no line to reach. Without 3 there is no gap. Without 4 a nervous reader leaves with bad news.
- **Skipping the story still works.** The new opening line defines the number.
- **Cut:** a chapter on investing simply (it doesn't change the figure, and the authors section covers it), a safety-net chapter (it belongs to Step 2), and a slider (it would put a calculation in a component).

## Sources & Assumptions

| Figure | Kind | Source |
|---|---|---|
| Age, spending, savings, contributions | Example | Chosen for this story, labeled on the page |
| Every number, savings result and "in 100" figure | Calculated | `scroll-story/example-figures.ts`, saved run in `example-figures.txt` |
| $18,000 Social Security | Assumed | App default, `canonical.md` §2 |
| $2,092 a month average benefit, October 2026 | Observed | SSA, research 02, anchor E41a |
| 7% return, 16% yearly swing, 3% inflation, 0.2% cost | Assumed | `canonical.md` §1 to §3 and §10 |
| 4.07% withdrawal | Calculated | `canonical.md` §1 curve at 28 years, less cost |
| 75 to 90 range | App convention | `canonical.md` §10.7. Other firms use other ranges and no study settles it, so the page calls it the app's range |

The figures would live in one data file. A test would re-run the example through the engine and fail if the page and the tool disagree. A visitor who types the example into the form, with retirement at 67, should see the same results.

## Look and theme

The page keeps its own look, with Source Serif 4 headings, Inter text, Geist Mono for every figure, flat surfaces and hairlines. Nothing from DC CAP or prestonmagouirk.com.

| Story part | Token | Light | Dark |
|---|---|---|---|
| Page, text, quiet text | `--c-bg`, `--c-ink`, `--c-muted` | #faf7f0, #1f2a24, #5a635d | #0a0f1e, #f8fafc, #94a3b8 |
| Buttons and links | `--c-interactive-fill`, `--c-interactive-text` | #1f5f7a | #2563eb, #60a5fa |
| Savings | `--c-money` | #256b42 | #10b981 |
| Retirement spending | `--c-violet` | #5e3f99 | #8b5cf6 |
| The number | `--c-ink` | #1f2a24 | #f8fafc |
| Outlines | `--c-control` | #8c8577 | #63748b |

On the site the story reads these tokens directly, so dark mode follows the existing switch. A theme file in the skill (`enoughplan.json`) copies the same values for sketches and fails if they drift from `origin/main`.

## What could break

| Risk | Response |
|---|---|
| **The menu takes 256px.** The engine pins by window width, so at 704 it would squeeze two columns into 384px | Pin by the story's own width: 680px or more, which means windows of about 1000px and up. Below that each chart sits in its own chapter |
| **React and the engine both move the figure.** The engine lifts drawings out of the page, and React can then fail when someone changes tabs | Rewrite the pinning as a small React component that keeps the skill's markup, so the skill's checks still run |
| **The story delays people who came for the tool** | The first button jumps past it, and it stays closed for people with a saved plan |
| **The example reads as a target** | "Example" in every caption, "they" throughout, no name or income label |
| **44 in 100 frightens the reader** | The same chapter says "a gap to close," and the next chapter closes it |
| **Story and tool drift apart** | The engine test above |
| **Privacy promise** | No new requests, storage or tracking. `check:dist` must pass, which also covers the security policy |
| **Slower first load** | Hand-drawn SVG, no chart library. Compare bundle size before and after |
| **Existing tests** | Two Welcome tests expect the number strip and change with it |

## How it will be checked (acceptance criteria)

1. `typecheck`, `lint`, `test`, `build` and `check:dist` all pass.
2. The skill's `check_story.js` on the built page, desktop to 320px and 844x390, in Chromium and WebKit, scrolling down and back. It is extended to dark mode and to the menu width.
3. I look at the page at each stop and between stops, in both themes.
4. A separate reviewer critiques the design against Impeccable and the live site.
5. A second reviewer traces every claim and recomputes the figures without seeing mine.
6. Keyboard, reduced motion, print and JavaScript off.
7. Leaving Welcome mid-story and coming back, and opening it with a saved plan.
8. Not covered unless someone does it: a real phone and a real screen reader.

## What this site has already taught the skill

To be written into the skill during the build, with a planted defect for the first:

- **Pin by the story's width.** A site with a side menu breaks a window-width rule.
- **Separate the chart color from the link color.** Here teal means "click" and green means money. The theme format has one color for both.
- **Themes need a dark set and a font for figures.**
- **The engine needs a React version** for sites where a framework owns the page.

## Out of scope

- Any change to the engine, the formulas or the seven steps.
- Renaming the steps so the page and the menu agree. Worth its own small change.
- Rewriting the quick estimate, apart from question 5.
- A new social image, analytics, accounts or outside calls.

## Questions for Preston

1. **Where should the story go?** Recommended: on Welcome, between the headline and the form. The alternative is its own page with a link, which fewer people would open.
2. **Opening words?** Recommended: keep your headline and use "Your number is what you need saved before you can stop working. See how it's made, then find yours."
3. **Should the example start short of their number?** Recommended: yes, from 44 to 76 in 100. It speaks to the reader who fears bad news. The alternative starts on track and has less to show.
4. **Can the growth demo and the four-number strip leave Welcome?** Recommended: yes. The step list and the three authors stay.
5. **May I close the pay-conversion table behind "Not paid monthly?" in the same release?** Recommended: yes. It puts the first question right after the story. Nothing else in the form changes.
6. **How far should I go once you agree?** Recommended: build, run every check, open a pull request with a preview link, then stop for you. Nothing goes live until you say so.

## Changes made while building

**From the fact check** (blind recompute, 400,000 paths; every figure agreed within sampling error)

| Approved wording | On the page | Why |
|---|---|---|
| "Enough is about 25 of those years… it is planned to last" | "A common starting estimate is about 25 of those years… so it counts on the money still invested growing faster than prices" | Exactly that amount lasts to 95 in about 75 of 100, so "enough" alone was too certain |
| "inside the app's 75 to 90 target range" | "near the low end of the healthy zone this app uses, 75 to 90 of 100" | A larger run gives 75.0, and "healthy zone" is the app's own term |
| "Move $300 a month… it counts twice" | "Suppose they move $300 a month… and keep spending that much less in retirement. It counts twice" | True only with the second half, and a command reads as advice |
| "$7,000 short" | "about even" | Smaller than the run-to-run variation |

**From the design critique** (22 of 32 before these fixes)
- Chapter 4 draws from $0. The first version started near $600,000 and exaggerated the gap.
- One short fade, set only by scroll, so a chart stays whole while its text is read.
- "Skip to your estimate" after chapters 1 to 3, and the main button now fits on short first screens.
- With the story closed on a return visit, a reload keeps the form where it was.

**Also fixed on Welcome:** the page now arrives complete in the server's HTML instead of behind "Loading…", and the step list no longer overflows sideways between 768 and 1023px.

**Not done, for a later change to the form:** contribution fields clip at 704px wide, the "Quick start" label sits above the heading, and "a rough figure beats a blank" appears twice.

## Second pass, 2026-12-23: one landscape

Preston: "there is no aesthetic or graphic to welcome you to the site." Then, on the first draft of the picture: "easy on the tree math."

- Welcome opens on a drawn landscape (`WelcomeScene.tsx`), day in the light theme and moonrise in the dark one. The story below stays in it, and on wide screens the land is pinned while the text passes over it on cards.
- Everything that grows is to scale from $0 (`story/figures.tsx`). Only the hills behind chapters 1, 2 and 4 are scenery.
- A tree's height is money. An orchard with one tree for each year was built and dropped, because it asked the reader to count.
- Chapter 4 leads with how often the money lasts, because "$165K ahead" above "76 in 100" read as two verdicts.
- The long notes are folded under "What this assumes", with their words unchanged. They open in print.
- Words changed from the approved text: "block" is gone, chapter 2 says "at $4,500 a month", and the captions are shorter.
