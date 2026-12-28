'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {world}=require('./second-sim.cjs');
test('Each route names its field enemies, physical clues and unique findings',()=>{
 const c=world('mage'),findings=new Set();
 for(const key of Object.values(c.LeafJobChapters.paths).flat()){
  const plan=c['Leaf'+key[0].toUpperCase()+key.slice(1)]?.plan?.()||Object.values(c).find(v=>v?.key===key&&v.plan).plan();
  const list=plan.rows;
  assert.equal(list.length,13);
  for(const q of list){
   if(q.kind==='kill'&&q.total>1){
    const map=c.MAPS.find(m=>m.storyId===q.map);
    for(const s of map.journey.hunt.slots)assert(q.label.includes(plan.enemies[s.monsterId]));
   }
   if(q.kind==='inspect')assert.equal(new Set(q.sites).size,q.total);
   if(q.kind!=='talk'){assert(q.line&&q.line.length>=8);assert(!findings.has(q.line),q.line);findings.add(q.line)}
  }
 }
 assert.equal(findings.size,143);
});
