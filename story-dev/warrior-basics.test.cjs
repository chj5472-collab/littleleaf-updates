'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const ctx=vm.createContext({Image:class{decode(){return Promise.resolve()}}});
ctx.window=ctx;
for(const file of ['model','shared-armor','weapon-catalog','first-job-data','first-job-drops','first-job'])
 vm.runInContext(fs.readFileSync(__dirname+'/dist/gear/'+file+'.js','utf8'),ctx);
const {LeafFirstJob:F,LeafEquipment:E,LeafSharedArmor:A}=ctx;
test('전사 일반 장비 다섯 단계와 공용 세트 보존',()=>{
 const size=require('./check-map.cjs').dimensions(__dirname+'/dist/gear/warrior-basics.webp');
 assert.deepEqual(size,[864,480]);
 assert.equal(F.stock.length,45);
 for(const key of ['name','id','rect'])assert.equal(new Set(F.stock.map(it=>String(it[key]))).size,45);
 for(const level of [10,15,20,25,30]){
  const rows=Array.from(F.stock).filter(it=>F.plan(it).level===level);
  assert.deepEqual(rows.map(it=>it.kit||it.slot),['greatsword','dualBlades','swordShield','hat','shirt','pants','gloves','boots','cape']);
  rows.forEach((it,i)=>{
   assert.equal(it.job,'warrior');assert.equal(F.get(it.id),it);
   assert.equal(F.plan(it).rarity,'common');assert.deepEqual(Array.from(F.plan(it).setEffects,x=>[x.count,x.text]),[[7,'공격력 +1%']]);
   assert.deepEqual(Array.from(it.rect),[96*i,96*(level-10)/5,96,96]);
  });
 }
 const sets=A.items.filter(it=>it.set);
 assert.equal(sets.length,18);
 for(const key of new Set(sets.map(it=>it.set)))assert.equal(sets.filter(it=>it.set===key&&!it.job).length,3);
});
test('칼데온 무기·방어구 거래와 기존 기록 복원',()=>{
 const p={coins:100000,level:10},m=E.create({player:p,capacity:50});
 const old=m.receive('shared_plume');assert(old);
 for(const it of F.stock){
  const {buy,sell,shop}=F.offer(it.id);
  assert(buy>=1000&&buy<=3100);assert.equal(sell,Math.round(buy*.15));
  assert.equal(shop,it.kit?'windhaven_weapon':'windhaven_armor');
  assert(!E.stockedBy(shop,it.id,'windhaven'));
  assert(m.openShop({shop,scene:'caldeonCity'}));
  assert(!m.buy(old.itemId,1000));
  assert(m.buy(it.id,buy));m.closeWindow();
 }
 const restored=E.create({player:JSON.parse(JSON.stringify(p))});
 assert.equal(restored.bag().length,46);assert.equal(restored.p.gear.collection.length,46);
 assert(restored.sell(old.uid,F.offer(old.itemId).sell));
 assert(restored.p.gear.collection.includes(old.itemId));
});
test('칼데온 전사 장비는 10레벨 가격에서 5레벨마다 400코인씩 오른다',()=>{
 const base={weapon:1500,hat:1050,shirt:1200,pants:1100,gloves:1000,boots:1000,cape:1100};
 const extra=new Map([[10,0],[15,400],[20,800],[25,1200],[30,1600]]);
 for(const it of F.stock){
  assert.equal(F.offer(it.id).buy,base[it.slot]+extra.get(F.plan(it).level),it.name);
 }
});
