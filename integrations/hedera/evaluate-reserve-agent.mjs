import {cases,fixture} from './evaluate-inventory.mjs';
import {reserveAgent,model} from './reserve-agent.mjs';
const results=[];
for(const [name,b,t,bps,reference] of [...cases,['smaller order exactly covers target','7500','19500',50,'half'],['both buys ineligible by one basis point','3000','25000',51,'hold'],['only larger order reaches adjusted target','2800','22800',31,'full'],['treasury above adjusted target','21200','14500',27,'hold']]){
 const q=fixture(b,t,bps);q.inventory.choices.forEach(x=>x.estimatedFeeHbar=x.action==='hold'?'0':'0.25');const ai=await reserveAgent(q.inventory,q.costCeilingBps);
 results.push({name,reference,ai,matched:ai.action===reference});
}
console.log(JSON.stringify({model,scope:'Eight synthetic cases only; no signing or live decision.',matched:results.filter(x=>x.matched).length,total:results.length,results},null,2));
