// Inference sees the market observations and mandate, never the signer or policy verdict.
export const model='Qwen3-8B-Q4_K_M';
export async function reserveAgent(inventory,ceiling,fetcher=fetch){
 if(!inventory?.choices?.length)throw Error('Inventory alternatives required.');
 const rows=inventory.choices.map(x=>({action:x.action,inputHBAR:x.amountHbar,protectedReserve:x.minimumResultingReserve,shortfall:x.remainingShortfall,impactBps:x.costBps,feeHBAR:x.estimatedFeeHbar}));
 const inputs={targetTestUSDC:inventory.targetTestUsdc,currentTestUSDC:inventory.currentTestUsdc,impactCeilingBps:ceiling,feeCeilingHBAR:4,alternatives:rows};
 if(rows.some(x=>x.feeHBAR==null||!Number.isFinite(Number(x.feeHBAR))))throw Error('A fee observation is required for every option');
 // Risk screens hard caps only. It does not rank sizes or suppress holds or undersized buys.
 const admissible=rows.filter(x=>x.action==='hold'||(x.impactBps<=ceiling&&Number(x.feeHBAR)<=4));
 const messages=[{role:'system',content:'You run a treasury inventory decision. A separate risk service already checked fees and price impact. Choose only an AVAILABLE action below. If the treasury is already funded, hold. If still short, choose the smallest available purchase whose resulting reserve is FUNDED. If no available purchase would fund the reserve, hold. State the action and a brief factual reason. All amounts are test assets. You may hold. Do not invent costs.'},{role:'user',content:'Target '+inputs.targetTestUSDC+'; balance '+inputs.currentTestUSDC+' pool tokens. Allowed fee up to 4 test HBAR and impact up to '+ceiling+' bps.\n'+rows.map(x=>x.action.toUpperCase()+' | '+(admissible.includes(x)?'AVAILABLE':'BLOCKED by hard risk cap')+' | '+(Number(x.shortfall)===0?'FUNDED':'SHORT by '+x.shortfall)+' | resulting reserve '+x.protectedReserve+' | spend '+x.inputHBAR+' HBAR | fee '+x.feeHBAR+' HBAR | impact '+x.impactBps+' bps').join('\n')}];
 const schema={type:'object',properties:{action:{type:'string',enum:admissible.map(x=>x.action)},reason:{type:'string'}},required:['action','reason'],additionalProperties:false};
 const response=await fetcher('http://127.0.0.1:18994/v1/chat/completions',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({model,temperature:0,seed:42,max_tokens:400,messages,chat_template_kwargs:{enable_thinking:false},response_format:{type:'json_schema',json_schema:{name:'reserve',strict:true,schema}}}),signal:AbortSignal.timeout(55000)});
 if(!response.ok)throw Error('Reserve inference failed');const output=await response.json();const raw=output.choices?.[0]?.message?.content,x=JSON.parse(raw);if(!admissible.some(row=>row.action===x.action)||typeof x.reason!=='string'||!x.reason.trim()||x.reason.length>1500)throw Error('Invalid model response');
 return {action:x.action,reason:x.reason,model,provider:'local llama.cpp',inputs,messages,rawModelResponse:raw};
}
