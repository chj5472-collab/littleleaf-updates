'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const createLab = require('./lab.js');
const createLink = require('../equipment-link/story-equipment.js');
const lab = options=>createLab(E,createLink,options);
const E = require('./equipment.js');
const receipt = {history:{knife:{xp:0,coins:0}}};

test('normal report and replay through the unchanged link, no automatic equip',()=>{
  const {link,model,gear}=lab({slot:2});
  const request={quest:'knife',slot:2};
  for (const flags of [{force:true},{replay:true}])
    assert.equal(link.beforeComplete({...request,...flags}),'pass');
  assert.equal(link.beforeComplete({...request,slot:0}),'retry');
  assert.equal(gear.inventory.length,0);
  assert.equal(link.beforeComplete(request),'pass');
  assert.equal(link.beforeComplete(request),'pass');
  assert.equal(gear.inventory.length,1);
  assert.equal(link.bonus(2).attackFlat,0);
  model.equip(gear.inventory[0].uid);
  assert.equal(link.bonus(2).attackFlat,4);
  assert.equal(link.bonus(2,'fighter').attackFlat,0);
  assert.deepEqual(link.bonus(2),{attackFlat:4,attackPct:0,walkPct:0});
});

test('manual backfill requires a valid receipt, never reads level or existing purchases',()=>{
  const s=lab({capacity:1,player:{level:10,xp:78,story:receipt,coins:12}});
  assert.equal(s.gear.inventory.length,0);
  for (const story of [null,{step:99},{force:true},{history:{knife:{xp:1}}},
    {history:{knife:{xp:-1,coins:3}}},{history:{knife:{xp:2,coins:.5}}}])
    assert.equal(s.backfill(story),'ineligible');
  assert.equal(s.open('duncan'),true);
  const item=s.purchase(0);
  assert.equal(s.backfill(receipt),'retry');
  assert.equal(s.link.beforeComplete({quest:'knife',slot:0}),'retry');
  assert.deepEqual(s.model.pending(),[]);
  s.sell(item.uid);
  const coins=s.model.p.coins;
  assert.equal(s.backfill(receipt),'granted');
  assert.equal(s.model.p.xp,78);
  assert.equal(s.model.p.coins,coins);
  assert.equal(s.gear.equipped.blade,null);
  assert.equal(s.backfill(receipt),'alreadyGranted');
  s.sell(s.gear.inventory[0].uid);
  const reloaded=lab({player:JSON.parse(JSON.stringify(s.model.p))});
  assert.equal(reloaded.link.knifeBackfill(reloaded.model.p),false);
  assert.equal(reloaded.backfill(receipt),'alreadyGranted');
  assert.equal(reloaded.gear.inventory.length,0);
  assert.equal(lab().backfill(receipt),'granted');
});

test('all seven route fixtures, F8 exclusion and overflow through the real link',()=>{
  const s=lab({random:()=>0});
  for(const [i,r] of s.routes.entries()){
    assert.deepEqual(s.hunt(i,1,'debug'),{coins:0,bag:0,pending:0});
    assert.deepEqual(s.hunt(i,1),{coins:r.low,bag:1,pending:0});
  }
  assert.deepEqual(s.hunt(6,10),{coins:150,bag:0,pending:10});
  for(const item of s.gear.inventory) assert.notEqual(item.itemId,E.ids[0]);
  const mob={storyMob:true,storyBoss:true,alive:false,level:1,source:'story'};
  const input={...s.routes[6],slot:0,source:'story'};
  const before=s.model.p.coins;
  assert.equal(s.link.defeated(mob,input),true);
  assert.equal(s.link.defeated(mob,input),false);
  assert.equal(s.model.p.coins,before+15);
});

test('single active window, closing does not reenter, notify once, cancellation and cleanup',()=>{
  const s=lab({slot:3}), events=[];
  const off=s.link.onWindowClosed(e=>{
    events.push(e);
    assert.equal(s.model.closeWindow(true),false);
    assert.equal(s.model.openEquipment(),false);
  });
  assert.equal(s.open('hunt'),true);
  assert.equal(s.model.openShop({shop:'camp'}),false);
  assert.equal(s.open('duncan'),false);
  assert.equal(s.close(),true);
  assert.equal(s.close(),false);
  assert.equal(s.model.openShop({shop:'x'}),false);
  assert.equal(s.model.openCompare({quest:'x'}),false);
  for (const shop of ['duncan','camp']) {
    assert.equal(s.open(shop),true);
    assert.equal(s.model.openCompare({quest:'gear'}),false);
    assert.equal(s.close(),true);
  }
  s.open('compare');s.close();
  assert.equal(s.compared,false);
  s.open('compare');s.close(true);
  assert.equal(s.compared,true);
  assert.deepEqual(events,[{slot:3,kind:'equipment'},
    {slot:3,kind:'shop',shop:'duncan'},{slot:3,kind:'shop',shop:'camp'},
    {slot:3,kind:'compare',quest:'gear',compared:false},
    {slot:3,kind:'compare',quest:'gear',compared:true}]);
  off();off();
  s.open('catalog');s.dispose();
  assert.equal(events.length,5);
  assert.equal(s.gear.inventory.length,0);
});

test('two shops, sale, per-character catalog and class change use one coin balance',()=>{
  const s=lab({capacity:14,player:{coins:200}});
  assert.equal(s.purchase(1),null);
  for(const shop of ['duncan','camp']) {
    s.open(shop);
    assert.equal(s.purchase(shop==='duncan'?7:0),null);
    assert.equal(s.stock[shop].length,7);
    for(const index of s.stock[shop]) assert.ok(s.model.equip(s.purchase(index).uid));
    if(shop==='duncan')assert.deepEqual(s.link.bonus(0),{attackFlat:4,attackPct:2,walkPct:1});
    s.close();
  }
  assert.equal(s.model.p.coins,200-s.prices.reduce((a,b)=>a+b));
  assert.equal(s.model.visualMask(),16383);
  assert.deepEqual(s.gear.collection,E.itemIds);
  assert.equal(s.link.bonus(0).attackFlat,6);
  assert.deepEqual(s.link.bonus(0),{attackFlat:6,attackPct:3,walkPct:1});
  s.model.p.job='archer';
  assert.deepEqual(s.link.bonus(0),{attackFlat:0,attackPct:2,walkPct:0});
  assert.equal(s.link.bonus(0).attackFlat,0);
  s.model.unequip('blade');
  assert.ok(s.sell(s.gear.inventory[7].uid));
  assert.deepEqual(s.link.bonus(0),{attackFlat:0,attackPct:2,walkPct:0});
  assert.equal(s.gear.collection.length,14);
});

test('detached sample milestones never add real items, stats or synthetic catalog IDs',()=>{
  const s=lab(), before=JSON.stringify(s.model.p);
  for(const count of [0,7,14,21,28]){
    assert.deepEqual(s.sample(count),{attackPct:count/7,walkPct:0});
    assert.deepEqual(s.sample(count,true),{attackPct:15+count/7,walkPct:10});
  }
  s.model.p.job='archer';
  assert.deepEqual(s.sample(28,true),{attackPct:4,walkPct:0});
  delete s.model.p.job;
  assert.equal(JSON.stringify(s.model.p),before);
});

test('the reward UID alone unlocks resale after manual equip, including a resumed lesson',()=>{
  const a=lab();
  a.open('duncan');
  const other=a.purchase(0);
  a.close();
  const {lesson}=a.startKnife();
  assert.ok(lesson);
  assert.equal(a.startKnife().lesson,null);
  assert.equal(a.sell(lesson.uid),false);
  a.manualEquip(other.uid);
  assert.equal(a.lessonUid,lesson.uid);
  const b=lab({player:JSON.parse(JSON.stringify(a.model.p)),lessonUid:a.lessonUid});
  assert.equal(b.sell(lesson.uid),false);
  assert.ok(b.manualEquip(lesson.uid));
  assert.equal(b.lessonUid,null);
  b.model.unequip('blade');
  assert.equal(b.sell(lesson.uid),true);
  assert.equal(b.gear.claimed['story.knife'],true);
  assert.equal(b.backfill(receipt),'alreadyGranted');
});

test('restored inventory keeps pending UID and shared coins, only active items count',()=>{
  const a=lab({capacity:1,random:()=>0});
  const item=a.model.receive(E.ids[1]);
  a.hunt(6,1);
  const [pending]=a.model.pending();
  const player=JSON.parse(JSON.stringify(a.model.p));
  player.gear.equipped.cape=pending.uid;
  player.gear.inventory.push({...item});
  player.gear.collection.push(item.itemId);
  const b=lab({capacity:1,player,random:()=>assert.fail('no reroll')});
  assert.equal(player.gear.inventory.length,2);
  assert.equal(player.gear.equipped.cape,null);
  assert.deepEqual(player.gear.collection,[item.itemId]);
  assert.equal(b.model.equip(pending.uid),false);
  assert.equal(b.sell(pending.uid),false);
  assert.equal(b.sell(item.uid),true);
  const balance=player.coins;
  assert.equal(b.model.collectPending()[0].uid,pending.uid);
  assert.deepEqual(b.model.pending(),[]);
  assert.deepEqual(player.gear.collection,[item.itemId,pending.itemId]);
  assert.equal(player.coins,balance);
});

test('one ledger and one attack source per model, no accidental cross-version write',()=>{
  const m=E.create({trial:true}), a=E.agreement.create();
  assert.throws(()=>E.create({player:a.p}),/contract/);
  assert.throws(()=>E.agreement.create({player:m.p}),/contract/);
  assert.equal(m.p.adventurerGear,undefined);
  assert.equal(a.p.gear,undefined);
  assert.equal(m.getWeaponAtk,undefined);
  assert.equal(a.getBonuses(0).attackFlat,undefined);
  assert.equal(m.receive('adv_iron_dagger'),null);
  assert.equal(a.receive('iron_dagger'),null);
});

test('steel purchase, duplicate, sale, restore and iron lesson use distinct UIDs',()=>{
 const s=lab({player:{coins:100}});
 s.open('camp');
 const a=s.purchase(7),b=s.purchase(7);
 assert.equal(s.gear.collection.length,1);
 assert.equal(a.itemId,'steel_hunting_knife');
 assert.equal(s.gear.claimed['story.knife'],undefined);
 s.close();
 const {lesson}=s.startKnife();
 assert.ok(s.manualEquip(a.uid));
 assert.equal(s.lessonUid,lesson.uid);
 assert.equal(s.sell(a.uid),false);
 assert.equal(s.sell(b.uid),true);
 const clone=lab({player:JSON.parse(JSON.stringify(s.model.p)),lessonUid:lesson.uid});
 assert.equal(clone.model.visualMask(),129);
 assert.equal(clone.link.bonus(0).attackFlat,6);
 assert.ok(clone.manualEquip(lesson.uid));
 assert.equal(clone.lessonUid,null);
 assert.equal(clone.link.bonus(0).attackFlat,4);
 assert.equal(clone.model.visualMask(),1);
 clone.model.unequip('blade');
 assert.equal(clone.link.bonus(0).attackFlat,0);
 assert.equal(E.appearance(clone.model.visualMask()).weapon,'worn_dagger');
 const off=E.create();
 off.equip(off.receive(a.itemId).uid);
 assert.equal(off.getBonuses(0).attackFlat,0);
});
