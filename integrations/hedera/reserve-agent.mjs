// Inference sees the market observations and mandate, never the signer or policy verdict.
export const model='Qwen3-8B-Q4_K_M';
export async function reserveAgent(inventory,ceiling,fetcher=fetch){
 if(!inventory?.choices?.length)throw Error('Inventory alternatives required.');
 const rows=inventory.choices.map(x=>({action:x.action,inputHBAR:x.amountHbar,protectedReserve:x.minimumResultingReserve,shortfall:x.remainingShortfall,impactBps:x.costBps,feeHBAR:x.estimatedFeeHbar}));
 const inputs={targetTestUSDC:inventory.targetTestUsdc,currentTestUSDC:inventory.currentTestUsdc,impactCeilingBps:ceiling,feeCeilingHBAR:4,alternatives:rows};
 if(rows.some(x=>x.feeHBAR==null||!Number.isFinite(Number(x.feeHBAR))))throw Error('A fee observation is required for every option');
 // The reserve floor is a hard order condition. Keep hold available even when buys qualify.
 // Every qualifying buy remains visible; the model owns both abstention and sizing.
 const admissible=rows.filter(x=>x.action==='hold'||(x.impactBps<=ceiling&&Number(x.feeHBAR)<=4&&Number(x.shortfall)===0));
 const messages=[{role:'system',content:'You are the reserve allocator. Choose a single action from the permitted alternatives. Always preserve the reserve when it already meets the target. When more is needed, choose the least expensive permitted HBAR purchase. If no purchase is permitted, hold. All buys offered have passed the treasury floor, fee and impact checks. You may always hold. Return the action and a short factual reason.'},{role:'user',content:'Current reserve: '+inputs.currentTestUSDC+'; required reserve: '+inputs.targetTestUSDC+' test tokens. Current reserve is '+(BigInt(inventory.balanceRaw)>=BigInt(inventory.targetRaw)?'SUFFICIENT.':'INSUFFICIENT.')+'\nPermitted alternatives:\n'+admissible.map(x=>x.action+' — pay '+x.inputHBAR+' test HBAR; resulting token reserve '+x.protectedReserve+'; estimated network fee '+x.feeHBAR+' HBAR; impact '+x.impactBps+' bps.').join('\n')}];
 const schema={type:'object',properties:{action:{type:'string',enum:admissible.map(x=>x.action)},reason:{type:'string'}},required:['action','reason'],additionalProperties:false};
 const response=await fetcher('http://127.0.0.1:18994/v1/chat/completions',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({model,temperature:0,seed:42,max_tokens:400,messages,chat_template_kwargs:{enable_thinking:false},response_format:{type:'json_schema',json_schema:{name:'reserve',strict:true,schema}}}),signal:AbortSignal.timeout(55000)});
 if(!response.ok)throw Error('Reserve inference failed');const output=await response.json();const raw=output.choices?.[0]?.message?.content,x=JSON.parse(raw);if(!admissible.some(row=>row.action===x.action)||typeof x.reason!=='string'||!x.reason.trim()||x.reason.length>1500)throw Error('Invalid model response');
 return {action:x.action,reason:x.reason,model,provider:'local llama.cpp',inputs,messages,rawModelResponse:raw};
}
