'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');

function scene(){
 const p={level:25,job:'warrior',equipment:{weapon:null,armor:false},hp:80,mp:60,story:{}};
 const c=vm.createContext({p,activeCharacterSlot:0,started:true,menuOpen:'inventory',
  save(){},hud(){},refreshMenus(){},maxHP:()=>100,maxMP:()=>100,
  currentWeapons:()=>({greatsword:{},dualBlades:{},swordShield:{}}),
  Image:class{async decode(){}},addEventListener(){},innerWidth:1280,innerHeight:720});
 c.window=c;
 for(const name of ['model','ledger','weapon-catalog','first-job-data','first-job-drops','shared-armor','first-job','options','details','codex'])
  vm.runInContext(fs.readFileSync(__dirname+'/dist/gear/'+name+'.js','utf8'),c,{filename:name});
 const ledger=vm.runInContext('StoryLedger',c),api=c.LeafFirstJob;
 const model=ledger.session(p,0).model;
 const pool=[...c.LeafSharedArmor.items,...c.LeafSharedArmor.exclusive,...c.LeafFirstWeapons.list()];
 const set=(key,kit='greatsword')=>pool.filter(it=>it.set===key&&(!it.kit||it.kit===kit));
 function wear(it){
  const row=model.receive(it.id);
  assert(row,it.id);assert(api.equip(p,0,it.slot,row.uid),it.id);
 }
 return {c,p,api,ledger,model,set,wear,pool};
}

test('deferred special sets stay saved but cannot drop, equip or register anew',()=>{
 const {p,api,ledger,model,pool}=scene();
 const active=pool.filter(it=>it.set&&api.wearable(it));
 assert.deepEqual([...new Set(active.map(it=>it.set))],['rabbit','vampire','rage','lion']);
 for(const item of pool.filter(it=>it.set&&!api.wearable(it))){
  assert(api.plan(item).level>30);
  assert.equal(ledger.groundGear(p,0,item.id),null);
  assert.equal(model.receive(item.id),null);
 }
 const id='shared_fairy_hat';
 p.gear.collection.push(id);
 p.gear.inventory.push({uid:'old',itemId:id,enhance:2,options:[]});
 p.gear.firstEquipped={hat:'old'};
 ledger.restore(p);
 assert(p.gear.collection.includes(id));
 assert.equal(p.gear.inventory.find(r=>r.itemId===id).enhance,2);
 assert(!api.load(p).items.hat);
});

test('Lion needs level 25, six armor pieces and one of three weapons, with no duplicate or permanent bonus',()=>{
 for(const kit of ['greatsword','dualBlades','swordShield']){
  const {p,api,ledger,set,wear,model}=scene();
  const pieces=set('lion',kit),weapon=pieces.find(i=>i.slot==='weapon');
  assert.equal(pieces.length,7);
  assert(pieces.every(it=>api.plan(it).level===25));
  p.level=24;
  const row=model.receive(weapon.id);
  assert(!api.equip(p,0,'weapon',row.uid));
  p.level=25;
  for(const it of pieces.filter(it=>!it.kit))wear(it);
  const chance=ledger.critChance(p),damage=ledger.critDamage(p);
  assert.equal(api.load(p).counts.lion,6);
  assert.equal(api.hit(p,{boss:true},'basic',100),100);
  assert.equal(api.stat(p,'skill'),5);
  assert.equal(api.stat(p,'attackPct'),6);
  assert.equal(damage,60+12+10);
  assert(api.equip(p,0,'weapon',row.uid));
  assert.equal(api.load(p).counts.lion,7);
  assert.equal(ledger.critChance(p),chance+5);
  assert.equal(ledger.critDamage(p),damage+15);
  assert.equal(api.hit(p,{boss:true},'basic',100),105);
  assert.equal(Math.round(api.hit(p,{boss:true},'skill',100)),110);
  ledger.restore(p);
  assert.equal(ledger.critChance(p),chance+5);
  assert.equal(ledger.critDamage(p),damage+15);
  assert(api.equip(p,0,'weapon',null));
  assert.equal(ledger.critChance(p),chance);
  assert.equal(ledger.critDamage(p),damage);
  assert.equal(api.stat(p,'boss'),0);
 }
});

test('mixed three-piece suits retain separate effects',()=>{
 const {p,api,set,wear}=scene();
 for(const item of [...set('rabbit'),...set('vampire')])wear(item);
 assert.equal(api.stat(p,'radius'),40);
 assert.equal(api.stat(p,'drain'),2);
 assert.equal(api.stat(p,'critChancePct'),5);
 for(const item of set('rage'))wear(item);
 assert.equal(api.stat(p,'radius'),0);
 assert.equal(api.stat(p,'drain'),0);
 assert.equal(api.stat(p,'rage'),5);
 assert.equal(api.hit({...p,hp:29},{},'basic',100),105);
});
