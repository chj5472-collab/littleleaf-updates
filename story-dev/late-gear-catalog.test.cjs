'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const classes={
 warrior:{darkKnight:'greatsword',bladeDancer:'dualBlades',paladin:'swordShield'},
 mage:{druid:'staff',elementalMaster:'distanceStaff',scholar:'broom',yokai:'orb'},
 fighter:{qigong:'handWrap',wildcard:'leatherFist',breaker:'ironFist'},
 archer:{shadowArcher:'shortbow',heavyArcher:'longbow',mechanic:'crossbow'}
};
function world(){
 const c={p:{hp:500,mp:500,level:30,story:{chapter:1,journal:{}},map:0},activeCharacterSlot:0,started:true,
  menuOpen:'inventory',MAPS:[],GROUND:574,mobs:[],Story:{ids:{}},Windhaven:{data:{springs:{}}},
  Image:class{async decode(){}},hud(){},save(){return true},refreshMenus(){},maxHP:()=>500,maxMP:()=>500};
 c.window=c;vm.createContext(c);
 for(const f of ['gear/model','gear/ledger','gear/weapon-catalog','gear/first-job-data','gear/first-job-drops','gear/shared-armor',
  'gear/first-job','gear/options','events/last-leaf','events/memory-groves','events/finale','maps/roads30','events/life']){
  vm.runInContext(fs.readFileSync(__dirname+'/dist/'+f+'.js','utf8'),c,{filename:f});
 }
 c.ledger=vm.runInContext('StoryLedger',c);c.currentWeapons=()=>({[c.p.equipment.weapon]:{}});
 return c;
}
for(const [job,paths] of Object.entries(classes))for(const [secondJob,kit] of Object.entries(paths)){
 test(job+' / '+secondJob+' only keeps a compatible weapon through promotion and old save restoration',()=>{
  const c=world(),api=c.LeafFirstJob;
  const pool=[...api.stock,...api.roadStock].filter(it=>it.job===job&&it.slot==='weapon'&&it.level<=30);
  const incompatible=pool.find(it=>it.kit!==kit),matching=pool.find(it=>it.kit===kit);
  assert(incompatible);
  for(const it of [incompatible,matching].filter(Boolean)){
   const p=c.p={job,level:30,hp:500,mp:500,story:{},equipment:{weapon:it.kit,armor:false}};
   const model=c.ledger.session(p,0).model,row=model.receive(it.id);
   assert(api.equip(p,0,'weapon',row.uid));assert.equal(api.load(p).items.weapon.id,it.id);
   const old=JSON.stringify(p.gear);
   p.secondJob=secondJob;p.equipment.weapon=kit;
   const check=()=>{
    const worn=it.kit===kit;
    assert.equal(api.load(p).items.weapon?.id,worn?it.id:undefined);
    assert.equal(api.equipped(p,row),worn);assert.equal(p.equipment.weapon,kit);
    assert.equal(p.gear.firstEquipped.weapon,worn?row.uid:undefined);
    assert(p.gear.inventory.some(r=>r.uid===row.uid&&r.itemId===it.id));
    assert(p.gear.collection.includes(it.id));
   };
   api.load(p,true);assert.equal(JSON.stringify(p.gear),old,'preview must be read-only');
   check();
   p.gear=JSON.parse(old);c.ledger.restore(p);check();
   p.gear=JSON.parse(JSON.stringify(p.gear));c.ledger.restore(p);check();
  }
 });
}
test('all expedition enemies have one catalog row, their own portrait, coins and the active class drop pool',()=>{
 const c=world(),roads=c.LeafRoads;
 assert.equal(roads.monsterBook().length,0);
 c.LeafFinale.install(c.MAPS,c.Story.ids);
 const rows=roads.monsterBook().filter(r=>r.key==='finale');
 assert.equal(rows.length,24);assert.equal(new Set(rows.map(r=>r.id)).size,24);
 assert.equal(rows.filter(r=>r.kind==='boss').length,6);
 assert.equal(new Set(rows.map(r=>r.sprite)).size,24);
 for(const r of rows){
  assert(fs.existsSync(__dirname+'/dist/'+r.sprite));
  const map=c.MAPS[c.Story.ids[r.sources[0].id]],{chapter,stage}=map.finale;
  assert.equal(r.sources[0].level,map.min);assert.equal(r.sources[0].name,map.name);
  assert.equal(r.coins,stage===4?220+45*chapter:7+chapter);
  c.p.map=c.MAPS.indexOf(map);
  const mob={finale:true,monsterId:map.storyId+'_mob',paid:true,alive:false,finaleBoss:stage===4};
  c.mobs=[mob];c.LeafLife.recordKill(mob);
  c.p.story=JSON.parse(JSON.stringify(c.p.story));
  assert.equal(roads.knowledge(c.p,r.id).kills,1);
  for(const [job,paths] of Object.entries(classes))for(const [secondJob,kit] of Object.entries(paths)){
   Object.assign(c.p,{job,secondJob,equipment:{weapon:kit},level:60});
   const drops=roads.getFieldDrops(r);
   assert.equal(drops.length,7);
   const ids=new Set(drops.map(d=>d.id));assert.equal(ids.size,7);
   assert.equal(drops.map(d=>c.LeafFirstJob.get(d.id)).find(it=>it.kit).kit,kit);
   for(let i=0;i<7;i++){
    let first=true;
    const [drop]=c.LeafFirstJob.roll(c.p,0,map,{...mob},()=>first?(first=false,0):(i+.5)/7);
    assert(ids.delete(drop.itemId));
   }
   assert.equal(ids.size,0);
  }
 }
});
