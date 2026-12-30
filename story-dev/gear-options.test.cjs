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
  assert(O.acquired(row,'drop',fixed(i%2 ? .5 : .2999,i/100,.99,0),1));
  assert.equal(row.options.length,1);
  assert.equal(Object.keys(row.options[0])[0],i%2?'walkPct':'attackPct');
  const o=O.describe(row.options);counts[o.rank]++;
  assert.equal(o.protected,o.rank>=2);
  assert.equal(O.acquired(row,'hunt',()=>assert.fail('second roll')),false);
 }
 assert.deepEqual(counts,[0,70,25,5]);
 const lab=O.sample(()=>.99);assert.equal(lab.list().length,21);
 assert(lab.list().every(r=>r.option.rank===1&&r.option.text==='보행 속도 +1%'));
 assert.equal(lab.coins,200);assert.equal(model.bag().length,0);
});
test('quest grant rolls once and pending releases never reroll',()=>{
 const {E,O,model,p,ledger}=setup();
 model.grantOnce({slot:1,rewardKey:'story.knife',quantity:1});
 const knife=model.bag()[0];
 for(const src of ['quest','restore','f8','pending','replay'])assert(!O.acquired(knife,src,()=>assert.fail(src)));
 assert.equal(knife.options.length,1);
 model.openShop({shop:'duncan'});assert.deepEqual(plain(model.buy('straw_hat',5).options),[]);
 const bag=E.create({capacity:1});bag.receive('straw_hat');
 const drop=bag.receive('amethyst_fang',true);
 assert(drop.pending);assert(O.acquired(drop,'hunt',fixed(.2,.95)));
 bag.sell(bag.bag()[0].uid,2);bag.collectPending();assert(!drop.pending);
 assert(!O.acquired(drop,'hunt',()=>assert.fail('pending reroll')));
 const restored=E.restoreGear(plain(bag.p.gear),E.allIds);
 assert.deepEqual(plain(restored.inventory[0].options),[{attackPct:1}]);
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
 assert(s.resolve(result,true));assert.equal(s.quote(r.uid).option.text,'공격력 +1%');
 assert.equal(JSON.stringify(p),original);assert.equal(ledger.bonus(p,1),bonus);
 s.close();assert.equal(s.list().length,0);
});
test('only the current ticket spends once, old option stays on dismissal, and replacement is explicit',()=>{
 const {O,p,model}=setup(),r=model.receive('traveler_boots');r.baseRoll=4.6;r.options=[{attackPct:1}];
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
 for(const alter of ['base','slot','coins','equipped','enhance','uid','options','gear','pending','job','lesson']){
  const {O,p,model}=setup(),r=model.receive('iron_dagger');let current=true;
  const s=O.session({player:p,slot:1,current:()=>current}),q=s.quote(r.uid);
  ({base:()=>r.baseRoll=7,slot:()=>current=false,coins:()=>p.coins--,equipped:()=>model.equip(r.uid),enhance:()=>r.enhance++,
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
 const b=ledger.inspect(p,1);assert.equal(b.attackFlat,5);assert.equal(b.attackPct,8);assert.equal(b.book,1);
 for(const r of p.gear.inventory)r.options=[{walkPct:3}];
 const walk=ledger.inspect(p,1);assert.equal(walk.walkPct,10);assert.equal(walk.attackPct,1);
 p.job='mage';const mage=ledger.inspect(p,1);assert.equal(mage.walkPct,0);assert.equal(mage.attackPct,1);
});
test('standalone lab loads only the equipment dependencies and uses the local icon sheets',()=>{
 const html=read('options.html');
 assert.deepEqual(Array.from(html.matchAll(/src="(.*?)\.js"/g),m=>m[1]),['model','prologue-data','options','options-ui']);
 assert.match(html,/LeafOptionScreen.lab/);assert.match(html,/options.css/);
 assert.doesNotMatch(read('options.js')+read('options-ui.js'),/\bsave\(|localStorage|StoryLedger|\.onDefeat\(/);
});

test('hill lesson pants remain guaranteed alongside independent random loot',()=>{
 const {c,p,ledger}=setup();
 p.story={id:'stone',status:'active',count:0,history:{}};
 const mob={storyMob:true,source:'story',alive:false,monsterId:'grass_slime'};
 const q={id:'stone',place:'hill',lv:2,total:3};
 vm.runInContext('Math.random=()=>0',c);
 const loot=ledger.defeat(p,1,mob,q,'rock');
 assert(!ledger.defeat(p,1,mob,q,'rock'));
 assert.deepEqual(plain(ledger.collectGear(p,1,loot.item).options),[{walkPct:1}]);
 assert.equal(ledger.collectGear(p,1,loot.extra).itemId,'iron_dagger');
 assert(!ledger.collectGear(p,1,loot.extra));
});
test('drop counts, rerolls, equipped crit and best grade after selling and reloading',()=>{
 const {E,O,c,p,ledger}=setup(),counts=[0,0,0];
 for(let i=0;i<100;i++){
  const row={uid:'test',itemId:E.allIds[i%21],enhance:0,options:[]};
  assert(O.acquired(row,'drop',fixed(i/100,0,0,0,0,0,0)));
  counts[E.gradeOf(row)-1]++;
  assert.equal(new Set(row.options.flatMap(Object.keys)).size,row.options.length);
 }
 assert.deepEqual(counts,[70,25,5]);
 for(const source of ['shop','quest'])for(const itemId of E.allIds){
  const item={uid:'sample',itemId,enhance:0,options:[]};
  assert(O.acquired(item,source,()=>.999));assert.equal(E.gradeOf(item),1);
 }
 const model=ledger.session(p,1).model,id=E.allIds[14];
 c.draw=fixed(.95,0,0,0,0,0,0);vm.runInContext('Math.random=draw',c);
 const drop=ledger.groundGear(p,1,id);
 assert.equal(E.bestGrade(p.gear,id),0);
 const row=ledger.collectGear(p,1,drop);
 assert.equal(E.bestGrade(p.gear,id),3);assert(!ledger.collectGear(p,1,drop));
 assert(model.equip(row.uid));assert.equal(ledger.critChance(p),5);
 const s=O.session({player:p,slot:1,current:()=>true,random:()=>.99});
 assert(s.resolve(s.draw(s.quote(row.uid)),true));
 assert.equal(row.options.length,3);assert.equal(ledger.critChance(p),10);
 model.unequip('blade');assert(model.sell(row.uid,1));
 model.receive(id);
 assert.equal(E.bestGrade(E.restoreGear(plain(p.gear)),id),3);
 assert.equal(E.bestGrade(E.restoreGear(plain(p.gear)),E.allIds[1]),0);
});
test('pending gear earns a codex grade only on collection',()=>{
 const {E}=setup(),m=E.create({capacity:1}),id=E.allIds[0],a=m.receive('straw_hat');
 const r=m.receive(id,true);r.options=[{walkPct:1},{attackPct:1}];
 const g=E.restoreGear(plain(m.p.gear));assert.equal(E.bestGrade(g,id),0);
 const next=E.create({player:{gear:g},capacity:1});
 next.sell(a.uid,2);next.collectPending();assert.equal(E.bestGrade(next.p.gear,id),2);
});
test('revisit and quest grant roll once and restored equipment stays unchanged',()=>{
 const {c,p,E,ledger,model}=setup(),route=E.huntDrops()[0];
 model.receive('worn_cotton_shirt');
 p.story={id:'gate',place:route.scene,huntTrip:route.itemId,history:{knife:{xp:10,coins:15}}};
 const rolls=[0,0,0,0,.6,.7,0,0,0,0];c.random=()=>{assert(rolls.length);return rolls.shift()};
 vm.runInContext('Math.random=random',c);
 ledger.resume(p,1);
 assert.equal(p.gear.inventory.length,2);
 const mob={source:'revisit',alive:false,monsterId:route.monsterId,storyBoss:route.boss};
 const drop=ledger.recover(p,1,mob);
 assert.equal(p.gear.inventory.length,2);
 const item=ledger.collectGear(p,1,drop);
 assert.deepEqual(plain(item.options),[{walkPct:1}]);assert(!ledger.recover(p,1,mob));
 const saved=plain(p);ledger.restore(saved);ledger.resume(saved,1);
 assert.deepEqual(plain(saved.gear.inventory.map(r=>r.options)),[[],[{attackPct:1}],[{walkPct:1}]]);
 const novice={story:{id:'knife',status:'active',count:0,history:{}},coins:0};
 assert.equal(ledger.beginKnife(novice,0),undefined);
 assert.deepEqual(plain(novice.gear.inventory[0].options),[{attackPct:1}]);
});

test('option type and rank rolls cover each boundary including the paired critical option',()=>{
 const {O,E}=setup(),counts={};
 for(let i=0;i<100;i++)for(let j=0;j<100;j++){
  const row={uid:'gear',itemId:E.allIds[i%21],enhance:0,options:[]};
  assert(O.acquired(row,'drop',fixed(i/100,j/100,.95,0),1));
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
 for(const r of rows)assert(O.acquired(r,'drop',fixed(.3,.99,.95,0),1));
 assert.deepEqual(pair(),[0,0]);
 for(const r of rows)assert(model.equip(r.uid));
 assert.deepEqual(pair(),[71.7,30]);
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
  assert(O.acquired(row,'drop',fixed(roll,grade,.95,0),1));
  assert.equal(Object.keys(row.options[0])[0],type);assert.equal(O.describe(row.options).rank,i+1);
 }
});

test('codex details show the historic best while the bag shows the selected copy',()=>{
 const {E,c,p,model}=setup();
 vm.runInContext(read('details.js'),c);
 const id=E.allIds[14],held=model.receive(id);
 p.gear.bestGrades={[id]:3};
 c.addEventListener=()=>{};
 const info=c.LeafItemDetails({el:()=>({setAttribute(){}}),ids:E.allIds,items:E.allIds.map((name,i)=>({id:E.slots[i%7],name,label:'무기'})),
  read:()=>({bag:[{i:14,uid:held.uid}],book:new Set([id])}),grade:(_,rank)=>E.gradeNames[rank-1]});
 assert.equal(info.gear(p,1,14,held.uid).tag,'일반 · 무기');
 const entry=info.gear(p,1,14,undefined,false,true);
 assert.equal(entry.quality,3);assert.equal(entry.tag,'무기');
});

test('birth colors, grade thresholds and the current tier stay separate through forge, reroll and save',()=>{
 const {E,O,p,c,model,ledger}=setup();
 assert.deepEqual([...E.gradeNames],['일반','희귀','영웅','유니크','전설','신화']);
 for(const [value,rank] of [[3,1],[6,1],[7,2],[8,2],[10,2],[11,3],[14,3]]){
  const row={itemId:E.allIds[7],options:[{walkPct:1}],baseRoll:value};
  assert.equal(E.intrinsic(row).rank,rank);assert.equal(E.gradeOf(row),1);
  assert.equal(E.intrinsic(row).color,E.gradeColors[rank-1]);
 }
 const row=model.receive(E.allIds[7]);
 O.acquired(row,'drop',fixed(0,0,.95,0),1);
 assert.equal(row.baseRoll,11);assert.equal(E.gradeOf(row),1);
 assert.equal(E.bestGrade(p.gear,row.itemId),1);assert(!O.maySell(row));
 assert(model.equip(row.uid));
 const forge=c.LeafForge.session({player:p,slot:1,current:()=>true});
 const q=forge.quote(row.uid);assert.equal(q.value,11);assert(forge.attempt(q).success);
 const s=O.session({player:p,slot:1,current:()=>true,random:()=>.99});
 assert(s.resolve(s.draw(s.quote(row.uid)),true));
 const saved=plain(p);ledger.restore(saved);
 assert.equal(saved.gear.inventory[0].baseRoll,11);
 assert.equal(ledger.inspect(saved,1).attackFlat,12);assert.equal(E.bestGrade(saved.gear,row.itemId),1);
 const low={...row,baseRoll:6,enhance:3};assert.equal(E.intrinsic(low).rank,1);
});
test('every drop has a ceiling at least as high as its current grade and no higher than hero',()=>{
 const {E,O}=setup();
 for(const itemId of E.allIds)for(let lines=1;lines<=3;lines++)for(const r of [0,.699,.70,.949,.95,.999]){
  const row={uid:'x',itemId,options:[],enhance:0};
  assert(O.acquired(row,'drop',()=>r,lines));
  const base=E.intrinsic(row);
  assert.equal(base.rank,Math.max(lines,O.dropCount(r)));
  assert.equal(E.gradeOf(row),lines);
  assert.equal(E.intrinsic(E.restoreGear({version:1,inventory:[row]}).inventory[0]).value,base.value);
 }
 for(const source of ['shop','quest'])for(const itemId of E.allIds){
  const row={uid:'x',itemId,options:[],enhance:0};
  assert(O.acquired(row,source,()=>.99));assert.equal(E.intrinsic(row).rank,1);assert.equal(O.describe(row.options).rank,1);
 }
});
test('all seven inherent stats use actual worn rolls and turn off after job change',()=>{
 const {E,c,p,model,ledger}=setup();
 for(const [i,id] of E.ids.entries()){
  const r=model.receive(id);r.rollVersion=2;r.baseRoll=[9,15,15,2,4,4,2][i];r.options=[{attackPct:1}];model.equip(r.uid);
 }
 assert.deepEqual([...E.slots].map(slot=>E.equippedBase(p,slot)),[9,15,15,2,4,4,2]);
 assert.equal(ledger.critChance(p),2);assert.equal(ledger.inspect(p,1).walkPct,4);
 c.p=p;c.incomingDamage=x=>x;vm.runInContext(read('host.js'),c);
 assert.equal(c.incomingDamage(100),98);
 assert.equal(Array.from({length:25},()=>c.incomingDamage(4)).reduce((a,b)=>a+b),98);
 p.job='mage';assert.equal(c.incomingDamage(100),100);
 assert([...E.slots].every(slot=>!E.equippedBase(p,slot)));
});

test('wear levels and grade limits are independent of player level and drop zone',()=>{
 const {E,p,model,ledger}=setup();
 for(const [i,id] of E.allIds.entries()){
  const min=[1,5,7][Math.floor(i/7)],r=model.receive(id);
  assert.equal(E.levelOf(id),min);p.level=min-1;assert(!model.equip(r.uid));
  p.level=min;assert(model.equip(r.uid));
 }
 p.level=6;ledger.restore(p);
 assert.equal(p.gear.inventory.length,21);assert(Object.values(p.gear.equipped).every(v=>v===null));
 for(const [lv,cap] of [[1,3],[10,3],[11,4],[30,4],[31,5],[60,5]])assert.equal(E.gradeCap(lv),cap);
});
test('all 30 levels have adjacent disjoint bands, 5-step HP/MP and tenth-step percentage rolls',()=>{
 const {E}=setup(),band=E.rangeAt;
 for(let lv=1;lv<=30;lv++)for(const slot of E.slots){
  let last;
  for(let rank=1;rank<=E.gradeCap(lv);rank++){
   const b=band(lv,slot,rank);
   if(last)assert.equal(Math.round((last.max+b.step)*10),Math.round(b.min*10));
   if(['shirt','hat'].includes(slot)){
    assert.equal(b.min%5,0);assert.equal(b.max%5,0);assert.equal(b.count,lv<=10?1:2);
   }else if(slot!=='blade')assert.equal(b.step,.1);
   last=b;
  }
  assert.equal(band(lv,slot,E.gradeCap(lv)+1),null);
 }
 const pair=(lv,part,r)=>{const {min,max}=band(lv,part,r);return [min,max]};
 assert.deepEqual(pair(1,'blade',3),[7,9]);assert.deepEqual(pair(5,'blade',3),[11,14]);
 assert.deepEqual(pair(7,'blade',3),[13,16]);assert.deepEqual(pair(10,'blade',3),[16,19]);
 assert.deepEqual(pair(11,'hat',4),[45,50]);assert.deepEqual(pair(30,'shirt',4),[90,95]);
 assert.deepEqual(pair(30,'hat',4),[65,70]);assert.deepEqual(pair(30,'blade',4),[52,59]);
 assert.deepEqual(pair(30,'cape',1),[4.5,5]);assert.deepEqual(pair(7,'gloves',1),[1.7,2.7]);
});
test('earlier rolls retain birth grade on migration, including pending items, without promoting the codex',()=>{
 const {E}=setup();
 for(const [i,id] of E.allIds.entries()){
  const [min,width]=[[3,4],[3,4],[5,6],[1,2],[1,2],[1,2],[1,2]][i%7];
  for(let rank=1;rank<=3;rank++)for(let n=0;n<width;n++){
   const old={uid:'a',itemId:id,baseRoll:min+(rank-1)*width+n,enhance:2,options:[{walkPct:1}]};
   const saved=E.restoreGear({version:1,inventory:[old,{...old,uid:'b',pending:true}]});
   for(const r of saved.inventory)assert.equal(E.intrinsic(r).rank,rank);
   assert.equal(E.bestGrade(saved,id),1);
   assert.deepEqual(plain(E.restoreGear(plain(saved))),plain(saved));
  }
 }
});
test('generated equipment data and runtime requirements match for all sets',()=>{
 const {E,c}=setup();
 c.Path2D=class{};
 vm.runInContext(read('prologue-data.js'),c);
 const {slots,campSlots,huntSlots}=c.PrologueParts;
 assert.deepEqual([...slots,...campSlots,...huntSlots].map(x=>x.level),[...E.allIds].map(E.levelOf));
});
test('intrinsic rank caps every new line independently of display grade',()=>{
 const {E,O,model}=setup();
 for(const [limit,seed,rates] of [[1,0,[100,0,0]],[2,.8,[70,30,0]],[3,.96,[70,25,5]]]){
  assert.deepEqual(plain(O.distribution(limit).odds),rates);
  for(const id of E.allIds){
   const r={uid:'test',itemId:id,enhance:0,options:[]};
   O.acquired(r,'drop',fixed(.35,.99,seed,0),1);
   assert.equal(E.intrinsic(r).rank,limit);
   assert.equal(E.gradeOf(r),1);
   assert(O.critical(r.options),JSON.stringify(r));
   assert.equal(O.critical(r.options).chance,[0,5,8,10][limit]);
   assert.equal(O.critical(r.options).damage,[0,20,25,30][limit]);
  }
  const counts=[0,0,0];
  for(let i=0;i<100;i++){
   const r={uid:'test',itemId:E.allIds[7],enhance:0,options:[]};
   O.acquired(r,'drop',fixed(.2,i/100,seed,0),1);
   counts[r.options[0].attackPct-1]++;
  }
  assert.deepEqual(counts,rates);
 }
 const r=model.receive(E.allIds[7]);
 O.acquired(r,'drop',fixed(0,.99,0,.99,0,0),2);
 assert.equal(E.intrinsic(r).rank,2);
 assert.deepEqual(plain(r.options),[{attackPct:2},{critChancePct:8}]);
});
test('legacy high values survive restore and rejection, only accepted replacement is capped',()=>{
 const {E,O,p,model,ledger}=setup();
 const r=model.receive(E.allIds[7]);
 O.acquired(r,'drop',fixed(.1,0,0,0),1);
 r.enhance=3;r.options=[{attackPct:3}];
 ledger.restore(p);
 const row=p.gear.inventory[0];
 assert.equal(E.intrinsic(row).rank,1);
 const s=O.session({player:p,slot:1,current:()=>true,random:()=>.99});
 for(const accept of [false,true]){
  const result=s.draw(s.quote(row.uid));
  assert.equal(result.before.rank,3);assert.equal(result.after.rank,1);
  assert(s.resolve(result,accept));
  assert.deepEqual(plain(row.options),accept?[{walkPct:1}]:[{attackPct:3}]);
 }
});
test('Boden lesson never repeats the old line or exceeds rare on the lesson knife',()=>{
 const {E,O,p,model}=setup(),r=model.receive(E.allIds[7]);
 O.acquired(r,'drop',fixed(.8,0,.8,0),1);
 p.story={forgeBladeUid:r.uid};r.enhance=1;
 for(let i=0;i<100;i++){
  p.coins=100;
  const s=O.session({player:p,slot:1,current:()=>true,lessonUid:r.uid,random:()=>i/100});
  const result=s.draw(s.quote(r.uid));
  assert(result.after.rank<=2);assert.notEqual(result.after.text,result.before.text);
  assert(s.resolve(result,false));
 }
});

for(const mode of ['false','throw'])test('option write '+mode+' refunds a draw and keeps an unpaid retry of the same choice',()=>{
 const {O,p,model}=setup(),r=model.receive('traveler_boots');r.baseRoll=4.6;r.options=[{attackPct:1}];
 const old=r.options,coins=p.coins,writes=[];
 let fail='draw',rolls=0;
 const desk=O.session({player:p,slot:1,current:()=>true,random:()=>{rolls++;return .75},
  persist(phase,result){
   writes.push([phase,result]);
   if(phase!==fail)return true;
   if(mode==='throw')throw Error('storage');
   return false;
  }});
 const q=desk.quote(r.uid);
 assert(!q.reason);assert(q.cost>0);
 assert.equal(desk.draw(q),null);assert(desk.saveFailed);assert.equal(p.coins,coins);assert.equal(r.options,old);
 assert.equal(desk.draw(q),null);
 fail='replace';
 const paid=desk.draw(desk.quote(r.uid)),total=rolls;
 assert(paid);assert(!desk.saveFailed);assert.equal(p.coins,coins-q.cost);
 assert.equal(desk.resolve(paid,true),false);assert(desk.saveFailed);
 assert.equal(r.options,old);assert.equal(desk.quote(r.uid),null);
 fail=null;
 assert(desk.resolve(paid,true));assert(!desk.saveFailed);
 assert.equal(O.describe(r.options).text,paid.after.text);
 assert(!desk.resolve(paid,true));assert.equal(p.coins,coins-q.cost);assert.equal(rolls,total);
 assert.deepEqual(writes.map(w=>w[0]),['draw','draw','replace','replace']);
 assert(writes.slice(1).every(w=>w[1]===paid));
});
