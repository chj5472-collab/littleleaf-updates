'use strict';
// Offline review only. No live slot, UI registration, persistence or drop hooks.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const story=vm.runInNewContext(read('story.js')+';Story',{window:{},p:{level:1},StoryField:{},xpToNextLevel:()=>100});
const html=read('dist/gear/starter.html');
const code=html.slice(html.indexOf('function createEquipmentLab')).split("\nif (typeof module")[0];
const lab=vm.runInNewContext('globalThis.window=globalThis;\n'+read('dist/gear/model.js')+'\n'+code+'\n;({E:LeafEquipment,make:options=>createEquipmentLab(LeafEquipment,createStoryEquipmentLink,options)})');
const {E}=lab;
const sum=a=>a.reduce((s,v)=>s+v,0);
const suggested=[48,10,16,16,24,24,18];
test('pre-patrol budget excludes the patrol and separates hypothetical drops',t=>{
 const before=story.stages.slice(0,story.stages.findIndex(q=>q.id==='patrol'));
 const earned=list=>sum(list.map(q=>story.reward(q).coins));
 const q=earned(before),gain=[0,0,0];
 for(const row of E.trialDrops()){
  const count=before.find(s=>s.id===row.quest)?.total??0;
  [row.low,(row.low+row.high)/2,row.high].forEach((n,i)=>gain[i]+=count*n);
 }
 const s=lab.make({player:{coins:q},capacity:14});
 const general=sum(s.prices.slice(0,7)),others=general-s.prices[0],advanced=sum(s.prices.slice(7));
 t.diagnostic(JSON.stringify({q,all:earned(story.stages),gain,general,advanced,after:q-others-advanced,proposed:q-others-sum(suggested)}));
 assert.equal(q,230);assert.equal(advanced,108);assert.equal(others,42);
 assert(s.open('duncan'));assert(!s.purchase(7));for(let i=0;i<7;i++)assert(s.purchase(i));
 s.close();
 for(let i=7;i<14;i++){
  assert(s.model.openShop({shop:i===7?'windhaven_weapon':'windhaven_armor'}));
  assert(s.model.buy(E.itemIds[i],s.prices[i]));
  s.model.closeWindow();
 }
 assert.equal(s.model.p.coins,q-general-advanced);assert.equal(s.gear.collection.length,14);
 for(let i=0;i<14;i++)assert(s.resale(i)<s.prices[i]);
});
const bonus=m=>({...m.getBonuses(0)});
test('compare same slots with catalog count held fixed and verify job transition',t=>{
 const s=lab.make({capacity:14,player:{coins:0}}),m=s.model;
 const all=E.itemIds.map(id=>m.receive(id));
 for(const item of all.slice(0,7))assert(m.equip(item.uid));
 assert.deepEqual(bonus(m),{attackFlat:4,attackPct:3,walkPct:1});
 for(const item of all.slice(7))assert(m.equip(item.uid));
 assert.deepEqual(bonus(m),{attackFlat:6,attackPct:3,walkPct:2});
 const proposed=E.create({trial:true,stats:{...s.stats,hunting_leather_gloves:{attackPct:2},traveler_boots:{walkPct:2}},player:JSON.parse(JSON.stringify(m.p))});
 assert.deepEqual(bonus(proposed),{attackFlat:6,attackPct:4,walkPct:2});
 proposed.p.job='mage';assert.deepEqual(bonus(proposed),{attackFlat:0,attackPct:2,walkPct:0});
 const plain=E.create({trial:false,stats:s.stats,player:JSON.parse(JSON.stringify(m.p))});
 t.diagnostic('trial off, lab stats only: '+JSON.stringify(bonus(plain)));
 assert.equal(E.milestone(6),0);assert.equal(E.milestone(7),1);assert.equal(E.milestone(14),2);
 const hp=330;
 for(const base of [20,25,30]){
  const hits=(flat,pct)=>Math.ceil(hp/((base+flat)*(1+pct/100)));
  t.diagnostic('base '+base+' hits: '+[hits(4,2),hits(6,3),hits(6,4)].join('/'));
 }
});
test('proposed basket fits quest income and sale retains collection across save',()=>{
 const m=E.create({coins:355,capacity:14,trial:true});
 const s=lab.make({capacity:14,player:{coins:0}});
 assert(m.grantOnce({slot:0,rewardKey:'story.knife',quantity:1}));
 const prices=[...s.prices.slice(0,7),...suggested];
 for(const [shop,indices] of [['duncan',[1,2,3,4,5,6]],['windhaven_weapon',[7]],['windhaven_armor',[8,9,10,11,12,13]]]){
  assert(m.openShop({shop}));
  for(const i of indices)assert(m.buy(E.itemIds[i],prices[i]));
  m.closeWindow();
 }
 assert.equal(m.p.coins,157);
 for(const item of [...m.bag()]){
  const i=E.itemIds.indexOf(item.itemId);
  if(i>0)assert(m.sell(item.uid,Math.floor(prices[i]/2)));
 }
 const saved=E.create({trial:true,player:JSON.parse(JSON.stringify(m.p))});
 assert.equal(saved.p.coins,255);assert.equal(saved.p.gear.collection.length,14);
 assert.equal(bonus(saved).attackPct,2);
});
