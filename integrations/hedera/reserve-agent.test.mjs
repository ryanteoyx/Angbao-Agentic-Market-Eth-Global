import test from 'node:test';import assert from 'node:assert/strict';import {fixture} from './evaluate-inventory.mjs';import {reserveAgent} from './reserve-agent.mjs';
test('reserve inference receives market alternatives without reference action or key, and preserves model response',async()=>{
 const inv=fixture('0','15000',30).inventory;
 inv.choices.forEach(x=>x.estimatedFeeHbar="0");
 const result=await reserveAgent(inv,50,async(url,opts)=>{assert.equal(url,'http://127.0.0.1:18994/v1/chat/completions');const body=JSON.parse(opts.body);assert.match(body.messages[1].content,/guaranteed resulting reserve/);assert.ok(!opts.body.includes('referenceAction'));return {ok:true,json:async()=>({choices:[{message:{content:'{"reason":"Only the full order reaches the reserve.","action":"full"}'}}]})}});
 assert.equal(result.action,'full');assert.match(result.rawModelResponse,/Only the full/);
});
