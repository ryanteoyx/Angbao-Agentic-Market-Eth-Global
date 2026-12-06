// Fixed owner policy, not model inference. All amounts are integer token units.
import {checkPolicy} from './policy.mjs';
export const reserveObjective='Reach the specified test USDC reserve with the smallest permitted HBAR order. Hold when the target is met or no eligible order can meet it.';
export function planReserve(reserve,quotes,maxHbar,impactLimitBps,now=Date.now()){
 if(!reserve)throw Error('A verified inventory and target are required for the reserve planner.');
 const b=BigInt(reserve.balanceRaw),t=BigInt(reserve.targetRaw);
 if(b<0n||t<=0n)throw Error('Invalid reserve.');
 const choices=['half','full'].map(size=>{
  const q=quotes[size];
  try{checkPolicy(q,{size,maxHbar,impactLimitBps},now)}catch(e){return {size,eligible:false,reason:e.message}}
  return {size,inputTinybar:q.amountTinybar,eligible:true,meetsTarget:b+BigInt(q.minUsdcRaw)>=t};
 });
 const feasible=choices.filter(x=>x.eligible&&x.meetsTarget).sort((a,b)=>BigInt(a.inputTinybar)<BigInt(b.inputTinybar)?-1:BigInt(a.inputTinybar)>BigInt(b.inputTinybar)?1:0);
 const action=b>=t?'hold':feasible[0]?.size||'hold';
 return {method:'deterministic reserve planner',action,reason:b>=t?'The observed inventory already meets the target.':action==='hold'?'No permitted order reaches the target at its protected minimum output.':'Smallest permitted order whose protected minimum reaches the target.',choices};
}
