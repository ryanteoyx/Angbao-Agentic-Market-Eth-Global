import test from 'node:test';
import assert from 'node:assert/strict';
import {cases,compare} from '../src/comparison.js';
test('shared research changes the acquisition decision, offsetting changes it again',()=>{
 const rows=compare(cases.standard);
 assert.deepEqual(rows.map(x=>x.total),[3.1,2.5,1.32,1.32]);
 assert.deepEqual(rows.map(x=>x.volume),[180,180,60,60]);
 assert.deepEqual(rows.map(x=>x.reports),[1,1,0,0]);
});
test('coordination can lose, and authority limits available policies',()=>{
 assert.deepEqual(compare(cases.costly).map(r=>r.total),[3.1,2.5,3,3]);
 assert.deepEqual(compare(cases.separate).map(r=>r.eligible),[true,true,false,false]);
});
