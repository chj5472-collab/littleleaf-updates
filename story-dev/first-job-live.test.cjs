'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function setup(job='warrior'){
 const c={started:true,activeCharacterSlot:0,GROUND:574,performance,window:null,
  Image:class{decode(){return Promise.resolve()}},MAPS:[{room:true},{leonX:350},{}],
  Story:{ids:{ridge:1},paused:false},Windhaven:{data:{springs:{}}},mobs:[],ROUTES:{[job]:0},ROUTE_FIELDS:{[job]:[2]},
  p:{level:30,job,hp:90,mp:40,x:330,y:574,coins:100,story:{chapter:1,status:'done',history:{'windhaven:24':{}}},
    equipment:{weapon:null,armor:true},rewards:{2:true}},
  save(){c.saved=JSON.stringify(c.p)},hud(){},refreshMenus(){},menuOpen:'inventory',action:null,
  maxHP:()=>500,maxMP:()=>200,defense:()=>5,incomingDamage:n=>Math.max(1,n-5),summonIceShield(){c.iceShield={capacity:100}},
  jobCooldowns:{},castJobSkill(id){c.jobCooldowns[id]=10},changeEquipment(){},basicPower:()=>10,attackPowerMultiplier:()=>1,
  JOB_ITEMS:{warrior:{},archer:{},fighter:{},mage:{}},currentWeapons:()=>c.JOB_ITEMS[c.p.job],
  spawn:(x,y)=>({x,y,alive:true}),gainXP(){c.xp=true},msg(){}};
 c.window=c;vm.createContext(c);
 const run=name=>vm.runInContext(fs.readFileSync(__dirname+'/dist/'+name+'.js','utf8'),c,{filename:name});
 const html=require('./rules.json').find(r=>r[2].includes('events/job-chapters.js'))[2];
 for(const [s,name] of html.slice(html.indexOf('events/job-chapters.js')).matchAll(/(events\/[\w-]+)\.js/g))run(name);
 run('maps/roads30');c.LeafRoads.install();
 for(const name of ['model','ledger','weapon-catalog','first-job-data','first-job-drops','shared-armor','first-job','options','forge','first-workshop'])run('gear/'+name);
 c.items=[...c.LeafSharedArmor.items,...c.LeafSharedArmor.exclusive,...c.LeafFirstWeapons.list()];
 for(const it of c.items)if(it.kit)c.JOB_ITEMS[it.job][it.kit]={range:500,interval:1};
 run('gear/host');c.L=vm.runInContext('StoryLedger',c);c.F=c.LeafFirstJob;
 c.basic=[...c.F.stock,...c.F.roadStock].filter(it=>it.job===job);
 c.p.map=c.MAPS.findIndex(m=>m.journey?.job===job&&m.journey.i===0);
 return c;
}
// Keep the original gear tests on the real district that owns each service.
// Older road towns combine supplies and smithing at x=330.
function installMarkets(c){
 for(const file of ['story-field','capital-wards']){
  vm.runInContext(fs.readFileSync(__dirname+'/dist/maps/'+file+'.js','utf8'),c,{filename:file});
 }
 c.LeafRoads.installCities();
 const field=vm.runInContext('StoryField',c);
 c.Story.shopAt=()=>{
  const map=c.MAPS[c.p.map];
  return map?.shops?.find(s=>s.scene===map.storyId&&field.shopAt(s,c.p.x,c.p.y))||null;
 };
}
function merchant(c,kind){
 const {p}=c,key=c.MAPS[p.map].journey.key;
 if(!['stillwater','pinewatch','emberstep'].includes(key)){
  p.x=330;return 'road';
 }
 const index=c.MAPS.findIndex(m=>m.storyId===key+'_market'),map=c.MAPS[index];
 assert(map,key);
 if(c.loadMap)c.loadMap(index);else p.map=index;
 const desk=map.shops.find(s=>s.kind===kind);assert(desk,key+' '+kind);
 p.x=desk.x;p.y=desk.y;assert.equal(c.Story.shopAt(),desk);
 return map.storyId;
}
for(const job of ['warrior','mage','archer','fighter']){
 test(job+' · all actual sources, option, UID, level gate, wear, save, restore, unequip',()=>{
  const c=setup(job),{F,L}=c;
  const all=c.basic;
  assert.equal(all.length,job==='mage'?50:45);
  for(const item of all){
   const a=c.p={...c.p,gear:undefined,equipment:{weapon:null,armor:true}};
   const plan=F.plan(item);
   for(const source of ['shop','field','boss'].filter(kind=>job==='warrior'?kind==='shop'||kind==='field'&&item.level===25||kind==='boss'&&item.level===30:
     kind==='field'&&item.level<30||kind==='boss'&&item.level>10)){
    a.gear=undefined;
    let d;
    if(source==='shop'){
     assert.equal(F.offer(item.id).shop,item.kit?'windhaven_weapon':'windhaven_armor');
     d=L.groundGear(a,0,item.id);
    }else{
     const boss=source==='boss',part=item.tier-Number(boss),pool=all.filter(it=>it.level===item.level);
     a.map=c.MAPS.findIndex(m=>m.journey?.job===job&&m.journey.part===part&&m.journey.i===(boss?6:1));
     const map=c.MAPS[a.map],mob={paid:true,road:true,alive:false,source:map.journey.key,roadMap:map.storyId,roadSlot:0,roadBoss:boss};
     const chance=boss?1:[.03,.025,.02,.018][part];
     assert.equal(F.roll(a,0,map,{...mob},()=>chance).length,0);
     assert.equal(F.roll(a,0,map,{...mob,roadSlot:1},()=>0).length,0);
     let call=0;
     d=F.roll(a,0,map,mob,()=>call++?(pool.indexOf(item)+.5)/pool.length:0)[0];
     assert.equal(d.itemId,item.id);assert.equal(F.roll(a,0,map,mob,()=>0).length,0);
    }
    assert.equal(L.collectGear(a,1,d),undefined);
    const r=L.collectGear(a,0,d);
    assert.equal(L.collectGear(a,0,d),undefined);assert.ok(r);assert.equal(r.options.length,d.lines);assert.ok(d.lines>=1&&d.lines<=(item.level===10?3:4));
    assert.ok(a.gear.collection.includes(item.id));assert.equal(L.inspect(a,0).book,0);
    a.level=plan.level-1;assert.ok(!F.equip(a,0,item.slot,r.uid));
    a.level=30;assert.ok(!F.equip(a,1,item.slot,r.uid));assert.ok(F.equip(a,0,item.slot,r.uid));
    assert.equal(F.load(a).items[item.slot],item);
    if(item.kit)assert.equal(a.equipment.weapon,item.kit);else if(item.roadBasic)assert.equal(F.load(a).look[item.slot].id,item.artId);
    const b=c.p=JSON.parse(c.saved);L.restore(b);
    assert.equal(F.load(b).items[item.slot],item);assert.deepEqual(JSON.parse(JSON.stringify(b.gear)),JSON.parse(JSON.stringify(a.gear)));
    assert.ok(F.stat(b,F.plan(item).stat.key)>=F.plan(item).stat.value);
    assert.ok(F.equip(b,0,item.slot,null));assert.equal(F.load(b).items[item.slot],undefined);
    c.p=a;
   }
  }
 });
 test(job+' · full sets, field stats and class restrictions',()=>{
  const c=setup(job),{p,L,F}=c,model=L.session(p,0).model;
  const wrong=[...F.stock,...F.roadStock].find(i=>i.job!==job);
  assert.ok(!F.equip(p,0,wrong.slot,model.receive(wrong.id).uid));
  const sets=new Set(c.basic.map(i=>i.set));
  assert.equal(sets.size,5);
  for(const set of sets){
   for(const it of c.basic.filter(i=>i.set===set&&(!i.kit||i===c.basic.find(r=>r.set===set&&r.kit))))assert.ok(F.equip(p,0,it.slot,model.receive(it.id).uid));
   assert.equal(F.load(p).counts[set],7);assert.equal(Object.keys(F.load(p).items).length,7);
   assert.ok(c.basicPower()>=18);assert.ok(L.critChance(p)>0);
   assert.equal(F.stat(p,'attackPct'),1+F.plan(F.load(p).items.gloves).stat.value);
  }
  const advanced={mage:'druid',warrior:'darkKnight',archer:'shadowArcher',fighter:'qigong'}[job];
  p.secondJob=advanced;p.level=60;p.equipment.weapon=F.kitFor(p);
  const gear=F.craftPool(p,60);assert.equal(gear.length,7);
  for(const it of gear)assert.ok(F.equip(p,0,it.slot,model.receive(it.id).uid));
  if(job==='mage'){c.castJobSkill('fireball');assert.equal(c.jobCooldowns.fireball,9.5);assert.equal(F.stat(p,'mpPct'),10)}
  if(job==='archer'){p.vy=1;assert.ok(F.hit(p,{},'arrow',100)>109);assert.equal(F.stat(p,'critChancePct'),11)}
  if(job==='warrior'){assert.ok(c.incomingDamage(40)<35);assert.equal(F.stat(p,'guard'),8)}
  if(job==='fighter'){F.hit(p,{},'basic',100);assert.ok(F.hit(p,{},'basic',100)>110)}
  p.secondJob='advanced';assert.equal(F.stat(p,'attackFlat'),0);assert.equal(F.rows(p).length,0);
 });
}
test('50 first-job items plus archived equipment, paid NPC actions, waiting, sale, stale quotes',()=>{
 const c=setup(),{p,L,F}=c;p.job=null;
 const old=L.session(p,0).model.receive('iron_dagger');p.job='warrior';
 const live=L.session(p,0),m=live.model;
 const it=c.items[0],r=m.receive(it.id);
 for(let i=1;i<50;i++)m.receive(it.id);
 const next=m.receive(c.items[1].id,true);assert.ok(next.pending);assert.equal(F.rows(p).length,50);
 assert.ok(F.equip(p,0,it.slot,r.uid));c.menuOpen=null;
 const v=c.LeafFirstWorkshop.visit(330,()=>0);
 assert.ok(v);assert.ok(!v.sell(r));
 const q=v.forge.quote(r.uid);assert.equal(q.cost,6);
 assert.ok(v.forge.attempt(q).success);assert.equal(v.forge.attempt(q),null);F.changed(p);
 assert.equal(F.stat(p,'critChancePct'),F.plan(it).stat.value+1);
 const o=v.options.quote(r.uid),result=v.options.draw(o);assert.ok(result);
 assert.ok(v.options.resolve(result,true));assert.equal(p.coins,88);
 assert.ok(v.sell(m.bag()[2]));assert.ok(!next.pending);
 assert.ok(p.gear.collection.includes(next.itemId));assert.ok(m.bag().some(i=>i.uid===old.uid));
 const stale=v.forge.quote(r.uid);p.x=700;assert.equal(v.forge.attempt(stale),null);
 assert.equal(c.LeafFirstWorkshop.visit(330),null);
});
test('a cleared chapter allows boss gear rematches without new story receipts, XP or coins',()=>{
 const c=setup(),{p,LeafRoads:f}=c;c.menuOpen=null;
 p.map=c.MAPS.findIndex(m=>m.storyId==='dawnwall');
 p.story.journal={harvest:{i:22},pilgrimage:{}};
 const api=c.LeafJobChapters.active(),plan=api.plan();
 p.story.journal.pilgrimage[api.key]={step:plan.rows.length,count:0,receipts:Object.fromEntries(plan.rows.map(q=>[q.id,true]))};
 const before=JSON.stringify(p.story);
 const door=f.gates().find(d=>c.MAPS[d.to].journey?.i===6);
 assert.ok(door);p.map=door.to;f.enter();f.tick(.2);
 const m=c.mobs[0];assert.ok(m.roadRematch);m.alive=false;m.death=0;
 let n=0;c.Story.scatter=(m,d)=>{assert.equal(d.coins,0);n++};
 f.killed(m);f.killed(m);assert.equal(n,1);assert.ok(!c.xp);
 const {monsterBook,roadRespawns,...unchanged}=p.story;
 assert(roadRespawns[c.MAPS[p.map].storyId]>Date.now());
 assert.equal(monsterBook.entries[m.source+'/'+m.monsterId].kills,1);
 assert.equal(JSON.stringify(unchanged),before);
 f.tick(1);assert.equal(c.mobs.length,0);
 c.Date={now:()=>roadRespawns[c.MAPS[p.map].storyId]+1};
 f.tick(12);assert.equal(c.mobs.length,0);f.tick(12);assert.ok(c.mobs[0].roadRematch);
});

test('all drop rates and class-specific source labels match the real roads',()=>{
 const all=new Set();
 for(const job of ['warrior','mage','archer','fighter']){
  const c=setup(job);
  for(const item of c.F.trophies.filter(it=>it.job===job)){
   const src=c.LeafFirstJobDrops.get(item).sources[0],label=c.F.source(c.p,item,true);
   assert.ok(label.includes(src.monsterName)&&label.includes(src.mapName)&&label.includes(src.jobName));
   assert.equal(src.chance,.15);all.add(src.mapId);
  }
  for(const item of c.basic){
   const label=c.F.source(c.p,item,true);
   if(job==='warrior')assert.match(label,/상점|토끼/);
   else assert.ok(c.MAPS.some(m=>m.journey?.job===job&&label.includes(m.name)),item.id);
  }
 }
 assert.equal(all.size,16);
});
test('comparison calculates both set thresholds and exact UID without mutating the save',()=>{
 const {p,L,F}=setup(),model=L.session(p,0).model;
 const add=id=>model.receive(id);
 for(const id of ['shared_rabbit_hat','shared_rabbit_gloves','shared_rage_shirt']){
  const row=add(id);assert.ok(F.equip(p,0,F.get(id).slot,row.uid));
 }
 const row=add('shared_rage_hat'),other=add('shared_rage_hat');
 row.enhance=3;
 const before=JSON.stringify(p),facts=F.comparison(p,row);
 assert.ok(facts.some(([k,v,t])=>t==='loss'&&v.includes('보행')));
 assert.ok(facts.some(([k,v,t])=>t==='gain'&&v.includes('공격력')));
 assert.ok(facts.some(([k,v])=>k==='치명타 확률'&&v.includes('+4%p')));
 assert.ok(F.comparison(p,other).some(([k,v])=>k==='치명타 확률'&&v.includes('+1%p')));
 assert.equal(JSON.stringify(p),before);
});
test('hero and relic use distinct beams and game effects bus with a pickup cooldown',()=>{
 let notes=0,rects=0;
 const mute=()=>{},ac={state:'running',currentTime:1,createOscillator:()=>({frequency:{setValueAtTime:mute,exponentialRampToValueAtTime:mute},connect:mute,start(){notes++},stop:mute}),
 createGain:()=>({connect:mute,gain:{setValueAtTime:mute,exponentialRampToValueAtTime:mute}})};
 const c={window:{},leafSound:{storyBus:()=>({ac,out:{}})}};
 vm.runInNewContext(fs.readFileSync(__dirname+'/dist/gear/loot-fx.js','utf8'),c);
 const fx=c.window.LeafLootFX,gradient=()=>({addColorStop:mute});
 const g={createLinearGradient:gradient,createRadialGradient:gradient,fillRect(){rects++}};
 const draw=tile=>{rects=0;fx.draw(g,{type:'gear',tile,x:1,y:2,age:.4});return rects};
 assert.ok(draw(21)>draw(14)&&draw(14)>draw(7));assert.equal(notes,0);
 fx.pickup(7);assert.equal(notes,3);notes=0;fx.pickup(14);fx.pickup(14);assert.equal(notes,3);
 fx.pickup(21);assert.equal(notes,8);
 fx.pickup(7,true);assert.equal(notes,14);fx.pickup(7,true);assert.equal(notes,14);
 ac.state='suspended';ac.currentTime=3;fx.pickup(21);assert.equal(notes,14);
});

for(const job of ['warrior','mage','archer','fighter']){
 test(job+' · hub supplies, nearest return, spring revival, quest and gear continuity across four regions',()=>{
  const c=setup(job),{p,LeafRoads:f}=c;
  Object.assign(c,{CustomEvent:class{},dispatchEvent(){},cameraForPlayer:()=>0,cam:0,menuOpen:null,
   loadMap(i){p.map=i;p.x=288;p.y=574;p.story.place=c.MAPS[i].storyId;c.LeafConsumables.arrive();c.LeafSprings.arrive()}});
  installMarkets(c);
  Object.assign(c.Story,{here:()=>true,exit:()=>undefined,healed(){}});
  for(const n of ['consumables','springs'])vm.runInContext(fs.readFileSync(__dirname+'/dist/events/'+n+'.js','utf8'),c);
  const a=c.LeafConsumables,b=c.LeafSprings;
  c.L.session(p,0).model.receive('shared_rabbit_hat');
  const gear=JSON.stringify(p.gear);
  for(const [hub,town] of c.MAPS.entries()){
   if(town.journey?.i!==0||town.journey.job!==job)continue;
   const {key}=town.journey,field=c.MAPS.findIndex(m=>m.journey?.key===key&&m.journey.hunt);
   const boss=c.MAPS.findIndex(m=>m.journey?.key===key&&m.journey.i===6);
   const state=p.story[key]={index:2,count:3,receipts:{one:true,two:true}};
   const before=JSON.stringify(state);
   c.loadMap(hub);p.coins=100;
   const shop=merchant(c,'general');
   assert.equal(f.home(),hub);assert.equal(a.snapshot().shop,shop);
   assert.ok(a.buy('hp_potion',5,0).ok);assert.ok(a.buy('return_nearest',1,0).ok);assert.equal(p.coins,40);
   assert.ok(!a.buy('return_windhaven',1,0).ok);
   p.x+=120;assert.ok(!a.buy('hp_potion',1,0).ok);
   c.loadMap(hub);p.x=town.spring.x;assert.ok(!a.buy('hp_potion',1,0).ok);
   assert.ok(b.interact());c.loadMap(boss);
   assert.ok(!a.use('return_nearest',0).ok);assert.equal(a.snapshot().counts.return_nearest,1);
   c.loadMap(field);assert.equal(a.previewReturn('return_nearest',0).map,hub);
   assert.ok(!a.use('return_nearest',1).ok);assert.ok(a.use('return_nearest',0).ok);
   assert.equal(p.map,hub);assert.equal(p.x,town.spring.x);
   assert.equal(a.snapshot().counts.return_nearest,0);
   c.loadMap(boss);p.hp=1;p.mp=0;assert.ok(b.revive());
   assert.deepEqual([p.map,p.x,p.hp,p.mp],[hub,town.spring.x,500,200]);
   assert.equal(JSON.stringify(p.story[key]),before);assert.equal(JSON.stringify(p.gear),gear);
   p.story.consumables.until.scroll=0;
  }
 });
 test(job+' · first clear and bonus draw only use missing designs from this boss',()=>{
  const c=setup(job),{p,F,L}=c;
  for(const source of c.LeafRoads.catalog().filter(r=>r.job===job&&r.kind==='boss')){
   p.map=c.MAPS.findIndex(m=>m.storyId===source.mapId);
   const map=c.MAPS[p.map],mob={road:true,alive:false,paid:true,source:source.key,roadSlot:0,roadMap:map.storyId,monsterId:source.monsters[0].id,roadBoss:true,roadRematch:false};
   if(job==='warrior'&&source.key!=='dawnwall'){
    assert.equal(F.roll(p,0,map,{...mob},()=>.15).some(d=>F.get(d.itemId).chapter),false);
    assert.equal(F.roll(p,0,map,{...mob},()=>.149).find(d=>F.get(d.itemId).chapter).itemId,'mantle_'+source.key);
    continue;
   }
   const eligible=c.basic.filter(it=>it.tier===map.journey.part+1);
   const result=F.roll(p,0,map,mob,()=>.999);assert.equal(result.length,1);
   const row=L.collectGear(p,0,result[0]);assert.ok(eligible.some(i=>i.id===row.itemId));
   assert.equal(F.roll(p,0,map,mob,()=>0).length,0);
   const rematch={...mob,roadRematch:true};
   assert.equal(F.roll(p,0,map,{...rematch},()=>.25).length,0);
   const bonus=F.roll(p,0,map,rematch,()=>.249);
   assert.equal(bonus.length,Number(eligible.length>1));assert.notEqual(bonus[0]?.itemId,row.itemId);
  }
 });
}
test('all ranks use the displayed fee and cannot spend twice',()=>{
 const c=setup(),{p,F,L}=c;
 const model=L.session(p,0).model;c.menuOpen=null;p.coins=1000;
 const v=c.LeafFirstWorkshop.visit(330,()=>0);
 for(const rank of [1,2,3,4]){
  const cost=[0,4,6,9,12][rank],it=c.basic.find(i=>i.level===30);
  const r=model.receive(it.id),before=p.coins;assert.ok(c.LeafOptions.acquired(r,'drop',()=>.1,rank));
  for(let i=1;i<=3;i++){
   const q=v.forge.quote(r.uid);assert.equal(q.cost,i*cost);assert.ok(v.forge.attempt(q).success);
   assert.equal(v.forge.attempt(q),null);
  }
  assert.equal(v.forge.quote(r.uid).cost,4*cost);
  const quote=v.options.quote(r.uid);assert.equal(quote.cost,cost);const proposal=v.options.draw(quote);
  assert.ok(v.options.resolve(proposal,false));assert.equal(before-p.coins,7*cost);
 }
});
test('smith supply tab confirms price, rejects stale clicks, buys one stack and resumes play',()=>{
 const c=setup(),{p}=c;c.menuOpen=null;p.story.stonewind={index:1};
 c.Story.shopAt=()=>null;c.clearHeldInputs=()=>{};
 vm.runInContext(fs.readFileSync(__dirname+'/dist/events/consumables.js','utf8'),c);
 class Node{
  constructor(){this.children=[];this.scrollTop=0}
  setAttribute(){}
  prepend(node){node.parent=this;this.children.unshift(node)}
  append(...nodes){for(const node of nodes){node.parent=this;this.children.push(node)}}
  replaceChildren(...nodes){this.children=[];this.append(...nodes)}
  showModal(){this.open=true}
  close(){this.open=false}
  remove(){this.parent.children=[]}
  get isConnected(){return this===body||this.parent?.isConnected&&this.parent.children.includes(this)}
  all(){return [this,...this.children.flatMap(n=>n.all())]}
 }
 Node.prototype.querySelector=()=>null;
 c.LeafSupplyUI={icon:()=>new Node()};c.LeafMarket={itemName:()=>new Node()};Node.prototype.getContext=()=>({drawImage(){}});
 const body=new Node();c.document={body,createElement:()=>new Node()};
 const find=t=>body.all().find(n=>n.textContent===t);
 c.LeafRoads.talk();assert.equal(c.Story.paused,true);find('보급품').onclick();
 const buy=()=>find('5개 · 50 코인').onclick();
 buy();find('취소').onclick();assert.equal(p.coins,100);
 buy();const stale=find('구매 확정');stale.onclick();stale.onclick();
 assert.equal(p.coins,50);assert.equal(c.LeafConsumables.snapshot().counts.hp_potion,5);
 const m=c.L.session(p,0).model;
 m.receive('warrior_basic_10_hat');const keep=m.receive('warrior_basic_10_hat');
 find('장비 관리').onclick();find('분해 · 기본 강화석 +1').onclick();find('취소').onclick();
 assert.equal(c.F.rows(p).length,2);
 find('분해 · 기본 강화석 +1').onclick();const scrap=find('분해 확정 · 기본 강화석 +1');scrap.onclick();scrap.onclick();
 assert.equal(c.F.rows(p).length,1);assert.equal(p.gear.forgeShards,1);
 assert(!find('강화석 1개로 강화 · 100%'));
 find('강화 · +1 · 성공 확률 100% · 4 코인').onclick();find('강화 확정').onclick();
 assert.ok(find('강화 성공 · +0 → +1'));assert.ok(find('4 코인 사용'));
 assert.equal(keep.enhance,1);assert.equal(p.gear.forgeShards,1);assert.equal(p.coins,46);
 find('닫기').onclick();assert.equal(c.Story.paused,false);assert.equal(body.children.length,0);
});

for(const job of ['warrior','mage','archer','fighter'])test(job+' · wardrobe respects collection, kit, slot and stats after reload',()=>{
 const c=setup(job),{p,F,L}=c,model=L.session(p,0).model;
 const pair=c.basic.filter(it=>it.kit);
 const weapon=pair[0],skin=pair.find(it=>it.kit===weapon.kit&&it!==weapon),wrong=pair.find(it=>it.kit!==weapon.kit);
 for(const item of [weapon,...c.basic.filter(it=>it.set===weapon.set&&!it.kit)]){
  assert.ok(F.equip(p,0,item.slot,model.receive(item.id).uid));
 }
 const before=JSON.stringify([F.load(p).stats,F.load(p).counts,p.gear.firstEquipped,p.equipment,p.coins]);
 c.menuOpen='character';
 assert.ok(!F.style(p,0,'weapon',skin.id));
 model.receive(wrong.id);model.receive(skin.id);model.receive('shared_rage_hat');
 assert.ok(!F.style(p,0,'weapon',wrong.id));assert.ok(!F.style(p,1,'weapon',skin.id));
 assert.ok(F.style(p,0,'weapon',skin.id));assert.ok(F.style(p,0,'hat','shared_rage_hat'));
 const b=c.p=JSON.parse(c.saved);L.restore(b);
 assert.equal(F.load(b).visible.weapon.id,skin.id);assert.equal(F.load(b).look.hat.id,'shared_rage_hat');
 assert.equal(JSON.stringify([F.load(b).stats,F.load(b).counts,b.gear.firstEquipped,b.equipment,b.coins]),before);
 assert.ok(F.equip(b,0,'weapon',F.rows(b,'weapon').find(r=>r.itemId===wrong.id).uid));
 assert.equal(F.load(b).visible.weapon.id,wrong.id);
 assert.ok(F.style(b,0,'hat',null));assert.equal(F.load(b).visible.hat.id,F.load(b).items.hat.id);
 assert.ok(F.style(b,0,null,null));assert.equal(Object.keys(b.gear.firstStyle).length,0);
});

for(const job of ['warrior','mage','archer','fighter'])test(job+' · three presets, exact copies, reload, missing gear and atomic switches',()=>{
 const c=setup(job),{F,L}=c;
 let a=c.p,m=L.session(a,0).model;
 c.currentArmor=()=>true;c.menuOpen='character';
 const key=i=>JSON.stringify(a.gear.firstPresets?.[i]??null);
 const run=(i,op)=>F.preset(a,0,i,op,key(i));
 const weapon=c.basic.find(it=>it.level===25&&it.kit);
 a.equipment.weapon=weapon.kit;
 assert.equal(run(2,'store'),'');
 const first=m.receive('shared_rabbit_hat'),second=m.receive(first.itemId);
 for(const it of c.basic.filter(it=>it.set===weapon.set&&!it.kit||it===weapon))
  assert.ok(F.equip(a,0,it.slot,m.receive(it.id).uid));
 const full=JSON.stringify(F.load(a).stats);
 assert.equal(run(1,'store'),'');
 assert.ok(F.equip(a,0,'hat',second.uid));
 assert.ok(F.style(a,0,'hat',first.itemId));
 assert.equal(run(0,'store'),'');
 a=c.p=JSON.parse(c.saved);L.restore(a);m=L.session(a,0).model;
 let saves=0;c.save=()=>saves++;
 assert.equal(run(2,'apply'),'');assert.equal(saves,1);
 assert.equal(a.equipment.armor,true);assert.equal(Object.keys(a.gear.firstEquipped).length,0);
 assert.equal(run(1,'apply'),'');assert.equal(saves,2);
 assert.equal(JSON.stringify(F.load(a).stats),full);
 assert.equal(run(0,'apply'),'');assert.equal(a.gear.firstEquipped.hat,second.uid);
 assert.equal(a.gear.firstStyle.hat,first.itemId);
 assert.equal(run(2,'apply'),'');
 a.level=10;const snapshot=JSON.stringify(a);
 assert.match(run(1,'apply'),/레벨/);assert.ok(F.preset(a,1,1,'apply',key(1)));
 assert.equal(JSON.stringify(a),snapshot);a.level=30;
 assert.ok(m.sell(second.uid,1));
 a=c.p=JSON.parse(JSON.stringify(a));L.restore(a);m=L.session(a,0).model;
 assert.notEqual(m.receive(first.itemId).uid,second.uid);
 const before=JSON.stringify(a);
 assert.match(run(0,'apply'),/찾을 수/);assert.equal(JSON.stringify(a),before);
 const stale=key(0);assert.equal(run(0,'clear'),'');
 assert.ok(F.preset(a,0,0,'store',stale));assert.equal(key(0),'null');
});

test('salvage all ranks once, restore and spend stones with coins, never instead of them',()=>{
 const c=setup(),{p,L,F}=c,m=L.session(p,0).model;
 p.coins=0;c.menuOpen=null;
 const v=c.LeafFirstWorkshop.visit(330,()=>.99);
 let sum=0;
 for(const rank of [1,2,3,4]){
  const item=c.basic.find(it=>it.level===30);
  const r=m.receive(item.id),copy=m.receive(item.id);assert.ok(c.LeafOptions.acquired(r,'drop',()=>.1,rank));
  const t=v.salvageQuote(r);sum+=[0,1,2,4,8][rank];
  if(rank>=2){assert.ok(!v.salvage(t));assert.ok(v.salvage(v.salvageQuote(r),true))}
  else assert.ok(v.salvage(t));
  assert.ok(!v.salvage(t,true));assert.equal(p.gear.forgeShards,sum);
  assert.equal(p.coins,0);assert.ok(p.gear.collection.includes(item.id));
  assert.ok(!F.rows(p).includes(r)&&F.rows(p).includes(copy));
 }
 const a=c.p=JSON.parse(c.saved);L.restore(a);
 const shop=c.LeafFirstWorkshop.visit(330,()=>.99),r=F.rows(a)[0];
 assert.equal(a.gear.forgeShards,15);
 assert.equal(shop.forge.quote(r.uid).reason,'funds');
 assert.equal(shop.forge.attempt(shop.forge.quote(r.uid,true)),null);
 assert.equal(a.gear.forgeShards,15);assert.equal(r.enhance,0);
 a.coins=100;r.enhance=4;
 const q=shop.forge.quote(r.uid,true);
 assert.equal(shop.forge.attempt(q).success,false);assert.equal(shop.forge.attempt(q),null);
 assert.equal(r.enhance,4);assert.equal(a.gear.forgeShards,14);assert.equal(a.coins,80);
 const stale=shop.forge.quote(r.uid);a.gear.forgeShards=0;
 assert.equal(shop.forge.attempt(stale),null);
 assert.equal(shop.forge.quote(r.uid).reason,'basic');
});
test('salvage respects protected rows, stale tickets, pending rewards and NPC distance',()=>{
 const c=setup(),{p,L,F}=c,m=L.session(p,0).model;
 const r=m.receive('warrior_basic_10_hat');
 assert.ok(F.equip(p,0,'hat',r.uid));c.menuOpen=null;
 const v=c.LeafFirstWorkshop.visit(330);
 assert.ok(v.salvageQuote(r).reason);
 c.currentArmor=()=>true;
 c.menuOpen='character';assert.equal(F.preset(p,0,0,'store','null'),'');
 assert.ok(F.equip(p,0,'hat',null));c.menuOpen=null;
 assert.match(v.salvageQuote(r).reason,/프리셋/);
 p.gear.firstPresets=[];c.LeafBag={protectedItem:()=>true};
 assert.ok(v.salvageQuote(r).reason);c.LeafBag=null;
 let t=v.salvageQuote(r);r.enhance=1;assert.ok(!v.salvage(t,true));
 assert.ok(!v.salvage(v.salvageQuote(r)));
 t=v.salvageQuote(r);p.x=500;assert.ok(!v.salvage(t,true));p.x=330;
 for(let i=1;i<50;i++)m.receive(r.itemId);
 const waiting=m.receive('shared_rabbit_hat',true);assert.ok(waiting.pending);
 assert.ok(v.salvageQuote(waiting).reason);
 assert.ok(v.salvage(v.salvageQuote(r),true));assert.ok(!waiting.pending);
 assert.equal(F.rows(p).length,50);assert.ok(p.gear.collection.includes(waiting.itemId));
 assert.equal(p.gear.forgeShards,1);
});

for(const job of ['warrior','mage','archer','fighter'])test(job+' · permanent codex, grade and slot rewards, once per character',()=>{
 const c=setup(job),{p,F,L}=c;
 L.session(p,0);c.inventoryTab='도감';
 const pool=c.basic;
 const entry=id=>F.rewards(p).find(r=>r.id==='codex.first.'+id);
 assert.equal(entry('total.all').total,job==='mage'?50:45);
 assert.equal(F.rewards(p).length,10);
 p.gear.collection=Array(12).fill(pool[0].id);
 assert.equal(entry('total.10').n,1);
 assert.equal(F.claimReward(p,0,entry('total.10').id),0);
 const set=pool.find(i=>i.job).set,group=pool.filter(i=>i.set===set);
 p.gear.collection=group.filter(i=>i.slot!=='hat').map(i=>i.id);
 assert.equal(entry('set.'+set).n,6);
 p.gear.collection.push(group.find(i=>i.slot==='hat').id);
 assert.equal(entry('set.'+set).ready,true);
 p.gear.collection=pool.map(i=>i.id);
 const all=F.rewards(p);
 assert.ok(all.every(r=>r.ready));
 assert.equal(F.claimReward(p,1,all[0].id),0);
 c.inventoryTab='장비';assert.equal(F.claimReward(p,0,all[0].id),0);c.inventoryTab='도감';
 let total=0;
 for(const r of all){
  assert.equal(F.claimReward(p,0,r.id),r.amount);total+=r.amount;
  assert.equal(F.claimReward(p,0,r.id),0);
 }
 const b=c.p=JSON.parse(c.saved);L.restore(b);
 assert.equal(b.gear.forgeShards,total);
 assert.ok(F.rewards(b).every(r=>r.claimed&&!r.ready));
 assert.equal(F.claimReward(b,0,all[0].id),0);
 for(const it of pool){
  const source=F.source(b,it,true);
  assert.ok(source&&!source.includes('%')&&!source.includes('Lv.'));
  assert.ok(job==='warrior'?/상점|토끼/.test(source):c.MAPS.some(m=>m.journey?.job===job&&source.includes(m.name)));
 }
});
for(const job of ['warrior','mage','archer','fighter']){
 test(job+' · bulk salvage requires a current, unique, unprotected selection and is atomic',()=>{
  const c=setup(job),{p,L,F}=c,m=L.session(p,0).model;
  const first=m.receive('shared_rabbit_hat'),other=m.receive(first.itemId);
  c.menuOpen=null;installMarkets(c);merchant(c,'smith');
  const smithX=p.x,v=c.LeafFirstWorkshop.visit(smithX);
  assert.equal(v.batchQuote([first,first]),null);
  let t=v.batchQuote([first,other]);assert.equal(t.count,4);
  assert.ok(!v.dismantle(t));assert.ok(!v.dismantle(t,true));
  t=v.batchQuote([first,other]);other.enhance=1;
  assert.ok(!v.dismantle(t,true));assert.equal(v.batchQuote([other]),null);
  other.enhance=0;t=v.batchQuote([first,other]);
  c.LeafBag={protectedItem:(a,s,r)=>r===other};
  assert.ok(!v.dismantle(t,true));assert.equal(F.rows(p).length,2);
  c.LeafBag=null;t=v.batchQuote([first,other]);p.x=smithX+120;
  assert.ok(!v.dismantle(t,true));p.x=smithX;
  t=v.batchQuote([first,other]);assert.ok(v.dismantle(t,true));assert.ok(!v.dismantle(t,true));
  assert.equal(p.gear.forgeShards,4);assert.equal(p.coins,100);
  assert.equal(JSON.parse(c.saved).gear.inventory.length,0);
  assert.ok(p.gear.collection.includes(first.itemId));
 });
}
for(const job of ['warrior','mage','archer','fighter']){
 test(job+' · levels 10–30, growth, stacked critical rolls and retained enhancement under skins',()=>{
  const c=setup(job),{p,L,F}=c,m=L.session(p,0).model;
  const pool=c.basic;
  let previous=0;
  for(p.level=10;p.level<=30;p.level++){
   const available=pool.filter(it=>F.usable(p,it));
   assert.ok(available.length>=previous&&available.length);
   previous=available.length;
  }
  assert.equal(previous,pool.length);
  p.level=30;
  const set=pool.find(it=>it.kit&&it.level===30).set;
  for(const it of pool.filter(it=>it.set===set&&(!it.kit||it===pool.find(i=>i.kit&&i.set===set)))){
   const r=m.receive(it.id);r.enhance=3;r.options=[{critChancePct:10}];
   assert.ok(F.equip(p,0,it.slot,r.uid));
  }
  const look=F.load(p);
  assert.equal(look.weaponLevel,3);
  assert.equal(look.stats.attackFlat,21);
  assert.equal(look.stats.maxHp,80);
  assert.equal(look.stats.critChancePct,46);
  const replacement=pool.find(it=>it.kit===p.equipment.weapon&&it.set!==set);
  m.receive(replacement.id);c.menuOpen='character';
  assert.ok(F.style(p,0,'weapon',replacement.id));
  assert.equal(F.load(p).visible.weapon.id,replacement.id);
  assert.equal(F.load(p).weaponLevel,3);
  assert.deepEqual(F.load(p).stats,look.stats);
 });
}
test('first job forge uses the same growth as the equipped stats, prices and odds for every grade',()=>{
 const c=setup(),{p,L,F}=c,m=L.session(p,0).model;
 c.menuOpen=null;p.coins=100000;
 const v=c.LeafFirstWorkshop.visit(330,()=>0);
 for(let rank=1;rank<=4;rank++){
  const item=c.basic.find(it=>it.level===30&&it.slot==='pants');
  assert.ok(item);
  const r=m.receive(item.id),plan=F.plan(item);assert.ok(c.LeafOptions.acquired(r,'drop',()=>.1,rank));
  Object.assign(p.gear,{forgeShards:21,forgeHighShards:3});
  for(let i=0;i<10;i++){
   const q=v.forge.quote(r.uid);
   assert.equal(q.value,plan.stat.value+5*i);
   assert.equal(q.cost,[0,4,6,9,12][rank]*(i+1));
   assert.equal(q.chance,[100,85,65,60,55,50,45,40,35,30][i]);
   assert.equal(q.basic,Math.max(0,i-3));assert.equal(q.high,Math.max(0,i-7));
   assert.ok(v.forge.attempt(q).success);
  }
  assert.equal(v.forge.quote(r.uid).reason,'max');
 }
});
for(const job of ['warrior','mage','archer','fighter']){
 test(job+' · boss-only drops, codex, permanent effect, wardrobe, protection and reload',()=>{
  const c=setup(job),{L,F,LeafRoads:roads}=c;installMarkets(c);
  assert.equal(F.trophies.length,16);
  assert.equal(new Set(F.trophies.map(it=>it.skill)).size,16);
  const bosses=roads.catalog().filter(r=>r.job===job&&r.kind==='boss');
  assert.equal(bosses.length,4);
  for(const source of bosses){
   const p=c.p={...c.p,gear:undefined,equipment:{armor:false},level:30};c.menuOpen='inventory';
   p.map=c.MAPS.findIndex(m=>m.storyId===source.mapId);
   const it=F.trophies.find(it=>it.chapter===source.key);
   const map=c.MAPS[p.map],mob={road:true,alive:false,paid:true,source:source.key,roadSlot:0,roadMap:map.storyId,monsterId:source.monsters[0].id,roadBoss:true,roadRematch:true};
   const roll=(n,patch={})=>F.roll(p,0,map,{...mob,...patch},()=>n).filter(d=>F.get(d.itemId).chapter);
   assert.equal(roll(.15).length,0);assert.equal(roll(0,{roadBoss:false}).length,0);
   assert.equal(roll(0,{monsterId:'other'}).length,0);
   const result=roll(.149);assert.equal(result.length,1);assert.equal(result[0].itemId,it.id);
   assert.equal(roll(.149,{roadRematch:false}).length,1);
   assert.equal(it.level,source.min);
   const entry=roads.monsterBook().find(r=>r.id===it.chapter+'/'+it.monster);
   assert.ok(roads.getFieldDrops(entry).some(d=>d.id===it.id));
   assert.ok(F.source(p,it,true).includes(source.monsters[0].name));
   assert.ok(!F.source(p,it,true).includes('%'));
   const row=L.collectGear(p,0,result[0]);assert.ok(row);
   assert.equal(L.collectGear(p,0,result[0]),undefined);
   assert.ok(p.gear.collection.includes(it.id));
   assert.equal(F.rewards(p)[0].n,0);
   p.level=it.level-1;assert.ok(!F.equip(p,0,'cape',row.uid));p.level=it.level;
   assert.ok(F.equip(p,0,'cape',row.uid));
   assert.equal(F.stat(p,it.key),it.value);assert.equal(F.load(p).look.cape.id,it.id);
   assert.ok(F.detail(p,row).facts.some(([k,v])=>k===it.skill&&v===it.description));
   const b=c.p=JSON.parse(c.saved);L.restore(b);
   assert.equal(F.stat(b,it.key),it.value);
   assert.ok(F.equip(b,0,'cape',null));assert.equal(F.stat(b,it.key),0);
   b.map=c.MAPS.findIndex(m=>m.journey?.job===job&&m.journey.i===0);
   c.menuOpen=null;merchant(c,'smith');
   const v=c.LeafFirstWorkshop.visit(b.x,()=>0),r=F.rows(b)[0];
   assert.ok(v.salvageQuote(r).extra);assert.equal(v.batchQuote([r]),null);
   const opt=v.options.draw(v.options.quote(r.uid));assert.ok(opt&&v.options.resolve(opt,true));
   assert.ok(v.forge.attempt(v.forge.quote(r.uid)).success);
   c.menuOpen='inventory';assert.ok(F.equip(b,0,'cape',r.uid));assert.equal(F.stat(b,it.key),it.value);
  }
 });
}
test('boss mantle combat conditions use the actual skill, enemy and character state',()=>{
 function wear(chapter){
  const it=setup().F.trophies.find(t=>t.chapter===chapter),c=setup(it.job),{p,F,L}=c;
  const row=L.session(p,0).model.receive(it.id);assert.ok(F.equip(p,0,'cape',row.uid));
  return {c,p,F,hit:(kind='basic',m={})=>Math.round(F.hit(p,m,kind,100))};
 }
 let s=wear('stonewind');assert.equal(s.c.incomingDamage(105),96);
 s=wear('ashgate');s.p.hp=151;assert.equal(s.hit(),100);s.p.hp=150;assert.equal(s.hit(),112);
 s=wear('frostkeep');s.c.incomingDamage(10);assert.equal(s.F.load(s.p).buffs.brace,3);s.F.tick(s.p,3);assert.equal(s.F.load(s.p).buffs.brace,0);
 s=wear('dawnwall');assert.equal(s.hit('basic',{roadBoss:true}),110);
 s=wear('stillwater');assert.equal(s.F.stat(s.p,'regen'),25);
 s=wear('wordfall');s.c.castJobSkill('fireball');assert.equal(s.c.jobCooldowns.fireball,9.6);
 s=wear('unbound');assert.equal(s.hit('fireball'),107);
 s=wear('vowelspring');s.p.mp=140;assert.equal(s.hit('fireball'),112);assert.equal(s.hit(),100);
 s=wear('pinewatch');assert.equal(s.F.stat(s.p,'range'),8);
 s=wear('reedveil');s.p.vy=-5;assert.equal(s.hit(),111);
 s=wear('saltflight');assert.equal(s.hit('piercing'),115);
 s=wear('nightpine');assert.equal(s.hit('arrow',{hp:35,maxHP:100}),114);
 s=wear('emberstep');assert.equal(s.hit(),108);
 s=wear('tidebreak');assert.equal(s.hit(),100);assert.equal(s.hit(),107);s.F.tick(s.p,2.1);assert.equal(s.hit(),100);
 s=wear('cinderpit');s.F.drain(s.p,{hp:100},200);assert.equal(s.p.hp,92);
 s=wear('openhand');for(let i=1;i<=5;i++)assert.equal(s.hit(),i===5?145:100);
});
test('sixteen distinct mantle sprites stay in bounds and reuse their canvas',()=>{
 const c=setup(),frames=[];
 c.document={createElement(){
  const marks=[];frames.push(marks);
  return {getContext:()=>({fillRect(x,y,w,h){
   assert.ok(x>=0&&y>=0&&x+w<=32&&y+h<=36);
   marks.push([this.fillStyle,x,y,w,h]);
  }})};
 }};
 const g={save(){},restore(){},drawImage(){}};
 for(const item of c.F.trophies){
  c.F.draw(g,item,0,0,96);c.F.draw(g,item,0,0,42);
 }
 assert.equal(frames.length,16);assert.equal(new Set(frames.map(f=>JSON.stringify(f))).size,16);
});

function wearFeedback(c){
 const timers=new Map(),cards=new Set();
 let ticket=0;
 class Element{
  constructor(){this.children=[];this.style={}}
  setAttribute(k,v){this[k]=v}
  append(...nodes){this.children.push(...nodes)}
  prepend(n){this.children.unshift(n)}
  replaceChildren(...nodes){this.children=nodes}
  remove(){cards.delete(this)}
  text(){return [this.textContent,...this.children.map(n=>n.text())].join(' ')}
 }
 c.innerHeight=720;c.innerWidth=1280;
 c.document={body:{append:n=>cards.add(n)},createElement:()=>new Element()};
 c.setTimeout=f=>{timers.set(++ticket,f);return ticket};c.clearTimeout=i=>timers.delete(i);
 vm.runInContext(fs.readFileSync(__dirname+'/dist/gear/gear-feedback.js','utf8'),c);
 const text=()=>[...cards].map(n=>n.text()).join(' ');
 function read(){
  const pages=[];
  while(timers.size){
   assert.equal(cards.size,1);assert.equal(timers.size,1);
   pages.push(text());const [id,next]=timers.entries().next().value;timers.delete(id);next();
   assert.ok(pages.length<12);
  }
  assert.equal(cards.size,0);return pages.join(' ');
 }
 return {text,read,cards,timers,fx:c.LeafGearFeedback};
}
for(const job of ['warrior','mage','archer','fighter'])test(job+' · set feedback follows every actual threshold, preset and removal',()=>{
 const c=setup(job),{F,L,p}=c,m=L.session(p,0).model,{fx,read,text}=wearFeedback(c);
 c.menuOpen='character';c.currentArmor=()=>true;
 c.equippedWeapon=()=>c.currentWeapons()[p.equipment.weapon];
 c.attackInterval=()=>c.equippedWeapon()?.interval??1;
 c.maxHP=()=>Math.round((500+F.stat(p,'maxHp'))*(1+F.stat(p,'hpPct')/100));
 c.maxMP=()=>Math.round(200*(1+F.stat(p,'mpPct')/100));
 const preset=(i,action)=>F.preset(p,0,i,action,JSON.stringify(p.gear.firstPresets?.[i]??null));
 p.level=60;p.secondJob={warrior:'darkKnight',mage:'druid',archer:'shadowArcher',fighter:'qigong'}[job];
 p.equipment.weapon=F.kitFor(p);
 assert.equal(preset(2,'store'),'');
 const catalog=[...F.craftPool(p,35),...F.craftPool(p,60)];
 const sets=new Set(catalog.map(it=>it.set));
 assert.equal(sets.size,2);
 let i=0;
 for(const set of sets){
  const pieces=catalog.filter(it=>it.set===set),steps=F.plan(pieces[0]).setEffects;
  const start=fx.snapshot(p,0);
  for(const [index,item] of pieces.entries()){
   const row=m.receive(item.id);
   assert.ok(F.equip(p,0,item.slot,row.uid));
   const report=read(),step=steps.find(s=>s.count===index+1);
   assert.equal(report.includes('세트 발동'),!!step);
   if(step)assert.ok(report.includes(step.text),report);
  }
  const end=fx.snapshot(p,0),delta=fx.changes(start,end);
  assert.equal(delta.filter(r=>r.kind==='set').length,4);
  assert.ok(delta.some(r=>r.label===(job==='mage'?'주문력':'공격력')&&r.gain));
  assert.equal(end.stats.get('방어력').value,c.defense()+F.defenseBonus(p,c.defense()));
  if(job==='archer')assert.ok(delta.some(r=>r.label==='치명타 확률'&&r.gain));
  if(job==='mage')assert.equal(end.stats.get('최대 MP').value,220);
  assert.equal(preset(i++,'store'),'');assert.equal(text(),'');
  assert.equal(preset(2,'apply'),'');
  const off=read();for(const step of steps)assert.ok(off.includes(step.count+'세트 해제'),off);
 }
 assert.equal(preset(0,'apply'),'');assert.equal(preset(1,'apply'),'');
 const swap=read();assert.match(swap,/세트 교체/);
 assert.equal(swap.match(/세트 발동/g).length,4);assert.equal(swap.match(/세트 해제/g).length,4);
 assert.equal(preset(1,'apply'),'');assert.equal(read(),'');
});
test('shared thresholds, same item copies, capped crit, rejected slots and quick swaps',()=>{
 const c=setup(),{p,F,L}=c,m=L.session(p,0).model,{text,read,timers,cards}=wearFeedback(c);
 const sets=new Set(c.items.filter(it=>!it.job&&it.set&&F.wearable(it)).map(it=>it.set));
 assert.deepEqual([...sets].sort(),['rabbit','rage','vampire']);
 for(const set of sets){
  const pieces=c.items.filter(it=>it.set===set),steps=F.plan(pieces[0]).setEffects;
  for(const [i,item] of pieces.entries()){
   const r=m.receive(item.id);
   assert.ok(F.equip(p,0,item.slot,r.uid));
   const msg=read();
   if(i)assert.ok(msg.includes(steps[i-1].text),msg);
   else assert.doesNotMatch(msg,/세트 발동/);
   assert.ok(F.equip(p,0,item.slot,m.receive(item.id).uid));
   assert.equal(text(),'');
  }
  for(const [i,item] of pieces.entries()){
   assert.ok(F.equip(p,0,item.slot,null));
   if(i<2)assert.ok(text().includes((3-i)+'세트 해제'));
  }
  read();
 }
 p.critChancePct=100;
 const before=c.LeafGearFeedback.snapshot(p,0);
 const hat=m.receive('shared_rabbit_hat');hat.options=[{critChancePct:10}];
 assert.equal(F.equip(p,1,'hat',hat.uid),false);assert.equal(text(),'');
 assert.ok(F.equip(p,0,'hat',hat.uid));assert.doesNotMatch(text(),/치명타 확률/);
 const diff=c.LeafGearFeedback.changes(before,c.LeafGearFeedback.snapshot(p,0));
 assert.ok(diff.some(row=>row.label==='치명타 데미지'&&/60% → 90%/.test(row.text)));
 assert.ok(!diff.some(row=>row.label==='치명타 확률'));
 assert.equal(timers.size,0);assert.equal(cards.size,0);read();
});
test('adventurer knife and bag actions report final bonuses only on successful changes',()=>{
 const c=setup(),{p,L}=c;p.job=null;
 const m=L.session(p,0).model,knife=m.receive('iron_dagger'),boots=m.receive('traveler_boots');
 const {read,text,fx}=wearFeedback(c);
 let before=fx.snapshot(p,0);
 const changes=()=>{const next=fx.snapshot(p,0),diff=fx.changes(before,next);before=next;assert.equal(read(),'');return diff.map(r=>r.label+' '+r.text).join(' ')};
 let host;L.connect({bind(h){host=h;return ()=>{}}},p,0,'male');
 assert.ok(L.wear(p,0,knife.uid,false));assert.match(changes(),/공격력.*10 → 13/);
 assert.ok(L.wear(p,0,knife.uid,false));assert.match(changes(),/공격력.*13 → 10/);
 assert.ok(host.perform('equip',{uid:boots.uid}));assert.match(changes(),/보행 속도 보너스.*0% → 2%/);
 assert.equal(host.perform('equip',{uid:boots.uid}),false);assert.equal(text(),'');
 assert.ok(host.perform('unequip',{uid:boots.uid}));assert.match(changes(),/2% → 0%/);
});

test('workshop buyback restores exact gear for this visit, rejects reload, full bags and stale NPCs',()=>{
 const c=setup(),{p,L}=c;
 vm.runInContext(fs.readFileSync(__dirname+'/dist/gear/buyback.js','utf8'),c);
 c.menuOpen=null;
 const row=L.session(p,0).model.receive(c.items[0].id);
 row.enhance=2;row.options=[{type:'walkPct',value:1}];
 const original=JSON.stringify(row);
 const v=c.LeafFirstWorkshop.visit(330,()=>0);
 assert(v.sell(row));assert.equal(p.buyback,undefined);
 const m=L.session(p,0).model;
 c.document={createElement:()=>({setAttribute(){},append(){}})};
 let receipt;c.LeafBuyback.draw({replaceChildren(){}},v.current,()=>{},'',()=>true,(_,r)=>receipt=r);
 assert.ok(receipt);const redeem=()=>c.LeafBuyback.redeem(p,0,receipt,v.current);
 const saved=JSON.parse(c.saved);
 assert.equal(saved.buyback,undefined);
 for(let i=0;i<50;i++)assert.notEqual(m.receive(c.items[1].id).uid,row.uid);
 assert.match(redeem(),/가방/);
 assert(m.sell(m.bag()[0].uid,0));p.x=500;assert.match(redeem(),/다시/);p.x=330;
 assert.match(redeem(),/완료/);assert.equal(p.coins,100-Math.ceil(c.F.plan(c.items[0]).rank*5/10));
 assert.equal(JSON.stringify(m.bag().find(r=>r.uid===row.uid)),original);
 assert.match(redeem(),/다시/);assert.equal(m.bag().length,50);
 c.p=saved;assert.match(c.LeafBuyback.redeem(saved,0,receipt,()=>true),/다시/);
});

test('all thirteen active class hubs keep their local and mainland scroll routes before and after advancement',()=>{
 let trips=0;
 for(const [job,second] of Object.entries({warrior:'paladin',mage:'druid',fighter:'qigong',archer:'shadowArcher'})){
  const c=setup(job),{p,LeafRoads:roads,LeafJobChapters:chapters}=c;
  c.menuOpen=null;
  c.loadMap=i=>{p.map=i;p.x=288;p.y=574;p.story.place=c.MAPS[i].storyId;c.LeafConsumables.arrive()};
  installMarkets(c);
  vm.runInContext(fs.readFileSync(__dirname+'/dist/events/consumables.js','utf8'),c);
  const mainland=c.Story.ids.windhaven=c.MAPS.push({storyId:'windhaven',name:'바람결 마을'})-1;
  const a=c.LeafConsumables,route=chapters.paths[job];
  p.story.journal={windhaven:{arrivedJob:job},harvest:{i:22},pilgrimage:{}};
  c.loadMap(mainland);
  for(const [i,key] of route.entries()){
   const hub=c.MAPS.findIndex(m=>m.storyId===key),town=c.MAPS[hub];
   const field=c.MAPS.findIndex(m=>m.journey?.key===key&&m.journey?.hunt);
   for(const promoted of [false,true]){
    Object.assign(p,{level:promoted?60:job==='warrior'?25:10+i*5,secondJob:promoted?second:null,coins:100});
    c.loadMap(hub);const shop=merchant(c,'smith'),name=town.name+' Lv.'+p.level;
    const visit=c.LeafFirstWorkshop.visit(p.x);
    assert(visit?.current(),name);assert.equal(roads.home(),hub,name);
    if(shop!=='road'){
     assert.equal(a.snapshot().shop,null);
     merchant(c,'general');assert(!visit.current());assert(!c.LeafFirstWorkshop.visit(p.x));
    }
    assert.equal(a.snapshot().shop,shop);
    assert(a.buy('return_windhaven',1,0).ok,name);assert(a.buy('return_nearest',1,0).ok,name);
    assert.equal(p.coins,75);c.loadMap(field);assert(!visit.current());
    assert.equal(a.previewReturn('return_nearest',0).map,hub,name);assert(a.use('return_nearest',0).ok);assert.equal(p.map,hub);
    assert.equal(a.previewReturn('return_windhaven',0).code,'cooldown');p.story.consumables.until.scroll=0;
    assert(a.use('return_windhaven',0).ok);assert.equal(p.map,mainland);p.story.consumables.until.scroll=0;
    assert.equal(a.snapshot().counts.return_windhaven,0);assert.equal(a.snapshot().counts.return_nearest,0);
    trips++;
   }
   p.story.journal.pilgrimage[key]={step:13,count:0,seen:[]};
  }
 }
 assert.equal(trips,26);
});

test('all four smith routes apply one point per rank on weapons and armor and restore only successful payment',()=>{
 for(const job of ['warrior','mage','archer','fighter']){
  const c=setup(job),{p,L,F}=c;installMarkets(c);
  const model=L.session(p,0).model;
  const pieces=['weapon','shirt'].map(slot=>c.basic.find(it=>it.slot===slot&&it.level===10));
  p.coins=900;Object.assign(p.gear,{forgeShards:42,forgeHighShards:6});
  const rows=pieces.map(it=>model.receive(it.id));
  for(const [i,row] of rows.entries())assert.ok(F.equip(p,0,pieces[i].slot,row.uid),job+' '+i);
  c.menuOpen=null;merchant(c,'smith');
  const visit=c.LeafFirstWorkshop.visit(p.x,()=>0);
  assert.ok(visit?.current(),job);
  for(const [i,row] of rows.entries()){
   const {key,value}=F.plan(pieces[i]).stat;
   assert.equal(F.stat(p,key),value);
   for(let n=1;n<=10;n++){
    const q=visit.forge.quote(row.uid);assert.equal(q.reason,null);
    const result=visit.forge.attempt(q);assert.equal(result.success,true);
    F.changed(p,result.persisted);assert.equal(F.stat(p,key),value+n);
   }
  }
  visit.close();
  c.p=JSON.parse(c.saved);assert.ok(L.restore(c.p)!==false);
  assert.deepEqual([c.p.coins,c.p.gear.forgeShards,c.p.gear.forgeHighShards],[460,0,0]);
  for(const it of pieces){
   const {key,value}=F.plan(it).stat;
   assert.equal(F.stat(c.p,key),value+10);
  }
 }
});

for(const job of ['warrior','mage','archer','fighter'])for(const fault of ['return','throw']){
 test(job+' · failed '+fault+' keeps old gear, caps and hot presets until the next successful save',()=>{
  const c=setup(job),{p,F,L}=c,model=L.session(p,0).model;
  c.menuOpen='character';c.currentArmor=()=>true;
  const kit=c.basic.find(it=>it.level===25&&it.kit);
  p.equipment.weapon=kit.kit;
  const run=(i,op)=>F.preset(p,0,i,op,JSON.stringify(p.gear.firstPresets?.[i]??null));
  assert.equal(run(0,'store'),'');
  for(const part of ['shirt','hat','pants','weapon']){
   const item=part==='weapon'?kit:c.basic.find(it=>it.level===25&&it.slot===part);
   assert(F.equip(p,0,part,model.receive(item.id).uid));
  }
  c.maxHP=()=>100+F.stat(p,'maxHp');
  c.maxMP=()=>80+(F.load(p).items.hat?40:0);
  p.hp=c.maxHP();p.mp=c.maxMP();
  assert(p.hp>100&&p.mp>80);
  const extra=model.receive('shared_rabbit_hat');
  const old=F.load(p),g=p.gear,refs=[p.equipment,g.firstEquipped,g.firstPresets];
  const before=JSON.stringify(p);let writes=0,announcements=0;
  c.LeafGearFeedback={watch:()=>()=>announcements++};
  c.save=()=>{writes++;if(fault==='throw')throw Error('storage full');return false};
  const fail=fn=>{
   const count=writes;
   assert(fn());assert.equal(writes,count+1);
   assert.equal(JSON.stringify(p),before);assert.equal(F.load(p),old);
   assert.equal(p.equipment,refs[0]);assert.equal(g.firstEquipped,refs[1]);assert.equal(g.firstPresets,refs[2]);
   assert.equal(announcements,0);
  };
  fail(()=>!F.equip(p,0,'pants',null));
  fail(()=>!F.equip(p,0,'hat',null));
  fail(()=>!F.equip(p,0,'hat',extra.uid));
  fail(()=>!c.changeEquipment('armor',true));
  fail(()=>!c.changeEquipment('weapon',null));
  fail(()=>!F.style(p,0,'hat',extra.itemId));
  for(const action of ['apply','store','clear'])fail(()=>run(0,action).includes('저장'));
  c.save=()=>{writes++;c.saved=JSON.stringify(p);return true};
  assert.equal(run(0,'apply'),'');assert.equal(announcements,1);
  assert.equal(p.hp,100);assert.equal(p.mp,80);
  assert.equal(JSON.stringify(p),c.saved);assert.equal(writes,10);
 });
}
