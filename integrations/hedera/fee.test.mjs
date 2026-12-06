import test from 'node:test';import assert from 'node:assert/strict';import {estimateFee,treasury} from './fee.mjs';import {abi} from './envelope.mjs';import {address} from './read.mjs';import sample from './evidence/planner-preview.json' with {type:'json'};
test('fee estimate uses actual swap calldata and sums fee and native input once',async()=>{
 const q=sample.quotes.full,now=Date.parse(q.observedAt);
 const result=await estimateFee(q,async(m,p)=>{if(m==='eth_gasPrice')return '0x'+(2000000000000n).toString(16);assert.equal(m,'eth_estimateGas');const tx=p[0];assert.equal(tx.from,treasury);assert.equal(BigInt(tx.value),10000000000000000n);assert.equal(tx.to,address(q.routerId));const [min,path,to,deadline]=abi.decodeFunctionData('swapExactETHForTokens',tx.data);assert.equal(String(min),q.minUsdcRaw);assert.deepEqual([...path].map(s=>s.toLowerCase()),[address(q.inputId),address(q.outputId)]);assert.equal(to.toLowerCase(),treasury);assert.equal(Number(deadline),Date.parse(q.expiresAt)/1000);return '0x186a0'},now);
 assert.equal(Number(result.feeHbar),.2);assert.equal(Number(result.totalDebitHbar),.21);assert.equal(result.feeToInputRatio,'20.00');
 await assert.rejects(estimateFee(q,()=>assert.fail(),Date.parse(q.expiresAt)));
});
