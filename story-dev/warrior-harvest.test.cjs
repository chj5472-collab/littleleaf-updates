'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const flush=()=>new Promise(resolve=>setImmediate(resolve));
function setup(){
 const c={started:true,menuOpen:false,activeCharacterSlot:0,GROUND:574,WORLD:2320,MAPS:[],Story:{ids:{},paused:false},
  Windhaven:{data:{springs:{}}},mobs:[],Image:class{},W:1280,cam:0,save(){},hud(){},msg(){},spawn:(x,y)=>({alive:true,x,y}),
  p:{job:'warrior',level:15,hp:100,x:2000,y:574,story:{journal:{windhaven:{arrivedJob:'warrior',palaceStep:17,patrol:{stage:9}}}}},
  StoryDialogue:{active:()=>false},StoryEvents:{active:()=>false,play:async steps=>{
   for(const step of steps){
    if(step.type==='actor')step.update(1);
    if(step.type==='dialogue')for(const line of step.lines)assert(['neutral','happy','serious','angry'].includes(line.expression));
   }
   c.scenes.push(steps);return c.result||'complete';
  }},scenes:[],xpToNextLevel:l=>l*100,gainXP:x=>c.awards.push(x),awards:[],performance};
 c.window=c;vm.createContext(c);
 const load=f=>vm.runInContext(fs.readFileSync(__dirname+'/dist/'+f,'utf8'),c,{filename:f});
 const tag=require('./rules.json').find(r=>r[2].includes('events/job-chapters.js'))[2];
 for(const [f] of tag.slice(tag.indexOf('events/job-chapters.js')).matchAll(/events\/[\w-]+\.js/g))load(f);
 load('maps/roads30.js');load('events/warrior-harvest.js');
 const h=c.LeafHarvest;
 for(const id of ['boriyeoul','barleyWaves','windmillHill','brookwoodTrail','caldeonAcademy'])
  c.Story.ids[id]=c.MAPS.push({storyId:id,name:id,npcs:[],localLinks:[],width:2320})-1;
 c.LeafRoads.install();
 for(let i=0;i<3;i++){
  c.MAPS[i].localLinks.push({to:c.MAPS[i+1].storyId});
  c.MAPS[i+1].localLinks.push({to:c.MAPS[i].storyId});
 }
 h.link();
 c.Story.scatter=m=>h.roll(m);
 const go=(id,x=500)=>{c.p.map=c.MAPS.findIndex(m=>m.storyId===id);assert(c.p.map>=0);c.p.x=x;c.mobs=[]};
 go('boriyeoul',2000);
 return {c,h,go};
}
test('only a promoted warrior arriving after the Lv15 report can start. No slot bleed or double reward',async()=>{
 const {c,h}=setup(),w=c.p.story.journal.windhaven;
 for(const job of ['fighter','mage','archer']){c.p.job=job;h.tick();assert.equal(h.log().length,0)}
 c.p.job='warrior';w.patrol.stage=8;h.tick();assert.equal(c.scenes.length,0);
 w.patrol.stage=9;h.tick();c.activeCharacterSlot=1;await flush();assert.equal(c.awards.length,0);
 c.result='cancel';h.tick();await flush();assert.equal(c.awards.length,0);
 c.result='skip';h.tick();h.tick();await flush();h.tick();await flush();
 assert.deepEqual(c.awards,[300]);assert.equal(h.log().at(-1).id,'harvest:2');
});
test('22 quests, manual reports, fixed XP, ground pickup, reload and solo Arden encounter',async()=>{
 const {c,h,go}=setup(),s=()=>c.p.story.journal.harvest;
 const check=i=>{assert.equal(s().i,i);assert.equal(h.log().filter(q=>q.status!=='completed').length,Number(i<22));assert.equal(c.awards.length,i)};
 const speak=async(id,x)=>{go(id,x);assert.equal(h.talk(),true,'step '+s().i);await flush()};
 const town=x=>speak('boriyeoul',x),gate=x=>speak('ashgate',x);
 h.tick();await flush();check(1);await town(1590);await town(810);check(3);
 for(const [i,x,map,id,n,item] of [[3,455,'barleyWaves','barleyMouse',60],[4,455,'barleyWaves','plumpSparrow',60],
  [5,1260,'windmillHill','strawRaccoon',40,'barley_flour'],[6,310,'windmillHill','stoneHornGoat',70],
  [9,1400,'brookwoodTrail','chestnutHedgehog',60],[15,990,'ag_lock','coil',0,'hoist_cog'],[18,1660,'ag_span','pike',50]]){
  const report=i>=15?gate:town;
  c.p.level=20;
  check(i);await report(x);check(i);go(map);
  h.roll({alive:false,monsterId:'wrong'});assert.equal(s().kills,0);
  for(let j=0;j<Math.max(n,6);j++){
   const m={alive:false,monsterId:id};
   const drop=h.roll(m,()=>j===0?.1:.099);
   assert.equal(drop,item&&j>0&&j<=5?item:undefined);
   assert.equal(h.roll(m,()=>0),undefined);
   if(drop){assert.equal(s().items,j-1);assert(h.collect(drop))}
   if(j===3)c.p=JSON.parse(JSON.stringify(c.p));
  }
  check(i);assert.equal(s().kills,n);assert.equal(h.log().at(-1).status,'ready');assert.equal(c.mobs.length,0);
  await report(x);check(i+1);assert.equal(c.awards[i],20*h.log()[i].level);
  if(i===6){
   await town(1590);await town(620);await town(225);assert(!h.talk());await town(1180);await town(1870);await town(620);
  }
  if(i===9){
   await town(810);await town(810);
   for(const x of [600,910,1190,1240,1240])await speak('ag_road',x);
   await gate(1350);
  }
  if(i===15){
   await gate(1350);for(const x of [410,905,1450])await speak('ag_under',x);
   await gate(1350);await gate(1660);
  }
 }
 check(19);c.p.level=19;await gate(1350);assert(!s().accepted);
 c.p.level=20;await gate(1350);go('ag_keep');assert(h.boss());
 c.LeafRoads.enter();c.LeafRoads.tick(.2);
 assert.deepEqual(c.mobs.map(m=>m.monsterId),['arden']);
 const boss=c.mobs[0];boss.alive=false;boss.hp=0;c.LeafRoads.killed(boss);
 assert(!h.boss());assert.equal(s().kills,1);assert.equal(s().i,19);
 c.awards.pop();await gate(1350);await gate(1350);await speak('caldeonAcademy',788);check(22);
 assert(!h.talk());assert.equal(s().paid.length,22);
});
test('a partial development update never issues an unreachable hunt, then resumes without replay',async()=>{
 const {c,h,go}=setup(),links=c.MAPS[0].localLinks;
 c.MAPS[0].localLinks=[];h.tick();await flush();go('boriyeoul',1590);assert(h.talk());await flush();
 assert.equal(h.log().length,2);assert(h.log().every(q=>q.claimed));assert(!h.talk());
 c.MAPS[0].localLinks=links;assert.equal(h.log().at(-1).id,'harvest:3');
 h.link();assert.equal(c.MAPS[3].localLinks.filter(e=>e.to==='ashgate').length,1);
 go('ashgate');const ids=c.LeafRoads.gates().map(d=>c.MAPS[d.to].storyId);
 for(const id of ['brookwoodTrail','ag_road','ag_lock','ag_span','ag_keep','ag_under'])assert(ids.includes(id));
 assert.equal(c.awards.length,2);
});
