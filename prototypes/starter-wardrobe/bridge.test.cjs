'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const E=require('./equipment.js'),connect=require('./bridge.cjs');
test('trial weapon attack is counted once, receipt check does not add a legacy save field',()=>{
  const model=E.create({trial:true}),link=connect(model);
  const story={history:{knife:{xp:75,coins:15}}};
  assert(!link.eligible({id:'gate'}));
  assert(link.eligible(story));
  assert.equal(link.beforeComplete({slot:0,quest:'knife'}),'pass');
  assert(!link.eligible(story));
  assert.equal(model.p.gear.equipped.blade,null);
  assert.equal(model.p.gear.inventory.length,1);
  assert.equal(model.p.gear.inventory[0].itemId,'iron_dagger');
  assert(model.equip(model.p.gear.inventory[0].uid));
  assert.equal(model.p.adventurerGear,undefined);
  assert.equal(model.p.coins,0);
  assert.deepEqual(link.bonuses(0,null),{attackFlat:4,attackPct:0,walkPct:0});
  assert.equal(link.bonuses(0,'warrior').attackFlat,0);
});
test('all seven trial routes, coin bounds, boss, duplicate kills and F8',()=>{
  const choices=Object.fromEntries(E.trialDrops().map(row=>[row.scene,'straw_hat']));
  for(const route of E.trialDrops(choices))for (const roll of [0,.999999]) {
    const lab=E.create({drops:E.trialDrops(choices),random:()=>roll});
    const l=connect(lab);
    const context={...route,slot:0,source:'story',kind:'basic'};
    const mob={alive:false,storyMob:true,source:'story',storyBoss:route.boss,level:1};
    assert(!l.defeated({...mob,source:'debug'},context));
    assert(!l.defeated(mob,{...context,source:'debug'}));
    assert(!l.defeated(mob,{...context,dropLevel:99}));
    assert.equal(lab.p.coins,0);
    assert(l.defeated(mob,context));
    assert(!l.defeated(mob,context));
    assert.equal(lab.p.coins,roll?route.high:route.low);
    assert.equal(lab.p.gear.inventory.length,roll<route.chance?1:0);
  }
});
test('no tutorial dagger in loot; cap each source before adding collection',()=>{
  const drops=E.trialDrops({cave:'iron_dagger'});
  const model=E.create({drops,trial:true,stats:{straw_hat:{attackPct:30,walkPct:30}}});
  const event={slot:0,source:'story',...drops.find(r=>r.boss)};
  assert.equal(model.onDefeat(event).item,null);
  E.ids.forEach(id=>model.receive(id));
  model.select(127);
  assert.deepEqual(model.getBonuses(0),{attackFlat:4,attackPct:16,walkPct:10});
  assert.deepEqual([0,6,7,14,21,28,35].map(E.milestone),[0,0,1,2,3,4,4]);
  const after=E.create({trial:true,job:'warrior'});
  E.ids.forEach(id=>after.receive(id));
  after.select(127);
  assert.deepEqual(after.getBonuses(0),{attackFlat:0,attackPct:1,walkPct:0});
});
test('one window at a time, cancel vs confirm, notify once, unsubscribe',()=>{
  const model=E.create(),l=connect(model),events=[];
  const off=l.onWindowClosed(e=>events.push(e));
  const action={scene:'training',quest:'gear',target:'leon'};
  assert(l.interact(action));
  assert(!l.openEquipment());
  assert(l.close());assert(!l.close());
  assert.equal(l.beforeComplete(events[0]),'compare');
  assert(l.interact(action));l.close(true);
  assert.equal(l.beforeComplete(events[1]),'pass');
  assert(l.interact({scene:'camp',target:'camp'}));l.close();
  assert.deepEqual(events[2],{slot:0,kind:'shop',shop:'camp'});
  assert(l.interact({scene:'village',target:'duncan'}));l.close();
  assert.equal(events[3].shop,'duncan');
  off();assert(l.openEquipment());l.close();assert.equal(events.length,4);
});
