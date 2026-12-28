'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {setup}=require('./harvest-maps.test.cjs');
test('the actual gate opens after Caldeon orders, without a retired Leon handoff',()=>{
 const c=setup(),p=c.p,w=p.story.journal.windhaven,h=c.LeafHarvest;
 p.level=30;w.patrol.stage=8;assert(!h.unlocked());assert(!c.LeafJobChapters.active());
 w.patrol.stage=9;assert(h.unlocked()&&h.connected());
 p.job='mage';assert(!h.unlocked());assert(!c.LeafAshgate.current());
 p.job='warrior';assert(!c.LeafJobChapters.active());
 p.story.journal.harvest={i:22,paid:[]};assert.equal(c.LeafJobChapters.active().key,'dawnwall');
});
for(const dir of [1,-1])test('the gate uses one linear road with four mandatory hunts · '+dir,()=>{
 const c=setup(),h=c.LeafHarvest,r=c.LeafRoads;
 const route=Array.from(c.LeafHarvestMaps.route);
 const visits=h.debugStages().filter(a=>a.i>=24&&a.i<=27);
 assert.deepEqual(Array.from(visits,t=>t.field),['ag_road','ag_roost','ag_wall','ag_kennel']);
 const trail=route.slice(route.indexOf('ashgate'));if(dir<0)trail.reverse();
 for(let i=1;i<trail.length;i++){
  c.go(trail[i-1]);const d=r.gates().find(d=>c.MAPS[d.to].storyId===trail[i]);
  assert(d,trail[i]);assert.equal(d.dir,-dir);
  const m=c.MAPS[d.to];if(m.journey.hunt)assert.equal(new Set(m.journey.hunt.slots.map(s=>s.monsterId)).size,1);
 }
 assert.equal(c.MAPS[c.Story.ids.ag_keep].min,25);
});
