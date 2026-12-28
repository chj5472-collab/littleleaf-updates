'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
function setup(){
 const c=vm.createContext({});c.window=c;
 for(const name of ['model','ledger'])vm.runInContext(read('dist/gear/'+name+'.js'),c);
 const E=c.LeafEquipment,ledger=vm.runInContext('StoryLedger',c);
 const m=E.create({trial:false,coins:51});
 for(const id of E.itemIds)assert(m.equip(m.receive(id).uid));
 return {c,m,ledger,E};
}
test('non-trial preview adds the collection once and excludes worn stats after advancement',()=>{
 const {ledger,m}=setup(),p=m.p,snapshot=JSON.stringify(p);
 const stats=()=>{const b=ledger.inspect(p,0);return [b.attackFlat,b.attackPct,b.walkPct,b.book]};
 assert.deepEqual(stats(),[6,2,2,2]);
 assert.match(ledger.report(p,0,JSON.parse(snapshot)),/저장본 일치/);
 assert.equal(JSON.stringify(p),snapshot);
 p.job='mage';assert.deepEqual(stats(),[0,2,0,2]);
 p.job=null;p.gear.inventory=[];assert.deepEqual(stats(),[0,2,0,2]);
});
test('empty and unsupported saves retain their data and pending equipment stays unavailable',()=>{
 const {ledger,m}=setup();
 for(const gear of [undefined,{version:2,inventory:[]},{version:1,inventory:[{uid:'x',itemId:'future'}]}]){
  const p={gear};ledger.restore(p);assert.equal(p.gear,gear);assert.equal(ledger.inspect(p,0),null);
 }
 const gear=m.p.gear;
 gear.inventory.find(x=>x.uid===gear.equipped.blade).pending=true;
 gear.claimed['story.knife']=true;
 ledger.restore(m.p);const b=ledger.inspect(m.p,1);
 assert.equal(b.pending,1);assert.equal(b.attackFlat,0);assert.equal(b.knife,true);
 assert.equal(m.p.gear.equipped.blade,null);
});
test('patched save and restore keep character slots, story, coins and job gear separate',()=>{
 const {c,m,ledger}=setup(),data=new Map();
 Object.assign(c,{SAVE:'test',MAPS:[{}],GROUND:574,bindings:{},kingFight:null,DEFAULT_PLAYER:{},DEFAULT_CUSTOM:{},
  activeCharacterSlot:0,characterCreated:true,custom:{gender:'female'},p:m.p,
  localStorage:{setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)}});
 let src=read('../overlay/dist/game.js');
 for(const [file,a,b] of JSON.parse(read('rules.json')))if(file==='game.js'){
  assert.equal(src.split(a).length,2);src=src.replace(a,()=>b);
 }
 const cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i);return src.slice(i,j)};
 vm.runInContext(cut('function characterSlotKey','function deleteCharacterSlot')+
  cut('function restoreCharacterSlot','restoreCharacterSlot(0,true)')+
  cut('function save(){','function round('),c);
 assert.match(src,/Story\.restore\(\);(?:window\.LeafFinale\?\.restore\(\);)? StoryLedger\.restore\(p\)/);
 c.p.critChancePct=17.5;c.p.critDamagePct=65;c.p.story={history:{knife:{xp:5,coins:15}}};c.p.equipment={weapon:'bow'};c.p.gear.claimed['story.knife']=true;
 c.save();c.restoreCharacterSlot(1);ledger.restore(c.p);assert.equal(c.p.gear,undefined);
 c.characterCreated=true;c.p.coins=9;c.save();
 c.restoreCharacterSlot(0);ledger.restore(c.p);
 assert.equal(c.p.critChancePct,17.5);assert.equal(c.p.critDamagePct,65);assert.equal(c.p.coins,51);assert.equal(c.p.equipment.weapon,'bow');assert(c.p.gear.claimed['story.knife']);
 assert.equal(c.p.story.history.knife.coins,15);assert.equal(ledger.inspect(c.p,0).registered,14);
 assert.equal(ledger.inspect(c.p,0).attackFlat,6);
 c.restoreCharacterSlot(1);assert.equal(c.p.gear,undefined);assert.equal(c.p.coins,9);assert.equal(c.p.critChancePct,0);assert.equal(c.p.critDamagePct,0);
 c.activeCharacterSlot=null;const prior=JSON.stringify([...data]);c.p.coins=1234;c.save();assert.equal(JSON.stringify([...data]),prior);
});
test('installed attack formula and movement use worn stats once, including the job transition',()=>{
 const {c,m}=setup();
 Object.assign(c,{p:m.p,activeCharacterSlot:0,statValue:()=>0,mainStat:()=>0,equippedWeapon:()=>null,
  fighterConditioning:()=>0,attackPowerMultiplier:()=>1.5,playerWalkSpeed:260,d:1,action:null});
 Object.assign(c.p,{level:7,vy:0,jobSkills:{}});
 const run=src=>vm.runInContext(src,c);
 const formula=read('../overlay/dist/jobs-data.js').split('\n').find(l=>l.startsWith('function basicPower('));
 assert(formula);run(formula);run(read('dist/gear/host.js'));
 const walk=JSON.parse(read('rules.json')).find(r=>r[1]==='p.vx=d*playerWalkSpeed*')[2]+'1';
 const close=(a,b)=>assert(Math.abs(a-b)<1e-8,a+' vs '+b);
 close(run('basicPower()'),(12*1.72+6)*1.5*1.02);close(run(walk),265.2);
 c.p.vy=-100;close(run(walk),260);c.p.vy=0;c.action={};close(run(walk),260);
 c.action=null;c.p.job='mage';close(run('basicPower()'),12*1.72*1.5*1.02);close(run(walk),260);
 c.activeCharacterSlot=null;close(run('basicPower()'),18*1.72);
});
test('a legacy full bag collects waiting items into the new space once on arrival',()=>{
 const {ledger,E}=setup(),player={coins:22,story:{id:'hunt'}};
 const model=E.create({slot:0,player,capacity:14});
 for(let i=0;i<14;i++)model.receive('straw_hat');
 for(let i=0;i<37;i++)model.receive('forest_cloak',true);
 ledger.restore(player);ledger.resume(player,0);ledger.resume(player,0);
 const b=ledger.inspect(player,0);
 assert.equal(b.owned,50);assert.equal(b.pending,1);assert.equal(player.coins,22);
 assert.equal(new Set(player.gear.inventory.map(i=>i.uid)).size,51);
});
test('all 21 items restore with a single 3% book bonus and actual hunt stats',()=>{
 const {m,ledger,E}=setup();
 for(const id of E.huntIds)assert(m.equip(m.receive(id).uid));
 const p=JSON.parse(JSON.stringify(m.p));ledger.restore(p);
 assert.equal(ledger.inspect(p,0).registered,21);
 assert.deepEqual({...ledger.bonus(p,0)},{attackFlat:8,attackPct:3,walkPct:2});
 p.job='mage';assert.deepEqual({...ledger.bonus(p,0)},{attackFlat:0,attackPct:3,walkPct:0});
});
test('enhancements enter installed attack and walking once and respect equipment caps before collection',()=>{
 const {c,m,E}=setup(),run=src=>vm.runInContext(src,c);
 run(read('dist/gear/forge.js'));
 for(const id of E.huntIds){const item=m.receive(id);item.enhance=3;m.equip(item.uid)}
 Object.assign(c,{p:m.p,activeCharacterSlot:0,statValue:()=>0,mainStat:()=>0,equippedWeapon:()=>null,
  fighterConditioning:()=>0,attackPowerMultiplier:()=>1.5,playerWalkSpeed:260,d:1,action:null});
 Object.assign(c.p,{level:7,vy:0,jobSkills:{}});
 run(read('../overlay/dist/jobs-data.js').split('\n').find(l=>l.startsWith('function basicPower(')));
 run(read('dist/gear/host.js'));
 const walk=JSON.parse(read('rules.json')).find(r=>r[1]==='p.vx=d*playerWalkSpeed*')[2]+'1';
 const check=(power,speed)=>{
  assert(Math.abs(run('basicPower()')-power)<1e-8);assert(Math.abs(run(walk)-speed)<1e-8);
 };
 check((12*1.72+11)*1.5*1.03,260*1.05);
 c.p=JSON.parse(JSON.stringify(c.p));
 c.p.gear.inventory.find(r=>r.itemId==='jade_training_gloves').options=[{attackPct:14,walkPct:8}];
 check((12*1.72+11)*1.5*1.17,260*1.10);
 assert.equal(run('StoryLedger.inspect(p,0).attackPct'),17);
 c.p.job='mage';check(12*1.72*1.5*1.03,260);
});

test('critical stats default to zero and each real hit rolls once before HP and digits',()=>{
 const {c,ledger}=setup();
 let src=read('../overlay/dist/game.js');
 for(const [file,a,b] of require('./rules.json'))if(file==='game.js')src=src.replace(a,()=>b);
 new vm.Script(src);
 const hit=src.slice(src.indexOf('function damageMob('),src.indexOf('function launchRock('));
 let rolls=0;
 Object.assign(c,{p:{},floats:[],isPaladin:()=>false,isBreaker:()=>false,StoryTrial:{contact(){}},
   Math:Object.assign(Object.create(Math),{random(){return [0.10,0.25][rolls++]}})});
 vm.runInContext(hit,c);ledger.restore(c.p);
 assert.equal(c.p.critChancePct,0);assert.equal(c.p.critDamagePct,0);
 function strike(kind,amount=100,trialTarget=false){
  const m={alive:true,x:1,y:2,hp:1000,maxHP:1000,trialTarget};
  c.damageMob(m,kind,1,amount,0,false);
  const f=c.floats.pop();return [1000-m.hp,f.critical,f.txt];
 }
 assert.deepEqual(strike('basic'),[100,false,'100']);assert.equal(rolls,0);
 c.p.critChancePct=25;c.p.critDamagePct=50;
 assert.deepEqual(strike('basic'),[150,true,'150']);
 assert.deepEqual(strike('rock'),[100,false,'100']);
 assert.deepEqual(strike('punch',0),[0,false,'0']);
 assert.deepEqual(strike('basic',100,true),[0,false,'100']);assert.equal(rolls,2);
 c.p.critChancePct=150;c.p.critDamagePct=120;ledger.restore(c.p);
 assert.equal(c.p.critChancePct,100);assert.deepEqual(strike('punch'),[220,true,'220']);
 c.p.critChancePct=-1;c.p.critDamagePct=Infinity;ledger.restore(c.p);
 assert.equal(c.p.critChancePct,0);assert.equal(c.p.critDamagePct,0);
 vm.runInContext(read('dist/gear/options.js'),c);
 const model=c.LeafEquipment.create({player:c.p,slot:0});
 const blade=model.receive('iron_dagger');
 assert(c.LeafOptions.acquired(blade,'hunt',()=>.35));assert(model.equip(blade.uid));
 c.Math.random=()=>.049;
 assert.deepEqual(strike('basic'),[120,true,'120']);
 c.Math.random=()=>.05;
 assert.deepEqual(strike('rock'),[100,false,'100']);
 for(const [job,dmg] of [['warrior',160],['mage',150],['archer',130],['fighter',125]]){
  c.p.job=job;c.Math.random=()=>0;
  assert.deepEqual(strike('basic'),[dmg,true,String(dmg)]);
  assert.deepEqual(strike('basic',100,true),[0,false,'100']);
 }
});

test('Robin drops only one common farm pair on the first valid stone kill, independent of RNG',()=>{
 for(const roll of [0,.9999]){
  const {c,ledger,E}=setup();
  vm.runInContext(read('dist/gear/options.js'),c);vm.runInContext('Math.random=()=>'+roll,c);
  const q={id:'stone',place:'hill',lv:2,total:5};
  const p={story:{id:q.id,status:'active',count:0},skills:{rock:1}};
  const mob=()=>({storyMob:true,source:'story',monsterId:'grass_slime',alive:false});
  assert(!ledger.defeat(p,0,mob(),q,'basic'));
  assert(!ledger.defeat(p,0,{...mob(),source:'debug'},q,'rock'));
  const drops=[];
  for(;p.story.count<5;p.story.count++){
   const m=mob(),loot=ledger.defeat(p,0,m,q,'rock');
   assert(!ledger.defeat(p,0,m,q,'rock'));
   assert(loot.pantsOnly);assert.equal(!!loot.item,p.story.count===0);
   if(loot.item)drops.push(loot.item);
  }
  assert.equal(drops.length,1);
  const row=ledger.collectGear(p,0,drops[0]);
  assert.equal(row.itemId,'farm_pants');assert(E.ids.includes(row.itemId));
  assert.equal(row.enhance,0);assert.equal(c.LeafOptions.describe(row.options).rank,1);
  assert(!ledger.collectGear(p,0,drops[0]));
  assert(!p.gear.collection.includes('hill_leaf_pants'));
  p.story={id:'veronTrade',count:0,saleIds:p.story.saleIds};
  ledger.prepareSale(p,0);ledger.prepareSale(p,0);
  assert.equal(p.gear.inventory.length,1);assert.deepEqual([...p.story.saleIds],[row.uid]);
 }
});
test('Duncan recovers a missed pair once, even while the bag is full',()=>{
 const {ledger}=setup(),p={story:{id:'veronTrade',count:0,status:'active'}};
 const model=ledger.session(p,0).model;
 for(let i=0;i<ledger.capacity;i++)model.receive('straw_hat');
 ledger.prepareSale(p,0);ledger.resume(p,0);ledger.restore(p);ledger.resume(p,0);
 const rows=p.gear.inventory.filter(r=>r.itemId==='farm_pants');
 assert.equal(rows.length,1);assert(rows[0].pending);assert.deepEqual([...p.story.saleIds],[rows[0].uid]);
});
test('Duncan retains old pants and converts each saved trade step only once',()=>{
 for(const [count,expected] of [[0,0],[1,1],[2,1],[3,2],[4,3]]){
  const {ledger}=setup(),p={story:{id:'veronTrade',count,status:'active',saleIds:[]}};
  const model=ledger.session(p,0).model;
  for(let i=count;i<2;i++){
   const old=model.receive('hill_leaf_pants');old.options=[{walkPct:1}];p.story.saleIds.push(old.uid);
  }
  if(count>=3)p.story.hatUid=model.receive('straw_hat').uid;
  const before=JSON.stringify(p.gear.inventory),hat=p.story.hatUid;
  ledger.resume(p,0);ledger.restore(p);ledger.resume(p,0);
  assert.equal(p.story.count,expected);assert.equal(p.story.hatUid,hat);
  assert.equal(p.story.saleIds.length,count===0?1:0);
  assert.equal(JSON.stringify(p.gear.inventory, (key,value)=>['baseRoll','rollVersion'].includes(key)?undefined:value),before);
 }
});
test('a save made between Robin and Duncan reuses a legacy pair without adding another',()=>{
 const {c,ledger}=setup(),p={story:{id:'veronTrade',count:0,paidKills:{stone:5}}};
 vm.runInContext(read('dist/gear/options.js'),c);
 const old=ledger.session(p,0).model.receive('hill_leaf_pants');
 old.options=[{walkPct:1}];ledger.prepareSale(p,0);
 assert.equal(p.gear.inventory.length,1);assert.deepEqual([...p.story.saleIds],[old.uid]);
});

test('each of nine fields can drop every adventurer item at its original total rate',()=>{
 const {E,ledger}=setup();
 const obtained=new Set();
 for(const [scene,total] of Object.entries({farm:500,hill:500,wind:700,mushroom:500,crystal:500,mistVale:500,mapleDusk:600,whisperWood:700,darkSanctum:800})){
  const player={story:{},coins:0},picked=new Set();
  for(let n=0;n<10000;n++){
   const roll=(n+.5)/10000,id=E.fieldItem(scene,roll);
   if(!id)continue;
   assert(E.allIds.includes(id));
   if(picked.has(id))continue;
   picked.add(id);
   const drop=ledger.fieldGear(player,0,scene,roll);
   assert.equal(drop.itemId,id);
   assert.equal(ledger.collectGear(player,0,drop).itemId,id);
   assert(!ledger.collectGear(player,0,drop));obtained.add(id);
  }
  assert.deepEqual(picked,new Set(E.allIds));
  assert.equal(player.gear.collection.length,21);
  E.allIds.forEach((id,i)=>assert.equal(E.fieldItem(scene,total/10000*(i+.5)/21),id));
  assert.equal(E.fieldItem(scene,total/10000),null);
 }
 assert.deepEqual(obtained,new Set(E.allIds));
 assert(E.campIds.every((id,i)=>E.stockedBy(i?'windhaven_armor':'windhaven_weapon',id)));
});
