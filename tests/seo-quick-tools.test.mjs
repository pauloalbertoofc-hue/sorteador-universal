import test from 'node:test';
import assert from 'node:assert/strict';
import {drawNumbers,drawTeams,randomBelow} from '../public/seo-quick-tools.mjs';
test('unique draws exhaust interval without duplicates',()=>{
 for(let i=0;i<30;i++)assert.deepEqual(drawNumbers(-10,10,21,false).sort((a,b)=>a-b),Array.from({length:21},(_,j)=>j-10));
});
test('repeat mode supports singleton interval',()=>assert.deepEqual(drawNumbers(7,7,100,true),Array(100).fill(7)));
test('large interval does not require materializing all numbers',()=>{
 const values=drawNumbers(0,4294967295,1000,false);
 assert.equal(new Set(values).size,1000);
 assert.ok(values.every(n=>Number.isInteger(n)&&n>=0&&n<=4294967295));
});
test('invalid numeric requests rejected',()=>{
 for(const args of [[5,1,1,false],[1,2,3,false],[1,2,0,true],[1,2,1001,true],[1.5,3,1,false]])assert.throws(()=>drawNumbers(...args));
 assert.throws(()=>randomBelow(0));
});
test('teams preserve every participant and balance sizes',()=>{
 const names=Array.from({length:23},(_,i)=>'Person '+i);
 const teams=drawTeams(names,5);
 assert.deepEqual(teams.map(t=>t.length).sort(),[4,4,5,5,5]);
 assert.deepEqual(teams.flat().sort(),[...names].sort());
});
test('invalid team counts rejected',()=>{
 for(const count of [0,3,1.5])assert.throws(()=>drawTeams(['A','B'],count));
});
