'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const fs=require('node:fs'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'dist/gear',file),'utf8');
function setup(){
 const c=vm.createContext({});c.window=c;
 for(const f of ['model','forge','ledger','options'])vm.runInContext(read(f+'.js'),c);
 const E=c.LeafEquipment,O=c.LeafOptions,model=E.create({slot:1,coins:100,capacity:50});
 return {c,E,O,model,p:model.p,ledger:vm.runInContext('StoryLedger',c)};
}
const fixed=(...values)=>()=>values.shift();
const plain=obj=>JSON.parse(JSON.stringify(obj));
test('all 21 samples get exactly one option, with deterministic type and grade boundaries',()=>{
 const {E,O,model}=setup();
 const counts=[0,0,0,0];
 for(let i=0;i<100;i++){
  const row={uid:'test',itemId:E.allIds[i%21],enhance:0,options:[]};
  assert(O.acquired(row,i%2?'shop':'hunt',fixed(i%2 ? .5 : .2999,i/100)));
  assert.equal(row.options.length,1);
  assert.equal(Object.keys(row.options[0])[0],i%2?'walkPct':'attackPct');
  const o=O.describe(row.options);counts[o.rank]++;
  assert.equal(o.protected,o.rank>=2);
  assert.equal(O.acquired(row,'hunt',()=>assert.fail('second roll')),false);
 }
 assert.deepEqual(counts,[0,70,25,5]);
 const lab=O.sample(()=>.99);assert.equal(lab.list().length,21);
 assert(lab.list().every(r=>r.option.rank===3&&r.option.text==='보행 속도 +3%'));
 assert.equal(lab.coins,200);assert.equal(model.bag().length,0);
});
test('existing grants, purchases, field drops and pending releases never roll by themselves',()=>{
 const {E,O,model,p,ledger}=setup();
 model.grantOnce({slot:1,rewardKey:'story.knife',quantity:1});
 const knife=model.bag()[0];
 for(const src of ['quest','restore','f8','pending','replay'])assert(!O.acquired(knife,src,()=>assert.fail(src)));
 assert.deepEqual(plain(knife.options),[]);
 model.openShop({shop:'duncan'});assert.deepEqual(plain(model.buy('straw_hat',5).options),[]);
 const bag=E.create({capacity:1});bag.receive('straw_hat');
 const drop=bag.receive('amethyst_fang',true);
 assert(drop.pending);assert(O.acquired(drop,'hunt',fixed(.2,.95)));
 bag.sell(bag.bag()[0].uid,2);bag.collectPending();assert(!drop.pending);
 assert(!O.acquired(drop,'hunt',()=>assert.fail('pending reroll')));
 const restored=E.restoreGear(plain(bag.p.gear),E.allIds);
 assert.deepEqual(plain(restored.inventory[0].options),[{attackPct:3}]);
 assert.equal(ledger.inspect(p,1).attackPct,0);
});
test('option model excludes invalid IDs, lessons, duplicate UIDs, jobs, waiting items and foreign options',()=>{
 const {O,p,model}=setup();
 const lesson=model.receive('iron_dagger'),old=model.receive('straw_hat');
 old.options=[{attackFlat:2},{walkPct:3}];
 p.story={id:'knife',knifeUid:lesson.uid,status:'active',count:0};
 const dup=model.receive('farm_pants');
 p.gear.inventory.push({...dup},{...dup,uid:'wait',pending:true},{...dup,uid:'alien',itemId:'worn_dagger'});
 const s=O.session({player:p,slot:1,current:()=>true}),before=plain(p);
 assert.equal(s.list().length,2);assert.equal(s.quote(lesson.uid).reason,'lesson');
 const ticket=s.quote(old.uid);assert.equal(ticket.reason,'unknown');assert.equal(s.draw(ticket),null);
 assert.equal(s.quote('wait'),null);assert.equal(s.quote('alien'),null);assert.equal(s.quote(dup.uid),null);
 assert.deepEqual(plain(p),before);
 assert.equal(O.practice(p,1,()=>true).quote(lesson.uid).reason,'lesson');
 p.story.count=1;assert.equal(s.quote(lesson.uid).reason,null);
 assert.equal(O.practice(p,1,()=>true).quote(lesson.uid).reason,null);
 p.job='mage';assert.equal(s.list().length,0);
});
test('the detached Duncan bench never mutates equipment, option arrays, coins or the live stat cache',()=>{
 const {O,p,model,ledger}=setup();
 const r=model.receive('iron_dagger');model.equip(r.uid);r.options=[{walkPct:1}];r.enhance=2;
 const bonus=ledger.bonus(p,1),original=JSON.stringify(p);
 const s=O.practice(p,1,()=>true,fixed(.2,.99));
 const q=s.quote(r.uid),result=s.draw(q);assert.equal(result.coins,196);
 assert(s.resolve(result,true));assert.equal(s.quote(r.uid).option.text,'공격력 +3%');
 assert.equal(JSON.stringify(p),original);assert.equal(ledger.bonus(p,1),bonus);
 s.close();assert.equal(s.list().length,0);
});
test('only the current ticket spends once, old option stays on dismissal, and replacement is explicit',()=>{
 const {O,p,model}=setup(),r=model.receive('traveler_boots');r.options=[{attackPct:1}];
 const s=O.session({player:p,slot:1,current:()=>true,random:fixed(.7,.97,.8,.8,.2,.4)});
 const q=s.quote(r.uid),current=s.quote(r.uid);
 assert(!s.draw(q));assert(!s.draw({...current}));assert.equal(p.coins,100);
 const roll=s.draw(current);assert.equal(roll.cost,6);assert.equal(p.coins,94);
 assert(!s.draw(current));assert(!s.quote(r.uid));assert(!s.resolve({...roll},true));
 assert(s.resolve(roll,false));assert(!s.resolve(roll,true));
 assert.deepEqual(plain(r.options),[{attackPct:1}]);
 const second=s.draw(s.quote(r.uid));assert(s.resolve(second,true));assert.equal(p.coins,88);
 assert.deepEqual(plain(r.options),[{walkPct:2}]);
 const third=s.draw(s.quote(r.uid));s.close();assert(!s.resolve(third,true));assert.equal(p.coins,82);
 assert.deepEqual(plain(r.options),[{walkPct:2}]);
});
test('stale quotes cannot spend and a stale choice cannot overwrite an item',()=>{
 for(const alter of ['slot','coins','equipped','enhance','uid','options','gear','pending','job','lesson']){
  const {O,p,model}=setup(),r=model.receive('iron_dagger');let current=true;
  const s=O.session({player:p,slot:1,current:()=>current}),q=s.quote(r.uid);
  ({slot:()=>current=false,coins:()=>p.coins--,equipped:()=>model.equip(r.uid),enhance:()=>r.enhance++,
   uid:()=>r.uid='other',options:()=>r.options=[{walkPct:3}],gear:()=>p.gear=plain(p.gear),
   pending:()=>r.pending=true,job:()=>p.job='mage',lesson:()=>p.story={id:'knife',status:'active',count:0,knifeUid:r.uid}})[alter]();
  const original=JSON.stringify(p);assert.equal(s.draw(q),null,alter);assert.equal(JSON.stringify(p),original);
 }
 const {O,p,model}=setup(),r=model.receive('straw_hat');p.coins=3;
 const s=O.session({player:p,slot:1,current:()=>true});assert.equal(s.quote(r.uid).reason,'funds');
 p.coins=4;const result=s.draw(s.quote(r.uid));r.options=[{walkPct:2}];
 assert.equal(s.resolve(result,true),false);assert.deepEqual(plain(r.options),[{walkPct:2}]);
 for(const x of [NaN,-.1,1,Infinity]){
  p.coins=8;const invalid=O.session({player:p,slot:1,current:()=>true,random:()=>x});
  assert(!invalid.draw(invalid.quote(r.uid)));assert.equal(p.coins,8);
 }
});
test('existing equipment inspector applies percent caps before the book and keeps enhancement separate',()=>{
 const {O,E,p,model,ledger}=setup();
 for(const id of E.allIds.slice(0,7)){
  const r=model.receive(id);O.acquired(r,'shop',fixed(.1,.96));model.equip(r.uid);
  r.enhance=2;
 }
 const b=ledger.inspect(p,1);assert.equal(b.attackFlat,6);assert.equal(b.attackPct,16);assert.equal(b.book,1);
 for(const r of p.gear.inventory)r.options=[{walkPct:3}];
 const walk=ledger.inspect(p,1);assert.equal(walk.walkPct,10);assert.equal(walk.attackPct,4);
 p.job='mage';const mage=ledger.inspect(p,1);assert.equal(mage.walkPct,0);assert.equal(mage.attackPct,1);
});
test('standalone lab loads only the equipment dependencies and uses the local icon sheets',()=>{
 const html=read('options.html');
 assert.deepEqual(Array.from(html.matchAll(/src="(.*?)\.js"/g),m=>m[1]),['model','prologue-data','options','options-ui']);
 assert.match(html,/LeafOptionScreen.lab/);assert.match(html,/options.css/);
 assert.doesNotMatch(read('options.js')+read('options-ui.js'),/\bsave\(|localStorage|StoryLedger|\.onDefeat\(/);
});

test('story ledger rolls once per new field item, including guaranteed hill misses and full bags',()=>{
 for(const [quest,roll,full] of [['stone',.99,false],['stone',0,false],['grass',0,true],['grass',.99,false],['boss',0,false]]){
  const {c,E,ledger,p,model}=setup(),route=E.huntDrops().find(r=>r.quest===quest);
  if(full)for(let i=0;i<50;i++)model.receive('straw_hat');
  p.story={id:quest,status:'active',count:0,history:{}};
  const mob={storyMob:true,source:'story',alive:false,monsterId:route.monsterId,storyBoss:route.boss};
  const q={id:quest,place:route.scene,lv:route.dropLevel,total:3};
  const rolls=[.5,roll,quest==='boss'?.35:.1,.98];
  c.random=()=>{assert(rolls.length,'duplicate draw');return rolls.shift()};
  vm.runInContext('Math.random=random',c);
  const loot=ledger.defeat(p,1,mob,q,quest==='stone'?'rock':'basic');
  assert.equal(ledger.defeat(p,1,mob,q,'basic'),undefined);
  if(quest==='grass'&&roll>.5){assert(!loot.item);assert.equal(rolls.length,2);continue}
  assert.equal(rolls.length,2);
  const drop=loot.item;
  assert.equal(drop.itemId,route.itemId);
  assert.equal(ledger.collectGear(p,0,drop),undefined);
  loot.item=ledger.collectGear(p,1,drop);
  assert.equal(ledger.collectGear(p,1,drop),undefined);
  assert.equal(rolls.length,0);
  assert.deepEqual(plain(loot.item.options),[quest==='boss'?{critChancePct:10}:{attackPct:3}]);
  assert.equal(!!loot.item.pending,full);
  if(full)p.gear.inventory.shift();
  const save=plain(p);ledger.restore(save);ledger.resume(save,1);
  const item=save.gear.inventory.find(x=>x.uid===loot.item.uid);
  assert(!item.pending);assert.deepEqual(plain(item.options),[quest==='boss'?{critChancePct:10}:{attackPct:3}]);
  assert(save.gear.inventory.filter(x=>x!==item).every(x=>!x.options.length));
 }
});
test('missing-item revisit rolls once and neither restored equipment nor quest knives are auto-enchanted',()=>{
 const {c,p,E,ledger,model}=setup(),route=E.huntDrops()[0];
 model.receive('worn_cotton_shirt');
 p.story={id:'gate',place:route.scene,huntTrip:route.itemId,history:{knife:{xp:10,coins:15}}};
 const rolls=[0,.6,.7];c.random=()=>{assert(rolls.length);return rolls.shift()};
 vm.runInContext('Math.random=random',c);
 ledger.resume(p,1);
 assert.equal(p.gear.inventory.length,2);
 const mob={source:'revisit',alive:false,monsterId:route.monsterId,storyBoss:route.boss};
 const drop=ledger.recover(p,1,mob);
 assert.equal(p.gear.inventory.length,2);
 const item=ledger.collectGear(p,1,drop);
 assert.deepEqual(plain(item.options),[{walkPct:2}]);assert(!ledger.recover(p,1,mob));
 const saved=plain(p);ledger.restore(saved);ledger.resume(saved,1);
 assert.deepEqual(plain(saved.gear.inventory.map(r=>r.options)),[[],[],[{walkPct:2}]]);
 const novice={story:{id:'knife',status:'active',count:0,history:{}},coins:0};
 assert.equal(ledger.beginKnife(novice,0),undefined);
 assert.deepEqual(plain(novice.gear.inventory[0].options),[]);
});

test('option type and rank rolls cover each boundary including the paired critical option',()=>{
 const {O,E}=setup(),counts={};
 for(let i=0;i<100;i++)for(let j=0;j<100;j++){
  const row={uid:'gear',itemId:E.allIds[i%21],enhance:0,options:[]};
  assert(O.acquired(row,i%2?'hunt':'shop',fixed(i/100,j/100)));
  const key=Object.keys(row.options[0])[0],info=O.describe(row.options);
  counts[key]=(counts[key]||0)+1;
  assert.equal(info.rank,j<70?1:j<95?2:3);
  assert.equal(info.protected,j>=70);
  if(key==='critChancePct'){
   const o=O.critical(row.options);
   assert.deepEqual([o.chance,o.damage],[[5,20],[8,25],[10,30]][info.rank-1]);
  }
 }
 assert.deepEqual(counts,{attackPct:3000,critChancePct:2000,walkPct:5000});
 for(const option of [{critChancePct:7},{critChancePct:8,extra:1},{critChancePct:'10'}]){
  assert.equal(O.critical([option]),null);assert.equal(O.describe([option]).rank,-1);
 }
});
test('equipped crit uses valid UIDs and the highest damage after removal, reroll, restore and advancement',()=>{
 const {O,E,p,model,ledger}=setup();
 const pair=()=>[ledger.critChance(p),ledger.critDamage(p)];
 const rows=E.itemIds.slice(0,7).map(id=>model.receive(id));
 for(const r of rows)assert(O.acquired(r,'hunt',fixed(.3,.99)));
 assert.deepEqual(pair(),[0,0]);
 for(const r of rows)assert(model.equip(r.uid));
 assert.deepEqual(pair(),[70,30]);
 for(const r of rows.slice(2))model.unequip(E.slots[rows.indexOf(r)]);
 rows[0].options=[{critChancePct:5}];rows[1].options=[{critChancePct:8}];
 assert.deepEqual(pair(),[13,25]);
 const session=O.session({player:p,slot:1,current:()=>true,random:fixed(.32,.99)});
 const result=session.draw(session.quote(rows[0].uid));assert.deepEqual(pair(),[13,25]);
 assert(session.resolve(result,true));assert.deepEqual(pair(),[18,30]);
 model.unequip('blade');assert.deepEqual(pair(),[8,25]);
 rows[1].pending=true;assert.deepEqual(pair(),[0,0]);delete rows[1].pending;
 p.gear.inventory.push({...rows[1]});assert.deepEqual(pair(),[0,0]);p.gear.inventory.pop();
 p.critChancePct=1;p.critDamagePct=2;
 for(const [job,x,y] of [['warrior',6,62],['mage',7,52],['archer',11,32],['fighter',13,27],[null,9,27]]){
  p.job=job;ledger.restore(p);ledger.restore(p);
  assert.deepEqual(pair(),[x,y]);assert.deepEqual([p.critChancePct,p.critDamagePct],[1,2]);
 }
});

test('published joint odds are exactly the nine randomized outcomes and sum to 100%',()=>{
 const {E,O}=setup();
 assert.deepEqual(plain(O.typeOdds),{attackPct:30,walkPct:50,critChancePct:20});
 assert.deepEqual(plain(O.outcomes.map(row=>row.grades.map(g=>g.rate))),[[21,7.5,1.5],[35,12.5,2.5],[14,5,1]]);
 assert.equal(O.outcomes.flatMap(row=>row.grades).reduce((sum,g)=>sum+g.rate,0),100);
 const types=[['attackPct',.1],['walkPct',.75],['critChancePct',.4]];
 for(const [type,roll] of types)for(const [i,grade] of [.1,.8,.99].entries()){
  const row={uid:'x',itemId:E.allIds[0],enhance:0,options:[]};
  assert(O.acquired(row,'shop',fixed(roll,grade)));
  assert.equal(Object.keys(row.options[0])[0],type);assert.equal(O.describe(row.options).rank,i+1);
 }
});
