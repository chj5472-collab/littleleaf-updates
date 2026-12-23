'use strict';
// Exercise the actual development adapter, independently of F8 sample prices and rolls.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
function setup(){
 const ctx=vm.createContext({StoryField:{},xpToNextLevel:()=>100,Math:Object.create(Math)});
 ctx.window=ctx;
 for(const file of ['model','options','forge','ledger'])vm.runInContext(read('dist/gear/'+file+'.js'),ctx);
 const story=vm.runInContext(read('story.js')+'\n;Story',ctx);
 return {ctx,story,ledger:vm.runInContext('StoryLedger',ctx)};
}
test('all adventurer fields share 21 equally likely pieces within each field rate',()=>{
 const {ctx,ledger}=setup(),E=ctx.LeafEquipment;
 for(const [scene,percent] of Object.entries({farm:5,hill:5,wind:7,mushroom:5,crystal:5,mistVale:5,mapleDusk:6,whisperWood:7,darkSanctum:8})){
  const player={level:10,story:{}},counts=Object.fromEntries(E.allIds.map(id=>[id,0]));
  for(let i=0;i<2100;i++){
   const item=ledger.fieldGear(player,0,scene,(i+.5)/2100);
   if(item)counts[item.itemId]++;
  }
  assert.equal(Object.keys(counts).length,21);
  for(const n of Object.values(counts))assert.equal(n,percent,scene);
  assert(!ledger.fieldGear(player,0,scene,percent/100));
 }
});
test('live kill objectives pay once, restrict pickup to owner and keep Robin pants separate',()=>{
 const {ctx,story,ledger}=setup();
 for(const [id,low,high] of [['grass',1,2],['stone',0,0],['patrol',2,4]]){
  const q=story.stages.find(s=>s.id===id);
  for(const roll of [0,.999]){
   const player={level:q.lv,story:{id,status:'active',count:0,history:{}}};
   const mob={monsterId:'grass_slime',storyMob:true,source:'story',alive:false};
   const kind=id==='stone'?'rock':'basic';
   ctx.Math.random=()=>roll;
   assert(!ledger.defeat(player,0,{...mob,source:'debug'},q,kind));
   const loot=ledger.defeat(player,0,mob,q,kind);
   assert(!ledger.defeat(player,0,mob,q,kind));
   assert.equal(loot.coins??0,roll?high:low);
   if(id==='stone'){
    assert.equal(loot.item.itemId,'farm_pants');assert.equal(!!loot.extra,!roll);
    player.story.count=1;assert(!ledger.defeat(player,0,{...mob},q,kind).item);
   }else assert.equal(!!loot.item,!roll);
   if(loot.item){
    assert(!ledger.collectGear(player,1,loot.item));
    assert.equal(ledger.collectGear(player,0,loot.item).itemId,loot.item.itemId);
    assert(!ledger.collectGear(player,0,loot.item));assert.equal(player.gear.inventory.length,1);
   }
  }
 }
});
