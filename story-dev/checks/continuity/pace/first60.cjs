'use strict';
// Reprice only the first 60 kills, where we have a live sample. Extrapolating
// level 10 weapons to all later zones would magnify an early movement bias.
const assert=require('node:assert/strict');
const {samples}=require('../fieldwork-3349b0c3/first-fields.json');
const {prev}=require('./inputs.json');
const estimates=process.argv[2]?JSON.parse(require('node:fs').readFileSync(process.argv[2],'utf8')):require('./towns-dusk.json');
const r=v=>+v.toFixed(2);
const result=estimates.map(({job,variants})=>{
 const {history,init,errors}=samples[job],last=history.at(-1);
 assert.deepEqual(errors,[]);assert.equal(last.block,false);
 assert.equal(init.rank,1);assert(!init.gear.armor);
 assert(last.wall>=150&&last.wall<152&&last.xp>0&&last.kills>0);
 assert.equal(last.kills,Object.values(last.targets).reduce((a,b)=>a+b,0));
 const kpm=last.kills*60/last.wall,old=60/prev.earlyKpm[job],recent=60/kpm,delta=recent-old;
 const routes=variants.map(({route,controls})=>{
  const original=controls.find(x=>x.sample==='initial').total;
  return {route,original,adjusted:original.map(minutes=>r(minutes+delta))};
 });
 return {job,firstField:init.name,killsPerMinute:r(kpm),xpPerMinute:r(last.xp*60/last.wall),
  previousFirst60:r(old),sampledFirst60:r(recent),delta:r(delta),routes};
});
assert.equal(result.length,4);
console.log(JSON.stringify(result,null,2));
