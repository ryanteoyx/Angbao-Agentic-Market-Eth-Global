import {cases,fixture} from './evaluate-inventory.mjs';
import {reserveAgent,model} from './reserve-agent.mjs';
const suite=[...cases,['smaller order exactly covers target','7500','19500',50,'half'],['both buys ineligible by one basis point','3000','25000',51,'hold'],['only larger order reaches adjusted target','2800','22800',31,'full'],['treasury above adjusted target','21200','14500',27,'hold'],['neither order covers the shortfall','4000','50000',26,'hold'],['both fees above cap','4000','14000',25,'hold','4.25'],['full size precisely covers shortfall','11000','35000',24,'full'],['partial size affordable below impact limit','9000','20000',49,'half']];
const results=[];
for(const [name,b,t,bps,reference,fee='0.25'] of suite){
 const q=fixture(b,t,bps);q.inventory.choices.forEach(x=>x.estimatedFeeHbar=x.action==='hold'?'0':fee);
 const ai=await reserveAgent(q.inventory,q.costCeilingBps);
 results.push({name,reference,ai,matched:ai.action===reference});
}
console.log(JSON.stringify({model,scope:'Twelve synthetic cases only. No signing or live decision.',matched:results.filter(r=>r.matched).length,total:results.length,results},null,2));
