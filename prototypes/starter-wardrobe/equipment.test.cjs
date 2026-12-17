'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('./equipment.js');
const request = {slot:0, rewardKey:'story.knife', quantity:1};
const zero = {attackFlat:0,attackPct:0,walkPct:0};
const stats = {iron_dagger:{attackFlat:3}};
const event = {slot:0, scene:'hill', quest:'stone', source:'story', monsterId:'grass_slime',
  level:1, dropLevel:2, boss:false};
const drops = [{...event, itemId:'cotton_gloves',chance:1,coins:4}];

test('default appearance is not an owned or collectible item', () => {
  const lab = E.create({stats});
  assert.deepEqual(Object.keys(lab.p.gear).sort(),['claimed','collection','equipped','inventory','version']);
  assert.equal(lab.p.gear.version,1);
  assert.equal(E.appearance(lab.equippedMask()).weapon,'worn_dagger');
  assert.equal(E.defaultBlade.name,'낡은 단검');
  for (const prop of ['sellable','dismantlable','collectible']) assert.equal(E.defaultBlade[prop],false);
  assert.equal(lab.receive('worn_dagger'),null);
  assert.equal(lab.equip(null),false);
  assert.deepEqual(lab.p.gear.inventory,[]);
  assert.deepEqual(lab.p.gear.collection,[]);
  assert.deepEqual(lab.getBonuses(0),zero);
});

test('one quest grant, direct equip, unequip, no slot leakage or force/replay grant', () => {
  const lab = E.create({stats});
  for (const patch of [{force:true},{replay:true},{slot:1},{quantity:2},{rewardKey:'knife'}]) {
    assert.equal(lab.grantOnce({...request,...patch}),'retry');
  }
  assert.equal(lab.p.gear.inventory.length,0);
  assert.equal(lab.grantOnce(request),'granted');
  const {gear}=lab.p;
  assert.equal(gear.claimed['story.knife'],true);
  assert.equal(lab.grantOnce(request),'alreadyGranted');
  assert.equal(gear.inventory.length,1);
  assert.equal(gear.inventory[0].itemId,'iron_dagger');
  assert.equal(gear.equipped.blade,null);
  assert.deepEqual(lab.getBonuses(0),zero);
  assert(lab.equip(gear.inventory[0].uid));
  assert.equal(lab.getBonuses(0).attackFlat,3);
  assert.deepEqual(lab.getBonuses(1),zero);
  assert(lab.unequip('blade'));
  assert.equal(E.appearance(lab.equippedMask()).weapon,'worn_dagger');
  assert.deepEqual(lab.getBonuses(0),zero);
  assert.deepEqual(gear.collection,['iron_dagger']);
  assert.equal(E.create().grantOnce(request),'granted');
});

test('purchase does not consume the story grant and a full bag is retriable', () => {
  const a=E.create({capacity:1}), b=E.create({capacity:2});
  a.receive('straw_hat');
  assert.equal(a.grantOnce(request),'retry');
  assert.deepEqual(a.p.gear.claimed,{});
  a.p.gear.inventory.pop();
  assert.equal(a.grantOnce(request),'granted');
  b.receive('iron_dagger');
  assert.equal(b.grantOnce(request),'granted');
  assert.notEqual(b.p.gear.inventory[0].uid,b.p.gear.inventory[1].uid);
  assert.deepEqual(b.p.gear.collection,['iron_dagger']);
});

test('sleep, wake, palm and per-frame overrides do not change slots, inventory or stats', () => {
  const lab=E.create({stats});
  E.ids.forEach(id=>lab.receive(id));
  for(let bits=0;bits<128;bits++) {
    assert.equal(lab.select(bits),bits);
    const saved=JSON.stringify(lab.p),bonus=lab.getBonuses(0);
    const visible=E.appearance(bits);
    for(const frame of [{motionId:'sleep'}, {motionId:'wake'}, {motionId:'palm'},
      {motionId:'unlisted',weaponVisible:false}, {guard:null}]) {
      const r=E.appearance(lab.equippedMask(),frame);
      assert.deepEqual(r,{mask:bits,weaponVisible:false,weapon:null});
      assert.deepEqual(lab.getBonuses(0),bonus);
      assert.equal(JSON.stringify(lab.p),saved);
    }
    assert.deepEqual(E.appearance(bits,{motionId:'idle'}),visible);
    assert.equal(visible.weapon,bits&1?'iron_dagger':'worn_dagger');
  }
});

test('flat, equipment, set and catalog effects contribute exactly once', () => {
  const set={id:'test-set',requires:['straw_hat','iron_dagger'],bonus:{attackPct:4,walkPct:1}};
  const entry={id:'test-page',requires:['iron_dagger'],bonus:{attackPct:2,walkPct:1}};
  const a=E.create({stats:{...stats,straw_hat:{attackPct:1,walkPct:2}},sets:[set,set],collections:[entry,entry]});
  const knife=a.receive('iron_dagger');
  knife.options.push({attackFlat:1});
  a.equip(knife.uid);
  a.equip(a.receive('straw_hat').uid);
  for(let i=0;i<3;i++)assert.deepEqual(a.getBonuses(0),{attackFlat:4,attackPct:7,walkPct:4});
  a.select(0);
  assert.deepEqual(a.getBonuses(0),{...zero,attackPct:2,walkPct:1});
});

test('use dropLevel and scene, exclude debug, pay one event once through p.coins', () => {
  let rolls=0;
  const a=E.create({drops,coins:7,random:()=>{rolls++;return 0}});
  for (const patch of [{source:'debug'},{source:undefined},{slot:4},{scene:'farm'},
    {monsterId:'crystal_slime'},{quest:'grass'},{dropLevel:1},{dropLevel:undefined},{boss:true}]) {
    assert.equal(a.onDefeat({...event,...patch}),false);
  }
  assert.equal(rolls,0);
  assert.equal(a.onDefeat(event).item.itemId,'cotton_gloves');
  assert.equal(a.onDefeat(event),false);
  assert.equal(a.p.coins,11);
  assert.equal(a.p.gear.coins,undefined);
  assert.equal(rolls,1);
  assert(a.onDefeat({...event}));
  assert.equal(a.p.coins,15);
  assert.equal(rolls,2);
  assert.deepEqual(a.p.gear.collection,['cotton_gloves']);
});
test('a pending drop cannot be equipped or collected twice', () => {
  const a=E.create({drops,capacity:1});
  a.receive('straw_hat');
  const {item}=a.onDefeat(event);
  assert(item.pending);
  assert(!a.equip(item.uid));
  assert.deepEqual(a.p.gear.collection,['straw_hat']);
  a.p.gear.inventory.shift();
  a.collectPending();a.collectPending();
  assert(a.equip(item.uid));
  assert.deepEqual(a.p.gear.collection,['straw_hat','cotton_gloves']);
  assert.equal(a.p.coins,4);
});
