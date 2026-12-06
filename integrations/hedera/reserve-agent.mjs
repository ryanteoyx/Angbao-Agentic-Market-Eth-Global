// Fixed local model endpoint. No signer, reference action or ordering by preference is supplied.
export const model='Qwen2.5-3B-Instruct-Q4_K_M';
export async function reserveAgent(inventory,ceiling,fetcher=fetch){
 if(!inventory?.choices?.length)throw Error('Inventory alternatives required.');
 const rows=inventory.choices.map(x=>({action:x.action,inputHBAR:x.amountHbar,protectedReserve:x.minimumResultingReserve,shortfall:x.remainingShortfall,meetsReserve:Number(x.remainingShortfall)===0,withinCost:x.costBps<=ceiling,impactBps:x.costBps}));
 const messages=[{role:'system',content:'You are the treasury decision maker. Your mandate is to reach the reserve target with the least HBAR input. Consider only rows where both meetsReserve and withinCost are true. Compare their inputHBAR amounts and choose the smallest. When no row qualifies, choose hold. First describe which alternatives meet both constraints, then return your chosen action. Output JSON with reason and action. Do not invent market information.'},{role:'user',content:JSON.stringify({targetTestUSDC:inventory.targetTestUsdc,currentTestUSDC:inventory.currentTestUsdc,impactCeilingBps:ceiling,alternatives:rows})}];
 const response=await fetcher('http://127.0.0.1:18993/v1/chat/completions',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({model,temperature:0,seed:42,max_tokens:240,messages,response_format:{type:'json_object'}}),signal:AbortSignal.timeout(45000)});
 if(!response.ok)throw Error('Reserve inference failed');const output=await response.json();const raw=output.choices?.[0]?.message?.content,x=JSON.parse(raw);if(!['hold','half','full'].includes(x.action)||typeof x.reason!=='string'||!x.reason.trim()||x.reason.length>1500)throw Error('Invalid model response');
 return {action:x.action,reason:x.reason,model,provider:'local llama.cpp',inputs:JSON.parse(messages[1].content),rawModelResponse:raw};
}
