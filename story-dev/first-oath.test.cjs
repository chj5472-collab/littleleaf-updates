'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {world,flush}=require('./second-sim.cjs');
function inspect(c){
 const {LeafFirstOath:o,LeafRoads:r,LeafJobChapters:j,p}=c;
 const place=id=>c.Story.ids[id];
 function cross(map){
  const door=r.gates().find(d=>c.MAPS[d.to].storyId===map);assert(door,map);
  p.x=door.x;assert(r.portal());assert.equal(p.map,place(map));
 }
 return {p,o,j,r,cross,place};
}
for(const [job,town] of [['mage','stillwater'],['archer','pinewatch'],['fighter','emberstep']]){
 test(job+' may visit the hall or market early without bypassing the oath',async()=>{
  const c=world(job),{p,o,j,r,cross}=inspect(c);
  assert(!o.owns('landing_'+job));assert(o.owns(town));assert(!o.owns(town+'2'));
  assert(!o.owns(job==='mage'?'pinewatch':'stillwater'));
  const hall=town+'_hall',market=town+'_market',dock='landing_'+job;
  for(const id of [town,market,hall]){
   cross(id);assert(!p.job);assert.equal(o.plan().stage,0);
   assert.equal(c.MAPS[r.routeGate(c.MAPS[c.Story.ids[dock]]).to].storyId,id===town?dock:town);
  }
  p.x=535;j.speak();await flush();assert.equal(o.plan().stage,0);
  cross(town);cross(dock);
  p.x=350;c.StoryEvents.play=async()=>'skip';assert(j.speak());await flush();
  assert.equal(o.plan().stage,1);assert(!p.job);assert(!j.active().current());
  cross(town);p.x=1440;assert(j.speak());await flush();
  cross(hall);p.x=535;assert(j.speak());await flush();
  assert.equal(o.plan().stage,3);assert(!p.job);
  p.x=1580;assert(!j.speak());assert.equal(o.plan().stage,3);
  p.x=535;assert(j.speak());await flush();assert.equal(o.plan().stage,3);
  p.x=935;p.y-=30;assert(!j.speak());assert.equal(o.plan().stage,3);
  assert.equal(c.xp,0);
 });
 test(job+' cannot promote after a cancelled dialogue or a swapped character',async()=>{
  const c=world(job),{p,o,j,cross}=inspect(c);
  cross(town);cross(town+'_hall');p.x=535;
  const book=p.story.journal;
  book.firstOath={job,stage:6};
  p.x=1640;const scene=o.bounds(640,574);
  assert(scene.right>=640&&scene.left<640);
  p.x=535;assert.equal(o.bounds(640,574),undefined);
  let awards=0;const set=c.setFirstJob;c.setFirstJob=id=>{awards++;set(id)};
  for(const end of ['cancel','interrupt','slot','stage','journal','dead']){
   book.firstOath={job,stage:6};c.StoryEvents.play=async()=>['cancel','interrupt'].includes(end)?end:'complete';
   assert(j.speak());assert(!j.speak());
   if(end==='slot')c.activeCharacterSlot=2;
   if(end==='stage')book.firstOath={job,stage:4};
   if(end==='journal')p.story.journal={...book};
   if(end==='dead')p.hp=0;
   await flush();assert.equal(awards,0);assert(!p.job);
   p.story.journal=book;p.hp=110;c.activeCharacterSlot=0;
  }
  book.firstOath={job,stage:6};
  c.StoryEvents.play=async()=>'complete';assert(j.speak());await flush();
  assert.equal(awards,1);assert.equal(p.job,job);assert(!o.plan());
  assert.equal(j.active().current().id,'vow:'+town+':0');
  assert.equal(book.firstOath.stage,7);assert.equal(c.xp,0);
  j.speak();await flush();assert.equal(awards,1);
 });
}
test('invalid or foreign progress cannot leak into a different route or award a job',()=>{
 const {p,o}=inspect(world('mage'));
 for(const v of [{job:'archer',stage:6},{job:'mage',stage:7},{job:'mage',stage:2.5},{job:'mage',stage:-1},{}]){
  p.story.journal.firstOath=v;assert.equal(o.plan().stage,0);
 }
 p.level=9;assert(!o.plan());assert(!o.owns('stillwater'));
 p.level=10;p.story.journal.windhaven.arrivedJob='warrior';assert(!o.plan());assert(!o.owns('stillwater'));
});

// A real voyage spends the ticket before the crossing. Restoring those
// receipts must not mint a ticket, advance the oath or assign a class.
function arrival(job){
 const fs=require('node:fs'),vm=require('node:vm'),c=world(job),{p,Story,MAPS}=c;
 for(const file of ['events/windhaven-quests','events/chapter','maps/harbor'])
  vm.runInContext(fs.readFileSync(__dirname+'/dist/'+file+'.js','utf8'),c,{filename:file});
 const port=vm.runInContext('LeafHarbor',c),rows=c.LeafWindhaven.list();
 const dock=Story.ids['landing_'+job];
 MAPS[dock].harborFloor=()=>574;
 for(const storyId of ['leafHarbor','windhaven'])Story.ids[storyId]=MAPS.push({storyId})-1;
 Object.assign(p.story,{id:'patrol',status:'done',count:30});
 Object.assign(p.story.journal.windhaven,{version:1,route:1,pace:2,index:rows.length,
  history:rows.map(r=>r.id),items:{}});
 const reload=()=>{
  p.story=JSON.parse(JSON.stringify(p.story));c.LeafChapter.restore();
  c.LeafRoads.restore();p.map=Story.ids[p.story.place];return p.story.journal.windhaven;
 };
 return {...inspect(c),c,port,reload,dock};
}
for(const job of ['mage','archer','fighter']){
 test(job+' first dock snapshot is usable, including an older save without the arrival stamp',async()=>{
  const {c,p,j,r,o,port,place,dock,reload}=arrival(job);
  const w=p.story.journal.windhaven;
  p.map=place('leafHarbor');p.story.place='leafHarbor';delete w.arrivedJob;
  const travel=c.loadMap;
  c.loadMap=()=>{};assert.equal(port.land(job),false);assert(!Object.hasOwn(w,'arrivedJob'));
  let saved;
  c.loadMap=i=>{travel(i);saved=JSON.stringify(p.story)};
  assert(port.land(job));p.story=JSON.parse(saved);
  assert.equal(p.story.journal.windhaven.arrivedJob,job);
  assert.equal(p.story.place,'landing_'+job);
  delete p.story.journal.windhaven.arrivedJob;
  assert.equal(reload().arrivedJob,job);assert.equal(p.map,dock);
  assert.equal(o.plan().stage,0);assert.equal(r.gates().length,1);
  p.x=350;assert(j.speak());await flush();
  assert.equal(o.plan().stage,1);assert(!p.job);assert.equal(c.xp,0);
 });
 test(job+' partial return voyage keeps the unfinished oath and reboards without another ticket',()=>{
  const {p,o,port,place,dock,reload,c}=arrival(job);
  p.map=place('windhaven');p.story.place='windhaven';
  p.story.journal.firstOath={job,stage:4};
  const w=p.story.journal.windhaven;
  delete w.destinationJob;delete w.passageJob;delete w.farewellJob;
  reload();const restored=reload();
  for(const k of ['destinationJob','passageJob','farewellJob','arrivedJob'])assert.equal(restored[k],job);
  p.map=place('leafHarbor');p.story.place='leafHarbor';
  assert.equal(port.focus()[0],445);assert(port.land(job));assert.equal(p.map,dock);
  assert.equal(o.plan().stage,4);assert(!p.job);assert.equal(c.xp,0);assert(!restored.items['pass_'+job]);
 });
}
test('unconfirmed, replay and conflicting crossing records cannot establish a new route',()=>{
 for(const vary of [
  (p,w)=>{p.story.place='leafHarbor'},(p,w)=>{delete w.farewellJob},(p,w)=>{delete w.passageJob},
  (p,w)=>{w.passageJob='fighter'},(p,w)=>{w.debugReplay=true},(p,w)=>{p.level=9},
  (p,w)=>{w.items.pass_mage=1},p=>{p.story.journal.firstOath={job:'archer',stage:6}},
  p=>{p.secondJob='druid'}
 ]){
  const {p,reload}=arrival('mage'),w=p.story.journal.windhaven;
  delete w.arrivedJob;vary(p,w);
  assert.equal(reload().arrivedJob,undefined,String(vary));assert(!p.job);
 }
 const {p,reload}=arrival('mage'),w=p.story.journal.windhaven;
 delete w.passageJob;w.arrivedJob='archer';
 assert.equal(reload().passageJob,undefined);
});

for(const job of ['mage','archer','fighter'])test(job+' keeps the oath in Q on a mainland detour',()=>{
 const {c,p,o,port,place,reload,cross}=arrival(job);
 const fs=require('node:fs'),vm=require('node:vm');
 for(const file of ['consumables','quest-log'])vm.runInContext(fs.readFileSync(__dirname+'/dist/events/'+file+'.js','utf8'),c);
 Object.assign(c.Story,{current:()=>null,stages:[]});
 Object.assign(c.Windhaven,{npc:()=>null,indexOf:key=>place(key)??0});
 Object.assign(c.LeafSprings,{dry:()=>false,land:()=>false});
 const town=c.LeafJobChapters.paths[job][0],id='oath:'+job;
 cross(town);cross(town+'_hall');
 Object.assign(p.story.journal,{firstOath:{job,stage:4},pins:[],muted:[],entries:{}});
 p.story.consumables={version:1,counts:{return_windhaven:1},visited:{windhaven:true},until:{}};
 function row(){
  const view=c.LeafQuestLog.snapshot(),q=view.quests.find(v=>v.id===id);
  assert(view.split&&view.tracked.includes(id));assert.equal(q.status,'active');
  assert.equal(q.objectives[0].count,4);return q;
 }
 const previous=row().objectives[0].label;
 assert(c.LeafConsumables.use('return_windhaven',0).ok);reload();
 assert.equal(p.map,place('windhaven'));assert(!o.plan());
 assert.equal(row().map,place('leafHarbor'));assert.match(row().objectives[0].label,/항구/);
 c.loadMap(place('leafHarbor'));assert(!o.plan());assert.match(row().objectives[0].label,/미라/);
 assert(port.land(job));assert.equal(o.plan().stage,4);
 assert.equal(row().objectives[0].label,previous);assert(!p.job);
 assert(!p.story.journal.windhaven.items['pass_'+job]);
});

for(const job of ['mage','archer','fighter'])test(job+' 첫 전직 저장 실패와 광장행 포탈',async()=>{
 const c=world(job),{p,r,j,cross}=inspect(c),town=j.paths[job][0];
 cross(town);cross(town+'_hall');p.x=535;
 const b=p.story.journal;b.firstOath={job,stage:6};b.firstSkillVersion=1;
 p.equipment={weapon:'knife'};p.gear={equipped:{hat:'h'},firstEquipped:{gloves:'g'}};
 const raw=JSON.stringify(p),gear=p.gear;
 let note,art=0,slot;
 c.msg=x=>note=x;c.prepareChangedPlayerArt=()=>art++;
 c.setFirstJob=id=>{p.job=id;p.secondJob=null;p.jobSkills={};p.equipment={};b.firstSkillVersion=2};
 c.maxHP=()=>{p.gear.firstEquipped.hat=p.gear.equipped.hat;p.gear.equipped.hat=null;return 204};
 for(const save of [()=>false,()=>{throw Error('quota')},()=>undefined]){
  c.save=save;assert(j.speak());await flush();assert.match(note,/저장/);
  assert.equal(JSON.stringify(p),raw);assert.equal(p.gear,gear);assert.equal(art,0);
 }
 c.save=()=>{slot=JSON.stringify(p);return true};assert(j.speak());await flush();
 assert.equal(slot,JSON.stringify(p));assert.equal(art,1);assert.equal(p.job,job);assert.equal(b.firstOath.stage,7);
 for(const id of [town+'_hall',town+'_market']){
  if(id.endsWith('_market'))cross(id);
  p.x=535;assert.equal(r.guidance()[0],'left');assert.equal(r.guidance()[2],150);
  if(id.endsWith('_market')){
   const room=c.MAPS[p.map],merchant={};room.shops=[merchant];c.Story.shopAt=()=>merchant;
   assert.equal(r.guidance().length,0);c.Story.shopAt=()=>null;
  }else{
   c.LeafCityDrills={active:()=>true};assert.equal(r.guidance().length,0);delete c.LeafCityDrills;
  }
  p.x=150;p.y=540;assert.notEqual(r.guidance()[0],'dropThrough');assert(!r.portal());
  p.y=574;assert.equal(r.guidance()[0],'dropThrough');cross(town);assert.equal(j.active().current().id,'vow:'+town+':0');
 }
});
