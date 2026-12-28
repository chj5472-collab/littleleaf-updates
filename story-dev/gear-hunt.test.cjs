'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),vm=require('node:vm');
const createLab=require('../prototypes/starter-wardrobe/lab.js');
function context(){
 const w=vm.createContext({atob,Path2D:class {}});
 w.window=w;
 for(const file of ['model','prologue-data','prologue','story-outfit'])
  vm.runInContext(fs.readFileSync(path.join(__dirname,'dist/gear',file+'.js'),'utf8'),w);
 return w;
}
test('four choices per part agree across all 16,384 combinations, ledger reload and bare-hand cutscenes',()=>{
 const w=context(),E=w.LeafEquipment,player={coins:42,equipment:{weapon:'class'}};
 const model=E.create({player,trial:true});
 assert.equal(E.itemIds.length,14);
 assert.equal(new Set(E.allIds).size,21);
 assert.equal(w.PrologueParts.huntSlots.length,7);
 for(const id of E.allIds)assert.ok(model.receive(id));
 const masks=new Set();
 for(let n=0;n<4**7;n++){
  let mask=0;
  for(let j=0;j<7;j++)mask|=[0,1,129,16385][(n>>(2*j))&3]<<j;
  masks.add(mask);
  assert.equal(model.select(mask),mask&127);
  assert.equal(model.visualMask(),mask);
  assert.equal(w.LeafStoryOutfit.maskOf(player),mask);
  const weapon=['worn_dagger','iron_dagger','steel_hunting_knife','amethyst_fang'][n&3];
  assert.equal(E.appearance(mask).weapon,weapon);
  for(const motionId of ['sleep','wake','palm'])assert.equal(E.appearance(mask,{motionId}).weapon,null);
 }
 assert.equal(masks.size,4**7);
 const restored=E.create({player:JSON.parse(JSON.stringify(player)),trial:true});
 assert.equal(restored.visualMask(),127*16385);
 assert.deepEqual({...restored.getBonuses(0)},{attackFlat:6,attackPct:3,walkPct:0});
 assert.deepEqual(player.equipment,{weapon:'class'});
 assert.equal(player.coins,42);
 restored.p.job='mage';
 assert.equal(w.LeafStoryOutfit.maskOf(restored.p),0);
 assert.equal(restored.visualMask(),0);
 assert.deepEqual({...restored.getBonuses(0)},{attackFlat:0,attackPct:3,walkPct:0});
});
test('lab assigns one new part per route without changing existing drops, stock or F8 debug spawns',()=>{
 const w=context(),E=w.LeafEquipment;
 const lab=createLab(E,w.createStoryEquipmentLink,{random:()=>0});
 assert.deepEqual(Array.from(lab.routes,r=>r.scene),['farm','hill','wind','training','mushroom','crystal','cave']);
 const original=E.trialDrops();
 for(const [i,slot] of [1,3,2,4,5,6,0].entries()){
  const id=E.huntIds[slot];
  assert.deepEqual({...lab.routes[i]},{...original[i],itemId:id});
  assert.ok(E.itemIds.includes(original[i].itemId));
  assert.deepEqual(lab.hunt(i,1,'debug'),{coins:0,bag:0,pending:0});
  assert.equal(lab.hunt(i,1).bag,1);
  const row=lab.model.bag().at(-1);
  assert.equal(row.itemId,id);
  assert.ok(lab.model.equip(row.uid));
 }
 assert.equal(lab.model.visualMask(),127*16385);
 assert.deepEqual({...lab.model.getBonuses(0)},{attackFlat:8,attackPct:2,walkPct:2});
 assert.equal(lab.hunt(6,1).pending,1);
 assert.equal(lab.gear.collection.length,7);
 assert.equal(lab.model.equip(lab.model.pending()[0].uid),false);
 for(const shop of ['duncan','camp']){
  assert.ok(lab.model.openShop({shop}));
  const before=JSON.stringify(lab.model.p);
  for(const id of E.huntIds)assert.equal(lab.model.buy(id,1),null);
  assert.equal(JSON.stringify(lab.model.p),before);
  lab.model.closeWindow();
 }
 assert.deepEqual(E.trialDrops(),original);
 lab.dispose();
});
test('hunt IDs cannot be purchased even with free bag space and a valid shop quote',()=>{
 const w=context(),E=w.LeafEquipment,model=E.create({coins:100});
 assert.ok(model.openShop({shop:'camp'}));
 for(const id of E.huntIds)assert.equal(model.buy(id,1),null);
 assert.equal(model.p.coins,100);
 assert.equal(model.bag().length,0);
 assert.equal(model.buy(E.campIds[0],48),null);model.closeWindow();assert.ok(model.openShop({shop:'windhaven_weapon'}));assert.ok(model.buy(E.campIds[0],48));
 assert.equal(model.p.coins,52);
});
