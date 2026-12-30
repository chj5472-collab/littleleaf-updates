'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),vm=require('node:vm');
function setup(){
 const world=vm.createContext({});world.window=world;
 for(const name of ['model','forge'])
  vm.runInContext(fs.readFileSync(path.join(__dirname,'dist/gear',name+'.js'),'utf8'),world);
 const E=world.LeafEquipment,F=world.LeafForge;
 const model=E.create({slot:2,coins:200,trial:false}),player=model.p;
 const current=(owner,slot)=>player===owner&&slot===2;
 const open=(random=()=>0)=>F.session({player,slot:2,current,random});
 return {E,F,model,player,open};
}
test('all 21 item definitions, 9 enhancement paths, ten levels and no spending on cosmetic items',()=>{
 const {E,model,open,player}=setup();
 for(const [i,id] of E.allIds.entries()){
  const {uid}=model.receive(id),session=open();
  player.coins=100;
  if(![0,4,5].includes(i%7)){
   const q=session.quote(uid);
   assert.equal(q.reason,'cosmetic');assert.equal(session.attempt(q),null);
   assert.equal(player.coins,100);continue;
  }
  Object.assign(player.gear,{forgeShards:21,forgeHighShards:3});
  player.coins=500;
  for(let level=0;level<10;level++){
   const q=session.quote(uid);
   assert.equal(q.stat,({0:'attackFlat',4:'haste',5:'walkPct'})[i%7]);
   const base=i%7===0?(i===0?3:i===7?6:8):(i<7?1:2);
   assert.equal(q.value,base+level);
   assert.equal(q.chance,[100,85,65,60,55,50,45,40,35,30][level]);
   assert.deepEqual([q.basic,q.high],[Math.max(0,level-3),Math.max(0,level-7)]);
   assert.equal(q.cost,(i<7?4:6)*(level+1));
   assert.equal(session.attempt(q).level,level+1);
   assert.equal(session.attempt(q),null);
  }
  const cap=session.quote(uid);
  assert.equal(cap.reason,'max');assert.equal(session.attempt(cap),null);
  assert.equal(player.coins,500-(i<7?4:6)*55);
  assert.equal(player.gear.forgeShards,0);assert.equal(player.gear.forgeHighShards,0);
 }
});
test('exact probability boundaries, failed costs and no downgrade, removal or implicit equip',()=>{
 const {model,player,open}=setup(),row=model.receive('iron_dagger');
 const rolls=[.85,.84999,.65,.64999],session=open(()=>rolls.shift());
 const run=()=>session.attempt(session.quote(row.uid));
 assert.equal(run().level,1);assert.equal(rolls.length,4);
 assert.equal(run().success,false);assert.equal(row.enhance,1);assert.equal(player.coins,188);
 assert.equal(run().level,2);
 assert.equal(run().success,false);assert.equal(row.enhance,2);
 assert.equal(run().level,3);
 assert.equal(player.coins,156);assert.equal(model.bag()[0],row);
 assert.equal(player.gear.equipped.blade,null);
 assert.deepEqual([...player.gear.collection],['iron_dagger']);
});
test('quotes reject edits, reuse, different sessions, changed balance, owner, item and lesson state',()=>{
 for(const change of ['coins','uid','swap','level','item','pending','lesson','job','gear','equipped','closed']){
  const {player,model,open}=setup(),row=model.receive('iron_dagger');
  const s=open(),q=s.quote(row.uid);
  assert.ok(Object.isFrozen(q));assert.equal(s.attempt({...q,cost:0}),null);
  assert.equal(open().attempt(q),null);
  switch(change){
   case 'coins':player.coins--;break;
   case 'uid':row.uid='new';break;
   case 'swap':player.gear.inventory[0]={...row};break;
   case 'level':row.enhance=2;break;
   case 'item':row.itemId='redcap_boots';break;
   case 'pending':row.pending=true;break;
   case 'lesson':player.story={id:'knife',status:'active',count:0,knifeUid:row.uid};break;
   case 'job':player.job='mage';break;
   case 'gear':player.gear={...player.gear};break;
   case 'equipped':model.equip(row.uid);break;
   case 'closed':s.close();break;
  }
  const original=JSON.stringify(player);
  assert.equal(s.attempt(q),null,change);
  assert.equal(JSON.stringify(player),original,change);
 }
});
test('unknown or conflicting data, pending drops and lessons cannot consume coins or change claims',()=>{
 const {player,model,open}=setup();
 const knife=model.receive('iron_dagger'),second=model.receive('iron_dagger');
 player.story={id:'knife',status:'active',count:0,knifeUid:knife.uid};
 player.gear.claimed['story.knife']=true;
 player.gear.inventory.push({uid:'a',itemId:'worn_dagger'},{uid:'b',itemId:'redcap_boots',pending:true},
  {uid:'dup',itemId:'iron_dagger'},{uid:'dup',itemId:'traveler_boots'},
  {uid:'bad',itemId:'iron_dagger',enhance:-1},{uid:'future',itemId:'iron_dagger',enhance:11});
 const s=open(),before=JSON.stringify(player);
 for(const uid of ['a','b','dup','bad'])assert.equal(s.quote(uid),null);
 assert.equal(s.quote('future').reason,'unknown');
 assert.equal(s.quote(knife.uid).reason,'lesson');
 assert.equal(s.quote(second.uid).reason,null);
 assert.equal(JSON.stringify(player),before);
 player.coins=3;assert.equal(s.quote(second.uid).reason,'funds');
 player.coins=4;assert.equal(s.attempt(s.quote(second.uid)).coins,0);
 assert.equal(knife.enhance,0);assert.equal(second.enhance,1);
 assert.equal(player.gear.claimed['story.knife'],true);
 assert.equal(player.story.count,0);
});
test('only equipped gear contributes enhancement increments, after restore and until advancement',()=>{
 const {F,E,player,model,open}=setup(),s=open();
 for(const id of ['iron_dagger','cotton_gloves','traveler_boots','redcap_boots']){
  const row=model.receive(id);row.options.push({attackPct:2});
  if(id!=='redcap_boots')model.equip(row.uid);
  for(let i=0;i<3;i++)assert.equal(s.attempt(s.quote(row.uid)).success,true);
 }
 const saved=JSON.parse(JSON.stringify(player)),restored=E.create({slot:2,player:saved});
 assert.deepEqual({...F.delta(saved)},{attackFlat:3,attackPct:0,haste:3,walkPct:3});
 assert.equal(saved.gear.inventory[0].options[0].attackPct,2);
 assert.equal(restored.getBonuses(2).attackFlat,0);
 restored.unequip('boots');assert.equal(F.delta(saved).walkPct,0);
 saved.job='archer';assert.deepEqual({...F.delta(saved)},{attackFlat:0,attackPct:0,haste:0,walkPct:0});
});
test('village practice never touches the owner and invalidates the quote after slot change',()=>{
 const {F,model,player}=setup(),row=model.receive('steel_hunting_knife');
 let slot=2;
 const s=F.practice(player,slot,()=>slot===2),before=JSON.stringify(player);
 assert.equal(s.attempt(s.quote(row.uid)).level,1);
 const q=s.quote(row.uid);slot=1;
 assert.equal(s.attempt(q),null);assert.equal(s.list().length,0);
 assert.equal(JSON.stringify(player),before);assert.equal(s.coins,194);
});

test('a +9 ticket requires every payment together, even if a stale caller requests stones only',()=>{
 const {E,F,model,player:p}=setup(),row=model.receive('iron_dagger');
 row.enhance=8;p.coins=36;
 Object.assign(p.gear,{forgeShards:5,forgeHighShards:1});
 const saves=[];let rolls=0;
 const s=F.session({player:p,slot:2,current:()=>true,random:()=>{rolls++;return .35},persist:()=>{saves.push(JSON.stringify(p));return true}});
 for(const [obj,key,reason] of [[p,'coins','funds'],[p.gear,'forgeShards','basic'],[p.gear,'forgeHighShards','high']]){
  const stale=s.quote(row.uid);obj[key]--;
  assert.equal(s.attempt(stale),null);
  const empty=s.quote(row.uid,true);assert.equal(empty.reason,reason);assert.equal(s.attempt(empty),null);
  assert.equal(rolls,0);assert.equal(saves.length,0);obj[key]++;
 }
 const ticket=s.quote(row.uid,true),paid=s.attempt(ticket);
 assert.equal(paid.success,false);assert.equal(paid.persisted,true);assert.equal(rolls,1);
 assert.equal(s.attempt(ticket),null);assert.equal(saves.length,1);
 const reloaded=JSON.parse(saves[0]);E.create({slot:2,player:reloaded});
 assert.equal(reloaded.gear.inventory.find(it=>it.uid===row.uid).enhance,8);
 assert.deepEqual([reloaded.coins,reloaded.gear.forgeShards,reloaded.gear.forgeHighShards],[0,0,0]);
});
test('a failed save restores the complete wallet and item on either roll; stale tickets remain spent',()=>{
 for(const roll of [0,.99])for(const throwing of [true,false]){
  const {F,model,player:p}=setup(),row=model.receive('iron_dagger');
  row.enhance=9;Object.assign(p.gear,{forgeShards:6,forgeHighShards:2});
  let fail=true;
  const s=F.session({player:p,slot:2,current:()=>true,random:()=>roll,persist:()=>{
   if(fail&&throwing)throw Error('storage unavailable');return !fail;
  }});
  const before=JSON.stringify(p),ticket=s.quote(row.uid);
  assert.equal(s.attempt(ticket),null);assert.ok(s.saveFailed);
  assert.equal(JSON.stringify(p),before);
  fail=false;assert.equal(s.attempt(ticket),null);
  const result=s.attempt(s.quote(row.uid));assert.ok(!s.saveFailed);
  assert.equal(result.success,roll===0);assert.equal(row.enhance,roll===0?10:9);
  assert.deepEqual([p.coins,p.gear.forgeShards,p.gear.forgeHighShards],[160,0,0]);
 }
});
