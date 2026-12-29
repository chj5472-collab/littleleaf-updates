'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const id='mage_basic_30_spellbook';
const kits={warrior:{darkKnight:'greatsword',paladin:'swordShield',bladeDancer:'dualBlades'},
 mage:{elementalMaster:'distanceStaff',druid:'staff',yokai:'orb',scholar:'broom'},
 archer:{heavyArcher:'longbow',shadowArcher:'shortbow',mechanic:'crossbow'},
 fighter:{qigong:'handWrap',breaker:'ironFist',wildcard:'leatherFist'}};
function setup(job='mage'){
 const p={level:30,job,hp:100,mp:100,map:0,story:{},equipment:{weapon:null,armor:false}};
 const c={p,started:true,activeCharacterSlot:0,menuOpen:'character',MAPS:[{storyId:'vowelspring_boss',journey:{job:'mage',i:6,key:'vowelspring',part:3}}],
  save(){},hud(){},maxHP:()=>500,maxMP:()=>500,refreshMenus(){},currentArmor:()=>true,
  currentWeapons:()=>c.p.secondJob?{[kits[c.p.job][c.p.secondJob]]:{}}:{spellbook:{},staff:{},distanceStaff:{},orb:{}},
  Image:class{naturalWidth=128;async decode(){}}};
 c.window=c;vm.createContext(c);
 for(const name of ['model','ledger','weapon-catalog','first-job-data','first-job-drops','shared-armor','first-job','options']){
  vm.runInContext(fs.readFileSync(__dirname+'/dist/gear/'+name+'.js','utf8'),c,{filename:name+'.js'});
 }
 const ledger=vm.runInContext('StoryLedger',c),api=c.LeafFirstJob;
 ledger.session(p,0);
 const receive=item=>ledger.session(c.p,0).model.receive(item.id,false);
 const reload=()=>{c.p=JSON.parse(JSON.stringify(c.p));ledger.restore(c.p);assert(ledger.session(c.p,0));return c.p};
 return {p,api,c,ledger,receive,reload};
}
test('Lv.30 promotion retains the collected book UID, options, set bonus and old preset across reload',()=>{
 const {p,c,api,receive,reload}=setup(),book=api.get(id),price=api.offer(id).sell;
 const parts=api.roadStock.filter(it=>it.job==='mage'&&it.level===30&&(!it.kit||it.kit==='spellbook'));
 const rows=parts.map(receive),weapon=rows.find(r=>r.itemId===id);
 assert(c.LeafOptions.acquired(weapon,'drop',()=>.2,3));weapon.enhance=2;
 c.LeafEquipment.rememberGrade(p.gear,weapon);
 p.level=29;assert.equal(api.equip(p,0,'weapon',weapon.uid),false);
 p.level=30;for(const [i,it] of parts.entries())assert(api.equip(p,0,it.slot,rows[i].uid));
 assert.equal(api.load(p).items.weapon,book);assert.equal(api.detail(p,weapon).title,'아르카나 현자의 마법서');
 assert.equal(p.equipment.weapon,'spellbook');assert.equal(api.load(p).counts.basic_30,7);
 const stats={...api.load(p).stats},inventory=JSON.stringify(p.gear.inventory);
 assert.equal(api.preset(p,0,0,'store','null'),'');
 const old=JSON.stringify(p.gear.firstPresets[0]);
 p.secondJob='scholar';p.equipment.weapon='broom';
 const broom=api.get(id);
 assert.equal(book.kit,'spellbook');assert.equal(broom.kit,'broom');assert(api.usable(p,book));
 assert.equal(broom.name,'아르카나 현자의 마법 빗자루');assert.equal(api.detail(p,weapon).title,broom.name);
 assert.equal(api.offer(id).sell,price);assert.equal(api.offer(id).item,broom);
 for(const catalog of [api.tradeStock,api.roadStock]){
  assert.equal(catalog.filter(it=>it.id===id).length,1);assert.equal(catalog.find(it=>it.id===id),broom);
 }
 assert.equal(api.load(p).visible.weapon,broom);assert.equal(api.load(p).counts.basic_30,7);
 assert.deepEqual({...api.load(p).stats},stats);assert.equal(JSON.stringify(p.gear.inventory),inventory);
 const saved=reload();
 assert.equal(saved.gear.firstEquipped.weapon,weapon.uid);assert.equal(saved.gear.collection.filter(x=>x===id).length,1);
 assert.deepEqual({...api.load(saved).stats},stats);
 const copy=saved.gear.inventory.find(r=>r.itemId===id);
 assert.deepEqual(JSON.parse(JSON.stringify(copy.options)),JSON.parse(JSON.stringify(weapon.options)));assert.equal(copy.enhance,2);
 assert(api.equip(saved,0,'weapon',null));assert.equal(saved.equipment.weapon,'broom');
 assert.equal(api.load(saved).counts.basic_30,6);assert.equal(api.stat(saved,'attackPct'),stats.attackPct-1-copy.options.reduce((n,line)=>n+(line.attackPct||0),0));
 assert(api.comparison(saved,copy).some(([label])=>label.includes('7세트 ＋ 활성')));
 assert(api.equip(saved,0,'weapon',copy.uid));assert.equal(api.preset(saved,0,1,'store','null'),'');
 assert.equal(saved.gear.firstPresets[1].weapon,'broom');
 assert(api.equip(saved,0,'weapon',null));assert.equal(api.preset(saved,0,0,'apply',old),'');
 assert.equal(JSON.stringify(saved.gear.firstPresets[0]),old);
 assert.equal(saved.equipment.weapon,'broom');assert.equal(saved.gear.firstEquipped.weapon,weapon.uid);
 const fake=JSON.parse(old);fake.pieces[1].uid='not-the-same-copy';
 assert(api.inspectPreset(saved,fake).error);
 assert.equal(api.load(reload()).counts.basic_30,7);
});
for(const [job,promotions] of Object.entries(kits))for(const [secondJob,kit] of Object.entries(promotions)){
 test(job+' · '+secondJob+' has exactly one eligible weapon and seven wearable basic pieces at Lv.30',()=>{
  const {api,p,receive,reload}=setup(job);p.secondJob=secondJob;p.equipment.weapon=kit;
  const pool=(job==='warrior'?api.stock:api.roadStock).filter(it=>it.level===30&&api.usable(p,it));
  assert.equal(pool.length,7);assert.equal(pool.find(it=>it.kit).kit,kit);
  for(const item of pool)assert(api.equip(p,0,item.slot,receive(item).uid));
  assert.equal(api.load(p).counts.basic_30,7);assert.equal(api.stat(p,'attackPct'),api.plan(api.load(p).items.gloves).stat.value+1);
  assert.equal(p.equipment.weapon,kit);assert.equal(api.load(reload()).items.weapon.kit,kit);
 });
}
test('scholar rematches keep the original drop ID, with broom art for both the basic and expedition gear',async()=>{
 const {api,p,c,ledger}=setup();p.secondJob='scholar';p.equipment.weapon='broom';
 const map=c.MAPS[0],mob={paid:true,alive:false,road:true,source:map.journey.key,roadMap:map.storyId,roadSlot:0,roadBoss:true,roadRematch:true};
 const pool=api.roadStock.filter(it=>it.level===30&&it.job===p.job);
 const rolls=[.249,(pool.findIndex(it=>it.id===id)+.5)/pool.length];
 const [drop]=api.roll(p,0,map,mob,()=>rolls.shift());
 assert.equal(drop.itemId,id);
 const row=ledger.collectGear(p,0,drop);
 assert(api.equip(p,0,'weapon',row.uid));assert.equal(p.equipment.weapon,'broom');
 for(const level of [30,31,35,40,45,50,55,60]){
  p.level=level;
  const item=level===30?api.get(id):api.craftPool(p,level).find(it=>it.kit);
  assert.equal(item.kit,'broom');assert.match(item.name,/마법 빗자루/);
  await api.weaponIcons(item);
  const paths=[];api.draw({drawImage(image){paths.push(image.src)}},item,0,0,96);
  assert.deepEqual(paths,['assets/scholar/flight-icon.webp']);
  if(level>30)assert(api.equip(p,0,'weapon',api.craft(p,0,item.id).uid));
  assert.equal(api.load(p).items.weapon,item);assert.equal(p.equipment.weapon,'broom');
 }
});
test('the conversion is actor-scoped, never upgrades an earlier book, or replaces an adventurer weapon',()=>{
 const {api,p,c,receive}=setup(),book=api.get(id),old=api.get('mage_basic_25_spellbook');
 const starter=api.piece('iron_dagger');
 const dagger=receive(starter),oldBook=receive(old);
 assert(api.equip(p,0,'weapon',dagger.uid));assert.equal(api.load(p).items.weapon,starter);
 assert(api.equip(p,0,'weapon',oldBook.uid));assert.equal(api.preset(p,0,0,'store','null'),'');
 const mage={...p,gear:JSON.parse(JSON.stringify(p.gear)),equipment:{...p.equipment}};
 p.secondJob='scholar';p.equipment.weapon='broom';
 assert(!api.load(p).items.weapon);assert(!api.usable(p,old));assert(!api.usable(p,starter));
 assert(api.inspectPreset(p,p.gear.firstPresets[0]).error);
 assert.equal(api.get(id,mage),book);assert.equal(api.piece(id,mage),book);
 assert.equal(api.get(id).kit,'broom');assert(!api.usable(p,{...book}));
 assert(p.gear.inventory.some(r=>r.uid===dagger.uid));assert(!api.eligible({job:null}));
 c.p=mage;assert.equal(api.get(id),book);assert.equal(api.offer(id).item,book);assert.equal(api.get(id,p).kit,'broom');
 assert.equal(api.load(mage).items.weapon,old);assert.equal(mage.equipment.weapon,'spellbook');
});
