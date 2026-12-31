'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function world(){
 let now=1_000_000;
 const math=Object.create(Math);math.random=()=>.5;
 const c={Math:math,Date:class extends Date{static now(){return now}},performance,
  p:{x:1100,y:574,level:60,map:0,hp:90,job:'warrior',secondJob:'paladin',coins:0,gear:{version:1,inventory:[],collection:[]},story:{}},
  started:true,activeCharacterSlot:0,menuOpen:null,GROUND:574,cam:0,W:1280,MAPS:[],mobs:[],keys:new Set(),action:null,
  bindings:{left:'ArrowLeft',right:'ArrowRight'},Story:{paused:false,control:()=> 'SPACE'},
  save(){c.saved=JSON.stringify(c.p);return true},msg(t){c.last=t},hud(){},Image:class{naturalWidth=20;async decode(){}cloneNode(){return new this.constructor()}},
  ctx:new Proxy({measureText:()=>({width:88}),ellipse(...args){assert.equal(args.length,7)}},{get:(o,k)=>o[k]??(()=>{})})};
 c.window=c;vm.createContext(c);
 for(const file of ['gear/materials','events/consumables','maps/roads30','events/life'])
  vm.runInContext(fs.readFileSync(__dirname+'/dist/'+file+'.js','utf8'),c,{filename:file});
 for(let chapter=0;chapter<6;chapter++)for(let stage=0;stage<5;stage++)c.MAPS.push({
  storyId:'finale_'+chapter+'_'+stage,finale:{chapter,stage},width:3200+((chapter+stage)%3)*260,
  name:'field '+stage,min:30+chapter*5,groundY:574});
 const road=c.LeafRoads,life=c.LeafLife,p=c.p;
 function gather(map,kind){
  p.map=map;const field=c.MAPS[map],n=road.gatherNodes(field).find(n=>n.kind===kind);
  c.cam=n.x-280;p.x=n.x-35;
  assert(road.beginGather());road.sign();
  for(let i=0;i<23;i++)road.tick(.1);
  return n;
 }
 return {c,road,life,p,gather,advance:ms=>now+=ms};
}
test('eighteen expedition fields have a full set of reachable resources, never at portals or clues',()=>{
 const {c,road}=world();
 const ids=new Set();
 for(const map of c.MAPS){
  const nodes=road.gatherNodes(map);
  if([0,4].includes(map.finale.stage)){assert.equal(nodes.length,0);continue}
  assert.equal(nodes.length,4);
  for(const n of nodes){
   ids.add(n.itemId);assert.equal(c.LeafMaterials.get(n.itemId).image.src,'assets/story/guild/'+n.itemId+'.webp');
   assert(n.x>=330&&n.x<=map.width-330&&n.y===574);
   assert(!nodes.some(other=>other!==n&&Math.abs(other.x-n.x)<150));
   if(map.finale.stage===2)assert(![740,1590,2430].some(x=>Math.abs(x-n.x)<190));
  }
 }
 assert.equal(ids.size,19);
});
test('gather, reload, cooldown, craft, stacked supplies, optional rewards and no extra payment',()=>{
 const {c,life,p,gather,advance}=world();
 const node=gather(1,0);
 p.story=JSON.parse(c.saved).story;gather(1,0);
 assert.equal(p.story.materials[node.itemId],1);
 assert(life.craft(p,0,4,'heal'));assert.equal(p.story.consumables.counts.hp_potion,4);
 assert.equal(p.story.materials[node.itemId],0);assert.equal(p.story.life.counts[node.itemId],1);
 assert(!life.craft(p,0,4,'heal'));
 advance(60000);gather(1,0);assert(life.craft(p,0,4,'heal'));assert.equal(p.story.consumables.counts.hp_potion,8);
 gather(1,1);gather(1,2);assert(life.reward(p,0,'field'));assert(!life.reward(p,0,'field'));assert.equal(p.coins,40);
 assert(life.craft(p,0,4,'forge'));assert.equal(p.gear.forgeShards,4);
 c.Math.random=()=>.1;gather(1,3);assert.equal(p.story.materials.gather_amber,1);
 assert(life.reward(p,0,'amber'));assert.equal(p.coins,120);
});
test('cancel, unsupported slots, stack limits and failed storage never destroy materials',()=>{
 const {p,c,road,life,gather}=world();
 p.map=2;p.x=road.gatherNodes(c.MAPS[2])[0].x;assert(road.beginGather());c.activeCharacterSlot=1;
 road.tick(.1);c.activeCharacterSlot=0;assert(!p.story.materials);
 gather(1,0);assert(!life.craft(p,2,4,'heal'));
 c.save=()=>false;assert(!life.craft(p,0,4,'heal'));assert.equal(p.story.materials.gather_4_herb,1);
 assert(!p.story.consumables);gather(1,1);assert(!p.story.materials.gather_4_ore);
 c.save=()=>true;p.story.consumables={version:1,counts:{hp_potion:999},until:{},visited:{}};
 assert(!life.craft(p,0,4,'heal'));assert.equal(p.story.materials.gather_4_herb,1);
});
test('craft routes use real slot and max level rules; rollback keeps live ledger references',()=>{
 const {p,c,life}=world();
 p.story.materials={gather_9_ore:10,gather_9_crystal:6,gather_wood:2};
 const inv=p.gear.inventory,collection=p.gear.collection;
 c.LeafFirstJob={craftPool:(hero,l)=>l===60?[{id:'blade',name:'검'}]:[],craft(hero,slot,id){
  assert.equal(slot,0);assert.equal(id,'blade');collection.push(id);return inv.push({itemId:id});
 }};
 p.level=59;assert(!life.craft(p,0,9,'gear/blade'));
 p.level=60;c.save=()=>false;assert(!life.craft(p,0,9,'gear/blade'));assert.equal(inv.length,0);
 assert.equal(collection.length,0);assert.equal(p.story.materials.gather_9_ore,10);
 c.save=()=>true;assert(life.craft(p,0,9,'gear/blade'));assert.equal(inv.length,1);
 assert.equal(p.story.materials.gather_9_ore,6);assert.equal(p.gear.inventory,inv);
});
test('warrior harvesting works after the harvest village, and east road fields share existing icons',()=>{
 const {c,p,road,gather}=world();
 p.secondJob=null;p.level=19;
 c.LeafHarvest={unlocked:()=>true};
 const i=c.MAPS.push({harvest:{},journey:{hunt:{},job:'warrior',key:'ashgate'},storyId:'barleyWaves',width:4500,min:15})-1;
 const n=road.gatherNodes(c.MAPS[i])[0];p.map=i;p.x=n.x;assert(road.beginGather());
 c.MAPS.push({storyId:'dewbrookMeadow',width:4500,prairie:'dewFrog',min:13});
 p.map=i+1;road.tick(.1);gather(i+1,0);
 assert.equal(p.story.materials.gather_0_herb,1);assert.equal(p.story.materials[n.itemId],undefined);
});
test('monster journal only accepts settled kills from this expedition field',()=>{
 const {c,p,life,road}=world();p.map=4;
 const m={monsterId:'finale_0_4_mob',finale:true,alive:false,paid:true},id='finale/'+m.monsterId;
 life.recordKill(m);assert(!p.story.monsterBook);
 c.mobs.push(m);life.recordKill(m);assert.equal(road.knowledge(p,id).kills,1);
 p.map=3;life.recordKill(m);assert.equal(road.knowledge(p,id).kills,1);
});
test('craft with actual ledger · materials, grade, rollback, save and equipment',()=>{
 const {c,p,life}=world();p.equipment={weapon:'swordShield',armor:false};
 Object.assign(c,{maxHP:()=>500,maxMP:()=>500,currentWeapons:()=>({swordShield:{}}),refreshMenus(){}});
 for(const name of ['model','ledger','weapon-catalog','first-job-data','first-job-drops','shared-armor','first-job','options']){
  vm.runInContext(fs.readFileSync(__dirname+'/dist/gear/'+name+'.js','utf8'),c);
 }
 const ledger=vm.runInContext('StoryLedger',c),session=ledger.session(p,0);
 const rows=life.recipes(p,9).filter(r=>r.gear?.level===60);
 assert.equal(rows.length,7);const row=rows.find(r=>r.gear.slot==='weapon');
 assert.equal(row.gear.kit,'swordShield');
 p.story.materials={gather_9_ore:4,gather_9_crystal:3,gather_wood:1};
 const save=c.save;c.save=()=>false;assert(!life.craft(p,0,9,row.key));
 assert.equal(session.gear.inventory.length,0);assert(!session.gear.collection.includes(row.gear.id));
 assert.equal(p.story.materials.gather_9_crystal,3);
 c.save=save;assert(life.craft(p,0,9,row.key));assert.equal(session.gear.inventory.length,1);
 const saved=JSON.parse(c.saved),weapon=saved.gear.inventory[0];
 assert.equal(c.LeafEquipment.gradeOf(weapon),2);assert.equal(weapon.itemId,row.gear.id);
 assert.equal(saved.story.materials.gather_9_ore,0);assert(saved.gear.collection.includes(row.gear.id));
 c.menuOpen='inventory';assert(c.LeafFirstJob.equip(p,0,'weapon',weapon.uid));assert.equal(p.equipment.weapon,'swordShield');
});
test('camp cooking uses actual materials, keeps meals after reload and shares a save-safe cooldown',()=>{
 const {c,p,life,advance}=world();p.mp=5;c.maxHP=()=>400;c.maxMP=()=>100;
 p.story.materials={dew_jelly:4,field_barley_grain:2,hedgehog_burr:1,gather_1_herb:1};
 assert(!life.craft(p,0,0,'food/stew'));
 for(const key of ['tea','porridge','cake'])assert(life.craft(p,0,0,'food/'+key));
 assert.equal(p.story.materials.field_barley_grain,0);
 assert(life.reward(p,0,'cook'));assert.equal(p.coins,140);assert(!life.reward(p,0,'cook'));
 p.story=JSON.parse(c.saved).story;
 assert(!life.eat(p,1,'food/tea'));assert(life.eat(p,0,'food/tea'));assert.equal(p.mp,40);
 assert(!life.eat(p,0,'food/porridge'));advance(30001);
 assert(life.eat(p,0,'food/porridge'));assert.equal(p.hp,290);assert.equal(p.mp,65);
 advance(30001);c.save=()=>false;
 assert(!life.eat(p,0,'food/cake'));assert.equal(p.hp,290);assert.equal(p.mp,65);
 assert.equal(p.story.life.pantry['food/cake'],1);
 c.save=()=>true;assert(life.eat(p,0,'food/cake'));assert.equal(p.hp,400);assert.equal(p.mp,100);
 assert(life.craft(p,0,0,'food/tea'));advance(30001);
 assert(!life.eat(p,0,'food/tea'));assert.equal(p.story.life.pantry['food/tea'],1);
});
test('camp fishing uses a timed bite, cancels at the pier edge and pays only after save',()=>{
 const {c,life,p,advance}=world();
 p.job=null;p.level=7;p.x=1410;p.mp=10;
 assert(!life.fish());
 p.map=c.MAPS.push({storyId:'camp',width:1800})-1;
 assert(life.fish());advance(600);assert(life.fish());assert.equal(p.story.materials,undefined);
 p.x=1160;life.drawFishing(c.ctx);p.x=1410;advance(2200);
 assert(life.fish());assert.equal(p.story.materials,undefined);
 advance(5000);life.drawFishing(c.ctx);assert.match(c.last,/달아났/);
 const save=c.save;c.save=()=>false;
 assert(life.fish());advance(2600);life.drawFishing(c.ctx);assert(life.fish());
 assert.equal(p.story.materials,undefined);assert.equal(p.story.life,undefined);
 c.save=save;
 for(let i=1;i<=5;i++){
  assert(life.fish());advance(2800);assert(life.fish());
  assert.equal(p.story.materials.gather_trout,i);assert.equal(p.story.life.xp,i);
 }
 assert(life.reward(p,0,'trout'));assert(!life.reward(p,0,'trout'));assert.equal(p.coins,50);
 assert(life.craft(p,0,0,'food/trout'));assert.equal(p.story.materials.gather_trout,4);
 c.maxHP=()=>100;c.maxMP=()=>100;assert(life.eat(p,0,'food/trout'));
 assert.deepEqual([p.hp,p.mp],[100,25]);assert.equal(p.story.life.counts.gather_trout,5);
});
test('six different deep victories unlock one choice, not seven grants, including saves predating deep crafting',()=>{
 const {c,p,life}=world();p.equipment={weapon:'swordShield',armor:false};
 Object.assign(c,{maxHP:()=>500,maxMP:()=>500,currentWeapons:()=>({swordShield:{}}),refreshMenus(){}});
 for(const name of ['model','ledger','weapon-catalog','first-job-data','first-job-drops','shared-armor','first-job','options']){
  vm.runInContext(fs.readFileSync(__dirname+'/dist/gear/'+name+'.js','utf8'),c);
 }
 const ledger=vm.runInContext('StoryLedger',c),session=ledger.session(p,0);
 const books=Array.from({length:6},()=>({boss:9,best:73.4,step:6}));
 p.story.journal={finale:{ended:false,books}};
 const choices=()=>life.recipes(p,9).filter(r=>r.deep);
 assert(!life.deepReady(p));assert(!choices().length);
 p.story.journal.finale.ended=true;
 books[5].best=0;books.push({best:3});assert(!life.deepReady(p));assert.equal(life.deepCount(p),5);
 books[5].best=64.5;
 assert.equal(choices().length,7);assert(!life.recipes(p,8).some(r=>r.deep));
 const chosen=choices().find(r=>r.gear.slot==='weapon'),other=choices().find(r=>r.gear.slot==='hat');
 assert.equal(chosen.gear.kit,'swordShield');assert(!life.craft(p,0,9,chosen.key));
 p.story.materials={gather_9_ore:8,gather_9_crystal:6,gather_wood:2};
 assert(!life.craft(p,1,9,chosen.key));assert(!life.craft(p,0,8,chosen.key));
 const save=c.save;c.save=()=>false;assert(!life.craft(p,0,9,chosen.key));
 assert.equal(session.gear.inventory.length,0);assert.equal(session.gear.collection.length,0);
 assert(life.deepReady(p));assert.equal(p.story.materials.gather_9_ore,8);
 c.save=save;assert(life.craft(p,0,9,chosen.key));const restored=JSON.parse(c.saved);
 assert(!life.deepReady(restored));assert.equal(restored.story.life.deepPiece,chosen.gear.id);
 assert.equal(restored.gear.inventory.length,1);assert.equal(c.LeafEquipment.gradeOf(restored.gear.inventory[0]),5);
 assert.equal(c.LeafEquipment.bestGrade(restored.gear,chosen.gear.id),5);
 assert.equal(restored.story.materials.gather_9_ore,4);assert(!choices().length);
 assert(!life.craft(p,0,9,chosen.key));assert(!life.craft(p,0,9,other.key));
 assert(life.craft(p,0,9,'gear/'+other.gear.id));
 assert.equal(c.LeafEquipment.gradeOf(session.gear.inventory.at(-1)),2);
});
for(const job of ['warrior','archer','mage','fighter'])test(job+' • field set patterns never leak quest items or expedition gear',()=>{
 const {c,p,life}=world();Object.assign(p,{job,level:23,secondJob:null,equipment:{weapon:null,armor:false}});
 Object.assign(c,{maxHP:()=>500,maxMP:()=>500,currentWeapons:()=>({swordShield:{}}),refreshMenus(){}});
 for(const n of ['model','ledger','weapon-catalog','first-job-data','first-job-drops','shared-armor','first-job','options'])
  vm.runInContext(fs.readFileSync(__dirname+'/dist/gear/'+n+'.js','utf8'),c);
 const session=vm.runInContext('StoryLedger',c).session(p,0),F=c.LeafFirstJob;
 const list=part=>life.recipes(p,part).filter(r=>r.gear);
 for(const part of [2,3])assert.equal(list(part).length,0);
 p.level=24;assert.equal(list(2).length,3);assert(!list(3).length);
 for(const row of list(2))assert(row.gear.set==='rage'&&F.source(p,row.gear,true).includes('20~25'));
 p.level=25;assert.equal(list(3).length,job==='warrior'?9:0);
 if(job==='warrior'){
  p.level=60;p.secondJob='paladin';assert.equal(list(3).length,9);
  assert.equal(F.craftPool(p,60).length,7);
 }
 for(const part of [2,3])for(const row of list(part)){
  p.story.materials=Object.fromEntries(row.cost);
  assert(!life.craft(p,0,part,'gear/shared_vampire_cape'));
  assert(!life.craft(p,0,part,'gear/shared_rabbit_gloves'));
  const saved=c.save;c.save=()=>false;
  assert(!life.craft(p,0,part,row.key));
  assert(!session.gear.collection.includes(row.gear.id));
  assert.deepEqual(Object.entries(p.story.materials),Array.from(row.cost,r=>Array.from(r)));
  c.save=saved;
  assert(life.craft(p,0,part,row.key),row.key);
  assert(session.gear.collection.includes(row.gear.id));
  assert(!life.craft(p,0,part,row.key));
  assert.equal(F.usable(p,row.gear),!row.gear.kit||row.gear.kit==='swordShield');
 }
});

for(const [job,secondJob] of Object.entries({warrior:'paladin',mage:'scholar',archer:'heavyArcher',fighter:'breaker'})){
 test(job+' • both regional meals use common expedition supplies without a warrior quest',()=>{
  const {p,c,gather,life,advance}=world();
  Object.assign(p,{job,secondJob,level:30});
  // The herb already grows in each class's own Lv.15 region.
  const key=({warrior:'ashgate',mage:'wordfall',archer:'reedveil',fighter:'tidebreak'})[job];
  const map={journey:{job,key,hunt:{},i:1,part:1},storyId:job==='warrior'?'barleyWaves':key+'_1',width:4500,min:15};
  if(job==='warrior')map.harvest={};
  p.map=c.MAPS.push(map)-1;
  const herb=c.LeafRoads.gatherNodes(map).find(n=>n.kind===0);
  p.x=herb.x;
  assert(life.collect({hero:p,slot:0,map,node:herb},c.LeafMaterials.get(herb.itemId),c.Date.now()+35000));
  assert.equal(p.story.materials.gather_1_herb,1);
  assert(!p.story.materials.field_barley_grain);
  const node=gather(1,0);
  assert.equal(p.story.materials.field_barley_grain,1);
  assert.match(c.last,/통통한 보리알/);
  p.story=JSON.parse(c.saved).story;
  gather(1,0); // node cooldown survives reloading
  assert.equal(p.story.materials.field_barley_grain,1);
  advance(35001);gather(1,0);gather(1,3);
  assert.match(c.last,/가시 달린 알밤/);
  const m=p.story.materials;
  assert.equal(m[node.itemId],2);assert.equal(m.gather_wood,1);assert.equal(m.gather_amber,undefined);
  assert.equal(m.field_barley_grain,2);assert.equal(m.hedgehog_burr,1);
  assert.equal(p.story.life.xp,4);
  assert.equal(life.tasks(p,0).find(q=>q.id==='field').n,3);
  assert(life.craft(p,0,0,'food/porridge'));assert(life.craft(p,0,0,'food/cake'));
  p.story=JSON.parse(c.saved).story;
  for(const id of ['gather_1_herb','field_barley_grain','hedgehog_burr'])assert.equal(p.story.materials[id],0);
  assert.equal(p.story.life.xp,8);
  assert.equal(p.story.life.pantry['food/porridge'],1);assert.equal(p.story.life.pantry['food/cake'],1);
 });
}
test('all 18 expedition fields preserve yield, amber rolls and discovery criteria',()=>{
 const {c,p,gather,life}=world();
 let rolls=0;c.Math.random=()=>{rolls++;return 0};
 for(let ch=0;ch<6;ch++)for(let stage=1;stage<=3;stage++){
  const field=ch*5+stage;
  for(const k of [0,1,2,3])gather(field,k);
 }
 assert.equal(rolls,18*5);
 assert.equal(p.story.materials.field_barley_grain,18);
 assert.equal(p.story.materials.hedgehog_burr,18);
 assert.equal(p.story.materials.gather_amber,18);
 assert.equal(p.story.materials.gather_wood,36);
 assert.equal(p.story.life.xp,72);
 assert.equal(life.tasks(p,0).find(q=>q.id==='library').n,20);
});
test('foraging is atomic, ignores full side stacks and excludes first-job fields',()=>{
 const {p,c,gather}=world();
 const save=c.save;c.save=()=>false;gather(1,0);
 assert(!p.story.materials);assert(!p.story.life);assert(!p.story.gathering);
 c.save=save;gather(1,0);assert.equal(p.story.materials.field_barley_grain,1);
 p.story.materials.hedgehog_burr=999999;c.Math.random=()=>.149;
 gather(1,3);assert.equal(p.story.materials.hedgehog_burr,999999);
 assert.equal(p.story.materials.gather_amber,1);assert.equal(p.story.materials.gather_wood,1);
 p.story={};
 const early=c.MAPS.push({storyId:'dewbrookMeadow',width:4500,prairie:'dewFrog',min:13})-1;
 gather(early,0);gather(early,3);
 assert.equal(p.story.materials.gather_0_herb,1);assert.equal(p.story.materials.gather_wood,1);
 assert(!p.story.materials.field_barley_grain);assert(!p.story.materials.hedgehog_burr);
});

test('kitchen and gathering cards point all classes to real sources',()=>{
 const {p,c,life}=world();
 const labels=[];
 c.document={createElement(){return {append(){},setAttribute(){},classList:{add(){}},getContext:()=>c.ctx,dataset:{},set textContent(v){labels.push(v)}}}};
 const draw=mode=>{labels.length=0;life.mount(c.document.createElement(),mode,{player:p,slot:0,kitchen:true,lifeBand:4},()=>true,()=>{});return labels.join(' ')};
 p.job='mage';p.secondJob='scholar';
 const k=draw('craft');
 assert.match(k,/Lv.30 원정부터 약초 채집/);assert.match(k,/Lv.30 원정부터 마른 가지 채집/);
 assert(!k.includes('보리쥐')&&!k.includes('밤송이고슴도치'));
 const g=draw('gather');assert.match(g,/통통한 보리알도 함께 획득/);assert.match(g,/가시 달린 알밤도 함께 획득/);
 p.job='warrior';p.secondJob='paladin';
 assert.match(draw('craft'),/보리쥐 또는 Lv.30/);
});

test('입질 전후 낚싯대와 챔질은 저장하지 않고 송어만 한 번 지급한다',()=>{
 const {c,life,p,advance}=world();
 p.job=null;p.secondJob=null;p.level=7;p.x=1410;
 p.map=c.MAPS.push({storyId:'camp',width:1800})-1;
 assert(life.fish());assert.equal(life.fishing().phase,'throw');
 advance(682);assert.equal(life.fishing().phase,'wait');
 advance(1818);assert.equal(life.fishing().phase,'bite');
 assert(life.fish());assert.equal(life.fishing().phase,'reel');
 const saved=JSON.parse(c.saved);assert.equal(saved.story.materials.gather_trout,1);
 assert(!/reel|bite|landing/.test(c.saved));
 for(let i=0;i<5;i++){advance(110);life.drawFishing(c.ctx);assert.equal(life.fishing().phase,'reel')}
 advance(299);assert.equal(life.fishing(),undefined);
 assert.equal(p.story.materials.gather_trout,1);
 assert(life.fish());advance(2500);c.save=()=>false;assert(life.fish());
 assert.equal(life.fishing(),undefined);assert.equal(p.story.materials.gather_trout,1);
});
test('제자리 낚시 중단 · 이동, 공격, 점프, 메뉴, 사망, 캐릭터 교체와 맵 전환',()=>{
 const {c,life,p,advance}=world();
 p.map=c.MAPS.push({storyId:'camp',width:1800})-1;p.x=1410;
 for(const [obj,k,v]of [[p,'x',1422],[p,'y',p.y-5],[p,'hp',0],[c,'action',{}],[c,'menuOpen','gear'],[c,'activeCharacterSlot',1],[c,'p',{...p}],[p,'map',0]]){
  assert(life.fish());advance(2601);assert.equal(life.fishing().phase,'bite');
  const init=obj[k];obj[k]=v;assert.equal(life.fishing(),undefined);
  obj[k]=init;assert.equal(life.fishing(),undefined);
 }
 assert(life.fish());life.stopFishing();assert(!life.fishing());assert.equal(p.story.materials,undefined);
});

// A local cast is pending until the angler, not just the clock, is ready.
// Stub image decoding and WebAudio only. Use the production animation cache,
// five starter poses, world draw loop, catch transaction and dialog timers.
function pier(){
 const w=world(),{p,c,life}=w;
 p.map=c.MAPS.push({storyId:'camp',width:1800})-1;
 Object.assign(p,{x:1410,y:574,job:null,secondJob:null,level:7});
 c.custom={gender:'female'};
 const sounds=[];
 c.leafSound={play(){},storyBus:()=>({out:{},ac:{
  state:'running',sampleRate:1000,currentTime:0,
  createBuffer:(_,n)=>({n,getChannelData:()=>new Float32Array(n)}),
  createBufferSource:()=>({connect(){},start(){sounds.push(this.buffer.n)}}),
  createOscillator:()=>({frequency:c.ctx,connect(){},start(){},stop(){}}),
  createGain:()=>({gain:c.ctx,connect(){}})
 }})};
 return {...w,sounds,paint:()=>life.drawFishing(c.ctx)};
}
function motion(c){
 c.AbortController=AbortController;
 c.LeafStoryOutfit={maskOf:()=>0};
 c.document={createElement:()=>({getContext:()=>c.ctx})};
 vm.runInContext(fs.readFileSync(__dirname+'/dist/events/work-motion.js','utf8'),c,{filename:'work-motion.js'});
 return c.LeafWorkMotion;
}
test('첫 투척 · 모험가의 다섯 실제 자세가 준비될 때까지 Space를 보존하고 입질과 효과음은 그때부터 진행한다',()=>{
 const {p,c,life,advance,paint,sounds}=pier(),renderer=motion(c);
 const started=[],drawn=[];let rolls=0;
 c.Math.random=()=>{rolls++;return .5};
 c.LeafFieldKit={bake(sex,mask,copy){started.push({sex,mask,copy});return new Promise(()=>{})}};
 p.x=920;paint();assert.equal(started.length,0);
 p.x=1100;paint();paint();assert.equal(started.length,1);assert(!life.fish());
 const {sex,mask,copy}=started[0];assert.equal(sex,'female');assert.equal(mask,0);
 p.x=1410;assert(life.fish());assert.match(c.last,/준비/);
 const send=(name,k)=>copy(name,k,320,{width:560,height:520},280,472);
 for(let k=0;k<=3;k++)send('attack',k);
 // A second tap while waiting must not consume the bite or start a second load.
 advance(5100);paint();assert(life.fish());assert.equal(started.length,1);
 assert.equal(life.fishing(),undefined);assert.equal(rolls,0);assert.deepEqual(sounds,[]);
 send('punch',2);paint();paint();
 assert.equal(life.fishing().phase,'throw');assert.equal(life.fishing().ms,0);
 assert.equal(rolls,1);assert.deepEqual(sounds,[210]);assert.equal(started.length,1);
 c.ctx.drawImage=image=>drawn.push(image);
 for(const elapsed of [0,80,80,100,75]){
  advance(elapsed);assert(renderer.draw(c.ctx,p,sex,c.MAPS[p.map]));
 }
 assert.equal(new Set(drawn).size,5);
 advance(344);paint();assert.equal(life.fishing().phase,'throw');assert.deepEqual(sounds,[210]);
 advance(1);paint();paint();assert.equal(life.fishing().phase,'wait');assert.deepEqual(sounds,[210,130]);
 advance(1819);paint();assert.equal(life.fishing().phase,'wait');
 advance(1);paint();paint();assert.equal(life.fishing().phase,'bite');assert.deepEqual(sounds,[210,130,130]);
 assert(life.fish());assert.equal(life.fishing().phase,'reel');assert.deepEqual(sounds,[210,130,130,270]);
 assert.equal(p.story.materials.gather_trout,1);assert.equal(p.story.life.xp,1);
});
test('낚시 준비 취소 · 이동·사망·맵·슬롯·직업·메뉴·대화·명시적 취소 뒤에는 뒤늦게 던지지 않는다',()=>{
 for(const patch of [
  (p)=>p.x+=12,(p)=>p.y-=4,(p)=>p.hp=0,(p)=>p.map=0,(p)=>p.job='mage',
  (p)=>p.secondJob='druid',(p,c)=>c.p={...p},(p,c)=>c.activeCharacterSlot=1,
  (p,c)=>c.action={},(p,c)=>c.menuOpen='inventory',(p,c)=>c.Story.paused=true,
  (p,c)=>c.StoryEvents={active:()=>true},(p,c)=>c.StoryDialogue={active:()=>true},
  (p,c)=>c.LeafLife.stopFishing()
 ]){
  const {p,c,life,advance,paint,sounds}=pier(),back={...p};
  let ready=false;c.LeafWorkMotion={rodStatus:()=>ready?'ready':'loading'};
  assert(life.fish());patch(p,c);paint();advance(800);
  Object.assign(p,back);Object.assign(c,{p,activeCharacterSlot:0,action:null,menuOpen:null,StoryEvents:null,StoryDialogue:null});
  c.Story.paused=false;ready=true;paint();advance(2600);paint();
  assert.equal(life.fishing(),undefined);assert.equal(p.story.materials,undefined);assert.deepEqual(sounds,[]);
 }
});
test('낚시 준비 실패·정지 · 오류 뒤 입력을 새로 받아 복구하며 이전 요청은 저장하지 않는다',async()=>{
 for(const mode of ['failed','stalled']){
  const {p,c,life,advance,paint,sounds}=pier(),renderer=motion(c);
  const timers=[],errors=[];
  c.performance={now:()=>c.Date.now()};c.console={warn:line=>errors.push(line)};
  c.LeafFieldKit={bake:async(sex,mask,copy,signal)=>{
   timers.push(signal);
   if(timers.length===1){
    if(mode==='failed')throw Error('missing animation');
    return new Promise(()=>{});
   }
   for(const [key,n] of [['attack',4],['punch',3]])for(let k=0;k<n;k++)copy(key,k,310,{width:560,height:520},280,472);
  }};
  assert(life.fish());await new Promise(resolve=>setImmediate(resolve));
  if(mode==='stalled')advance(8050);
  paint();assert.match(c.last,/다시 시도/);assert.equal(life.fishing(),undefined);
  assert.equal(c.saved,undefined);assert.equal(errors.length,mode==='failed'?1:0);
  if(mode==='stalled')assert(timers[0].aborted);
  advance(4100);paint();await renderer.prepare(p,'female','fish');paint();
  assert.equal(timers.length,2);assert.deepEqual(sounds,[]);assert.equal(life.fishing(),undefined);
  assert(life.fish());assert.equal(life.fishing().phase,'throw');assert.deepEqual(sounds,[210]);
 }
});
test('1차 4직업·2차 13직업 · 인물 그림이 늦어도 첫 입력 한 번으로 실제 투척 준비를 완료한다',async()=>{
 const roles={warrior:['darkKnight','bladeDancer','paladin'],archer:['mechanic','shadowArcher','heavyArcher'],
  mage:['scholar','druid','elementalMaster','yokai'],fighter:['wildcard','breaker','qigong']};
 for(const [job,specialists]of Object.entries(roles))for(const secondJob of [null,...specialists]){
  const {p,c,life,advance,paint,sounds}=pier();
  Object.assign(p,{job,secondJob,level:secondJob?40:12,equipment:{armor:true}});
  let release,loads=0;
  const pending=new Promise(resolve=>{release=resolve});
  c.Image=class{width=1200;height=400;decode(){return pending}};
  c.setTimeout=done=>queueMicrotask(done);
  c.LeafFirstJob={load:()=>({visible:{}}),starterReady(){}};
  c.LeafFieldOutfit={loadProfiles(){},workFrame:()=>({image:{},x:0,y:0,w:240,h:300})};
  c.LeafSharedArmor={ready:true};c.DRUID_DATA=c.YOKAI_ART={clips:{}};
  c['Leaf'+job[0].toUpperCase()+job.slice(1)+'Parts']={loadPack:async()=>{
   loads++;
   const moves=['basic','jump','punch','field-basic','field-jump','field-punch','field-rock'];
   return new Map(moves.map(move=>[move,{ref:240,move,path:move,frames:Array.from({length:7},()=>({
    rig:{root:[0,0],gripZone:[45,35]}}))}]));
  }};
  const renderer=motion(c);
  assert(life.fish());advance(2800);paint();assert.equal(life.fishing(),undefined);
  assert.deepEqual(sounds,[]);assert.equal(c.saved,undefined);
  release();await renderer.prepare(p,c.custom.gender,'fish');paint();
  assert.equal(life.fishing()?.phase,'throw',secondJob||job);
  assert.equal(life.fishing().ms,0);assert.deepEqual(sounds,[210]);
  assert(renderer.draw(c.ctx,p,c.custom.gender,c.MAPS[p.map]));
  assert.equal(loads,secondJob?0:1);
 }
});

function workshop(){
 const {c,p,life}=world();
 Object.assign(c,{maxHP:()=>500,maxMP:()=>500,currentWeapons:()=>({[p.equipment.weapon]:{}}),refreshMenus(){}});
 for(const name of ['model','ledger','weapon-catalog','first-job-data','first-job-drops','shared-armor','first-job','options']){
  vm.runInContext(fs.readFileSync(__dirname+'/dist/gear/'+name+'.js','utf8'),c);
 }
 p.level=35;p.equipment={weapon:'swordShield',armor:false};
 const first=c.LeafFirstJob,ledger=vm.runInContext('StoryLedger',c),session=ledger.session(p,0);
 return {c,p,life,first,session};
}
test('first craft points at the current weapon for 13 specializations and 6 field tiers without issuing any item',()=>{
 const {life,p,first}=workshop();
 for(const [job,roles] of Object.entries({warrior:['darkKnight','bladeDancer','paladin'],mage:['druid','scholar','yokai','elementalMaster'],
  archer:['mechanic','shadowArcher','heavyArcher'],fighter:['qigong','wildcard','breaker']})){
  for(const role of roles)for(const level of [31,35,40,45,50,55]){
   Object.assign(p,{job,secondJob:role,level});p.equipment.weapon=first.kitFor(p);
   const before=JSON.stringify(p),part=Math.floor((level-10)/5),s=life.smithPlan(p,part);
   assert.equal(s.pick.gear.level,level);assert.equal(s.pick.gear.kit,p.equipment.weapon);
   assert.equal(s.recipe.key,s.pick.key);assert.equal(JSON.stringify(p),before);
   assert.deepEqual(Array.from(s.pick.cost,entry=>entry[1]),[1,1,1]);
   assert(!life.smithPlan(p,part+1));
  }
 }
 p.level=60;assert(!life.smithPlan(p,9).pick);
 assert(!life.smithPlan(p,3));assert(!life.smithPlan(p,4.5));
 delete p.secondJob;assert(!life.smithPlan(p,5));
});
test('first craft uses real holdings, pending drops, other careers and filled slots, never historical discovery alone',()=>{
 const {life,p,first,session}=workshop(),get=(lv,slot)=>first.craftPool(p,lv).find(it=>it.slot===slot);
 const pick=()=>life.smithPlan(p,5).pick?.gear.slot;
 p.gear.collection.push(get(35,'weapon').id);
 assert.equal(pick(),'weapon');
 const old=session.model.receive(get(31,'weapon').id);assert.equal(pick(),'weapon');
 const sword=session.model.receive(get(35,'weapon').id);assert.equal(pick(),'shirt');
 sword.pending=true;assert.equal(pick(),'shirt');delete sword.pending;
 session.model.receive(get(31,'shirt').id);assert.equal(pick(),'pants');
 p.secondJob='darkKnight';p.equipment.weapon='greatsword';assert.equal(pick(),'weapon');
 p.secondJob='paladin';p.equipment.weapon='swordShield';p.level=40;
 for(const it of first.craftPool(p,40))session.model.receive(it.id);
 assert.equal(pick(),undefined);assert(old);
});
test('a personal pin wins over the suggestion and a failed craft cannot spend the first discount',()=>{
 const {life,p,c}=workshop();
 const pin=life.recipes(p,5).find(r=>r.gear?.slot==='gloves').key;
 assert(life.track(p,0,5,pin));
 const plan=life.smithPlan(p,5);assert.equal(plan.recipe.key,pin);assert.notEqual(plan.pick.key,pin);
 assert.equal(life.blueprint(p).recipe.key,pin);
 p.story.materials={gather_5_ore:1,gather_5_crystal:1,gather_wood:1};
 const save=c.save;c.save=()=>false;assert(!life.craft(p,0,5,pin));
 assert.equal(life.smithPlan(p,5).recipe.key,pin);assert.equal(life.smithPlan(p,5).pick.key,plan.pick.key);
 c.save=save;assert(life.craft(p,0,5,pin));assert.equal(life.smithPlan(p,5).pick,undefined);
 assert.equal(life.blueprint(p),undefined);
 assert.deepEqual(Array.from(life.recipes(p,5).find(r=>r.key===plan.pick.key).cost,x=>x[1]),[2,2,1]);
 assert(life.smithPlan(p,4).pick);
});

for(const mode of ['refuse','throw'])test('craft reports persistence '+mode+' only after valid inputs and allows retry',()=>{
 const {life,p,c,gather}=world(),save=c.save;
 let warning=0;
 const brew=()=>life.craft(p,0,4,'heal',()=>{warning++});
 assert(!brew());assert.equal(warning,0);
 gather(1,0);const before=JSON.stringify(p.story.materials);
 c.save=()=>{if(mode==='throw')throw Error('no storage');return false};
 assert(!brew());assert.equal(warning,1);assert.equal(JSON.stringify(p.story.materials),before);
 c.save=save;assert(brew());assert.equal(warning,1);assert.equal(p.story.life.made.heal,1);
});
