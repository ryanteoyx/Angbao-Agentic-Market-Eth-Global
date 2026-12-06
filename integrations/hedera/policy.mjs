import {parseHbar} from './read.mjs';

export function checkPolicy(q, mandate, now = Date.now()) {
  if (!['full','half'].includes(mandate.size)) throw Error('Invalid size');
  if (q.chainId !== 296 || q.routerId!=='0.0.19264' || q.outputId!=='0.0.5449' || q.inputId!=='0.0.15058') throw Error('Unapproved network or route');
  const expiry = Date.parse(q.expiresAt);
  if (!Number.isFinite(expiry) || now >= expiry) throw Error('Quote has expired');
  const cap=parseHbar(mandate.maxHbar);
  if (cap > 100000000n || parseHbar(q.amountHbar)>cap || parseHbar(q.amountHbar)!==BigInt(q.amountTinybar)) throw Error('Testnet mandate caps a run at 1 HBAR');
  if (!Number.isFinite(q.priceImpactBps) || q.priceImpactBps < 0 || q.priceImpactBps>mandate.impactLimitBps || !Number.isInteger(mandate.impactLimitBps) || mandate.impactLimitBps<0 || mandate.impactLimitBps>100) throw Error('Quote cost exceeds mandate');
  if (!(BigInt(q.minUsdcRaw)>0n) || q.slippageLimitBps!==50) throw Error('Missing protected minimum output');
  return true;
}
export function parseRecommendation(s) {
  const x=typeof s === 'string' ? JSON.parse(s):s;
  if(!x || !['hold','half','full'].includes(x.action) || typeof x.reason!=='string'||!x.reason.trim()||x.reason.length>750) throw Error('AI decision must specify hold, half or full with a short reason');
  return {action:x.action,reason:x.reason.trim()};
}
export function nextQuoteOK(original, refreshed) {
  if (original.amountTinybar!==refreshed.amountTinybar || BigInt(refreshed.minUsdcRaw)<BigInt(original.minUsdcRaw)) throw Error('Quote deteriorated; rerun decision');
}
const reasons={hold:'Preserve current exposure pending further evidence.',half:'Reduce exposure partially while retaining flexibility.',full:'Prioritize the requested inventory reduction within its constraints.'};
export async function recommend({quotes, objective, env=process.env,fetcher=fetch}) {
  const prompt = 'You are the Angbao treasury execution agent for a Hedera TESTNET account. Choose hold, half or full for a single residual HBAR reduction. Use the stated objective and two current testnet AMM quotes. Treat an uncertain floor, expired deadline, invalid objective or lack of evidence as hold. Never invent external price signals, USD profitability or unobserved signals. Return JSON with action=hold,half,full and reason. Choose the exact matching allowed reason from the supplied action vocabulary. The user is comparing alternative quantities of the same asset; raw USDC outputs for different sizes are not comparable prices. Never identify a target price unless the mandate actually sets one.';
  const context=JSON.stringify({objective,choices:reasons,inventory:quotes.inventory??null,costCeilingBps:quotes.costCeilingBps,quotes:Object.fromEntries(['full','half'].filter(k=>quotes[k]).map(k=>[k,{sizeHbar:quotes[k].amountHbar,expectedTestUsdc:quotes[k].expectedUsdc,quotedCostBps:quotes[k].priceImpactBps,validUntil:quotes[k].expiresAt}]))});
  let s,model,provider;
  if(env.ANGBAO_LLAMA_MODEL) {
    model=env.ANGBAO_LLAMA_MODEL; provider='local llama.cpp';
    const schema = {type:'object',properties:{action:{type:'string',enum:['hold','half','full']},reason:{type:'string',enum:Object.values(reasons)}},required:['action','reason'],additionalProperties:false};
    const r=await fetcher('http://127.0.0.1:18992/v1/chat/completions',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({model,temperature:0,max_tokens:160,response_format:{type:'json_schema',json_schema:{name:'decision',strict:true,schema}},messages:[{role:'system',content:prompt},{role:'user',content:context}]}),signal:AbortSignal.timeout(40000)});
    if(!r.ok)throw Error('Local llama.cpp unavailable ('+r.status+')');s=(await r.json()).choices[0].message.content;
  }else if(env.ANGBAO_OLLAMA_MODEL){
    model=env.ANGBAO_OLLAMA_MODEL; provider='local Ollama';
    const r=await fetcher('http://127.0.0.1:11434/api/chat',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({model,stream:false,format:'json',messages:[{role:'system',content:prompt},{role:'user',content:context}]}),signal:AbortSignal.timeout(40000)});
    if(!r.ok)throw Error('Local AI model unavailable ('+r.status+')');s=(await r.json()).message.content;
  }else if(env.OPENAI_API_KEY && env.ANGBAO_OPENAI_MODEL){
    model=env.ANGBAO_OPENAI_MODEL; provider='OpenAI';
    const r=await fetcher('https://api.openai.com/v1/chat/completions',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+env.OPENAI_API_KEY},body:JSON.stringify({model,response_format:{type:'json_object'},messages:[{role:'system',content:prompt},{role:'user',content:context}]}),signal:AbortSignal.timeout(40000)});
    if(!r.ok)throw Error('AI provider unavailable ('+r.status+')');s=(await r.json()).choices[0].message.content;
  }else throw Error('Configure OPENAI_API_KEY and ANGBAO_OPENAI_MODEL, or a local ANGBAO_OLLAMA_MODEL / ANGBAO_LLAMA_MODEL. No AI trade is fabricated.');
  const choice=parseRecommendation(s);
  // Render a fixed, fact-safe rationale for the chosen action; a model is not a market-data oracle.
  return {action:choice.action,reason:reasons[choice.action],model,provider};
}
