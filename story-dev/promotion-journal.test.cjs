'use strict';
// Final road reports, the live journal and the portal hint must agree on where to go next.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const {world,flush,nativeXP}=require('./second-sim.cjs');
const routes={mage:'vowelspring',archer:'nightpine',fighter:'openhand',warrior:'dawnwall'};
const caldeon=['side:rowen-lunch','side:tomas-letters','side:rose-barley'];
function setup(job){
 const c=world(job),j=c.p.story.journal,route=c.LeafJobChapters.paths[job],key=routes[job];
 Object.assign(c.p,{job,level:29,hp:150,x:1440,y:574,coins:100});
 Object.assign(j,{entries:{},pins:[],muted:[],pilgrimage:{}});
 for(const town of route)j.pilgrimage[town]={step:town===key?12:13,count:0,seen:[]};
 // Install the destination IDs even in non-warrior saves. Missing map data
 // would mask leaked commissions in the public journal.
 for(const storyId of ['caldeonCity','eastCaravan','dewbrookMeadow','barleyFields','cloverMeadow','dandelionWay'])
  c.Story.ids[storyId]=c.MAPS.push({storyId,name:storyId})-1;
 Object.assign(c.Story,{current:()=>null,stages:[]});
 c.LeafChapter={log:()=>[],on:()=>false};
 vm.runInContext(fs.readFileSync(__dirname+'/dist/events/quest-log.js','utf8'),c,{filename:'quest-log.js'});
 c.loadMap(c.Story.ids[key]);
 return c;
}
const log=c=>c.LeafQuestLog.snapshot();
function next(c,key,goal,kind){
 const view=log(c),active=view.quests.filter(q=>q.type==='main'&&q.status!=='completed');
 assert.equal(active.length,1);
 const row=active[0];
 assert.equal(row.id,'vow:'+key);
 assert(view.tracked.includes(row.id));
 assert.equal(row.targetRegionId,goal);assert.equal(row.map,c.Story.ids[goal]);
 assert.equal(row.objectives[0].kind,kind);assert.equal(row.reward,null);
 return row;
}
function follow(c,dest){
 const r=c.LeafRoads,d=r.gates().at(-1),hint=r.guidance();
 assert.equal(c.MAPS[d.to].storyId,dest,'highlighted portal');
 assert.equal(hint[2],d.x,'arrow and portal agree');
 c.p.x=d.x;assert(r.portal());assert.equal(c.p.map,c.Story.ids[dest]);
}
for(const [job,key] of Object.entries(routes)){
 test(job+' · final report, fifth hunting ground, then mentor at 30 without reopening the map',async()=>{
  const c=setup(job),{p,LeafRoads:r,LeafJobChapters:j}=c;
  nativeXP(c);
  const report=Math.round(c.xpToNextLevel(29)*.2);
  p.xp=c.xpToNextLevel(29)-report-1;
  assert.equal(j.active().current().id,'vow:'+key+':12');
  assert(r.talk());await flush();
  assert.equal(p.story.journal.pilgrimage[key].step,13);
  assert.equal(p.level,29);assert.equal(p.xp,c.xpToNextLevel(29)-1);
  assert.equal(j.promotionReady(),false);
  const hunt=key+'_5',level=next(c,key,hunt,'level').objectives[0];
  assert.equal(level.count,29);assert.equal(level.total,30);
  for(let i=1;i<=5;i++)follow(c,key+'_'+i);
  assert(c.MAPS[p.map].journey.hunt);
  assert.notEqual(r.guidance()?.[0],'talk');
  r.tick(.25);
  const mob=c.mobs.find(m=>m.alive&&m.road&&!m.roadBoss);
  assert(mob,'the highlighted training field must keep spawning enemies');
  mob.alive=false;mob.hp=0;mob.death=0;r.killed(mob);
  assert(mob.paid);assert.equal(p.level,30);assert.equal(p.map,c.Story.ids[hunt]);
  const teacher=next(c,key,key,'talk');
  assert.equal(teacher.npc,j.teachers[job]);assert.equal(j.promotionReady(),false);
  for(let i=4;i>=0;i--)follow(c,i?key+'_'+i:key);
  p.x=c.MAPS[p.map].width/2;
  assert.equal(r.guidance()[0],'talk');assert(j.promotionReady());
  assert(r.miniMarkers().some(m=>m.kind==='questNpc'&&m.name===teacher.npc&&m.x===p.x));
  const before=p.xp;
  assert(r.talk());await flush();
  assert.equal(c.menuOpen,'secondJob');assert.equal(p.xp,before);
  assert.equal(p.story.journal.pilgrimage[key].step,13);
 });
 test(job+' · Caldeon offers follow access and preserve old active and paid entries',()=>{
  const c=setup(job),{p}=c,j=p.story.journal;
  const errands=()=>Array.from(log(c).quests).filter(q=>caldeon.includes(q.id));
  const offers=()=>errands().filter(q=>q.status==='available').map(q=>q.id).sort();
  if(job==='warrior'){
   p.level=12;assert.equal(errands().length,0);
   p.level=13;assert.deepEqual(offers(),[...caldeon].sort());
  }else{
   assert.equal(errands().length,0);
   assert(!log(c).quests.some(q=>q.id==='side:milly-bracelet'));
   j.windhaven.cityIntro=true;assert.deepEqual(offers(),[...caldeon].sort());
   delete j.windhaven.cityIntro;
  }
  j.entries[caldeon[0]]={counts:[2],mask:0};
  j.entries[caldeon[1]]={counts:[0],receipt:{xp:100,coins:50}};
  j.pins=[caldeon[0],caldeon[1]];
  p.story=JSON.parse(JSON.stringify(p.story));
  const before=JSON.stringify(p.story.journal),all=errands(),view=log(c);
  const taken=all.find(q=>q.id===caldeon[0]),paid=all.find(q=>q.id===caldeon[1]);
  assert.equal(taken.status,'active');assert.equal(taken.objectives[0].count,2);
  assert.equal(taken.targetRegionId,'dewbrookMeadow');assert(view.tracked.includes(taken.id));
  assert.equal(paid.status,'completed');assert(paid.claimed);assert(view.completedIds.includes(paid.id));
  assert(!view.tracked.includes(paid.id));assert.equal(paid.objectives[0].count,5);
  assert.deepEqual(offers(),job==='warrior'?[caldeon[2]]:[]);
  assert.equal(JSON.stringify(p.story.journal),before);assert.equal(c.xp,0);assert.equal(p.coins,100);
 });
}
