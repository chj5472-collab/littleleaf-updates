'use strict';
// Stonewind is a retired warrior route. EastRoad is now the actual Lv10–15 story.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {setup}=require('./harvest-maps.test.cjs'),{nativeXP}=require('./second-sim.cjs');
function academy(){
 const c=setup();c.Story.here=()=>false;c.Story.scatter=()=>{};c.StoryLedger={eastRoadGear:()=>[]};
 c.Story.ids.caldeonAcademy=c.MAPS.push({storyId:'caldeonAcademy',name:'기사단 훈련소',width:2020})-1;
 for(const f of ['events/windhaven-quests','events/chapter','maps/ascent-hunt'])vm.runInContext(fs.readFileSync(__dirname+'/dist/'+f+'.js','utf8'),c);
 nativeXP(c);c.p.level=10;c.p.story.chapter=1;
 Object.assign(c.p.story.journal.windhaven,{patrol:{stage:0,count:0,paid:{}},index:c.LeafChapter.total,route:1,rabbitKills:{clover:15,fluff:15}});
 c.go('caldeonAcademy');
 const hunt=vm.runInContext('AscentHunt',c);
 function strike(id){
  if(c.MAPS[c.p.map].storyId!==id)c.go(id);
  const site=hunt.slots(c.MAPS[c.p.map])[0],mob=hunt.create(site);
  c.mobs=[mob];mob.alive=false;mob.hp=0;hunt.defeat(mob);
  assert(mob.paid);const before=c.p.xp;hunt.defeat(mob);assert.equal(c.p.xp,before);
 }
 return {c,p:c.p,h:c.LeafChapter,strike};
}
test('neither a high level nor a retired mine receipt skips the academy or Ashgate',()=>{
 const {c,p,h}=academy();p.level=30;p.story.stonewind={index:26};
 assert(!c.LeafStonewind.canEnter());assert(!c.LeafJobChapters.active());assert(!c.LeafHarvest.unlocked());
 const q=h.patrol();c.go('cloverMeadow');h.finishPatrol(q);assert.equal(h.patrol().stage,0);
 p.job='mage';assert.equal(h.patrol(),null);
});
for(const delay of [false,true])test('academy reports 60/60 and 50/55/60, level gates, fixed XP, no unpaid replay · late '+delay,t=>{
 const {c,p,h,strike}=academy(),w=()=>p.story.journal.windhaven;
 function report(){
  c.go('caldeonAcademy');const q=h.patrol(),before=p.xp,need=c.xpToNextLevel(p.level);
  h.finishPatrol(q);h.finishPatrol(q);assert.equal(p.xp,(before+(q.xp||0))%need);
  assert.notEqual(h.patrol()?.stage===q.stage&&h.patrol()?.training15===q.training15,true);
 }
 let extra=0;
 function train(level,map){
  while(p.level<level){strike(map);assert(++extra<750)}
 }
 report();
 for(const [stage,n,level] of [[1,60,11],[2,60,12],[5,50,13],[6,55,14],[7,60,14]]){
  const q=h.patrol();assert.equal(q.stage,stage);
  for(let i=1;i<=n;i++){
   strike(q.field);assert.equal(h.patrol().count,i);assert.equal(h.patrol().ready,i===n);
   if(i===23)p.story=JSON.parse(JSON.stringify(p.story));
  }
  if(delay&&stage===5)train(14,q.field);
  assert.equal(h.patrol().xp,Math.round(c.xpToNextLevel(level)*.2));
  assert.equal(w().patrol.stage,stage);report();
  if(stage===2){
   assert.equal(h.patrol().stage,3);assert(!h.patrol().ready);
   h.finishPatrol(h.patrol());assert.equal(h.patrol().stage,3);
   train(13,q.field);report();
  }
 }
 if(h.patrol().training15){
  assert(p.level<15);train(15,'barleyFields');report();
 }
 assert.equal(h.patrol().stage,8);
 c.go('boriyeoul');h.arrive();assert(c.LeafHarvest.unlocked());assert.equal(w().patrol.stage,9);
 assert.deepEqual(w().rabbitKills,{clover:15,fluff:15});assert.equal(p.level,15);
 t.diagnostic('academy story 285 kills, free hunts '+extra);
});
test('a stale, living, cross-map or duplicate monster cannot advance either rabbit order',()=>{
 const {c,h}=academy();h.finishPatrol(h.patrol());const q=h.patrol();
 const mob={paid:true,alive:false,monsterId:q.monster};c.mobs=[mob];
 const pay=()=>h.record('kill',q.monster,{mob});
 assert(!pay());c.go(q.field);assert(!pay());c.mobs=[mob];mob.alive=true;assert(!pay());
 mob.alive=false;assert(pay());assert(!pay());assert.equal(h.patrol().count,1);
});
