// Reserve mandate compares amounts in the test token's 6-decimal units, never dollars.
import{units,USDC_ID,MIRROR}from'./read.mjs';
export async function currentReserve(account,target,fetcher=fetch){
 if(!/^0\.0\.\d+$/.test(account)||!/^0\.\d{1,6}$/.test(target)||Number(target)<=0)throw Error('Supply a numeric test account and a positive fractional test-USDC target.');
 const response=await fetcher(MIRROR+'/accounts/'+account+'/tokens?token.id='+USDC_ID,{signal:AbortSignal.timeout(8000)});
 if(!response.ok)throw Error('Testnet balance unavailable');const t=(await response.json()).tokens?.find(t=>t.token_id===USDC_ID);
 if(!t||!Number.isSafeInteger(t.balance)||t.balance<0)throw Error('Verified associated token balance required');
 return {account,token:USDC_ID,targetRaw:String(BigInt(target.split('.')[1].padEnd(6,'0'))),balanceRaw:String(t.balance),observedAt:new Date().toISOString()};
}
export function alternatives(reserve,quotes){
 const target=BigInt(reserve.targetRaw),b=BigInt(reserve.balanceRaw);
 return ['hold','half','full'].map(action=>{const q=quotes[action],out=q?BigInt(q.minUsdcRaw):0n;return {action,amountHbar:q?.amountHbar||'0',minimumResultingReserve:units(b+out,6),remainingShortfall:units(target>b+out?target-b-out:0n,6),projectedSurplus:units(b+out>target?b+out-target:0n,6),costBps:q?.priceImpactBps??0}});
}
