# Enough Plan

[![CI](https://github.com/pmagouir/Financial_Planning_Tool/actions/workflows/ci.yml/badge.svg)](https://github.com/pmagouir/Financial_Planning_Tool/actions/workflows/ci.yml)

A free, all-in-one household finance web app (light "Paper and forest" theme with a dark mode) that brings ideas from three widely read personal finance authors into a single, guided experience that works like a coach.

Built with Astro + React + TypeScript. No accounts. Your plan is calculated and saved in your browser, the fonts are self-hosted, and an automated check of every build (`npm run check:dist`) fails if the site would request anything from another server. Every figure traces to a formula and a source on the in-app **Methodology** page.

---

## Philosophy

Three frameworks form the intellectual backbone of every design and calculation decision:

- **Ramit Sethi** — Conscious spending plan (Fixed / Investments / Guilt-Free buckets), non-judgmental framing, smart defaults
- **JL Collins / Bogleheads** — Low-cost index funds, 4% rule via Trinity Study, simplicity as a feature
- **Morgan Housel** — Behavior over intelligence, time in market, "enough-ness" framing

---

## The Guided Flow

Four numbered steps, plus Safety Net, Summary and Insurance & Estate. Welcome and the menu use the same names and numbers.

| Step | What it does |
|------|--------------|
| **1 — Current Reality** | Enter take-home pay and spending. Animated stacked bar (Fixed / Investing / Guilt-Free) with Ramit Sethi benchmarks updates live. |
| **Safety Net** | Set an emergency fund target from your fixed costs, and see when your debts are paid off. |
| **2 — Retirement Design** | Adjust planned retirement spending with smart defaults pre-filled from Step 1. Per-category bar chart (Today vs Retirement) updates live as you move sliders. |
| **3 — Your Number** | Your required retirement portfolio in today's dollars, with a five-row calculation chain: monthly spending, × 12, × inflation, − guaranteed income, ÷ withdrawal rate. |
| **4 — Investment Path** | Enter current portfolio and contributions. A seeded Monte Carlo (1,000 paths) shows a 10th–90th percentile cone, the median path, the success odds, and the levers that close a gap. |
| **Summary** | Median net-worth path with a 10th-percentile downside band (accumulation + withdrawal), success probability, progress bar, spending comparison, key assumptions. |
| **Insurance & Estate** | A checklist of the insurance and documents that protect the people who rely on you. No prices or products. |

---

## Features

- **Guided flow** — "Next Step →" button on each step; Welcome leads to a quick estimate, then into Step 1
- **The number, explained** — a four-chapter scroll story on Welcome shows one example person's number, odds and gap. A test recomputes every figure from the engine
- **Smart defaults** — Retirement spending pre-populated from current spending (healthcare +30%, transport −50%, etc.)
- **Monte Carlo simulation** — 1,000 seeded paths (lognormal, moment-matched), a 10th–90th percentile cone, success odds worded as "about N in 10" (above 95%: "more than 95 in 100"), and sequence-of-returns risk in the drawdown
- **Mobile bottom nav** — Collapses to a fixed bottom bar at ≤639px; desktop sidebar unchanged
- **Your plan stays in the browser** — saved to `localStorage`, with every stored value checked against an input schema when it loads
- **Trinity Study withdrawal rates** — Auto-calculated by retirement duration (3.5–5%), user-overridable

---

## Financial Calculations

### Withdrawal Rate (Bengen 1994 / Trinity Study)
| Retirement Duration | Rate |
|---|---|
| 35+ years | 3.5% |
| 25–34 years | 4.0% (the "4% rule") |
| 15–24 years | 4.5% |
| < 15 years | 5.0% |

### Required Portfolio
```
requiredPortfolio = (futureAnnualSpend − futurePassiveIncome) / withdrawalRate
futureValue       = presentValue × (1 + inflation)^yearsToRetirement
```
All income is entered in today's dollars. Social Security grows with inflation before and during retirement (COLA). Pension and other income grow with inflation until retirement and are counted at their retirement-year value, then stay flat in dollars with no cost-of-living raise, so their buying power erodes; the required portfolio and the Monte Carlo drawdown both carry that erosion. Income tax in retirement is one average rate the user picks (0% by default). Figures are shown in today's dollars (with the future-dollar amount beside them).

### Monthly Contribution Seed
Until the user types a monthly contribution, it is seeded from retirement accounts only: 401(k) + employer match + IRA + HSA + taxable brokerage. Emergency savings, 529 deposits and life-insurance premiums stay in the Step 1 budget but are not projected as retirement assets. Touching a Step 2 retirement slider does not stop this seed from updating.

### Post-Retirement Returns
```
retirementReturnRate = max(4%, annualReturn × 0.85)
```
A ~60/40 retirement return. This deterministic path is the mean; sequence-of-returns risk and volatility live in the Monte Carlo (1,000 seeded paths). The Monte Carlo adds each year's contributions at year end, which understates growth by about 1–3% against monthly investing.

> The full formula-by-formula chain, every reference value, and every source live on the in-app **Methodology** page and in `studio/.learn/canonical.md`.

---

## Trust & Methodology

This tool ships as a public resource on three commitments:

- **Every figure is checked.** Each formula is recomputed independently in WolframAlpha and locked to a reference value an automated test asserts against. If the engine returns a different number, CI fails.
- **Your plan stays in your browser.** No accounts, and no server receives your plan. Everything is calculated locally and saved only to your browser's `localStorage`. Fonts are self-hosted, and `npm run check:dist` scans the build for any request to another host. That static check covers the built files; a full-session browser test is the stronger proof.
- **Open.** It is an independent open-source project, every projection is labeled an estimate, and the in-app **Methodology** page documents every formula and source, its version and review date, a change log, and what the tool does *not* model (taxes, fees, fat tails). Report a wrong number on the [issues page](https://github.com/pmagouir/Financial_Planning_Tool/issues).

The app is improved by a continuous five-agent studio (`studio/`, `.claude/skills/finplan-*`): a Scout sweeps the field, an Analyst prioritizes, a specialist bench builds, an Auditor reviews against four lenses, and a Director reports to the maintainer. Every formula and token traces to `studio/.learn/canonical.md`; every fixed defect becomes a regression test.

---

## Tech Stack

| Layer | Tool |
|---|---|
| Meta-framework | Astro 5 |
| UI | React 19 |
| State | Nanostores + persistent |
| Charts | Recharts |
| Animations | Framer Motion |
| Styling | Tailwind CSS 4 |
| Language | TypeScript (strict) |

---

## Getting Started

```bash
git clone https://github.com/pmagouir/Financial_Planning_Tool.git
cd Financial_Planning_Tool
npm install
npm run dev
# → http://localhost:4321
```

### Build for production

```bash
npm run build   # → dist/
npm run preview # preview production build
```

### Code quality

```bash
npm run typecheck   # tsc --noEmit
npm test            # Vitest
npm run lint        # ESLint
npm run lint:fix    # ESLint --fix
npm run format      # Prettier
npm run format:check
```

---

## Project Structure

```
src/
├── components/
│   ├── Welcome.tsx               # Landing page
│   ├── story/                    # The scroll story on Welcome: engine, figures, copy
│   ├── Step1_CurrentReality.tsx  # Budget input + animated bar
│   ├── Step2_RetirementDesign.tsx# Lifestyle sliders + comparison chart
│   ├── Step4_InvestmentPath.tsx  # Monte Carlo cone + gap analysis
│   ├── Step5_Summary.tsx         # Full plan summary + net worth chart
│   ├── Methodology.tsx           # Public methodology page — every formula + source
│   ├── calculator/
│   │   └── Step3_YourNumber.tsx  # Retirement number hero reveal
│   ├── results/                  # Shared formatters, confidence wording, result hero, lifetime chart
│   ├── bonus/
│   │   ├── CompoundCalculator.tsx
│   │   └── Resources.tsx
│   ├── ui/                       # Design system components
│   └── NavigationTabs.tsx        # App shell + routing
├── stores/
│   ├── financialPlan.ts          # ALL financial logic + state
│   ├── planData.ts               # Reset, export, import, intent-safe writes
│   └── storage.ts                # Input schema and validated persistence
└── pages/
    └── index.astro
```

> **Rule:** Financial calculations live exclusively in `src/stores/financialPlan.ts`. Never scatter logic into components.

The chart-bearing screens (Step 2, Step 4, Step 5, Compound Calculator) are lazy-loaded so Recharts code-splits into on-demand chunks — the initial load stays light. The continuous-improvement studio lives in `studio/` (canonical, error ledger, audits, briefings) with its agents in `.claude/skills/finplan-*`.

---

## Deployment

Deployed on Vercel. Connects to `main` branch — every push auto-deploys.

Config: `vercel.json` sets framework to Astro, build command to `npm run build`, output to `dist`, and the security headers.

---

## Work Log

See [`WORKLOG.md`](./WORKLOG.md) for a full session-by-session record of what was built and what's next.

---

## License

MIT — free to use for personal or commercial purposes.
