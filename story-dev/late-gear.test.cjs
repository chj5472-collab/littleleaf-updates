'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const jobs={
 warrior:{darkKnight:'greatsword',bladeDancer:'dualBlades',paladin:'swordShield'},
 mage:{druid:'staff',elementalMaster:'distanceStaff',scholar:'broom',yokai:'orb'},
 archer:{shadowArcher:'shortbow',heavyArcher:'longbow',mechanic:'crossbow'},
 fighter:{qigong:'handWrap',wildcard:'leatherFist',breaker:'ironFist'}
};
function game(job='warrior',secondJob='darkKnight'){
 const p={level:60,job,secondJob,equipment:{weapon:jobs[job][secondJob],armor:false},hp:500,mp:500,coins:1000,x:400,y:574,map:0,story:{}};
 const c={p,activeCharacterSlot:0,started:true,menuOpen:'inventory',GROUND:574,
  MAPS:[{finale:{chapter:5,stage:0},name:'마지막 길'}],
  currentWeapons:()=>({[jobs[p.job][p.secondJob]]:{}}),maxHP:()=>500,maxMP:()=>500,hud(){},save(){},refreshMenus(){},
  Image:class{async decode(){}}};
 c.window=c;vm.createContext(c);
 for(const file of ['model','ledger','weapon-catalog','first-job-data','first-job-drops','shared-armor','first-job','options','forge','first-workshop']){
  vm.runInContext(fs.readFileSync(__dirname+'/dist/gear/'+file+'.js','utf8'),c,{filename:file+'.js'});
 }
 const ledger=vm.runInContext('StoryLedger',c);
 ledger.session(p,0);
 return {c,p,ledger,api:c.LeafFirstJob,options:c.LeafOptions,E:c.LeafEquipment};
}
for(const [job,advancements] of Object.entries(jobs))for(const [second,weapon] of Object.entries(advancements)){
 test(job+' / '+second+' keeps its native attack kit and all seven equipment slots across reload',()=>{
  const {p,c,api,ledger,E}=game(job,second);
  const all=new Set();
  for(const level of [31,35,40,45,50,55,60]){
   const pool=api.craftPool(p,level);
   assert.equal(pool.length,7);assert.equal(new Set(pool.map(t=>t.slot)).size,7);
   for(const item of pool){
    assert.equal(item.job,job);assert.equal(item.level,level);all.add(item.id);
    if(item.kit)assert.equal(item.kit,weapon);
    assert(!api.usable({...p,level:level-1},item));assert(!api.usable({...p,secondJob:null},item));
    const row=api.craft(p,0,item.id);
    assert(row);assert.equal(E.gradeOf(row),2);
    assert(api.equip(p,0,item.slot,row.uid));assert.equal(p.equipment.weapon,weapon);
   }
   assert.equal(api.load(p).counts[pool[0].set],7);
   assert(api.stat(p,'boss')>0);
  }
  assert.equal(all.size,49);assert.equal(new Set(p.gear.collection).size,49);
  const old=JSON.stringify(p.gear.firstEquipped);
  p.gear=JSON.parse(JSON.stringify(p.gear));ledger.restore(p);
  ledger.session(p,0);assert.deepEqual({...p.gear.firstEquipped},JSON.parse(old));
  assert.equal(Object.keys(api.load(p).items).length,7);
  assert(api.equip(p,0,'weapon',null));assert.equal(p.equipment.weapon,weapon);
  assert(!api.load(p).items.weapon);
 });
}
test('six expeditions award first clears, rematch rolls and ordinary drops exactly once',()=>{
 const {c,p,ledger,api,E}=game(),map=c.MAPS[0];
 for(let chapter=0;chapter<6;chapter++){
  map.finale={chapter,stage:4};
  const mob=()=>({paid:true,alive:false,finale:true,finaleBoss:true});
  const m=mob(),roll=(m,x)=>api.roll(p,0,map,m,()=>x);
  const drop=roll(m,.999)[0];
  assert(drop);assert.equal(roll(m,0).length,0);assert(!ledger.collectGear(p,1,drop));
  const row=ledger.collectGear(p,0,drop);assert(row);assert(!ledger.collectGear(p,0,drop));
  assert.equal(api.get(row.itemId).level,35+chapter*5);assert(E.gradeOf(row)>=3);
  assert.equal(roll({...mob(),finaleRematch:true},.35).length,0);
  assert.equal(roll({...mob(),finaleRematch:true},.349).length,1);
  map.finale.stage=1;
  assert.equal(roll({...mob(),finaleBoss:false},.018).length,0);
  assert.equal(roll({...mob(),finaleBoss:false},.017).length,1);
 }
});
test('late gear uses five distinct legendary lines, survives reroll, forge, salvage and bag limits',()=>{
 const {p,c,api,ledger,options,E}=game();
 const id=api.craftPool(p,60)[0].id;
 const rolls=[0,0,0,0,0];for(let i=0;i<10000;i++)rolls[options.dropCount(i/10000,id)-1]++;
 assert.deepEqual(rolls,[6000,2800,900,250,50]);
 assert.equal(options.dropCount(.99999,'warrior_basic_30_hat'),4);
 assert.equal(options.dropCount(.99999,'warrior_basic_10_hat'),3);
 const {model}=ledger.session(p,0),row=model.receive(id);
 assert(options.acquired(row,'drop',()=>.99999));E.rememberGrade(p.gear,row);
 assert.equal(E.gradeOf(row),5);assert.equal(E.bestGrade(p.gear,id),5);
 assert.equal(new Set(row.options.map(line=>Object.keys(line)[0])).size,5);
 assert.equal(options.describe(row.options).rank,3);
 c.menuOpen=null;
 const desk=c.LeafFirstWorkshop.visit(400,()=>0);assert(desk);
 const q=desk.options.quote(row.uid);assert(!q.reason);
 const draw=desk.options.draw(q);assert(draw);assert(desk.options.resolve(draw,true));assert.equal(E.gradeOf(row),5);
 const f=desk.forge.quote(row.uid);assert(!f.reason);assert(desk.forge.attempt(f).success);
 const salvage=desk.salvageQuote(row);assert.equal(salvage.count,16);assert(desk.salvage(salvage,true));
 for(let i=0;i<50;i++)assert(api.craft(p,0,id));
 assert(!api.craft(p,0,id));assert.equal(p.gear.inventory.length,50);
 assert(!api.craft(p,1,id));assert.equal(E.bestGrade(p.gear,id),5);
});
for(const job of ['mage','archer','fighter','warrior'])test(job+' chapter field drops and boss rewards keep native kits and original grade caps',()=>{
 const {c,p,api,E,ledger,options}=game(job,null);p.secondJob=null;
 const map=c.MAPS[0];delete map.finale;
 for(let part=job==='warrior'?3:0;part<4;part++){
  const key=job==='warrior'?'dawnwall':'road'+part;
  map.storyId='room-'+part;map.journey={i:1,part,key,job};
  const mob=()=>({paid:true,alive:false,road:true,roadSlot:0,source:key,roadMap:map.storyId});
  const m=mob();assert.equal(api.roll(p,0,map,{...m,roadSlot:1},()=>0).length,0);
  const [drop]=api.roll(p,0,map,m,()=>0);assert(drop);
  assert.equal(api.roll(p,0,map,m,()=>0).length,0);
  const row=ledger.collectGear(p,0,drop),item=api.get(row.itemId);
  assert.equal(item.job,job);assert.equal(item.level,10+5*part);
  assert.equal(options.dropCount(.99999,row.itemId),part===0?3:4);
  map.journey.i=6;
  const [boss]=api.roll(p,0,map,{...mob(),roadBoss:true},()=>.99999);
  assert.equal(api.get(boss.itemId).level,15+5*part);
  assert.equal(api.roll(p,0,map,{...mob(),roadBoss:true,roadRematch:true},()=>.25).length,0);
  assert.equal(E.bestGrade(p.gear,item.id),row.options.length);
 }
 for(const it of api.roadStock.filter(x=>x.kit&&x.job===job)){
  const items=api.roadStock.filter(x=>x.job===job&&x.level===it.level&&(!x.kit||it.kit===x.kit));
  assert.equal(items.length,7);assert.equal(new Set(items.map(it=>it.slot)).size,7);
  assert(items.every(i=>api.get(i.artId)&&api.usable(p,i)));
  assert.equal(api.plan(it).setEffects[0].count,7);
 }
});

test('spirit preview follows the actual rounded MP cap for all mage expedition kits',()=>{
 const stats=fs.readFileSync(__dirname+'/dist/events/chapter-stats.js','utf8');
 const mp=require('./rules.json').find(([name,,s])=>name==='game.js'&&s.includes('const baseMaxMP='))[2];
 for(const [role,kit] of Object.entries(jobs.mage)){
  const {c,p,ledger,api}=game('mage',role);
  Object.assign(p,{level:35,jobSkills:{},mp:100,stats:{spirit:1}});
  const idle=()=>false;
  Object.assign(c,{menuOpen:'character',equippedWeapon:()=>kit==='orb'?{mp:35}:{},isQiMaster:idle,isDruid:idle,
   seasonCrownMP:()=>0,tailMastered:idle,yokaiBondMastered:idle,isTanjiro:idle,refreshCharacter(){},
   basicPower:()=>100,attackPowerMultiplier:()=>1,fighterConditioning:()=>0,
   document:{createElement:()=>({children:[],setAttribute(){},append(...nodes){this.children.push(...nodes)}})}});
  vm.runInContext(stats+'\n'+mp+'\ninitializeStats();this.limit=maxMP;',c);
  const pool=api.craftPool(p,35).filter(it=>it.slot!=='weapon');
  for(const count of [0,4,6]){
   for(const it of pool.slice(0,count)){
    if(api.load(p).items[it.slot])continue;
    const row=ledger.session(p,0).model.receive(it.id);
    assert(api.equip(p,0,it.slot,row.uid));
   }
   assert.equal(api.stat(p,'mpPct'),count>=4?10:0);
   for(let n=0;n<10;n++){
    const details=c.document.createElement();
    const before=c.limit();
    c.renderStatAllocation(details);
    const preview=details.children[0].children.find(el=>el.className?.includes('stat-allocation')&&
     el.children[0].children[0].textContent.startsWith('정신 ')).children[0].children[1].textContent;
    assert.equal(c.limit(),before);
    assert(c.investStat('spirit'));
    assert.equal(preview,'최대 MP '+before+' → '+c.limit(),role+' / '+count+' pieces');
   }
  }
 }
});
