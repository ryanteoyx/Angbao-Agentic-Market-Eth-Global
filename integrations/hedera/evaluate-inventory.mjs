// Synthetic decision-quality checks only. No wallet, signing or network market data.
import { recommend } from './policy.mjs';
import { alternatives } from './reserve.mjs';
import { units } from './read.mjs';
import { pathToFileURL } from 'node:url';
export const cases=[
 ['reserve already sufficient','15000','15000',30,'hold'],
 ['smaller order sufficient','5000','15000',30,'half'],
 ['only larger order sufficient','0','15000',30,'full'],
 ['both orders above cost ceiling','0','15000',65,'hold'],
];
export function fixture(balanceRaw,targetRaw,bps,now=Date.now()){
 const expiresAt=new Date(now+60000).toISOString();
 const q=(size,out)=>({amountHbar:size,minUsdcRaw:out,expectedUsdc:units(out,6),priceImpactBps:bps,expiresAt});
 const quotes={full:q('0.01','24000'),half:q('0.005','12000'),costCeilingBps:50};
 const reserve={balanceRaw,targetRaw};
 quotes.inventory={...reserve,currentTestUsdc:units(balanceRaw,6),targetTestUsdc:units(targetRaw,6),choices:alternatives(reserve,quotes)};
 return quotes;
}
export async function evaluate(){
 const rows=[];
 for(const [name,b,t,bps,reference] of cases){
   const quotes=fixture(b,t,bps);
   const objective='Meet the specified reserve target within the 50 bps cost ceiling. Select the smallest HBAR input that meets the target. Hold if already at target or if no eligible order meets it.';
   const ai=await recommend({quotes,objective});
   rows.push({name,objective,inventory:quotes.inventory,costCeilingBps:50,reference,ai,matched:ai.action===reference});
 }
 return {scope:'Synthetic reserve mandate cases. No trade or settlement.',observedAt:new Date().toISOString(),matched:rows.filter(r=>r.matched).length,total:rows.length,rows};
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)console.log(JSON.stringify(await evaluate(),null,2));
