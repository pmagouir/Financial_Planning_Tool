// The households used to confirm the round 1 findings in the app engine.
// npx esbuild <this file> --bundle --platform=node --format=esm --outfile=/tmp/x.mjs && node /tmp/x.mjs
import { inputs, results } from '../../../src/stores/financialPlan';
import { DEFAULTS } from '../../../src/stores/storage';
const run=(n:string,x:object)=>{inputs.set({...DEFAULTS});inputs.set({...DEFAULTS,...x} as any);const r=results.get();
console.log(n.padEnd(44),'number today',Math.round(r.requiredPortfolio/r.inflationMult),'| odds',r.successProbability,'| spend/mo',Math.round(r.retirementMonthlySpend),'| review',r.reviewSpending,'| claim70',r.levers?.claimAt70?.odds??null,'| gap',Math.round(r.medianGap),'extra',Math.round(r.monthlyShortfall));return r};
const M={hasModifiedRetirement:true,hasSetRetYear:true};
const a={currentAge:40,takeHomePay:6000,monthlySpend:5000,currentPortfolio:200000,k401Payroll:1000};
run('1 stated 5000',a);run('1 + internet 60',{...a,internet:60});
const b={...M,currentAge:65,retYear:2026,retMisc:5000,currentPortfolio:500000,socialSecurity:0,pension:40000};
run('2 flat pension',b);run('2 COLA pension',{...b,pensionCola:true});
const c={...M,currentAge:61,ssClaimAge:62,retYear:2030,retMisc:6000,currentPortfolio:800000,socialSecurity:30000};
run('3 SS full',c);run('3 SS cut on',{...c,ssReduced:true});
run('4 age 72 claimed 67',{...M,currentAge:72,retYear:2026,retMisc:5000,currentPortfolio:600000,socialSecurity:30000});
const e={currentAge:40,takeHomePay:6000,monthlySpend:5000,currentPortfolio:100000,k401Payroll:500};
const r=run('5 before',e);run('5 after adding extra (0% step-up on extra)',{...e,contribIncrease:0,k401Payroll:500});
