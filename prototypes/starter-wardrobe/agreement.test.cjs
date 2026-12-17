'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('./equipment.js').agreement;
const [knife,hat,shirt] = E.ids;
const request = {slot:0,rewardKey:'story.knife',quantity:1};
const gear = m=>m.p.adventurerGear;

test('new characters do not share gear, create job equipment or collect a default blade',()=>{
  const a=E.create(), b=E.create();
  assert.deepEqual(gear(a),{version:1,items:[],equipped:{blade:null,hat:null,shirt:null,
    pants:null,gloves:null,boots:null,cape:null},catalog:[],grants:{},pendingDrops:[]});
  assert.equal(a.receive('worn_dagger'),null);
  assert.equal(a.sell(null,1),false);
  assert.equal(a.receive('iron_dagger'),null);
  assert.equal(E.appearance(0).weapon,'worn_dagger');
  assert.equal(a.getWeaponAtk(0),0);
  assert.equal(knife,'adv_iron_dagger');
  a.receive(knife);
  assert.deepEqual(gear(b).items,[]);
  assert.deepEqual(Object.keys(a.p).sort(),['adventurerGear','coins']);
});

test('v1 copy repairs bad references and duplicates without destroying job or pending gear',()=>{
  const item={uid:'g2',itemId:hat,enhance:2,options:[{walkPct:1}]};
  const input={version:1,items:[null,item,item,{uid:'g1',itemId:knife},{uid:'g7',itemId:'?'}],
    equipped:{blade:'g2',hat:'g2',shirt:'g3',boots:'missing'},
    catalog:[hat,hat,'?',E.ids[5]],grants:{'story.knife':true,invalid:'true'},
    pendingDrops:[item,{uid:'g3',itemId:shirt},{uid:'g4',itemId:knife}]};
  const player={adventurerGear:input,coins:43,equipment:{sword:9},story:{id:4},loot:[2]};
  const m=E.create({player}),g=gear(m);
  assert.deepEqual(g.equipped,{blade:null,hat:'g2',shirt:null,pants:null,gloves:null,boots:null,cape:null});
  assert.deepEqual(g.catalog,[hat,E.ids[5],knife]);
  assert.deepEqual(g.grants,{'story.knife':true});
  assert.deepEqual(g.items.map(i=>i.uid),['g2','g1']);
  assert.deepEqual(g.pendingDrops.map(i=>i.uid),['g3']);
  assert.equal(m.receive(knife).uid,'g4');
  assert.equal(g.items[0].enhance,2);
  assert.notEqual(g.items[0].options[0],item.options[0]);
  assert.deepEqual(player.equipment,{sword:9});
  assert.deepEqual(player.story,{id:4});
  assert.deepEqual(player.loot,[2]);
  assert.equal(player.coins,43);
  assert.equal(input.items.length,5);
  const future={adventurerGear:{version:2}};
  assert.throws(()=>E.create({player:future}),RangeError);
  assert.deepEqual(future,{adventurerGear:{version:2}});
});

test('one grant, correct slot, no automatic equip and no regrant after resale or load',()=>{
  const m=E.create({player:{coins:7}});
  for (const bad of [{slot:1},{force:true},{replay:true},{quantity:2},{rewardKey:'?'}])
    assert.equal(m.grantOnce({...request,...bad}),'retry');
  assert.equal(m.grantOnce(request),'granted');
  assert.equal(m.equippedMask(),0);
  const uid=gear(m).items[0].uid;
  assert.equal(m.equip(uid),true);
  assert.equal(m.getWeaponAtk(0),4);
  assert.equal(m.getWeaponAtk(1),0);
  assert.deepEqual(m.getBonuses(0),{attackPct:0,walkPct:0});
  assert.equal(m.sell(uid,1),false);
  m.unequip('blade');
  assert.equal(m.getWeaponAtk(0),0);
  assert.equal(m.sell(uid,1),true);
  assert.equal(m.sell(uid,1),false);
  const loaded=E.create({player:JSON.parse(JSON.stringify(m.p))});
  assert.equal(loaded.grantOnce(request),'alreadyGranted');
  assert.deepEqual(gear(loaded).catalog,[knife]);
  assert.deepEqual(gear(loaded).items,[]);
  assert.equal(loaded.p.coins,8);
});

test('a prior purchase is not a quest grant, shop and full bag failures are atomic',()=>{
  const m=E.create({player:{coins:20},capacity:1});
  assert.equal(m.buy(knife,6),null);
  assert.equal(m.openShop({shop:'camp'}),true);
  for (const price of [-1,0,NaN,21,2.5]) assert.equal(m.buy(knife,price),null);
  assert.equal(m.buy('unknown',1),null);
  const bought=m.buy(knife,6);
  assert.equal(m.buy(hat,6),null);
  assert.equal(m.p.coins,14);
  assert.equal(m.grantOnce(request),'retry');
  assert.deepEqual(gear(m).pendingDrops,[]);
  assert.deepEqual(gear(m).grants,{});
  assert.equal(m.sell(bought.uid,2),true);
  assert.equal(m.grantOnce(request),'granted');
  assert.notEqual(gear(m).items[0].uid,bought.uid);
  assert.deepEqual(gear(m).catalog,[knife]);
});

test('all 128 masks and prologue visibility preserve equipment and stats',()=>{
  const m=E.create();
  E.ids.forEach(id=>m.receive(id));
  for (let mask=0;mask<128;mask++) {
    assert.equal(m.select(mask),mask);
    const before=JSON.stringify(m.p);
    for (const frame of [{motionId:'sleep'},{motionId:'wake'},{motionId:'palm'},
                          {weaponVisible:false},{guard:null}]) {
      assert.deepEqual(E.appearance(mask,frame),{mask,weapon:null,weaponVisible:false});
    }
    assert.equal(E.appearance(mask).weapon,mask&1?knife:'worn_dagger');
    assert.equal(m.getWeaponAtk(0),mask&1?4:0);
    assert.deepEqual(m.getBonuses(0),{attackPct:1,walkPct:0});
    assert.equal(JSON.stringify(m.p),before);
  }
});

test('only explicit effects apply, sets count once, weapon attack stays separate',()=>{
  const set={id:'test',requires:[hat,shirt],bonus:{attackPct:1,walkPct:1}};
  const m=E.create({stats:{[hat]:{attackPct:1},[shirt]:{walkPct:1}},sets:[set,set]});
  const h=m.receive(hat);
  h.options.push({attackFlat:999,attackPct:1,walkPct:-2});
  m.receive(shirt);m.receive(knife);m.select(127);
  assert.deepEqual(m.getBonuses(0),{attackPct:3,walkPct:2});
  assert.deepEqual(m.getBonuses(2),{attackPct:0,walkPct:0});
  assert.equal(m.getWeaponAtk(0),4);
  assert.equal((100+m.getWeaponAtk(0))*(1+m.getBonuses(0).attackPct/100),107.12);
  m.unequip('shirt');
  assert.deepEqual(m.getBonuses(0),{attackPct:2,walkPct:0});
});

test('distinct catalog thresholds, worn caps first, job disables all worn effects',()=>{
  const catalogIds=[...E.ids,...Array.from({length:28},(_,i)=>'test'+i)];
  for (const n of [0,1,6,7,8,13,14,20,21,27,28,35]) {
    const catalog=catalogIds.slice(0,n);
    const m=E.create({catalogIds,player:{adventurerGear:{version:1,catalog:[...catalog,...catalog,'?']}}});
    assert.deepEqual(m.getBonuses(0),{attackPct:Math.min(4,Math.floor(n/7)),walkPct:0});
  }
  const m=E.create({catalogIds,player:{adventurerGear:{version:1,catalog:catalogIds}},
    sets:[{id:'cap',requires:[knife],bonus:{attackPct:90,walkPct:99}}]});
  m.equip(m.receive(knife).uid);
  assert.deepEqual(m.getBonuses(0),{attackPct:19,walkPct:10});
  m.p.job='archer';
  assert.deepEqual(m.getBonuses(0),{attackPct:4,walkPct:0});
  assert.equal(m.getWeaponAtk(0),0);
  assert.equal(m.equippedMask(),0);
});

test('all routes use table level, independent coin and gear rolls, inclusive integer bounds',()=>{
  const expected=[
    ['farm','grass','grass_slime',1,false,.05,1,2],['hill','stone','grass_slime',2,false,.05,1,3],
    ['wind','rage','grass_slime',5,false,.07,2,4],['training','skill','grass_slime',6,false,.07,2,5],
    ['mushroom','hunt','mushroom_slime',7,false,.08,3,6],['crystal','test','crystal_slime',9,false,.10,4,7],
    ['cave','boss','corrupted_crystal_slime',9,true,1,15,25]];
  for (const [scene,quest,monsterId,dropLevel,boss,chance,low,high] of expected) {
    for(let n=low;n<=high;n++) {
      const rng=[(n-low+.5)/(high-low+1),chance-1e-6,0,chance===1?.999999:chance];
      const m=E.create({random:()=>rng.shift(),player:{coins:11}});
      const event={scene,quest,monsterId,boss,slot:0,level:1};
      const result=m.onDefeat(event);
      assert.equal(result.dropLevel,dropLevel);
      assert.ok(result.item && result.item.itemId!==knife);
      assert.equal(m.onDefeat(event),false);
      assert.equal(result.coins,n);
      assert.equal(m.p.coins,11+n);
      assert.equal(!!m.onDefeat({...event}).item,boss);
      assert.equal(m.p.coins,11+n+low);
      assert.equal(rng.length,0);
    }
  }
});

test('unknown route, wrong boss, debug and wrong slot rejected before any roll',()=>{
  const e={...E.trialDrops()[0],slot:0};
  const m=E.create({random:()=>assert.fail('unexpected roll')});
  for (const bad of [{scene:'hill'},{quest:'stone'},{monsterId:'?'},{boss:true},{source:'debug'},{slot:1}])
    assert.equal(m.onDefeat({...e,...bad}),false);
  const q=E.create({drops:E.trialDrops({farm:knife}),random:()=>0});
  assert.equal(q.onDefeat(e).item,null);
  assert.equal(q.p.coins,1);
  assert.equal(gear(q).items.length,0);
});

test('full bag keeps the original rolled items, no premature catalog, reroll or coin replay',()=>{
  const event={...E.trialDrops().at(-1),slot:0};
  const a=E.create({capacity:1,random:()=>0});
  const h=a.receive(hat);
  const one=a.onDefeat(event).item, two=a.onDefeat({...event}).item;
  assert.equal(a.equip(one.uid),false);
  assert.equal(a.sell(one.uid,5),false);
  assert.deepEqual(a.collectPending(),[]);
  assert.deepEqual(gear(a).catalog,[hat]);
  const m=E.create({capacity:1,player:JSON.parse(JSON.stringify(a.p)),random:()=>assert.fail('reroll')});
  assert.equal(m.p.coins,30);
  m.sell(h.uid,1);
  assert.deepEqual(m.collectPending(),[one]);
  assert.deepEqual(gear(m).pendingDrops,[two]);
  assert.deepEqual(gear(m).catalog,[hat,one.itemId]);
  m.sell(one.uid,1);
  assert.deepEqual(m.collectPending(),[two]);
  assert.deepEqual(m.collectPending(),[]);
  assert.deepEqual(gear(m).catalog,[hat,one.itemId]);
  assert.equal(m.p.coins,32);
});
