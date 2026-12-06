import test from 'node:test';import assert from 'node:assert/strict';
import {planReserve} from './planner.mjs';
import record from './evidence/inventory-target-hold.json' with {type:'json'};
const now=Date.parse(record.quotes.full.observedAt);
const run=(balanceRaw,targetRaw,impact=50,clock=now)=>planReserve({balanceRaw,targetRaw},record.quotes,'0.01',impact,clock);
test('reserve planner honors minimal eligible size and protected output',()=>{
 assert.equal(run('0','15000').action,'full'); assert.equal(run('3051','15000').action,'half');
 assert.equal(run('15000','15000').action,'hold');assert.equal(run('0','99000').action,'hold');
 assert.equal(run('0','15000',29).action,'hold');assert.equal(run('0','15000',50,now+90000).action,'hold');
});
