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
test('eight first-job sets, mixed outfits and job restrictions',async()=>{
 const h=fixture(),a=h.LeafSharedArmor,w=h.LeafSharedWear;
 assert.equal(a.exclusive.length,48);
 assert.equal(new Set([...a.items,...a.exclusive].map(x=>x.id)).size,99);
 for(const job of ['warrior','mage','archer','fighter']){
  h.p.job=job;
  const own=a.exclusive.filter(x=>x.job===job);
  assert.equal(own.length,12);
  const sets=new Set(own.map(x=>x.set));
  assert.equal(sets.size,2);
  for(const set of sets){
   const ids=own.filter(x=>x.set===set).map(x=>x.id);
   assert.equal(ids.length,6);
   assert.ok(await w.show(ids));assert.equal(Object.keys(w.current()).length,6);
   assert.equal(w.current().weapon,undefined);
   const mixed=ids.slice(0,3).concat(a.items.slice(9,12).map(x=>x.id));
   assert.ok(await w.show(mixed));assert.equal(w.current().cape.set,'storm');
   assert.equal(w.current().hat.set,set);
   const saved=w.current();
   for(const it of a.exclusive.filter(x=>x.job!==job))assert.equal(await w.show([it.id]),false);
   assert.equal(saved,w.current());
   assert.equal(await w.show([ids[0],a.items[0].id]),false);
   assert.ok(await w.show([]));assert.equal(w.current(),null);
  }
 }
});
