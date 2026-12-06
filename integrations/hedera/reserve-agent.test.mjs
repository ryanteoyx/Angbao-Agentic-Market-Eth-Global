import test from 'node:test';import assert from 'node:assert/strict';import {fixture} from './evaluate-inventory.mjs';import {reserveAgent} from './reserve-agent.mjs';
test('reserve inference receives market alternatives without reference action or key, and preserves model response',async()=>{
 const inv=fixture('0','15000',30).inventory;
 const result=await reserveAgent(inv,50,async(url,opts)=>{assert.equal(url,'http://127.0.0.1:18993/v1/chat/completions');const body=JSON.parse(opts.body),input=JSON.parse(body.messages[1].content);assert.equal(input.alternatives.length,3);assert.ok(!opts.body.includes('referenceAction'));return {ok:true,json:async()=>({choices:[{message:{content:'{"reason":"Only the full order reaches the reserve.","action":"full"}'}}]})}});
 assert.equal(result.action,'full');assert.match(result.rawModelResponse,/Only the full/);
});
