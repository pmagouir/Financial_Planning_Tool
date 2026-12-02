# Research: US rules and numbers: taxes, accounts, Social Security, Medicare
# Researcher: US tax and benefits rules researcher | Date: 2026-12-01 | Protocol: source-freezer | Status: complete

## Scope and questions

1. What is every annually indexed or statutory number a household-finance app might show, for tax year 2026 and the announced 2027 value, each tied to its primary release?
2. How are Social Security benefits computed and adjusted (AIME, PIA bend points, claiming ages 62-70, spousal and survivor basics, COLA), and how can a user get a credible personal estimate?
3. What does the 2026 Trustees Report say about trust-fund depletion and payable benefits, and how should a planner present a reduced-benefit scenario?
4. How are benefits taxed (provisional income, 50% and 85% tiers), and did the 2025 law (Public Law 119-21) change that?
5. Is the app's Social Security default of $18,000 a year credible, and is growing Social Security with CPI while holding pensions flat defensible?
6. What is the minimum credible treatment of tax in a simple planner (gross-up, account-type split, RMDs, withdrawal order), and what must a pre-tax tool disclose?
7. What order of tax-advantaged account funding do authoritative sources support (match, HSA, Roth versus traditional, taxable)?
8. Which health-coverage rules move a retirement plan (Medicare enrollment and penalties, IRMAA, ACA premium tax credits for early retirees, HSA after 65)?
9. Which 2025-law provisions affect household planning (rates, standard deduction, senior deduction, child tax credit, children's savings accounts, 529, dependent care, charitable, SALT, student loans)?
10. What must a national tool say about state taxes without modeling 50 states?
11. How should software hold these numbers (dated, sourced, versioned tables) and when do the agencies publish each year?

## Findings

**F1. The 2027 retirement-plan limits are published.** The elective deferral limit for 401(k), 403(b), governmental 457 and TSP rises from $24,500 (2026) to $25,500 (2027); the age-50 catch-up from $8,000 to $8,500; the ages 60-63 catch-up from $11,250 to $11,750; the IRA limit stays $7,500 with a $1,100 catch-up. **Confidence:** High. **Basis:** single-source (Tier 2 primary, IRS release plus notice). **Anchors:** [E1a, E1b, E1c, E1j, E2e, E2h, E3a, E3b, E3c, E3d]. **So what for a finance app:** contribution inputs and "max out" messages must read these from a dated table keyed by tax year and age.

**F2. Higher earners must make catch-up contributions as Roth starting in 2026.** The wage threshold is prior-year FICA wages above $150,000 for 2026 contributions and $155,000 (2026 wages) for 2027 contributions. **Confidence:** High. **Basis:** consensus (IRS notice and IRS catch-up page). **Anchors:** [E4a, E2a, E34a, E34b]. **So what for a finance app:** a catch-up input for an earner above the threshold cannot be modeled as pre-tax.

**F3. IRA income phase-outs moved up for 2027.** Roth IRA: single $153,000-$168,000 (2026) to $158,000-$173,000 (2027); joint $242,000-$252,000 to $250,000-$260,000. Deductible traditional IRA for a covered worker: single $81,000-$91,000 to $83,000-$93,000; joint $129,000-$149,000 to $133,000-$153,000. **Confidence:** High. **Basis:** single-source (Tier 2). **Anchors:** [E1d, E1e, E1f, E1g]. **So what for a finance app:** any Roth-versus-traditional guidance must check eligibility before recommending an account type.

**F4. The Saver's Credit for retirement contributions ends after 2026 and is replaced by the Saver's Match (sec. 6433) from 2027.** For 2027 the Saver's Credit survives only for ABLE-account contributions (income limit $83,000 joint, $41,500 single). **Confidence:** High. **Basis:** consensus (IRS notice, IRS release, CRS). **Anchors:** [E2d, E2i, E1i, E1k, E2g, E37k]. **So what for a finance app:** a low-income saver module built on the Saver's Credit is stale from 2027; it must describe the Saver's Match, whose implementation details were not frozen here.

**F5. The 2025 law made the 2018-2025 rate structure and the larger standard deduction permanent, and the IRS has published 2026 and 2027 values.** Standard deduction 2026: $32,200 joint, $16,100 single, $24,150 head of household; 2027: $33,200, $16,600, $24,925. The top 37% rate starts above $640,600 single / $768,700 joint (2026) and $661,375 / $793,650 (2027). **Confidence:** High. **Basis:** consensus (IRS releases, Rev. Procs., CRS). **Anchors:** [E8a, E8k, E37h, E7a, E7b, E7c, E5a, E5b, E5c]. **So what for a finance app:** a bracket table can be treated as current law with no 2026 sunset, while still labeled by tax year.

**F6. Older filers get two stacked extras.** The additional standard deduction for age 65 or blind is $1,650 per person ($2,050 if unmarried) in 2026 and $1,700 ($2,100) in 2027. On top of that, the 2025 law adds a $6,000-per-person senior deduction for 2025-2028, reduced by 6% of MAGI above $75,000 single / $150,000 joint, available to itemizers and non-itemizers. **Confidence:** High. **Basis:** consensus (Rev. Procs., IRS fact sheet, CRS, statute). **Anchors:** [E8d, E8e, E6a, E6b, E27a, E27b, E27c, E30a, E37g, E39a]. **So what for a finance app:** any retiree tax estimate for 2025-2028 that omits the senior deduction overstates tax, and any estimate after 2028 that keeps it understates tax.

**F7. Social Security parameters for 2027 are published.** COLA 3.6% for 2027 (2.8% for 2026); taxable maximum $184,500 (2026) to $192,300 (2027); earnings-test exempt amounts $24,480 to $25,560 (under FRA) and $65,160 to $67,920 (year of FRA); bend points $1,286 / $7,749 (2026 eligibility) and $1,340 / $8,077 (2027). **Confidence:** High. **Basis:** consensus (SSA fact sheet, SSA OACT tables, press release). **Anchors:** [E9a, E9b, E9d, E9g, E10c, E11a, E11b, E14b, E15a, E15b, E47a]. **So what for a finance app:** these are the inputs to any benefit estimate and must be versioned like tax values.

**F8. The PIA formula is 90% / 32% / 15% of AIME across the bend points; AIME averages up to 35 years of wage-indexed earnings.** The PIA is the benefit at normal retirement age, which is 67 for anyone born 1960 or later. **Confidence:** High. **Basis:** single-source (Tier 2 SSA OACT). **Anchors:** [E12a, E12b, E12c, E12d, E49a, E43a]. **So what for a finance app:** a "rough estimate from earnings" mode can use the published formula, but it must say that it assumes a full 35-year record.

**F9. Before eligibility, benefits track wages, not prices.** SSA indexes earnings to the national average wage index and moves the bend points with it, so that benefits "reflect the general rise in the standard of living"; the Actuarial Note shows scheduled benefits rising in CPI-indexed dollars across birth cohorts. COLA (CPI-W) applies only after eligibility. **Confidence:** High. **Basis:** consensus (two SSA primary documents). **Anchors:** [E49c, E49d, E49e, E42k, E10a]. **So what for a finance app:** growing a today's-dollar benefit by CPI until retirement understates scheduled benefits for younger users; see the canonical disagreement D2.

**F10. Claiming age moves the benefit from 70% of PIA at 62 to 124% at 70 for an NRA of 67.** The reduction is 5/9 of 1% per month for the first 36 months early and 5/12 of 1% after; delayed credits are 8% a year for those born 1943 or later, with no credit after 70. **Confidence:** High. **Basis:** consensus (SSA OACT pages and SSA early-claim chart). **Anchors:** [E13a, E13b, E13c, E13d, E13e, E44a, E49b]. **So what for a finance app:** a claiming-age slider must apply these exact factors; 124% at 70 is arithmetic from the 8% rate over 36 months.

**F11. The 2026 Trustees Report: combined OASDI reserves are depleted in the third quarter of 2034, after which 83% of scheduled benefits are payable, falling to 65% by 2100.** OASI alone is depleted in the fourth quarter of 2032 with 78% payable; HI (Medicare Part A) in the second quarter of 2033 with 89% payable. The trustees call averting depletion under current law "extremely unlikely", and the program cannot borrow. **Confidence:** High. **Basis:** consensus (Trustees summary and Actuarial Note). **Anchors:** [E16a, E16b, E16c, E16d, E16j, E16k, E16l, E42f, E42l]. **So what for a finance app:** a planner whose users retire after 2032 must show a reduced-benefit scenario alongside the scheduled benefit.

**F12. SSA itself publishes the scheduled-versus-payable comparison a planner needs.** For a medium earner born 1970 claiming at 67 in 2037: scheduled $30,333 versus payable $24,783 in wage-indexed 2026 dollars (32.8% replacement payable), or $34,975 versus $28,576 in CPI-indexed 2026 dollars. **Confidence:** High. **Basis:** single-source (Tier 2 SSA Actuarial Note 2026.9). **Anchors:** [E42e, E42f, E42k]. **So what for a finance app:** a reduced-benefit toggle at roughly 80% of scheduled (78-83% by fund and year) has a direct official basis.

**F13. The app's $18,000 default sits at the low-earner level.** The average retired-worker benefit was $2,092.17 a month in October 2026 (about $25,100 a year) and is estimated at $2,170 after the 2027 COLA (about $26,000). SSA's hypothetical earners claiming at 67 in 2027 receive $14,201 (very low), $18,638 (low), $30,842 (medium), $40,605 (high) and $49,912 (maximum) a year. **Confidence:** High. **Basis:** consensus (SSA snapshot, COLA fact sheet, Actuarial Note). **Anchors:** [E41a, E9c, E42a, E42b, E42c, E42g, E42h, E42i, E42j]. **So what for a finance app:** $18,000 is a conservative default for an average earner and generous for a very low earner; the defensible path is to ask for the user's own estimate.

**F14. Spousal and survivor rules are simple enough to teach.** A spouse can receive up to 50% of the worker's benefit at the worker's FRA (35% if claimed at 62 with FRA 67), and SSA pays the person's own benefit instead if it is higher. A surviving spouse at FRA receives 100% of the deceased worker's benefit, reduced from age 60. **Confidence:** High. **Basis:** consensus (SSA pages). **Anchors:** [E44a, E44b, E45a, E54a, E54b, E41b, E9f, E9h]. **So what for a finance app:** a couples plan must model the survivor income drop (the smaller of two benefits disappears), which a single combined Social Security input hides.

**F15. Benefit taxation uses unindexed 1983/1993 thresholds.** Up to 50% of benefits are taxable when provisional income (half of benefits plus all other income, including tax-exempt interest) exceeds $25,000 single / $32,000 joint, and up to 85% above $34,000 / $44,000. The thresholds are not indexed. The 2025 law did not change the formula; it added the temporary senior deduction, which lowers trust-fund revenue from benefit taxation. In the phase-in range the effective marginal rate can reach 22.2% or 40.7% in the 12% or 22% brackets (2025 figures). **Confidence:** High. **Basis:** consensus (Trustees summary, IRS FAQ, Bogleheads Tier 4 for the marginal-rate spike). **Anchors:** [E16e, E16f, E16g, E16h, E16i, E33a, E33b, E33c, E56e]. **So what for a finance app:** a flat effective tax rate cannot represent the phase-in spike; the app should disclose it rather than model it.

**F16. A rough federal tax estimate for a typical retired couple is small, which is why a simple gross-up is defensible.** Studio arithmetic from the 2026 primary parameters (not a sourced finding): a joint couple, both 65+, with $40,000 of Social Security and $60,000 of traditional-IRA withdrawals has provisional income of $80,000, so 85% of benefits ($34,000) is taxable; AGI $94,000 minus the standard deduction with two age-65 additions ($35,500) minus the senior deduction ($12,000) leaves $46,500 taxable, for about $5,084 of tax: roughly 5% of $100,000 gross. Without the senior deduction (2029 onward) the same couple pays about $6,524 (6.5%). Bogleheads notes that most retirees take the standard deduction. No current official table of effective federal rates for older households was frozen (see Unverified leads). **Confidence:** Moderate. **Basis:** single-source parameters (Tier 2) plus own arithmetic. **Anchors:** [E7a, E7i, E8d, E27a, E16f, E56h]. **So what for a finance app:** an "effective tax rate on retirement withdrawals" input with a low default and a worked example is honest; a single national rate presented as fact is not.

**F17. RMDs start at 73 (75 for those born 1960 or later) and are the prior year-end balance divided by the Uniform Lifetime Table factor.** The factor is 26.5 at 73 and 24.6 at 75 (about 3.8% and 4.1% of the balance); Roth IRAs and designated Roth accounts have no lifetime RMDs; the missed-RMD excise tax is 25% (10% if corrected in two years); excess withdrawals do not carry forward. **Confidence:** High. **Basis:** consensus (IRS FAQ, Pub 590-B, CRS). **Anchors:** [E32a, E32b, E32c, E32d, E32e, E38a, E38b, E38c, E38d, E61a, E61b, E61c]. **So what for a finance app:** RMDs matter only when the app splits pre-tax from Roth balances; until then they belong in the disclosure list.

**F18. Withdrawal order: the "taxable, then tax-deferred, then Roth" sequence is the conventional baseline, and both a Tier 4 analyst and a large provider describe ways to beat it.** Kitces shows blended IRA withdrawals and bracket-filling partial Roth conversions producing more after-tax wealth than the strict sequence, because a large IRA later forces withdrawals into higher brackets. Vanguard uses the conventional order as the comparison baseline for its own optimized strategy. The Kitces article predates the 2018 bracket changes, so its bracket numbers are out of date while its logic stands. **Confidence:** Moderate. **Basis:** consensus (two independent sources, Tier 3 and Tier 4). **Anchors:** [E57a, E57b, E57c, E57d, E58a, E58b]. **So what for a finance app:** if the app ever models account types, it must not present the conventional order as optimal; an educational tool can teach the bracket-filling idea without computing it.

**F19. Traditional versus Roth turns on the marginal rate now versus the expected marginal rate at withdrawal.** Bogleheads: prefer traditional when the current rate is higher, Roth when lower; most workers find traditional better during their career; Roth at 12% or less is usually good; any mix beats saving outside retirement accounts; survivors move to single brackets. The IRS comparison chart confirms the mechanics (after-tax in, qualified withdrawals untaxed for Roth; pre-tax withdrawals subject to federal and most state income tax). **Confidence:** Moderate (rules of thumb, Tier 4) on the heuristic; High on the mechanics. **Basis:** consensus. **Anchors:** [E56a, E56b, E56c, E56g, E56i, E55d, E35a, E35b, E35d]. **So what for a finance app:** the app can teach the rule and its inputs; it must not output a blanket "choose Roth" verdict.

**F20. Account funding order: employer match first, then HSA (if eligible), then other tax-advantaged accounts, then taxable.** Bogleheads places the full match above every other investment, ranks the HSA above unmatched retirement accounts because it is untaxed in and out for medical costs, and says the order is "not cast in stone". Debt and emergency-fund steps in the same list belong to the family-finance domain. **Confidence:** Moderate. **Basis:** single-source Tier 4 (two Bogleheads pages from one wiki count as one source), consistent with IRS Pub 969 on HSA tax treatment. **Anchors:** [E55a, E55b, E55e, E56d, E29a, E29b, E29c]. **So what for a finance app:** a "where should my next dollar go" checklist is supportable as general education, labeled as such.

**F21. HSA rules: 2026 limits $4,400 self-only / $8,750 family; 2027 $4,500 / $9,000; +$1,000 at 55; HDHP minimum deductible $1,700 / $3,400 (2026) and $1,750 / $3,500 (2027).** Contributions are deductible without itemizing, earnings and medical withdrawals are untaxed; the contribution limit drops to zero from the first month of Medicare, including retroactive Part A coverage (which backdates up to six months); after 65 non-medical withdrawals avoid the 20% additional tax and are taxed as income; an HSA can pay Medicare premiums but not Medigap. Bronze and catastrophic marketplace plans count as HSA-compatible from 2026. **Confidence:** High. **Basis:** consensus (Rev. Procs., Pub 969, Medicare.gov, IRS law page). **Anchors:** [E19a, E19b, E19c, E20a, E20b, E20c, E29a, E29d, E29e, E29f, E29g, E29h, E29i, E52b, E26c, E55c]. **So what for a finance app:** someone who keeps working past 65 and delays Social Security must stop HSA contributions about six months before enrolling in Part A.

**F22. Medicare: Part B is $202.90 a month (2026) and $209.40 (2027); the deductible is $283 and $292; IRMAA starts above $109,000 / $218,000 MAGI (2026) and $112,000 / $224,000 (2027), using the tax return from two years earlier.** The top tier adds $502.40 a month in 2027; about 9% of enrollees pay IRMAA; a life-changing event can be appealed. Part A is premium-free for about 99%. **Confidence:** High. **Basis:** consensus (CMS fact sheets, SSA IRMAA page). **Anchors:** [E17a, E17b, E17c, E17d, E17e, E17f, E17g, E17h, E17j, E18a, E18b, E18c, E18e, E18f, E50a, E50b]. **So what for a finance app:** Part B is a real retirement cost line from 65 that grows faster than the COLA in some years (2026: +$17.90).

**F23. Medicare enrollment penalties are permanent.** Part B adds 10% for each full year a person could have enrolled but did not, usually for life; Part D adds 1% a month after 63 days without creditable coverage; the initial enrollment period is 7 months around the 65th birthday; the employer-coverage special period is 8 months. **Confidence:** High. **Basis:** consensus (Medicare.gov, SSA COLA page). **Anchors:** [E51a, E51b, E51c, E52a, E52c, E10e]. **So what for a finance app:** a retirement-date input before or near 65 should trigger an enrollment reminder.

**F24. Early retirees face the ACA cliff again.** The enhanced premium tax credits expired at the end of 2025 and the 2025 law did not extend them; permanent law limits credits to household income of 100%-400% of the poverty line, and above 400% there is no credit and all advance payments must be repaid. The 2025 law also removed the repayment caps for tax years after 2025. KFF reports average net premium payments up 58% in 2026. **Confidence:** High. **Basis:** consensus (IRS PTC page, Rev. Proc. 2025-32, IRS law page, KFF Tier 4). **Anchors:** [E28a, E28b, E28c, E28d, E31a, E31b, E8h, E26d]. **So what for a finance app:** a user retiring before 65 needs a health-insurance cost line and a warning that income just above 400% of poverty can cost thousands.

**F25. Children's savings accounts ("Trump accounts") are live.** Contributions began July 4, 2026; a $1,000 federal pilot deposit goes to US-citizen children born 2025-2028; others may contribute up to $5,000 a year in total (employers up to $2,500 inside that), indexed after 2027; investments are limited to US-equity index funds; no distributions before the year the child turns 18, after which traditional-IRA rules apply; there is no deduction for contributions; family contributions create basis while pilot and employer money and all earnings are taxed at withdrawal. Pilot and employer regulations are still proposed (hearing October 15, 2026); a Rev. Proc. gives a gift-tax reporting safe harbor; the official site points to an app and shows growth illustrations "derived from historical S&P 500 averages". **Confidence:** High. **Basis:** consensus (IRS notice release, Form 4547 instructions, statute, CRS, IRS law page). **Anchors:** [E21a, E21b, E21c, E21d, E21e, E21f, E22a, E23a, E23b, E24a, E25a, E25b, E25c, E25d, E25e, E26a, E37i, E37j, E39d, E39e, E53a]. **So what for a finance app:** a family module can describe these accounts accurately, with the proposed-regulation status dated; this is cross-domain with 03-family-household-finance.

**F26. Other 2025-law provisions with household effects.** SALT cap $40,000 in 2025, rising 1% a year through 2029, phased down by 30% of MAGI above $500,000 (not below $10,000), back to $10,000 in 2030; child tax credit $2,200 in 2026 (refundable $1,700) and $2,300 in 2027 (refundable $1,800); dependent-care FSA exclusion $7,500 from 2026, unindexed; dependent-care credit top rate 50% from 2026; 529 K-12 limit $20,000 from 2026 plus credentialing expenses; non-itemizer charitable deduction $1,000 / $2,000 from 2026 and a 0.5%-of-AGI floor for itemizers; estate exclusion $15,000,000 (2026) and $15,480,000 (2027); gift exclusion $19,000 and $20,000; employer student-loan payments excludable permanently; Grad PLUS eliminated and RAP the only income-driven plan for new loans from July 1, 2026. **Confidence:** High. **Basis:** consensus (CRS, statute, IRS releases). **Anchors:** [E37a, E37b, E37c, E39c, E8b, E8c, E5d, E6e, E37n, E37d, E39b, E26e, E37e, E37m, E26b, E37f, E7d, E5e, E7e, E5f, E6j, E37l, E40a, E40b]. **So what for a finance app:** several values are temporary or stepwise, so the parameter table needs an expiry field, not only a value.

**F27. Eight states tax Social Security benefits in 2026 (Colorado, Connecticut, Minnesota, Montana, New Mexico, Rhode Island, Utah, Vermont), and their thresholds change year to year.** Two Tier 4 outlets agree on the list but disagree on details (Rhode Island's 2026 joint threshold: $138,100 per AARP, $133,750 per Kiplinger). Pre-tax withdrawals are subject to "federal and most state income taxes" per the IRS. **Confidence:** Moderate (list); Low (state thresholds). **Basis:** consensus on the list; contradiction on details. **Anchors:** [E59a, E59b, E59c, E60a, E60b, E35b, E56f]. **So what for a finance app:** a national tool should state that state tax is excluded and point to the state revenue department, and it should not hard-code state thresholds it cannot maintain.

**F28. Agencies publish on a predictable autumn calendar, and their own evergreen pages go stale.** IRS tax-year inflation adjustments: October 9, 2025 (TY2026) and November 5, 2026 (TY2027); IRS retirement limits in November; SSA COLA in mid-October; CMS Part B premiums on November 14, 2025 and November 17, 2026. The IRS Roth comparison chart still says distributions begin "no later than age 72", and the IRS PTC page still carves out only 2021 and 2022. **Confidence:** High. **Basis:** consensus (dated primary releases; stale pages observed directly). **Anchors:** [E7k, E5l, E5h, E47a, E17i, E18d, E35c, E31a]. **So what for a finance app:** a parameter table needs a November review trigger and must cite the dated release, never an evergreen explainer page.

## Parameter table (2026 and 2027)

All values in nominal dollars. "Statutory" means fixed in law (not CPI-indexed). Values were read from the cached primary release named by each anchor.

### Retirement accounts

| Parameter | 2026 | 2027 | Notes | Anchors |
|---|---|---|---|---|
| Elective deferral (401(k), 403(b), gov. 457, TSP) | $24,500 | $25,500 | | E1a, E2h |
| Catch-up, age 50+ | $8,000 | $8,500 | | E3b, E1c |
| Catch-up, ages 60-63 | $11,250 | $11,750 | applies in the year the worker turns 60-63 | E3c, E1c, E2e, E34b |
| Roth-only catch-up wage threshold (prior-year FICA wages) | $150,000 (2025 wages) | $155,000 (2026 wages) | catch-ups above threshold must be Roth | E4a, E2a, E34a |
| Defined-contribution total limit, sec. 415(c) (also the SEP dollar cap) | $72,000 | $75,000 | SEP percentage-of-pay rule not frozen | E4b, E2b |
| Compensation limit (incl. SEP) | $360,000 | $375,000 | | E2f |
| SIMPLE deferral | $17,000 | $17,500 | | E1h |
| IRA contribution | $7,500 | $7,500 | | E3a, E1b |
| IRA catch-up, 50+ | $1,100 | $1,100 | | E3d, E1j |
| Roth IRA phase-out, single/HoH | $153,000-$168,000 | $158,000-$173,000 | | E1d |
| Roth IRA phase-out, joint | $242,000-$252,000 | $250,000-$260,000 | | E1e |
| Traditional IRA deduction phase-out, covered single | $81,000-$91,000 | $83,000-$93,000 | | E1f |
| Traditional IRA deduction phase-out, covered joint | $129,000-$149,000 | $133,000-$153,000 | | E1g |
| Saver's Credit income limit, joint / single | $80,500 / $40,250 | $83,000 / $41,500 (ABLE only) | Saver's Match replaces it for retirement contributions from 2027 | E1i, E1k, E2d, E2i |
| QCD limit | $111,000 | $114,000 | | E4c, E2c |
| RMD starting age | 73 (75 if born 1960+) | same | statutory | E32a, E38a, E38b |
| Uniform Lifetime Table factor at 73 / 75 | 26.5 / 24.6 | same | | E61a, E61b |

### Health accounts and Medicare

| Parameter | 2026 | 2027 | Notes | Anchors |
|---|---|---|---|---|
| HSA limit, self-only / family | $4,400 / $8,750 | $4,500 / $9,000 | | E20a, E20b, E19a, E19b |
| HSA catch-up, 55+ | $1,000 | $1,000 | statutory | E29g |
| HDHP minimum deductible, self / family | $1,700 / $3,400 | $1,750 / $3,500 | | E20c, E19c |
| Health FSA salary reduction | $3,400 | $3,500 | | E7f, E5g |
| Dependent-care FSA exclusion | $7,500 | $7,500 | statutory from 2026, unindexed | E37d, E39b |
| Medicare Part B standard premium (monthly) | $202.90 | $209.40 | | E18a, E17a |
| Part B deductible | $283 | $292 | | E17b |
| Part A inpatient deductible | $1,736 | $1,776 | | E18f, E17g |
| IRMAA first threshold, single / joint MAGI | $109,000 / $218,000 | $112,000 / $224,000 | two-year lookback | E18b, E17d, E50a |
| IRMAA top tier (single >= $500,000) Part B add-on | $487.00 | $502.40 | | E18e, E17e |

### Federal income tax (tax year)

| Parameter | 2026 | 2027 | Notes | Anchors |
|---|---|---|---|---|
| Standard deduction, joint / single / HoH | $32,200 / $16,100 / $24,150 | $33,200 / $16,600 / $24,925 | permanent under P.L. 119-21 | E7a, E7b, E5a, E5b, E8k |
| Additional std. deduction, 65+ or blind (married / unmarried) | $1,650 / $2,050 | $1,700 / $2,100 | per person | E8d, E8e, E6a, E6b |
| Senior deduction, 65+ | $6,000 per person | $6,000 per person | 2025-2028 only; reduced 6% of MAGI over $75,000 / $150,000 | E27a, E27b, E37g, E39a |
| 12% bracket starts (single / joint) | $12,400 / $24,800 | $12,800 / $25,600 | | E7i, E5j |
| 22% bracket starts | $50,400 / $100,800 | $52,025 / $104,050 | | E7h, E5i |
| 24% bracket starts | $105,700 / $211,400 | $109,125 / $218,250 | | E7j, E5k |
| 32% bracket starts | $201,775 / $403,550 | $208,325 / $416,650 | | E7m, E5m |
| 35% bracket starts | $256,225 / $512,450 | $264,550 / $529,100 | | E7l, E5n |
| 37% bracket starts | $640,600 / $768,700 | $661,375 / $793,650 | | E7c, E5c |
| HoH 2027 brackets (12% / 24% starts) | n/a | $18,250 / $109,100 | 2026 HoH table displaced in PDF conversion; not reported | E6h, E6i |
| LTCG 0% ceiling, joint / single / HoH | $98,900 / $49,450 / $66,200 | $102,100 / $51,050 / $68,350 | | E8f, E8g, E8j, E6c, E6d, E6g |
| LTCG 15% ceiling, joint / single / HoH | $613,700 / $545,500 / $579,600 | $633,600 / $563,200 / $598,400 | | same |
| NIIT 3.8% threshold, single / joint | $200,000 / $250,000 | same | statutory, unindexed | E36a, E36b, E36c, E36d |
| SS benefit taxation thresholds (50% tier) single / joint | $25,000 / $32,000 | same | statutory, unindexed | E16e, E16g, E33b, E33c |
| SS benefit taxation thresholds (85% tier) | $34,000 / $44,000 | same | statutory, unindexed | E16f |
| Child tax credit (refundable portion) | $2,200 ($1,700) | $2,300 ($1,800) | indexed | E8b, E8c, E5d, E6e |
| SALT cap | $40,400 (2025 $40,000 + 1%; studio arithmetic) | $40,804 (same rule) | 30% phase-down above $500,000 MAGI, floor $10,000; $10,000 from 2030 | E37a, E37b, E37c, E39c |
| Non-itemizer charitable deduction | $1,000 / $2,000 joint | same | from TY2026 | E26b |
| Estate basic exclusion | $15,000,000 | $15,480,000 | | E7d, E5e, E8i |
| Annual gift exclusion | $19,000 | $20,000 | | E7e, E5f, E6j |
| 529 K-12 tuition limit | $20,000 | $20,000 | statutory from 2026 | E37e |
| Student-loan interest deduction phase-out (2027) | n/a | $90,000-$105,000 / $180,000-$210,000 joint | | E6k |

### Social Security

| Parameter | 2026 | 2027 | Notes | Anchors |
|---|---|---|---|---|
| COLA (effective January) | 2.8% | 3.6% | CPI-W Q3 to Q3; no increase means no COLA | E10a, E10b, E10c, E9a, E47a |
| Taxable maximum (OASDI) | $184,500 | $192,300 | 6.2% employee rate | E9b, E15a, E15b |
| Earnings test, under FRA | $24,480 | $25,560 | withheld benefits restored after FRA | E9d, E14a, E14b |
| Earnings test, year of FRA | $65,160 | $67,920 | | E9g |
| PIA bend points (year of eligibility) | $1,286 / $7,749 | $1,340 / $8,077 | 90% / 32% / 15% | E11a, E11b, E12a, E12b |
| Max benefit at FRA (monthly) | $4,152 | $4,188 | | E9e |
| Average retired worker (monthly) | $2,092.17 (Oct 2026) | $2,170 (Jan 2027 est.) | | E41a, E9c |
| Average aged couple / aged widow(er) | $3,238 / $1,936 | $3,355 / $2,005 | | E9f, E9h |
| Normal (full) retirement age | 67 if born 1960+ | same | | E43a |

### Children's savings accounts (P.L. 119-21 sec. 70204, 26 USC 530A)

| Parameter | Value | Status (2026-12-01) | Anchors |
|---|---|---|---|
| First contributions | July 4, 2026 | live | E21a, E26a |
| Federal pilot deposit | $1,000, US-citizen children born 2025-2028 | regulations proposed March 2026 | E21d, E22a |
| Annual contribution limit (all sources except pilot) | $5,000; employer $2,500 within it | indexed after 2027 | E21b, E25b, E25e, E21c, E39e |
| Tax treatment | no deduction; earnings and non-basis money taxed at withdrawal | statutory | E25a, E25c, E37i, E37j |
| Withdrawals | none before the year the child turns 18; then traditional-IRA rules | statutory | E21e, E39d, E25d |
| Employer-contribution regulations | proposed; hearing Oct 15, 2026 | not final | E23a, E23b |

## Standards candidates

| ID | Standard | How to verify | Priority | Anchors |
|---|---|---|---|---|
| TAX-01 | The app MUST hold every statutory or indexed number (limits, thresholds, premiums, benefit parameters) in one parameter module where each entry carries value, tax or benefit year, source URL of the primary release, retrieval date, and an expiry year when the law sets one. | grep `src/` for literals such as `24500`, `7500`, `202.9`, `184500`; every hit outside the parameter module is a failure; each module entry has the five fields. | Must | E5h, E7k, E17i, E37c, E39a |
| TAX-02 | The app MUST display an "as of tax year YYYY" label beside any figure that comes from the parameter module, and the year MUST match the module entry. | Render each screen that shows a limit or premium; check the label text against the module. | Must | E5h, E35c |
| TAX-03 | The repository MUST have an annual review trigger dated November 20 each year, after the IRS inflation release (October-November), the IRS retirement-limit release (November), the SSA COLA (October) and the CMS Part B release (mid-November). | Check for a dated review task or CI check that fails when the module's newest year is earlier than the current year after December 1. | Must | E7k, E5l, E47a, E17i, E18d |
| TAX-04 | Parameter values MUST be cited to dated primary releases (IRS news release, revenue procedure or notice; SSA fact sheet or OACT table; CMS fact sheet), never to an evergreen explainer page. | Inspect each source URL in the module; reject irs.gov/retirement-plans/roth-comparison-chart style pages. | Must | E35c, E31a |
| TAX-05 | Unit tests MUST assert each parameter-module value against the value in its cited release (reference-value tests). | Run the test suite; count tests touching the module; mutate one value and confirm a failure. | Must | E1a, E9a |
| TAX-06 | Every result screen MUST state that figures are before federal and state income tax and list what is excluded: tax on traditional withdrawals, taxation of up to 85% of Social Security, state income tax, IRMAA surcharges, and RMDs. | Read Steps 3-5 and the methodology page for each of the five items. | Must | E16f, E32e, E35b, E17f, E32a |
| TAX-07 | The app SHOULD offer an optional "effective tax rate on retirement income" input that grosses up the portfolio-funded need as need / (1 - rate), defaulting to 0% with a worked example and a note that 2025-2028 includes a temporary senior deduction. | Set rate to 10%; confirm required portfolio rises by 1/0.9 on the portfolio-funded portion; confirm the default and the note. | Should | E27a, E56h, E57b |
| TAX-08 | When the app models taxes by account, it SHOULD split balances into pre-tax, Roth, and taxable, tax pre-tax withdrawals as ordinary income, and leave qualified Roth withdrawals untaxed. | Enter equal pre-tax and Roth balances; confirm after-tax income differs only on the pre-tax side. | Should | E35a, E35d, E32e |
| TAX-09 | The app MUST ask for the user's own Social Security estimate first, linking to the SSA Statement in my Social Security, and label any fallback as a rough estimate. | Inspect the Social Security input for the link and label text. | Must | E46a, E46b, E48a |
| TAX-10 | A fallback Social Security estimate SHOULD come from SSA's published hypothetical-earner benefits (Actuarial Note 2026.9) mapped from the user's earnings band, with the vintage shown, and SHOULD NOT be a single fixed number for everyone. | Enter three income levels; confirm three different defaults matching the note within rounding. | Should | E42a, E42b, E42c, E42i |
| TAX-11 | The app MUST offer a reduced-benefit scenario for users who reach claiming age after 2032, set from the latest Trustees Report (83% of scheduled after the 2034 combined depletion; 78% for OASI alone after 2032), and state the report year. | Toggle the scenario; confirm Social Security income falls to the stated share from the depletion year and the label names the 2026 Trustees Report. | Must | E16a, E16b, E16c, E16d, E42e |
| TAX-12 | The claiming-age model MUST use SSA's reduction (5/9 of 1% per month for 36 months, then 5/12 of 1%) and delayed credit (8% a year to 70), giving 70% of PIA at 62 and 124% at 70 for NRA 67. | Unit-test factors at 62, 65, 67, 70 against 0.70, 0.8667, 1.00, 1.24. | Must | E13a, E13c, E13e, E44a, E49b |
| TAX-13 | Before claiming, the app SHOULD grow a today's-dollar Social Security estimate at the same real rate as the user's wage growth or hold it constant in today's dollars, and MUST label the choice; after claiming it MUST grow benefits by the COLA (CPI). | Read the engine and the label; confirm the pre-claim and post-claim growth rules differ only as labeled. | Should | E49c, E49d, E42k, E10a |
| TAX-14 | A couples mode SHOULD model two benefits, the spousal benefit (up to 50% of the worker's FRA benefit), and the survivor drop to the larger single benefit. | Enter two benefits; end one life; confirm household Social Security falls to the larger of the two. | Should | E44b, E45a, E54a, E56g |
| TAX-15 | If the app models withdrawal order, it SHOULD show the conventional order (taxable, pre-tax, Roth) as a baseline and MUST NOT call it optimal. | Search copy for "optimal", "best order"; confirm baseline framing. | Should | E57a, E57d, E58a, E58b |
| TAX-16 | When pre-tax balances are modeled, the app SHOULD apply RMDs from 73 (75 if born 1960+) using the Uniform Lifetime Table and count them as taxable income. | Test a 73-year-old with $100,000 pre-tax: minimum withdrawal $3,774 (100,000 / 26.5). | Should | E32a, E38b, E61a |
| TAX-17 | An account-priority explainer SHOULD present the order match, HSA (if eligible), IRA or workplace plan, then taxable, label it general education that is "not cast in stone", and leave debt and emergency-fund steps to the family-finance module. | Read the explainer; confirm order, caveat, and the absence of personalized product recommendations. | Should | E55a, E55b, E55e, E56d |
| TAX-18 | A Roth-versus-traditional explainer MUST present the decision as marginal rate now versus expected marginal rate later and MUST NOT output a blanket verdict. | Search copy for "always choose Roth" or equivalent; confirm the two-rate comparison is shown. | Must | E56a, E56b, E56c |
| TAX-19 | Contribution inputs MUST cap at the year's limit for the user's age (50+, 60-63) and flag the Roth-only catch-up rule for earners above the wage threshold. | Enter age 61 and $200,000 wages; confirm cap $24,500 + $11,250 (2026) and the Roth flag. | Must | E1c, E3c, E4a, E34a |
| TAX-20 | Health cost lines SHOULD include Medicare Part B from 65 at the current standard premium, an IRMAA flag when projected MAGI exceeds the first threshold, and a pre-65 health-insurance line with a warning about the 400%-of-poverty premium tax credit cliff. | Set retirement at 60 with income above 400% FPL; confirm both lines and the warning. | Should | E17a, E17d, E50a, E31a, E31b, E28a |
| TAX-21 | The app MUST state that state income taxes are not modeled, that most states tax traditional withdrawals and eight tax some Social Security (2026), and point users to their state revenue department, without hard-coding state thresholds. | Read the methodology and result disclaimers; grep for state names with dollar thresholds. | Must | E59a, E59b, E60a, E35b, E56f |
| TAX-22 | The app SHOULD show a Medicare enrollment reminder (7-month initial period; 10%-per-year lifetime Part B penalty) when the retirement plan crosses age 65, and an HSA stop-contributions note six months before Part A enrollment. | Set age 63, retire at 66; confirm both reminders. | Should | E51a, E52a, E52b, E29d, E29i |
| TAX-23 | Temporary provisions (senior deduction 2025-2028, SALT schedule to 2030, Trump-account indexing after 2027) MUST carry their end year in the parameter module and switch automatically by tax year. | Unit-test the deduction for tax years 2028 and 2029. | Must | E39a, E37c, E21c |
| TAX-24 | A children's-account feature COULD describe Trump accounts (pilot $1,000, $5,000 limit, age-18 access, taxation) with the regulatory status dated, and MUST NOT reuse the official site's growth illustrations as projections. | Read the feature copy for status date and absence of S&P-average growth claims. | Could | E21b, E21d, E22a, E23a, E53a |
| TAX-25 | Projected Social Security and Medicare values MUST be labeled estimates under current law, with the report or release year. | Read every Social Security and Medicare figure on screen for "estimate" and a year. | Must | E16k, E42f, E48a |
| TAX-26 | A worked tax example on the methodology page COULD show how provisional income, the standard deduction with age additions, and the senior deduction combine for a sample retired couple, labeled as an illustration for a named tax year. | Read the page; recompute the example from the parameter module. | Could | E33a, E8d, E27a, E7i |

## Perfect-app implications

- **One dated parameter source.** The ideal app keeps every rule number in one versioned table with year, source, retrieval date and expiry, updated each November when the IRS (Oct-Nov), SSA (mid-October) and CMS (mid-November) publish, and it shows "as of tax year 2026" next to each figure [E7k, E5l, E47a, E17i]. It switches to 2027 values on January 1 because the 2027 values are already final [E1a, E5a, E9a, E17a].
- **Social Security as the user's own number.** Default flow: "Do you have your Social Security Statement?" with a link to my Social Security, which shows estimates at nine claiming ages [E46a]. Fallback: SSA's hypothetical-earner table by earnings band, from $14,201 (very low) to $49,912 (maximum) at 67 in 2027 [E42b, E42c, E42h, E42i]. The current flat $18,000 sits near the low earner and below the $25,100 average [E41a].
- **Claiming age as a slider from 62 to 70** with SSA factors (70% to 124% of PIA for NRA 67) [E13a, E13c, E44a].
- **A "reduced benefits" scenario** at 83% of scheduled from 2034 (or 78% from 2032 if modeling OASI alone), with the report year, shown beside the scheduled case, never replacing it [E16b, E16d, E42e].
- **Couples:** two benefits, spousal top-up, survivor drop, and the survivor's move to single tax brackets [E44b, E54a, E56g].
- **Tax, minimum credible version:** a clear pre-tax disclosure listing five exclusions (TAX-06); an optional effective-rate gross-up with a low default and a worked example; a later account-type split with RMDs. The arithmetic in F16 shows why a typical couple's federal rate is in single digits, while the Social Security phase-in spike shows why a flat rate is only an approximation [E56e].
- **Account-priority checklist** (match, HSA, retirement accounts, taxable) framed as general education, with the Roth-versus-traditional rule taught as a comparison of two rates [E55a, E56a].
- **Health:** Part B premium as a cost line from 65, IRMAA flag, Medicare enrollment reminder, HSA cut-off, and a pre-65 coverage line with the ACA cliff warning [E17a, E50a, E51a, E29d, E31b].
- **Family:** an optional children's-account explainer with dated regulatory status (cross-domain) [E21a, E22a, E23b].
- **Anti-features:** no state-by-state tax engine the project cannot maintain [E59b]; no single "your tax rate is X%" stated as fact; no claim that the conventional withdrawal order is optimal [E57d]; no blanket Roth verdict [E56a]; no number copied from an evergreen agency page without its dated release [E35c]; no Trump-account growth projection built from the official site's S&P illustrations [E53a]; no presentation of scheduled Social Security as guaranteed [E16k].

## Where the evidence disagrees with this app's canonical.md

- **D1. Canonical section 5 reference value "$18,000/yr today" as the Social Security default.** The October 2026 average retired-worker benefit is $2,092.17 a month (about $25,100 a year) and the January 2027 estimate after COLA is $2,170 (about $26,000) [E41a, E9c]. SSA's low earner (45% of average wage) claiming at 67 gets $18,638 a year; the medium earner gets $30,842 [E42a, E42c, E42b]. The default is conservative for a typical earner. Keep $18,000 only as a labeled placeholder, and move to the user's own SSA estimate (TAX-09) or an earnings-band fallback (TAX-10). The locked reference value in section 5 is a test fixture and can stay as a fixture.
- **D2. Canonical section 2 "Social Security grows with CPI (COLA)" from today to retirement.** After eligibility, CPI-W COLA is correct [E10a]. Before eligibility, SSA indexes earnings and bend points to the national average wage index, so scheduled benefits rise faster than CPI across cohorts [E49c, E49d, E49e, E42k]. Applied to a today's-dollar estimate, CPI growth is therefore conservative for scheduled benefits. Payable benefits after 2034 fall to about 81-83% of scheduled [E16d, E42e]. For the medium earner born 1970, the CPI-indexed scheduled benefit is $34,975 and payable is $28,576, against $30,333 wage-indexed [E42e]: the real-wage uplift and the trust-fund cut roughly offset. Canonical's rule is a defensible middle path, but it rests on that offset, which canonical does not state. Name it, and add the reduced-benefit scenario (TAX-11).
- **D3. Canonical section 2 "Tax: caveated, NOT modeled."** The evidence supports canonical's refusal to ship a half-built tax engine and supports the pre-tax caveat. Two refinements: (a) the caveat should list the specific exclusions in TAX-06, including state tax and IRMAA, which canonical omits; (b) an optional effective-rate gross-up (TAX-07) is not false rigor if it defaults to zero, is labeled an approximation, and discloses the Social Security phase-in spike it cannot capture [E56e]. The 2025-2028 senior deduction makes any fixed rate drift by tax year [E27a, E39a].
- **D4. Canonical section 9 lists IRS Pub 590-B and Pub 915 as sources for tax and COLA work.** Pub 590-B (2025 edition) is now frozen and confirms the RMD method and Table III factors [E61a, E61b]. Pub 915 was not frozen; the same rules are anchored to the Trustees Report summary and the IRS Social Security FAQ [E16e, E16f, E33a]. RMD age is 73, and 75 for those born 1960 or later [E38a, E38b].
- **D5. Canonical section 2 "Pension + Other income → FIXED NOMINAL."** This domain froze no source on private-pension COLA prevalence; canonical's claim is neither confirmed nor contradicted here (open question for 01 or 03).
- **D6. Canonical section 2 "SS COLA is CPI-indexed (CPI-W)."** Confirmed [E10a]; refine with the facts that no CPI rise means no COLA [E10b] and that Part B premium increases are deducted from many benefits (2026 Part B rose $17.90) [E18a].

## Contradictions and open questions

- **Rhode Island and other state thresholds.** AARP (updated November 30, 2026) and Kiplinger give different 2026 Rhode Island Social Security exemption thresholds ($138,100 versus $133,750 joint) and different Vermont phase-out bands [E59c, E60b]. This supports TAX-21's choice to state the list and defer details to state agencies.
- **Rev. Proc. 2025-32 conversion.** The 2026 bracket tables in the converted PDF have displaced row labels; 2026 single and joint thresholds are anchored to the IRS news release instead, and the 2026 head-of-household table is not reported [E7h, E7i, E7j].
- **IRS evergreen pages are stale.** The Roth comparison chart still says age 72 [E35c] and the PTC eligibility page carves out only 2021 and 2022 [E31a]; neither reflects 2023-2025 rules.
- **Saver's Match mechanics** (matching rate, phase-outs, deposit mechanics for 2027) were not frozen; only its existence and start date are anchored [E2d].
- **Withdrawal-order evidence is pre-2018 in bracket detail** [E57b]; a current peer-reviewed comparison (for example, Reichenstein and Meyer) was not frozen.
- **Effective tax rates for older households:** the Tax Policy Center elderly table returned HTTP 403, and CBO's latest household-income report (2023 data, published September 2026) has no age breakdown. F16 rests on studio arithmetic.
- **Cross-domain for 01-retirement-income-science:** health-cost estimates beyond Part B, the long-range inflation assumption, and pension COLA prevalence.
- **Cross-domain for 03-family-household-finance:** Trump accounts, the 529 K-12 limit and credentialing expenses, dependent-care changes, the child tax credit, and the student-loan changes (RAP, Parent PLUS caps, Grad PLUS elimination) [E40a, E40b, E37l]; the debt and emergency-fund steps of the Bogleheads priority list [E55e].
- **Cross-domain for 08-trust-regulation-disclosure:** whether an account-priority checklist or Roth explainer stays within "education" under DOL IB 96-1.

## Unverified leads

- 529 superfunding (five-year gift-tax averaging election) and the 529-to-Roth rollover lifetime limit: known from training; not frozen in this domain.
- SEP contribution as 25% of compensation: not frozen; only the dollar cap (sec. 415(c)) and compensation limit are anchored.
- The SIMPLE higher limit for small employers and SIMPLE catch-up amounts for 2026 and 2027: present in the IRS release per working notes but not anchored.
- Tax Policy Center table T17-0185 (effective federal tax rates for elderly tax units) and CBO elderly-household tables: blocked or dated.
- Reichenstein and Meyer, "Tax-Efficient Withdrawal Strategies" (Financial Analysts Journal, 2015) cited in Kitces comments: not frozen.
- The official SSA Retirement Estimator (uses the actual earnings record): page not frozen; the Quick Calculator page is [E48a].
- Number of states with no broad income tax: not frozen.

## Evidence

All cached paths are under `~/Desktop/BRAIN/.webread_cache/`. All fetched 2026-12-01. Wayback rows record the snapshot as the cached file and the original URL as source_url.

| ID | cached path | source_url | fetched_at | tier | level | what it supports |
|---|---|---|---|---|---|---|
| E1 | www.irs.gov/newsroom-401k-limit-increases-to-25500-for-2027-ira-limit-remains-7500.md | irs.gov/newsroom/401k-limit-increases-to-25500-for-2027-ira-limit-remains-7500 (IR-2026-136) | 2026-12-01 | 2 | full-text | 2027 plan and IRA limits, phase-outs, Saver's Credit |
| E2 | www.irs.gov/pub-irs-drop-n-26-66.pdf.md | irs.gov/pub/irs-drop/n-26-66.pdf | 2026-12-01 | 2 | full-text | 2027 Roth catch-up threshold, 415(c), QCD, Saver's Match |
| E3 | www.irs.gov/newsroom-401k-limit-increases-to-24500-for-2026-ira-limit-increases-to-7500.md | irs.gov/newsroom/401k-limit-increases-to-24500-for-2026-ira-limit-increases-to-7500 (IR-2025-111) | 2026-12-01 | 2 | full-text | 2026 limits |
| E4 | www.irs.gov/pub-irs-drop-n-25-67.pdf.md | irs.gov/pub/irs-drop/n-25-67.pdf | 2026-12-01 | 2 | full-text | 2026 Roth catch-up threshold, 415(c), QCD |
| E5 | www.irs.gov/newsroom-irs-releases-tax-inflation-adjustments-for-tax-year-2027-taxpayers-cont-79436988.md | irs.gov/newsroom/irs-releases-tax-inflation-adjustments-for-tax-year-2027-... (IR-2026-133) | 2026-12-01 | 2 | full-text | TY2027 deductions, brackets, CTC, estate, gift, FSA |
| E6 | www.irs.gov/pub-irs-drop-rp-26-35.pdf.md | irs.gov/pub/irs-drop/rp-26-35.pdf | 2026-12-01 | 2 | full-text | TY2027 LTCG, age-65 addition, HoH brackets, CTC refundable |
| E7 | www.irs.gov/newsroom-irs-releases-tax-inflation-adjustments-for-tax-year-2026-including-amen-a330fae3.md | irs.gov/newsroom/irs-releases-tax-inflation-adjustments-for-tax-year-2026-... (IR-2025-103) | 2026-12-01 | 2 | full-text | TY2026 deductions, brackets, estate, gift, FSA |
| E8 | www.irs.gov/pub-irs-drop-rp-25-32.pdf.md | irs.gov/pub/irs-drop/rp-25-32.pdf | 2026-12-01 | 2 | full-text | TY2026 LTCG, age-65 addition, CTC, permanence, APTC cap removal |
| E9 | web.archive.org/web-20261119163312-https-www.ssa.gov-cola-factsheets-2027.html.md | ssa.gov/cola/factsheets/2027.html | 2026-12-01 | 2 | full-text | 2027 COLA, wage base, earnings test, average and max benefits |
| E10 | web.archive.org/web-20261128183922-https-www.ssa.gov-cola.md | ssa.gov/cola/ | 2026-12-01 | 2 | full-text | COLA method and history |
| E11 | web.archive.org/web-20261123091530-https-www.ssa.gov-oact-cola-bendpoints.html.md | ssa.gov/oact/cola/bendpoints.html | 2026-12-01 | 2 | full-text | bend points |
| E12 | web.archive.org/web-20261125122423-https-www.ssa.gov-oact-cola-piaformula.html.md | ssa.gov/oact/cola/piaformula.html | 2026-12-01 | 2 | full-text | PIA formula |
| E13 | web.archive.org/web-20261122140855-https-www.ssa.gov-oact-quickcalc-early_late.html.md | ssa.gov/oact/quickcalc/early_late.html | 2026-12-01 | 2 | full-text | early reduction, delayed credits |
| E14 | web.archive.org/web-20261128213725-https-www.ssa.gov-oact-cola-rtea.html.md | ssa.gov/oact/cola/rtea.html | 2026-12-01 | 2 | full-text | earnings test |
| E15 | web.archive.org/web-20261129121423-https-www.ssa.gov-oact-cola-cbb.html.md | ssa.gov/oact/cola/cbb.html | 2026-12-01 | 2 | full-text | taxable maximum |
| E16 | web.archive.org/web-20261129184811-https-www.ssa.gov-oact-trsum.md | ssa.gov/oact/trsum/ | 2026-12-01 | 2 | full-text | 2026 Trustees summary: depletion, payable share, benefit taxation |
| E17 | www.cms.gov/newsroom-fact-sheets-2027-medicare-parts-b-premiums-deductibles.md | cms.gov/newsroom/fact-sheets/2027-medicare-parts-b-premiums-deductibles | 2026-12-01 | 2 | full-text | 2027 Part A/B, IRMAA |
| E18 | www.cms.gov/newsroom-fact-sheets-2026-medicare-parts-b-premiums-deductibles.md | cms.gov/newsroom/fact-sheets/2026-medicare-parts-b-premiums-deductibles | 2026-12-01 | 2 | full-text | 2026 Part A/B, IRMAA |
| E19 | www.irs.gov/pub-irs-drop-rp-26-24.pdf.md | irs.gov/pub/irs-drop/rp-26-24.pdf | 2026-12-01 | 2 | full-text | 2027 HSA and HDHP |
| E20 | www.irs.gov/pub-irs-drop-rp-25-19.pdf.md | irs.gov/pub/irs-drop/rp-25-19.pdf | 2026-12-01 | 2 | full-text | 2026 HSA and HDHP |
| E21 | www.irs.gov/newsroom-treasury-irs-issue-guidance-on-trump-accounts-established-under-the-wor-4e19586f.md | irs.gov/newsroom/treasury-irs-issue-guidance-on-trump-accounts-... (IR-2025-117) | 2026-12-01 | 2 | full-text | Trump account rules |
| E22 | www.irs.gov/newsroom-treasury-irs-issue-proposed-regulations-for-trump-accounts-contribution-6ec4b7d7.md | irs.gov/newsroom/treasury-irs-issue-proposed-regulations-for-trump-accounts-contribution-pilot-program-... | 2026-12-01 | 2 | full-text | pilot regulations proposed |
| E23 | www.irs.gov/newsroom-treasury-irs-issue-proposed-regulations-on-employer-contributions-to-tr-b1b689bc.md | irs.gov/newsroom/treasury-irs-issue-proposed-regulations-on-employer-contributions-to-trump-accounts-... | 2026-12-01 | 2 | full-text | employer regulations proposed, hearing |
| E24 | www.irs.gov/newsroom-treasury-irs-provide-safe-harbor-for-certain-contributions-to-trump-acc-42276337.md | irs.gov/newsroom/treasury-irs-provide-safe-harbor-for-certain-contributions-to-trump-accounts-... | 2026-12-01 | 2 | full-text | gift-tax reporting safe harbor |
| E25 | www.irs.gov/instructions-i4547.md | irs.gov/instructions/i4547 | 2026-12-01 | 2 | full-text | Trump account tax treatment |
| E26 | www.irs.gov/newsroom-working-families-tax-cuts.md | irs.gov/newsroom/working-families-tax-cuts | 2026-12-01 | 2 | full-text | 2025-law provisions landing page |
| E27 | www.irs.gov/newsroom-working-families-tax-cuts-tax-deductions-for-working-americans-and-seniors.md | irs.gov/newsroom/working-families-tax-cuts-tax-deductions-for-working-americans-and-seniors | 2026-12-01 | 2 | full-text | senior deduction |
| E28 | www.kff.org/elections-midterm-election-update-the-affordable-care-act-marketplaces.md | kff.org/elections/midterm-election-update-the-affordable-care-act-marketplaces/ | 2026-12-01 | 4 | full-text | enhanced PTC expiry and effects |
| E29 | www.irs.gov/publications-p969.md | irs.gov/publications/p969 | 2026-12-01 | 2 | full-text | HSA rules (2025 edition) |
| E30 | www.irs.gov/newsroom-working-families-tax-cuts-individuals-and-workers.md | irs.gov/newsroom/working-families-tax-cuts-individuals-and-workers | 2026-12-01 | 2 | full-text | senior deduction per couple |
| E31 | www.irs.gov/affordable-care-act-individuals-and-families-eligibility-for-the-premium-tax-credit.md | irs.gov/affordable-care-act/individuals-and-families/eligibility-for-the-premium-tax-credit | 2026-12-01 | 2 | full-text | 400% FPL rule, repayment; stale-page evidence |
| E32 | www.irs.gov/retirement-plans-retirement-plan-and-ira-required-minimum-distributions-faqs.md | irs.gov/retirement-plans/retirement-plan-and-ira-required-minimum-distributions-faqs | 2026-12-01 | 2 | full-text | RMD rules |
| E33 | www.irs.gov/faqs-social-security-income.md | irs.gov/faqs/social-security-income | 2026-12-01 | 2 | full-text | benefit taxation base amounts |
| E34 | www.irs.gov/retirement-plans-plan-participant-employee-retirement-topics-catch-up-contributions.md | irs.gov/retirement-plans/plan-participant-employee/retirement-topics-catch-up-contributions | 2026-12-01 | 2 | full-text | Roth catch-up, ages 60-63 |
| E35 | www.irs.gov/retirement-plans-roth-comparison-chart.md | irs.gov/retirement-plans/roth-comparison-chart | 2026-12-01 | 2 | full-text | Roth vs pre-tax mechanics; stale-page evidence |
| E36 | www.irs.gov/taxtopics-tc559.md and www.irs.gov/individuals-net-investment-income-tax.md | irs.gov/taxtopics/tc559; irs.gov/individuals/net-investment-income-tax | 2026-12-01 | 2 | full-text | NIIT |
| E37 | www.congress.gov/crs_external_products-R-PDF-R48611-R48611.2.pdf.md | congress.gov/crs_external_products/R/PDF/R48611/R48611.2.pdf | 2026-12-01 | 2 | section-read (Summary; Tables 1, 2; Table 4 subchapters A-C) | P.L. 119-21 provisions |
| E38 | www.everycrsreport.com/reports-IF12750.html.md | everycrsreport.com/reports/IF12750.html (CRS IF12750 mirror) | 2026-12-01 | 2 | full-text | RMD ages, Roth 401(k) RMD removal |
| E39 | www.law.cornell.edu/uscode-text-26-151.md, -129.md, -164.md, -530A.md | law.cornell.edu/uscode/text/26/151, 129, 164, 530A | 2026-12-01 | 2 | full-text | statute text: senior deduction, dependent care, SALT, Trump accounts |
| E40 | www.everycrsreport.com/files-2025-07-10_IN12585_....html.md; files-2025-07-31_IF13075_....html.md | everycrsreport.com mirrors of CRS IN12585 and IF13075 | 2026-12-01 | 2 | full-text | student-loan changes (cross-domain) |
| E41 | web.archive.org/web-20261120015205-https-www.ssa.gov-policy-docs-quickfacts-stat_snapshot.md | ssa.gov/policy/docs/quickfacts/stat_snapshot/ | 2026-12-01 | 2 | full-text | average benefits, October 2026 |
| E42 | web.archive.org/web-20261110025035-https-www.ssa.gov-OACT-NOTES-ran9-an2026-9.pdf.md | ssa.gov/OACT/NOTES/ran9/an2026-9.pdf | 2026-12-01 | 2 | full-text | hypothetical-earner benefits, scheduled vs payable |
| E43 | web.archive.org/web-20261121082113-https-www.ssa.gov-oact-ProgData-nra.html.md | ssa.gov/oact/ProgData/nra.html | 2026-12-01 | 2 | full-text | normal retirement age |
| E44 | web.archive.org/web-20261130113338-https-www.ssa.gov-benefits-retirement-planner-agereduction.html.md | ssa.gov/benefits/retirement/planner/agereduction.html | 2026-12-01 | 2 | full-text | early-claim reductions, spousal 50% |
| E45 | web.archive.org/web-20261120155225-https-www.ssa.gov-oact-quickcalc-spouse.html.md | ssa.gov/oact/quickcalc/spouse.html | 2026-12-01 | 2 | full-text | own benefit if higher |
| E46 | web.archive.org/web-20261116225647-https-www.ssa.gov-myaccount-statement.html.md | ssa.gov/myaccount/statement.html | 2026-12-01 | 2 | full-text | Statement, nine claiming ages |
| E47 | web.archive.org/web-20261119223409-https-www.ssa.gov-news-en-press-releases-2026-10-14.html.md | ssa.gov/news/en/press/releases/2026-10-14.html | 2026-12-01 | 2 | full-text | 2027 COLA announcement date |
| E48 | web.archive.org/web-20261121105059-https-www.ssa.gov-OACT-quickcalc.md | ssa.gov/OACT/quickcalc/ | 2026-12-01 | 2 | full-text | Quick Calculator is rough |
| E49 | web.archive.org/web-20261121123600-https-www.ssa.gov-OACT-COLA-Benefits.html.md | ssa.gov/OACT/COLA/Benefits.html | 2026-12-01 | 2 | full-text | AIME, wage indexing, 30% reduction at 62 |
| E50 | web.archive.org/web-20261124194744-https-www.ssa.gov-benefits-medicare-medicare-premiums.html.md | ssa.gov/benefits/medicare/medicare-premiums.html | 2026-12-01 | 2 | full-text | IRMAA lookback, MAGI |
| E51 | www.medicare.gov/basics-costs-medicare-costs-avoid-penalties.md | medicare.gov/basics/costs/medicare-costs/avoid-penalties | 2026-12-01 | 2 | full-text | late-enrollment penalties |
| E52 | web.archive.org/web-20261124072921-https-www.medicare.gov-basics-get-started-with-medicare-sign--c6cfe3a0.md | medicare.gov/basics/get-started-with-medicare/sign-up/when-does-medicare-coverage-start | 2026-12-01 | 2 | full-text | enrollment periods, Part A backdating |
| E53 | trumpaccounts.gov/index.md | trumpaccounts.gov/ | 2026-12-01 | 2 | full-text | official site and app status |
| E54 | web.archive.org/web-20240528105229-https-www.ssa.gov-benefits-survivors-ifyou.html.md | ssa.gov/benefits/survivors/ifyou.html (May 2024 snapshot) | 2026-12-01 | 2 | full-text | survivor benefit 100% at FRA |
| E55 | web.archive.org/web-20250804105944-https-www.bogleheads.org-wiki-Prioritizing_investments.md | bogleheads.org/wiki/Prioritizing_investments (Aug 2025 snapshot) | 2026-12-01 | 4 | full-text | account funding order |
| E56 | web.archive.org/web-20250301184653-https-www.bogleheads.org-wiki-Traditional_versus_Roth.md | bogleheads.org/wiki/Traditional_versus_Roth (Mar 2025 snapshot) | 2026-12-01 | 4 | full-text | Roth vs traditional rule, SS phase-in spike, state tax, survivor brackets |
| E57 | www.kitces.com/blog-tax-efficient-retirement-withdrawal-strategies-to-fund-retirement-spending-needs.md | kitces.com/blog/tax-efficient-retirement-withdrawal-strategies-to-fund-retirement-spending-needs/ | 2026-12-01 | 4 | full-text (article; comments Tier 5, not cited) | withdrawal sequencing, bracket filling |
| E58 | investor.vanguard.com/advice-tax-efficient-retirement-strategy.md | investor.vanguard.com/advice/tax-efficient-retirement-strategy | 2026-12-01 | 3 | full-text | conventional order as baseline |
| E59 | www.aarp.org/social-security-faq-which-states-do-not-tax-benefits.md | aarp.org/social-security/faq/which-states-do-not-tax-benefits/ (updated Nov 30 2026) | 2026-12-01 | 4 | full-text | eight states tax benefits; thresholds change |
| E60 | www.kiplinger.com/taxes-states-that-tax-social-security-benefits.md | kiplinger.com/taxes/states-that-tax-social-security-benefits | 2026-12-01 | 4 | full-text | eight states; contradicting thresholds |
| E61 | www.irs.gov/publications-p590b.md | irs.gov/publications/p590b (2025 edition) | 2026-12-01 | 2 | section-read (RMD sections: figuring the owner's RMD, distributions during lifetime, worked examples) | Uniform Lifetime Table factors, RMD method |
