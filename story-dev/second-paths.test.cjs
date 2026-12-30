'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const {world,flush,completeFirstOath}=require('./second-sim.cjs');
for(const job of ['warrior','mage','archer','fighter'])test(job+' route from the dock or commander to Lv30 promotion',async()=>{
 const c=world(job),{p,LeafRoads:r,LeafJobChapters:j}=c;
 if(!p.job){await completeFirstOath(c);assert.equal(p.job,job);assert(!j.speak())}
 const travel=to=>{
  const door=r.gates().find(d=>c.MAPS[d.to].storyId===to);assert(door,'missing link to '+to);
  p.x=door.x;assert(r.portal());assert.equal(c.MAPS[p.map].storyId,to);
 };
 for(const key of j.paths[job]){
  travel(key);
  const api=j.active(),qs=api.plan().rows;
  assert.equal(api.key,key);assert.equal(qs.length,13);
  assert.equal(qs.filter(q=>q.kind==='kill'&&q.total>1).length,4);
  for(const [i,q] of qs.entries()){
   assert.equal(api.current().id,q.id);
   if(!i)p.level=q.level;
   if(q.map!==c.MAPS[p.map].storyId)travel(q.map);
   p.x=c.MAPS[p.map].width/2;
   p.story.place=q.map;
   r.restore();assert.equal(c.MAPS[p.map].storyId,q.map);
   assert(!j.promotionReady());
   if(q.kind==='inspect'){
    for(let n=1;n<=q.total;n++){
     const e={kind:'inspect',key:q.target+'_'+n};
     assert.equal(api.record(1,q.id,e),false);
     assert(api.record(0,q.id,e));assert(!api.record(0,q.id,e));
    }
   }
   if(q.kind==='kill'){
    for(let n=0;n<q.total;n++){
     r.tick(5);
     const m=c.mobs.find(m=>m.alive);assert(m,'no monsters for '+q.id);
     m.alive=false;m.death=0;r.killed(m);r.killed(m);
     assert.equal(j.tally(key),n+1);
    }
   }
   assert(r.ready(),q.id);assert(r.talk());assert(!j.conclude());await flush();
   assert.equal(j.log().find(a=>a.id===q.id).claimed,true);
   p.story=JSON.parse(JSON.stringify(p.story));
  }
  assert(api.completed());
 }
 assert.equal(j.active().current().promotion,true);assert.equal(j.promotionReady(),false);
 p.level=30;assert(j.promotionReady());assert(r.talk());await flush();assert.equal(c.menuOpen,'secondJob');
 const history=()=>j.log().filter(q=>q.type==='main'&&q.claimed).map(q=>[q.id,q.status,q.objectives[0].count]);
 const before=history();assert.equal(before.length,j.paths[job].length*13);
 p.secondJob='selected';assert(!j.promotionReady());assert(!j.active());assert(r.gates().length>=2);
 assert.deepEqual(history(),before);
 p.story=JSON.parse(JSON.stringify(p.story));assert.deepEqual(history(),before);
});
test('an interrupted field contract cannot settle into another slot',async()=>{
 const c=world('mage'),j=c.LeafJobChapters;
 assert(j.speak());c.activeCharacterSlot=1;await flush();assert.equal(c.p.job,null);
 c.activeCharacterSlot=0;assert.equal(c.LeafFirstOath.plan().stage,0);
 await completeFirstOath(c);
 c.p.x=126;assert(c.LeafRoads.portal());c.p.x=1440;assert(c.LeafRoads.talk());
 c.activeCharacterSlot=1;await flush();assert.equal(c.xp,0);
 assert.equal(j.active().current().map,'stillwater');
});
for(const [job,second,id] of [
 ['warrior','darkKnight','abyssJudgment'],['mage','druid','druidWorldTree'],
 ['archer','heavyArcher','siegeMarch'],['archer','shadowArcher','shadowLegion']
])test(second+' learns its level 50 skill only on return to the mentor',async()=>{
 const c=world(job),j=c.LeafJobChapters,p=c.p,shortcuts=[];
 c.learnedQuickSkill=key=>shortcuts.push(key);
 for(const chapter of [3,4,5])for(const stage of [0,1]){
  const key='finale_'+chapter+'_'+stage;
  c.Story.ids[key]=c.MAPS.push({storyId:key,finale:{chapter,stage}})-1;
 }
 Object.assign(p,{job,secondJob:second,level:49,x:1190,map:c.Story.ids.finale_4_0,jobSkills:{}});
 const row=()=>j.log().find(q=>q.id==='mastery:'+id);
 assert(!j.speak());assert(!row());p.level=50;
 assert.equal(row().status,'available');
 assert(j.speak());await flush();assert.equal(row().status,'active');
 const dead=()=>({alive:false,paid:true,finale:true});
 p.map=c.Story.ids.finale_3_1;
 c.mobs=[dead()];assert(!j.masteryKill(c.mobs[0]));
 p.map=c.Story.ids.finale_4_1;
 for(let i=0;i<20;i++){
  c.mobs=[dead()];assert(j.masteryKill(c.mobs[0]));assert(!j.masteryKill(c.mobs[0]));
  p.story=JSON.parse(JSON.stringify(p.story));
 }
 assert.equal(row().status,'ready');assert.equal(shortcuts.length,0);
 p.map=c.Story.ids.finale_5_0;assert(j.speak());await flush();
 assert.equal(row().status,'completed');assert.equal(p.jobSkills[id],1);
 assert.deepEqual(shortcuts,[id]);assert(!j.speak());
});
