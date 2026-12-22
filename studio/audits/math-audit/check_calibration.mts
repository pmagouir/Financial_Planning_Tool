// Odds of success when a household holds exactly its Number, for different kinds of income.
// npx esbuild <this file> --bundle --platform=node --format=esm --outfile=/tmp/x.mjs && node /tmp/x.mjs
import { inputs, results } from '../../../src/stores/financialPlan';
import { DEFAULTS } from '../../../src/stores/storage';
const M={hasModifiedRetirement:true,hasSetRetYear:true,hasModifiedContrib:true};
const at=(n:string,x:any)=>{const set=(p:number)=>{inputs.set({...DEFAULTS});inputs.set({...DEFAULTS,...M,...x,currentPortfolio:p} as any);return results.get()};
const r=set(500000);const s=set(r.requiredPortfolio);console.log(n.padEnd(34),'number',Math.round(r.requiredPortfolio),'extra part',Math.round(r.bridge),'| odds holding exactly that',s.successProbability)};
const b={currentAge:65,retYear:2026,retMisc:5000,socialSecurity:0,ssClaimAge:65};
at('no income',b);at('COLA pension 40k',{...b,pension:40000,pensionCola:true});at('flat pension 40k',{...b,pension:40000});at('flat pension 20k',{...b,pension:20000});
const s={currentAge:62,ssClaimAge:62,retYear:2026,retMisc:5000,socialSecurity:40000};
at('SS full',{...s,currentAge:67,ssClaimAge:67});at('SS cut from 2034',{...s,currentAge:67,ssClaimAge:67,ssReduced:true});
at('couple, survivor at 85',{...s,currentAge:67,ssClaimAge:67,hasPartner:true,partnerAge:67,partnerSocialSecurity:15000,socialSecurity:30000});
at('SS waits 7 yrs',{...b,currentAge:60,socialSecurity:30000,ssClaimAge:67});
