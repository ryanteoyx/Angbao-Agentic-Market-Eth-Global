import test from 'node:test';import assert from 'node:assert/strict';import {assess,review,initial as d} from '../src/engine.js';
test('aligned 120/60 flips marginal signal from fund to skip',()=>{let r=assess(d);assert.equal(r.external,60);assert.equal(r.gross,180);assert.equal(r.delta,-.2);assert.equal(r.fund,false);assert.equal(assess({...d,buy:0}).delta,.3)});
test('budget and signal independently gate execution',()=>{assert.equal(assess({...d,buy:0,signal:'Adverse'}).action,'Hold');assert.equal(assess({...d,buy:0}).action,'Sell');assert.equal(assess({...d,buy:0,mandate:{...d.mandate,budget:0}}).fund,false)});
test('incompatible accounts cannot coordinate',()=>{let r=assess({...d,mandate:{...d.mandate,shared:false}});assert.equal(r.external,180);assert.equal(r.action,'Hold')});
test('risk limit and equality',()=>{assert.equal(assess({...d,buy:0,mandate:{...d.mandate,limit:10}}).action,'Hold');assert.equal(assess({...d,price:.4}).fund,false);assert.equal(assess({...d,buy:120}).amount,0)});
test('negative and nonfinite input rejected',()=>{for(let price of [-1,Infinity,NaN])assert.throws(()=>assess({...d,price}))});
test('snapshot records immutable replay only',()=>{let a=structuredClone(d),r=review(a);a.title='edited';assert.equal(r.decision.title,d.title);assert.equal(r.mode,'Scenario replay')});
test('evidence has no decision value when neither signal can authorize the requested size',()=>{
 for(const coordinated of [true,false]) for(const signal of ['Favorable','Adverse']){
  const x={...d,coordinated,buy:0,signal,price:0,delay:0,mandate:{...d.mandate,limit:119}};
  const r=assess(x);assert.equal(r.value,0);assert.equal(r.fund,false);assert.match(r.researchReason,/size limit/);
  assert.equal(assess({...x,mandate:{...x.mandate,limit:120}}).value,1);
 }
});
