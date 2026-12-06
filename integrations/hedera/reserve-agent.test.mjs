import test from 'node:test';import assert from 'node:assert/strict';import {fixture} from './evaluate-inventory.mjs';import {reserveAgent} from './reserve-agent.mjs';
test('reserve inference receives market alternatives without reference action or key, and preserves model response',async()=>{
 const inv=fixture('0','15000',30).inventory;
 inv.choices.forEach(x=>x.estimatedFeeHbar="0");
 const result=await reserveAgent(inv,50,async(url,opts)=>{assert.equal(url,'http://127.0.0.1:18994/v1/chat/completions');const body=JSON.parse(opts.body);assert.match(body.messages[1].content,/resulting reserve/);assert.ok(!opts.body.includes('referenceAction'));return {ok:true,json:async()=>({choices:[{message:{content:'{"reason":"Only the full order reaches the reserve.","action":"full"}'}}]})}});
 assert.equal(result.action,'full');assert.match(result.rawModelResponse,/Only the full/);
});
test('risk excludes over-limit actions but leaves position sizing and hold to the model',async()=>{
 const inv=fixture('0','15000',30).inventory;
 inv.choices.forEach(x=>x.estimatedFeeHbar=x.action==='full'?'4.02':'0');
 const ai=await reserveAgent(inv,50,async(_,opts)=>{const body=JSON.parse(opts.body);assert.deepEqual(body.response_format.json_schema.schema.properties.action.enum,['hold','half']);assert.match(body.messages[1].content,/FULL \| BLOCKED/);return {ok:true,json:async()=>({choices:[{message:{content:'{"action":"hold","reason":"The permitted purchase leaves a shortfall."}'}}]})}});
 assert.equal(ai.action,'hold');
});
