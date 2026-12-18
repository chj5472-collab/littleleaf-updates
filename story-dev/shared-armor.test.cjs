'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function fixture(){
 const host={Image:class{decode(){return Promise.resolve()}},portraitLayer(){},custom:{gender:'male'},activeCharacterSlot:1,
  p:{job:'warrior',equipment:{weapon:'swordShield',armor:true},gear:{inventory:[]},coins:100}};
 host.window=host;
 for(const name of ['hat-fit','shared-armor','warrior-sets','warrior-field']){
  vm.runInNewContext(fs.readFileSync(__dirname+'/dist/gear/'+name+'.js','utf8'),host);
 }
 return host;
}
test('51 unique non-weapons and six distinct three-piece outfits',()=>{
 const a=fixture().LeafSharedArmor;
 assert.equal(new Set(a.items.map(it=>it.id)).size,51);
 assert.equal(a.items.length,51);
 assert.deepEqual(Array.from(a.groups,g=>a.items.filter(it=>it.group===g).length),[3,3,3,3,3,3,20,8,5]);
 a.items.forEach((it,i)=>{
  assert.equal(it.index,i);
  assert.ok(['hat','shirt','pants','gloves','boots','cape'].includes(it.slot));
  assert.ok(a.outfit([it.id]));
 });
 for(let i=0;i<18;i+=3)assert.equal(Object.keys(a.outfit(a.items.slice(i,i+3).map(it=>it.id))).length,3);
 assert.equal(a.outfit(['iron_dagger']),null);
 assert.equal(a.outfit([a.items[0].id,a.items[3].id]),null);
});
test('four first jobs preview and clear without writing player data',async()=>{
 const h=fixture(),w=h.LeafSharedWear;
 for(const job of ['warrior','archer','fighter','mage']){
  h.p.job=job;
  const before=JSON.stringify(h.p);
  for(const item of h.LeafSharedArmor.items){
   assert.ok(await w.show([item.id]));
   assert.equal(w.current()[item.slot],item);
  }
  for(const [id] of h.LeafWarriorSets.sets){
   assert.ok(await w.showSet(id,job));
   assert.equal(Object.keys(w.current().set).length,6);
   assert.equal(w.current().set.weapon,undefined);
  }
  assert.ok(await w.show([]));assert.equal(w.current(),null);
  assert.equal(JSON.stringify(h.p),before);
 }
});
test('invalidate on slot, sex, actor, class and advancement, cancel pending loads',async()=>{
 const h=fixture(),w=h.LeafSharedWear,ids=[h.LeafSharedArmor.items[0].id];
 for(const change of [()=>h.activeCharacterSlot++,()=>h.custom.gender='female',()=>h.p={...h.p},()=>h.p.job='mage',()=>h.p.secondJob='x']){
  assert.ok(await w.show(ids));change();assert.equal(w.current(),null);
 }
 assert.equal(await w.show(ids),false);
 h.p.secondJob=null;
 const pending=w.show(ids);await w.show(null);assert.equal(await pending,false);
 assert.equal(w.current(),null);
});
