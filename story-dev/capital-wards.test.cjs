'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {world,completeFirstOath}=require('./second-sim.cjs');
function install(c){
 const before=c.MAPS.map(m=>m.storyId);
 c.LeafRoads.installCities();c.LeafRoads.installCities();
 assert.equal(c.MAPS.length,before.length+6);
 assert.deepEqual(c.MAPS.slice(0,before.length).map(m=>m.storyId),before);
 for(const [id,n] of Object.entries(c.Story.ids))if(c.MAPS[n]?.cityDistrict)assert.equal(c.MAPS[n].storyId,id);
}
for(const [job,key] of Object.entries({mage:'stillwater',archer:'pinewatch',fighter:'emberstep'})){
 test(job+' enters either district from the square without changing the first mission or spring',async()=>{
  const c=world(job,{installCities:false}),{p,LeafRoads:r,LeafJobChapters:j,MAPS}=c;
  install(c);await completeFirstOath(c);assert.equal(p.job,job);
  const gate=id=>r.gates().find(d=>MAPS[d.to].storyId===id);
  const walk=id=>{
   const d=gate(id);assert(d,id);p.x=d.x;p.y=574;assert(r.portal());
   assert.equal(MAPS[p.map].storyId,id);assert.equal(p.x,d.arrival);
  };
  walk(key);
  const center=c.Story.ids[key],first=j.active().current().id;
  const main=MAPS[center],hall=key+'_hall',market=key+'_market';
  assert.equal(main.spring.id,'spring_'+key);
  const road=r.gates().filter(d=>MAPS[d.to]?.journey?.i===1);
  assert.equal(road.length,1);assert(gate('landing_'+job));
  p.x=330;assert(!r.atSmith());
  for(const id of [market,hall,key,hall,market,key]){
   walk(id);
   const m=MAPS[p.map];assert.equal(r.home(),center);
   assert.equal(j.active().current().id,first);
   assert.equal(m.music,main.music);
   assert.equal(m.journey.job,job);
   assert.equal(r.gates().length,m===main?4:2);
   if(m!==main){
    assert.equal(r.routeGate(MAPS[road[0].to]).to,center);
    assert.equal(r.routeGate(main).to,center);
    assert(!r.gates().some(d=>MAPS[d.to]?.journey?.hunt));
    assert.equal(r.info(m).npcs.length,m.npcs.length);
    for(const npc of m.npcs)assert(r.gates().every(d=>Math.abs(npc.x-d.x)>224));
    p.story.place=id;p.map=center;r.restore();assert.equal(MAPS[p.map].storyId,id);
    if(id===market){
     assert.deepEqual(Array.from(m.shops,s=>s.kind),['smith','weapon','armor','general']);
     assert.equal(m.shops.filter(s=>s.generalStore).length,1);
     assert.equal(new Set(m.shops.map(s=>s.npc.npcName)).size,4);
     assert(m.shops.every((s,i)=>s.scene===id&&s.npc.x===s.x&&s.npc.y===574&&(!i||s.x-m.shops[i-1].x>400)));
    }
   }
  }
  walk(MAPS[road[0].to].storyId);
  for(const id of [market,hall]){
   const gate=r.routeGate(MAPS[c.Story.ids[id]]);
   assert.equal(gate.to,center);
   assert.equal(gate.x,MAPS[p.map].width-150);
  }
  walk(key);
  assert.equal(j.active().current().id,first);
 });
}
test('the Caldeon route and later chapters keep their original districts',()=>{
 const c=world('warrior',{installCities:false});install(c);
 assert.equal(c.MAPS.filter(m=>m.cityDistrict).length,9);
 assert(!c.MAPS.some(m=>(m.journey?.job==='warrior'||m.journey?.part>0)&&m.cityDistrict));
});
