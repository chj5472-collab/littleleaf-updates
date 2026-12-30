'use strict';
// Run from story-dev with node --test specialist-equipment.test.cjs.
// Pair the shipped job definitions (not a duplicate weapon table) with
// the real equipment modules. Indexing the loot pool is deterministic;
// this is an eligibility and round-trip test, not a drop-rate measurement.
const assert=require('node:assert/strict'),test=require('node:test');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=path.join(__dirname,'dist');
const definitions=[path.join(__dirname,'../overlay/dist'),source,process.env.GAME,process.env.LEAF_TEST_DIST]
 .filter(Boolean).map(base=>path.join(base,'jobs-data.js')).find(file=>fs.existsSync(file));
assert.ok(definitions,'Set GAME to an assembled runtime if overlay/dist/jobs-data.js is not checked out');
const towns={warrior:'caldeonCity',mage:'stillwater_market',fighter:'emberstep_market',archer:'pinewatch_market'};
function setup(){
 const c={p:null,started:true,activeCharacterSlot:0,GROUND:574,menuOpen:null,MAPS:[{}],
  hud(){},save(){return true},maxMP(){return 500},refreshMenus(){},Image:class{async decode(){}},
  isQiMaster(){return c.p?.secondJob==='qigong'},isBreaker(){return c.p?.secondJob==='breaker'},isWildcard(){return c.p?.secondJob==='wildcard'}};
 c.window=c;vm.createContext(c);
 const run=file=>vm.runInContext(fs.readFileSync(file,'utf8'),c,{filename:path.basename(file)});
 run(definitions);c.maxHP=()=>999;
 for(const file of ['model','ledger','weapon-catalog','first-job-data','first-job-drops','shared-armor','first-job','options','forge','first-workshop','crescent','volley'])
  run(path.join(source,'gear',file+'.js'));
 return {c,api:c.LeafFirstJob,catalog:c.LeafEquipment,...vm.runInContext('({ledger:StoryLedger,jobs:JOBS,currentWeapons,activeJobSkills})',c)};
}
const {jobs}=setup();
const specs=Object.keys(towns).flatMap(job=>Object.keys(jobs[job].advancements).map(second=>[job,second]));
test('all thirteen current promotions have a test case',()=>assert.equal(specs.length,13));
for(const [job,secondJob] of specs)test(job+' / '+secondJob+' native weapons, crafted loadouts, earned gear and merchant stock',t=>{
 const {c,api,catalog,ledger,currentWeapons,activeJobSkills}=setup();
 const kit=api.kitFor({job,secondJob});
 function fresh(){
  c.menuOpen='character';c.MAPS[0]={};
  c.p={job,secondJob,map:0,x:400,y:574,hp:100,mp:200,coins:600000,level:60,story:{},equipment:{weapon:kit,armor:false}};
  ledger.session(c.p,0);return c.p;
 }
 function restore(p){
  const snapshot=a=>JSON.stringify({slots:a.gear.firstEquipped,rows:a.gear.inventory.map(r=>[r.itemId,r.uid]),kit:a.equipment.weapon,
    stats:api.load(a).stats,skills:activeJobSkills()});
  const before=snapshot(p);
  c.p=JSON.parse(JSON.stringify(p));ledger.restore(c.p);ledger.session(c.p,0);
  assert.deepEqual(JSON.parse(snapshot(c.p)),JSON.parse(before));
 }
 fresh();assert.deepEqual(Object.keys(currentWeapons()),[kit]);
 assert.ok(activeJobSkills().length>0);assert.equal(new Set(activeJobSkills()).size,activeJobSkills().length);
 let crafted=0,earned=0,wearable=0;
 for(const lv of [31,35,40,45,50,55,60]){
  const p=fresh(),pool=api.craftPool(p,lv);
  assert.equal(new Set(pool.map(item=>item.slot)).size,7);
  for(const item of pool){
   const row=api.craft(p,0,item.id);assert.ok(row,item.id);
   assert.ok(api.equip(p,0,item.slot,row.uid),item.id);crafted++;
  }
  restore(p);
 }
 for(let chapter=0;chapter<6;chapter++)for(const stage of [1,2,3,4]){
  const p=fresh(),map=c.MAPS[0]={finale:{chapter,stage}},pool=api.expeditionPool(p,chapter,stage);
  assert.equal(pool.length,7);c.menuOpen='inventory';
  // Seven distinct drop events. Guardians favor unseen pieces first.
  for(const [i,item] of pool.entries()){
   const seq=[0,stage===4?0:(i+.5)/pool.length];
   const enemy={paid:true,alive:false,finale:true,finaleBoss:stage===4};
   const [loot]=api.roll(p,0,map,enemy,()=>seq.shift());
   assert.equal(loot?.itemId,item.id);
   const row=ledger.collectGear(p,0,loot);assert.ok(row);
   assert.ok(api.equip(p,0,item.slot,row.uid),item.id);earned++;
  }
  restore(p);
 }
 const p=fresh(),{model}=ledger.session(p,0),scene=towns[job],shop=job==='warrior'?'windhaven_weapon':scene+'_weapon';
 assert.ok(model.openShop({shop,scene}));
 const stock=api.tradeStock.filter(item=>catalog.stockedBy(shop,item.id,scene,p));
 for(const item of stock){
  const row=model.buy(item.id,api.offer(item.id).buy);assert.ok(row);
  assert.ok(p.gear.collection.includes(item.id));
  const previous=p.gear.firstEquipped?.weapon;
  const canWear=api.get(item.id,p).kit===kit;
  assert.equal(api.equip(p,0,'weapon',row.uid),canWear,item.id);
  assert.equal(p.equipment.weapon,kit);
  assert.equal(p.gear.firstEquipped?.weapon,canWear?row.uid:previous);
  if(canWear)wearable++;
 }
 // A scholar's broom is the level 30 book conversion, not a starting-town offer.
 if(secondJob!=='scholar')assert.ok(wearable>0);
 if(job==='warrior'){assert.equal(stock.length,15);assert.equal(wearable,5)}
 restore(p);assert.equal(crafted,49);assert.equal(earned,168);
 t.diagnostic('crafted '+crafted+', drops '+earned+', wearable shop weapons '+wearable+'/'+stock.length);
});
