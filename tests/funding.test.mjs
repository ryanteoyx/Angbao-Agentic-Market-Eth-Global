import test from 'node:test';import assert from 'node:assert/strict';import {assess,initial,legacy,review}from'../src/engine.js';
test('opposing intent displaces liquidity research and frees budget for a settlement check',()=>{const r=assess(initial);assert.deepEqual(r.before.queue.map(x=>x.status),['Fund','Defer']);assert.deepEqual(r.allocation.queue.map(x=>x.status),['Skip','Fund']);assert.equal(r.net,60000);assert.equal(r.before.queue[0].value,1);assert.equal(r.value,.5);assert.equal(r.allocation.remaining,.05)});
test('one acquired depth report serves both desks, is charged once, and displaces the next request',()=>{const r=assess({...initial,price:.1});assert.equal(r.fund,true);assert.deepEqual(r.allocation.purchases,[{evidence:'depth',consumers:['Strategy A','Strategy B'],cost:.1}]);assert.equal(r.allocation.queue[1].status,'Defer');assert.equal(r.allocation.remaining,.5)});
test('large and zero shared budgets, ineligible depth order and immutable saved allocation',()=>{const d={...initial,price:.1,mandate:{...initial.mandate,budget:2}};assert.deepEqual(assess(d).allocation.queue.map(x=>x.status),['Fund','Fund']);assert.equal(assess({...d,mandate:{...d.mandate,budget:0}}).allocation.spent,0);assert.equal(assess({...d,mandate:{...d.mandate,limit:1}}).value,0);const saved=review(d);d.mandate.budget=0;assert.equal(saved.result.allocation.spent,.65);assert.equal(assess(legacy).external,60)});
test('only funded window evidence can change the batch decision',()=>{
 assert.match(assess(initial).windowOutcome,/Await/);
 for(const [signal,expected] of [['Open',/current batch/],['Delayed',/next batch/]])assert.match(review({...initial,windowSignal:signal}).result.windowOutcome,expected);
 assert.match(assess({...initial,price:.1,windowSignal:'Open'}).windowOutcome,/No settlement evidence/);
});
test('independent review does not assign the euro desk report to a second consumer',()=>{
 for(const d of [{...initial,coordinated:false},{...initial,mandate:{...initial.mandate,shared:false}}]){
  const a=assess(d).allocation;
  assert.deepEqual(a.purchases,[{evidence:'depth',consumers:['Strategy A'],cost:.6}]);
 }
});
