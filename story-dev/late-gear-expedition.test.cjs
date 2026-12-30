'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function create(){
 let now=500000;
 const math=Object.create(Math);math.random=()=>.55;
 const p={x:1530,y:574,level:60,job:'warrior',secondJob:'paladin',hp:1,mp:1,potions:0,coins:3000,
  story:{id:'patrol',status:'done',history:{},journal:{finale:{chapter:5,books:Array.from({length:6},()=>({step:4}))}}},
  equipment:{weapon:'swordShield',armor:false}};
 const c=vm.createContext({p,started:true,activeCharacterSlot:0,menuOpen:null,GROUND:574,MAPS:[],mobs:[],
  Windhaven:{data:{springs:{}}},ElinaHome:{},Date:class extends Date{static now(){return now}},Math:math,
  spawn:(x,y)=>({x,y,alive:true}),maxHP:()=>500,maxMP:()=>500,save:()=>true,hud(){},msg(){},refreshMenus(){},
  currentWeapons:()=>({swordShield:{}}),xpToNextLevel:()=>5000,Image:class{async decode(){}cloneNode(){return new this.constructor()}},
  keys:new Set(),action:null,bindings:{left:'ArrowLeft',right:'ArrowRight'}});
 c.window=c;
 for(const file of ['dist/maps/story-field','dist/maps/elina-yard','story',...['model','ledger','weapon-catalog','first-job-data','first-job-drops',
  'shared-armor','first-job','options','forge','first-workshop','materials','expedition-shop'].map(s=>'dist/gear/'+s),
  'dist/maps/roads30','dist/events/life','dist/events/consumables','dist/events/last-leaf','dist/events/memory-groves','dist/events/finale'])
  vm.runInContext(fs.readFileSync(__dirname+'/'+file+'.js','utf8'),c,{filename:file});
 const [s,l]=vm.runInContext('[Story,StoryLedger]',c);
 l.session(p,0);c.LeafFinale.install(c.MAPS,s.ids);
 c.loadMap=i=>{p.map=i;c.LeafConsumables.arrive();if(c.MAPS[i].finale)c.LeafFinale.enter()};
 const enter=(chapter,stage)=>{c.loadMap(s.ids['finale_'+chapter+'_'+stage]);return c.MAPS[p.map]};
 return {c,p,s,enter,advance:n=>now+=n};
}
test('second jobs retain their own regional workshop, still checking location and profession',()=>{
 for(const [job,secondJob] of [['warrior','paladin'],['archer','shadowArcher'],['mage','druid'],['fighter','qigong']]){
  const {c,p}=create();
  const journey={i:0,job};
  Object.assign(p,{job,secondJob,map:c.MAPS.push({journey})-1,x:330});
  const visit=c.LeafFirstWorkshop.visit(330);
  assert(visit?.current(),job);
  p.x=413;assert(!visit.current());p.x=330;
  assert(!c.LeafFirstWorkshop.visit(400));
  journey.i=1;assert(!visit.current());journey.i=0;
  journey.job=job==='mage'?'fighter':'mage';assert(!visit.current());
  assert(!c.LeafFirstWorkshop.visit(330));
 }
});
test('all six expedition stores and workshops offer the same Windhaven return route to a former visitor',()=>{
 const {c,p,s,enter,advance}=create(),a=c.LeafConsumables,id='return_windhaven';
 const mainland=s.ids.windhaven=c.MAPS.push({storyId:'windhaven',name:'바람결 마을'})-1;
 for(let chapter=0;chapter<6;chapter++){
  for(const x of [400,1530]){
   p.x=x;enter(chapter,0);
   const d=p.story.consumables;
   delete d.visited.windhaven;
   assert(!a.snapshot().stock.includes(id));assert.equal(a.buy(id,1,0).code,'shop');
   d.visited.windhaven=true;
   assert(a.snapshot().stock.includes(id));assert(a.snapshot().stock.includes('return_nearest'));
   const balance=p.coins;
   assert(a.buy(id,1,0).ok);assert.equal(p.coins,balance-15);
   assert(a.use(id,0).ok);assert.equal(p.map,mainland);
   assert.equal(a.snapshot().counts[id],0);advance(10000);
  }
 }
});
test('all six expedition counters support standard purchases and safe local return, including migrated characters',()=>{
 const {c,p,s,enter,advance}=create(),a=c.LeafConsumables;
 for(let chapter=0;chapter<6;chapter++){
  p.x=1530;p.hp=1;p.mp=1;
  const hub=enter(chapter,0),home=p.map;
  assert.equal(hub.shops.length,1);c.LeafExpeditionShop.install(hub);assert.equal(hub.shops.length,1);
  const desk=s.shopAt();assert.equal(desk,hub.shops[0]);assert.equal(a.snapshot().shop,hub.storyId);
  assert(hub.localLinks.every(e=>Math.abs(e.x-desk.x)>=140+desk.rangeX));
  assert(desk.x-desk.rangeX>1340+98);
  assert(hub.width-desk.x>1280-740+desk.rangeX);
  let opens=0;c.LeafGearUI={openShop:()=>++opens};assert(c.LeafFinale.talk());assert.equal(opens,1);
  const balance=p.coins;
  assert(a.buy('hp_potion',1,0).ok);assert(a.buy('mp_potion',1,0).ok);assert(a.buy('return_nearest',5,0).ok);
  assert.equal(p.coins,balance-70);assert(a.use('hp_potion',0).ok);assert(a.use('mp_potion',0).ok);
  assert.deepEqual([p.hp,p.mp],[151,151]);assert.equal(a.use('return_nearest',0).code,'route');
  p.x=1340;assert.equal(s.shopAt(),null);assert.equal(a.buy('hp_potion',1,0).code,'shop');
  p.x=400;assert.equal(a.snapshot().shop,'road');assert(c.LeafFirstWorkshop.visit(400));
  for(let i=1;i<=5;i++){
   if(i===5)c.loadMap(s.ids['memory_grove_'+chapter]);else enter(chapter,i);
   if(i===2)delete p.story.consumables.visited[hub.storyId];
   if(i===4){assert.equal(a.use('return_nearest',0).code,'blocked');c.mobs[0].alive=false}
   assert.equal(a.previewReturn('return_nearest',0).map,home);assert(a.use('return_nearest',0).ok);
   assert.equal(p.map,home);assert.equal(a.snapshot().counts.return_nearest,5-i);
   assert.equal(a.snapshot().remainingMs.scroll,10000);advance(10000);
  }
 }
});
test('actual field routes supply equipment at each tier and ore for workshop upgrades',()=>{
 const {c,p,enter,advance}=create(),life=c.LeafLife,road=c.LeafRoads;
 for(let chapter=0;chapter<6;chapter++){
  const part=chapter+4;
  for(let i=1;i<=3;i++){
   const map=enter(chapter,i);
   assert(c.mobs.length>=10);assert(c.mobs.every(m=>m.monsterId===map.storyId+'_mob'&&m.level===map.min));
   const first=c.mobs[0];Object.assign(first,{paid:true,alive:false});
   const loot=c.LeafFirstJob.roll(p,0,map,first,()=>0);
   assert.equal(loot.length,1);assert.equal(c.LeafFirstJob.get(loot[0].itemId).level,Math.max(31,10+5*part));
   const where=c.LeafFirstJob.source(p,c.LeafFirstJob.get(loot[0].itemId),true);
   assert(where.includes(map.name));assert(!c.MAPS.some(m=>m.finale.grove&&where.includes(m.name)));
   const nodes=road.gatherNodes(map);
   assert.deepEqual(Array.from(nodes,n=>n.kind).sort(),[0,1,2,3]);
   for(const node of nodes){
    assert.equal(node.part,part);assert(map.localLinks.every(e=>Math.abs(e.x-node.x)>140));
    p.x=node.x;
    assert(road.beginGather());for(let n=0;n<23;n++)road.tick(.1);
   }
  }
  if(chapter===5){
   advance(60000);const map=enter(chapter,1);
   for(const n of road.gatherNodes(map)){
    p.x=n.x;assert(road.beginGather());for(let i=0;i<23;i++)road.tick(.1);
   }
   advance(60000);enter(chapter,2);p.x=road.gatherNodes(c.MAPS[p.map]).find(n=>n.kind===1).x;
   assert(road.beginGather());for(let i=0;i<23;i++)road.tick(.1);
  }
  enter(chapter,0);p.x=400;
  const level=chapter===5?60:Math.max(31,10+5*part);
  const recipe=life.recipes(p,part).find(v=>v.gear?.level===level&&v.gear.slot==='weapon');
  assert(life.craft(p,0,part,recipe.key));assert(life.craft(p,0,part,'forge'));
  const live=c.LeafFirstWorkshop.visit(400),row=p.gear.inventory.find(r=>r.itemId===recipe.gear.id);
  const before=p.gear.forgeShards,balance=p.coins,ticket=live.forge.quote(row.uid);
  assert.equal(ticket.basic,0);assert.equal(ticket.high,0);assert(live.forge.attempt(ticket).success);
  assert.equal(row.enhance,1);assert.equal(p.gear.forgeShards,before);assert.equal(p.coins,balance-ticket.cost);
  row.enhance=4;
  const upgrade=live.forge.quote(row.uid);
  assert.equal(upgrade.basic,1);assert.equal(upgrade.high,0);assert(live.forge.attempt(upgrade));
  assert.equal(p.gear.forgeShards,before-1);assert.equal(p.coins,balance-ticket.cost-upgrade.cost);live.close();
 }
});
test('each expedition smith supplies local recipes and bulk potions, with ordinary price and stack limits',()=>{
 const {c,p,enter}=create(),a=c.LeafConsumables;
 p.x=400;
 for(let chapter=0;chapter<6;chapter++){
  enter(chapter,0);p.x=400;
  const list=c.LeafLife.recipes(p,4+chapter);
  for(const kind of ['hp_potion','mp_potion']){
   const r=list.find(v=>v.kind===kind),[material,count]=r.cost[0];
   assert.equal(count,1);
   assert.equal(r.amount,4+Math.floor(chapter/2));
   assert(c.LeafMaterials.get(material)?.name);
   assert.equal(a.snapshot().shop,'road');
   assert(a.snapshot().stock.includes(kind));
   for(const n of [20,50]){
    p.coins=n*10-1;
    const before=a.snapshot().counts[kind];
    assert(!a.buy(kind,n,0).ok);
    assert.equal(a.snapshot().counts[kind],before);
    p.coins++;
    assert(a.buy(kind,n,0).ok);assert.equal(p.coins,0);
    assert.equal(a.snapshot().counts[kind],before+n);
   }
  }
 }
 p.coins=1000;
 p.story.consumables.counts.hp_potion=950;
 assert.equal(a.buy('hp_potion',50,0).code,'stack');
 assert.equal(p.coins,1000);assert.equal(a.snapshot().counts.hp_potion,950);
});
test('expedition names keep the family name without duplicated possessives',()=>{
 const {c,p}=create();
 for(const [level,name] of [[45,'깊은 맹세의'],[50,'밤의 파수'],[55,'새벽의 불꽃'],[60,'마지막 잎새의']]){
  const pieces=c.LeafFirstJob.craftPool(p,level);
  assert.equal(pieces.length,7);
  for(const part of pieces)assert(part.name.startsWith(name+' '),part.name);
 }
});

test('first field supplies exactly one starter pattern per tier without respawn or save exploits',()=>{
 const {p,c,enter}=create(),life=c.LeafLife,road=c.LeafRoads;
 c.keyName=()=> 'Space';c.bindings.talk='Space';
 c.JOBS={warrior:{advancements:{paladin:{name:'성기사'}}}};
 for(const [i,level] of [31,35,40,45,50,55,60].entries()){
  p.level=level;const chapter=Math.min(i,5),part=chapter+4;
  const map=enter(chapter,1),rows=()=>life.recipes(p,part).filter(r=>r.gear?.level===level&&!r.deep);
  const r=rows().find(r=>r.gear.slot==='weapon');
  assert.deepEqual(Array.from(r.cost,v=>v[1]),level===60?[4,3,1]:[1,1,1]);
  if(level===60)break;
  assert(life.track(p,0,part,r.key));assert.equal(life.blueprint(p).recipe.key,r.key);
  assert(!life.track(p,1,part,null));assert(!life.track(p,0,part,'gear/fake'));
  assert.equal(life.planHint().count,'0/3');
  for(let k=0;k<3;k++){
   const node=life.workTarget(map);
   assert(node);assert(node.kind>0);p.x=node.x;
   assert(road.beginGather());for(let n=0;n<23;n++)road.tick(.1);
   assert.equal(life.planHint().count,(k+1)+'/3');
  }
  assert(life.planHint().ready);assert(!life.workTarget(map));
  const size=p.gear?.inventory?.length||0;
  c.save=()=>false;assert(!life.craft(p,0,part,r.key));c.save=()=>true;
  assert.equal(p.gear?.inventory?.length||0,size);assert(life.planHint().ready);assert(rows().every(v=>v.first));
  assert(life.craft(p,0,part,r.key));assert(!life.blueprint(p));
  assert.equal(p.gear.inventory.length,size+1);
  assert.equal(c.LeafFirstJob.wearer(r.gear,p),'성기사');
  for(const v of rows())assert.deepEqual(Array.from(v.cost,t=>t[1]),[2,2,1]);
  assert(!life.craft(p,0,part,r.key));
 }
});
test('a pinned material waits at a spent node only until an alternate field is accessible',()=>{
 const {p,c,enter,advance}=create(),road=c.LeafRoads;p.level=31;
 const m=enter(0,1),ore=n=>n.kind===1,node=road.gatherNodes(m).find(ore);
 p.story.gathering={version:1,cooldowns:{[node.id]:505000}};
 const pick=()=>road.resourceRoute(0,ore);
 assert.equal(pick().map,m);assert.equal(pick().wait,5);
 p.level=32;assert.equal(pick().map.storyId,'finale_0_2');assert.equal(pick().wait,0);
 advance(5000);assert.equal(pick().map,m);assert.equal(pick().wait,0);
});
test('only intentionally collected expedition drops survive travel, once and for their owner',()=>{
 for(const mode of ['sameFrame','flight','unclaimed','remote','slot','swapped']){
  const {p,c,s,enter}=create();c.Windhaven.arrive=()=>{};
  const map=enter(0,1),m=c.mobs[0];Object.assign(m,{paid:true,alive:false,base:574,x:1200});
  const loot=c.LeafFirstJob.roll(p,0,map,m,()=>0);assert.equal(loot.length,1);
  const count=()=>p.gear?.inventory?.length||0,size=count(),coins=p.coins;
  s.scatter(m,{first:loot,coins:7});p.x=mode==='remote'?2000:m.x;
  if(mode!=='unclaimed')s.pickup();
  if(mode==='flight')s.collectField(.49);
  enter(0,0);if(mode==='slot')c.activeCharacterSlot=1;
  if(mode==='swapped')c.p={...p,story:{...p.story}};
  s.arrive();s.arrive();
  const granted=mode==='sameFrame'||mode==='flight';
  assert.equal(count(),size+(granted?1:0),mode);
  assert.equal(c.p.coins,coins+(granted?7:0),mode);
 }
});
test('keeper loot guide follows the physical drop and yields immediately to return directions on pickup',()=>{
 const {p,c,s,enter}=create();c.keyName=k=>k;c.bindings.pickup='KeyZ';
 const map=enter(0,1),m=c.mobs[0];Object.assign(m,{paid:true,alive:false});
 const loot=c.LeafFirstJob.roll(p,0,map,m,()=>0);
 enter(0,4);s.scatter({x:600,base:574,finaleBoss:true},{first:loot});
 p.x=1600;assert.equal(s.keeperLoot()[0],'left');
 p.x=600;assert.equal(s.keeperLoot()[0],'pickup');s.pickup();assert(!s.keeperLoot());
});

test('a visit ahead of the main story still marks live nodes in that region',()=>{
 const {c,p,enter}=create();p.level=35;c.keyName=()=> 'Space';
 const map=enter(1,1);p.story.journal.finale.chapter=0;
 const r=c.LeafLife.recipes(p,5).find(r=>r.gear);
 assert(c.LeafLife.track(p,0,5,r.key));
 assert(!c.LeafLife.planHint().line.includes('도착 후'));
 assert(c.LeafLife.workTarget(map));
});
test('a first Lv55 discount cannot replace the deep keeper progress notice',()=>{
 const {c,p,enter}=create();enter(5,0);p.story.journal.finale.ended=true;
 let status;
 c.document={createElement(){return {append(){},setAttribute(){},classList:{add(){}},dataset:{},style:{},
  set textContent(value){if(this.className==='life-notice')status=value}}}};
 c.LeafFirstJob={...c.LeafFirstJob,icon:()=>({})};c.LeafMaterials={...c.LeafMaterials,icon:()=>({})};
 assert(c.LeafLife.recipes(p,9).some(r=>r.first&&r.gear.level===55));
 c.LeafLife.mount(c.document.createElement(),'craft',{player:p,slot:0,lifeBand:9},()=>true,()=>{});
 assert.match(status,/심층 수호자 0\/6/);
});

test('all thirteen career weapons state the correct wearer and the introductory cost survives save migration',()=>{
 const careers={
  warrior:['bladeDancer','darkKnight','paladin'],archer:['shadowArcher','mechanic','heavyArcher'],
  mage:['scholar','elementalMaster','druid','yokai'],fighter:['qigong','breaker','wildcard']
 };
 for(const [job,roles] of Object.entries(careers)){
  const {p,c,enter}=create();p.job=job;p.level=31;p.secondJob=roles[0];enter(0,1);
  c.JOBS={[job]:{advancements:Object.fromEntries(roles.map(id=>[id,{name:'role-'+id}]))}};
  const life=c.LeafLife,first=c.LeafFirstJob;
  for(const role of roles){
   p.secondJob=role;
   const recipe=life.recipes(p,4).find(r=>r.gear?.slot==='weapon');
   assert(recipe,role);assert.equal(first.wearer(recipe.gear,p),'role-'+role);
   assert.equal(recipe.gear.kit,first.kitFor(p));
   if(role===roles[0]){
    assert(recipe.first);assert(life.track(p,0,4,recipe.key));
    p.story=JSON.parse(JSON.stringify(p.story));
    assert.equal(life.blueprint(p).recipe.key,recipe.key);
    p.story.life.made[recipe.key]=1;
   }else{
    assert(!life.blueprint(p));assert(!recipe.first);
    assert.deepEqual(Array.from(recipe.cost,t=>t[1]),[2,2,1]);
   }
  }
 }
});

test('expedition keepsakes are a single character-bound choice using each existing report receipt',()=>{
 const {c,p,enter}=create(),g=c.LeafFirstJob;
 enter(0,0);
 const {books}=p.story.journal.finale;
 const before=JSON.stringify(p.gear);
 assert.equal(g.keepsakes.length,6);
 for(const it of g.keepsakes)assert(!g.hasKeepsake(p,it));
 assert(!g.setKeepsake(p,0,'bell'));
 c.menuOpen='character';
 books[0].step=5;assert(!g.setKeepsake(p,0,'bell'));assert.equal(g.wornKeepsake(p),undefined);
 books[0].step=6;assert(g.hasKeepsake(p,g.keepsakes[0]));
 assert(!g.setKeepsake(p,0,'seal'));assert(!g.setKeepsake(p,1,'bell'));assert(!g.setKeepsake({...p},0,'bell'));
 assert(!g.setKeepsake(p,0,'__proto__'));
 c.save=()=>false;assert(!g.setKeepsake(p,0,'bell'));assert(!Object.hasOwn(p.story.journal.finale,'keepsake'));
 c.save=()=>true;assert(g.setKeepsake(p,0,'bell'));
 assert.equal(g.stat(p,'radius'),36);assert.equal(g.stat(p,'healing'),0);
 assert(!g.setKeepsake(p,0,'bell'));
 books[0].labPaidStep=6;books[0].step=2;assert.equal(g.stat(p,'radius'),36);
 for(const b of books)b.step=6;
 c.save=()=>{throw Error('disk')};assert(!g.setKeepsake(p,0,'seal'));assert.equal(g.stat(p,'radius'),36);
 c.save=()=>true;assert(g.setKeepsake(p,0,'seal'));assert.equal(g.stat(p,'radius'),0);assert.equal(g.stat(p,'healing'),8);
 vm.runInContext(fs.readFileSync(__dirname+'/dist/events/guild.js','utf8'),c);
 assert(g.setKeepsake(p,0,'spoke'));assert.equal(c.LeafGuild.speed({kind:1}),1.2);assert.equal(c.LeafGuild.speed({kind:3}),1.2);
 assert(g.setKeepsake(p,0,'signal'));assert.equal(c.LeafGuild.speed({kind:1}),1);
 assert.equal(g.hit(p,{finaleBoss:true},'basic',100),104);assert.equal(g.hit(p,{trialTarget:true,boss:true},'basic',100),100);
 assert.equal(g.hit(p,{},'basic',100),100);
 const base={attackFlat:1,attackPct:0,walkPct:0};
 assert(g.setKeepsake(p,0,'hinge'));assert.equal(g.bonus(p,base).walkPct,4);
 assert.equal(g.hit(p,{boss:true},'basic',100),100);
 assert(g.setKeepsake(p,0,'vein'));assert.equal(g.bonus(p,base).walkPct,0);assert.equal(g.bonus(p,base).attackPct,3);
 const loaded=JSON.parse(JSON.stringify(p));
 assert.equal(g.wornKeepsake(loaded).id,'vein');loaded.secondJob=null;assert(!g.wornKeepsake(loaded));
 assert.equal(JSON.stringify(p.gear),before);
 c.save=()=>false;assert(!g.setKeepsake(p,0,null));assert.equal(g.wornKeepsake(p).id,'vein');
 c.save=()=>true;assert(g.setKeepsake(p,0,null));assert.equal(g.bonus(p,base).attackPct,0);
 assert(!Object.hasOwn(p.story.journal.finale,'keepsake'));
});

test('six first keeper pieces retain their identity and grade until a manual pickup, once',()=>{
 for(let chapter=0;chapter<6;chapter++){
  const {c,p,s,enter}=create(),state=p.story.journal.finale;
  c.Windhaven.arrive=()=>{};c.bindings.pickup='KeyZ';c.keyName=k=>k;
  c.gainXP=()=>{};state.chapter=chapter;const a=state.books[chapter];a.boss=0;
  enter(chapter,4);
  const keeper=c.mobs[0];keeper.alive=false;keeper.hp=0;
  c.LeafFinale.killed(keeper);
  assert.equal(a.boss,1);assert.equal(a.step,5);
  const saved=a.keeperDrop;assert(saved&&saved.lines>=3);
  const size=p.gear.inventory.length;
  const resume=()=>{
   c.p=JSON.parse(JSON.stringify(c.p));
   s.arrive();
   return c.p.story.journal.finale.books[chapter];
  };
  const before=resume();assert.equal(c.p.gear.inventory.length,size);
  assert.equal(before.keeperDrop.itemId,saved.itemId);assert.equal(before.keeperDrop.lines,saved.lines);
  assert.equal(c.mobs.length,0);
  const award=s.keeperLoot();assert(award);c.p.x=award[2];s.pickup();s.collectField(.51);
  assert.equal(c.p.gear.inventory.length,size);
  const next=resume();assert.equal(s.keeperLoot()[0],'pickup');assert.equal(next.boss,1);
  s.pickup();s.collectField(.8);assert(!next.keeperDrop);
  assert.equal(c.p.gear.inventory.length,size+1);const row=c.p.gear.inventory.at(-1);
  assert.equal(row.itemId,saved.itemId);assert.equal(row.options.length,saved.lines);
  resume();assert(!s.keeperLoot());s.pickup();s.collectField(.8);
  assert.equal(c.p.gear.inventory.length,size+1);assert.equal(c.p.coins,3000);assert.equal(c.p.kills,1);
 }
});
test('an old or invalid arena receipt cannot create a trophy',()=>{
 const {p,c,s,enter}=create();c.Windhaven.arrive=()=>{};
 const book=p.story.journal.finale.books[0];Object.assign(book,{boss:1,step:5});
 enter(0,4);
 const id=c.LeafFirstJob.expeditionPool(p,0,4)[0].id;
 for(const invalid of [undefined,null,{itemId:id,lines:2},{itemId:id,lines:6},{itemId:'shared_vampire_cape',lines:3},
   {itemId:c.LeafFirstJob.expeditionPool(p,1,4)[0].id,lines:5}]){
  book.keeperDrop=invalid;s.arrive();assert(!s.keeperLoot());
 }
});
test('the glass seal changes displayed and actual potion recovery, with no stale preview',()=>{
 const {p,c,enter}=create(),items=c.LeafConsumables,list=items.catalog(),state=p.story.journal.finale;
 enter(1,0);p.x=400;assert(items.buy('hp_potion',1,0).ok);
 Object.assign(state.books[1],{step:6,boss:1,posted:true});
 assert.equal(items.potionEffect(list.hp_potion),'HP +150');
 state.keepsake='seal';
 assert.equal(items.potionEffect(list.hp_potion),'HP +162');
 assert.equal(items.potionEffect(list.mixed_potion),'HP +54 · MP +54');
 p.hp=100;items.use('hp_potion',0);assert.equal(p.hp,262);
 delete state.keepsake;assert.equal(items.potionEffect(list.hp_potion),'HP +150');
});

test('a full bag queues one keeper piece and invalidates old pickup handles',()=>{
 const {c,p,enter,s}=create(),L=vm.runInContext('StoryLedger',c),map=enter(5,4);
 const mob=c.mobs[0],book=p.story.journal.finale.books[5],model=L.session(p,0).model;
 mob.alive=false;mob.paid=true;book.boss=0;
 const [drop]=c.LeafFirstJob.roll(p,0,map,mob,()=>0);assert(drop);
 const id=drop.itemId;
 for(let i=0;i<L.capacity;i++)assert(model.receive(id));
 s.scatter(mob,{first:[drop]});assert.equal(book.keeperDrop,drop);
 Object.assign(book,{boss:1,step:5});const live=L.restoreTrophy(p,0,5);
 assert(!L.collectGear(p,0,drop));assert(!L.collectGear(p,1,live));
 assert.equal(model.pending().length,0);
 const row=L.collectGear(p,0,live);assert(row.pending);
 assert.equal(row.itemId,id);assert.equal(row.options.length,drop.lines);
 assert.equal(model.pending().length,1);assert(!book.keeperDrop);
 assert(!L.collectGear(p,0,live));assert(!L.restoreTrophy(p,0,5));
});

function craftPanel({c,p},part){
 const nodes=[];
 c.document={createElement(tag){
  const node={tag,isConnected:true,append(){},replaceChildren(){},setAttribute(){},classList:{add(){}},dataset:{},style:{}};
  nodes.push(node);return node;
 }};
 c.LeafFirstJob={...c.LeafFirstJob,icon:()=>({})};c.LeafMaterials={...c.LeafMaterials,icon:()=>({})};
 c.LeafLife.mount(c.document.createElement('div'),'craft',{player:p,slot:0,lifeBand:part},()=>true,()=>{});
 return {status:nodes.find(n=>n.className==='life-notice').textContent,
  buttons:label=>nodes.filter(n=>n.tag==='button'&&n.textContent===label)};
}
test('crafting counts job slots and queued deliveries without blocking potions, stones or tracking',()=>{
 const ctx=create(),{c,p,enter}=ctx,life=c.LeafLife;
 p.level=31;enter(0,0);
 const model=vm.runInContext('StoryLedger.session(p,0).model',c);
 const piece=life.smithPlan(p,4).pick,id='warrior_basic_10_hat';
 assert(piece.first);assert(life.track(p,0,4,piece.key));
 p.story.materials=Object.fromEntries(life.recipes(p,4).flatMap(r=>r.cost.map(([k])=>[k,10])));
 const carried=c.LeafEquipment.allIds[0];
 assert(model.receive(carried));
 const copies=Array.from({length:model.capacity-1},()=>model.receive(id));
 assert.equal(c.LeafEquipment.bagUsage(p).used,49);
 assert(life.planHint().ready);assert.equal(craftPanel(ctx,4).buttons('가방 가득').length,0);
 assert(model.receive(id));assert.match(life.planHint().line,/직업 장비 1개 정리$/);
 assert(model.receive(id,true).pending);assert(model.receive(id,true).pending);
 assert(model.receive(carried,true).pending);
 const panel=craftPanel(ctx,4),blocked=panel.buttons('가방 가득');
 assert.equal(blocked.length,7);assert(blocked.every(b=>b.disabled&&b.title.includes('대기 2개')));
 assert.match(panel.status,/직업 장비 3개 정리 · 대기 2개/);
 assert.equal(life.planHint().ready,false);assert.match(life.planHint().line,/직업 장비 3개 정리 · 대기 2개/);
 assert(!panel.buttons('추적 해제')[0].disabled);
 const before=JSON.stringify(p.story.materials);
 blocked[0].onclick();assert(!life.craft(p,0,4,piece.key));assert.equal(JSON.stringify(p.story.materials),before);
 assert.equal(life.blueprint(p).recipe.key,piece.key);
 assert.equal(panel.buttons('제작').length,7);assert(panel.buttons('제작').every(b=>!b.disabled));
 assert(life.craft(p,0,4,'heal'));assert(life.craft(p,0,4,'forge'));
 assert(life.track(p,0,4,'forgeHigh'));assert(life.planHint().ready);
 assert(life.craft(p,0,4,'forgeHigh'));assert(life.track(p,0,4,piece.key));
 for(let i=0;i<3;i++){
  assert(model.sell(copies[i].uid,0));model.collectPending();
  assert.equal(life.planHint().ready,i===2);
 }
 assert(!craftPanel(ctx,4).buttons('가방 가득').length);
 assert(life.craft(p,0,4,piece.key));assert(!life.blueprint(p));
 assert(model.bag().some(r=>r.itemId===piece.gear.id));
});
test('field and deep recipes use the same space test, preserving a one-time legendary choice',()=>{
 const ctx=create(),{c,p,enter}=ctx,life=c.LeafLife;
 enter(5,0);p.story.journal.finale.ended=true;
 for(const book of p.story.journal.finale.books)book.best=10;
 const model=vm.runInContext('StoryLedger.session(p,0).model',c);
 const copies=Array.from({length:model.capacity},()=>model.receive('warrior_basic_10_hat'));
 for(const part of [2,3,9]){
  const recipes=life.recipes(p,part).filter(r=>r.gear);
  p.story.materials=Object.fromEntries(recipes.flatMap(r=>r.cost.map(([k])=>[k,10])));
  const recipe=recipes[0];assert(recipe);
  if(part===9){assert(recipe.deep);assert(life.track(p,0,part,recipe.key));assert(!life.planHint().ready)}
  const panel=craftPanel(ctx,part);
  assert.equal(panel.buttons('가방 가득').length,recipes.length);
  assert(!panel.buttons('선택').length);assert(!life.craft(p,0,part,recipe.key));
 }
 assert(life.deepReady(p));assert(model.sell(copies[0].uid,0));
 assert(life.planHint().ready);assert.equal(craftPanel(ctx,9).buttons('선택').length,7);
 assert(life.craft(p,0,9,life.blueprint(p).recipe.key));assert(!life.deepReady(p));
});
