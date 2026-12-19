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
 c.p.map=c.MAPS.findIndex(m=>m.journey?.job===job&&m.journey.i===0);
 return c;
}
for(const job of ['warrior','mage','archer','fighter']){
 test(job+' · all actual sources, option, UID, level gate, wear, save, restore, unequip',()=>{
  const c=setup(job),{F,L}=c;
  const all=c.items.filter(i=>!i.job||i.job===job);
  assert.equal(all.length,job==='mage'?71:69);
  for(const item of all){
   const a=c.p={...c.p,gear:undefined,equipment:{weapon:null,armor:true}};
   const plan=c.LeafFirstJobDrops.get(item);
   const sources=plan.sources.filter(s=>s.job===job);assert.ok(sources.length,item.id);
   for(const s of sources){
    a.map=c.MAPS.findIndex(m=>m.storyId===s.mapId);
    const map=c.MAPS[a.map],mob={paid:true,road:true,alive:false,source:map.journey.key,monsterId:s.monsterId,roadBoss:s.kind==='boss'};
    assert.equal(F.roll(a,0,map,{...mob},()=>s.chance).some(d=>d.itemId===item.id),false);
    const d=F.roll(a,0,map,mob,()=>0).find(d=>d.itemId===item.id);
    assert.ok(d,item.id);assert.equal(F.roll(a,0,map,mob,()=>0).length,0);
    assert.equal(L.collectGear(a,1,d),undefined);
    const r=L.collectGear(a,0,d);
    assert.equal(L.collectGear(a,0,d),undefined);assert.ok(r);assert.equal(r.options.length,1);
    assert.ok(a.gear.collection.includes(item.id));assert.equal(L.inspect(a,0).book,0);
    a.level=plan.level-1;assert.ok(!F.equip(a,0,item.slot,r.uid));
    a.level=30;assert.ok(!F.equip(a,1,item.slot,r.uid));assert.ok(F.equip(a,0,item.slot,r.uid));
    assert.equal(F.load(a).items[item.slot],item);
    if(item.kit)assert.equal(a.equipment.weapon,item.kit);else assert.equal(F.load(a).look[item.slot].id,item.id);
    const b=c.p=JSON.parse(c.saved);L.restore(b);
    assert.equal(F.load(b).items[item.slot],item);assert.deepEqual(JSON.stringify(b.gear),JSON.stringify(a.gear));
    assert.ok(F.stat(b,F.plan(item).stat.key)>=F.plan(item).stat.value);
    assert.ok(F.equip(b,0,item.slot,null));assert.equal(F.load(b).items[item.slot],undefined);
    c.p=a;
   }
  }
 });
 test(job+' · full sets, field stats and class restrictions',()=>{
  const c=setup(job),{p,L,F}=c,model=L.session(p,0).model;
  const wrong=c.items.find(i=>i.job&&i.job!==job);
  assert.ok(!F.equip(p,0,wrong.slot,model.receive(wrong.id).uid));
  const sets=new Set(c.items.filter(i=>i.job===job).map(i=>i.set));
  for(const set of sets){
   for(const it of c.items.filter(i=>i.set===set))assert.ok(F.equip(p,0,it.slot,model.receive(it.id).uid));
   assert.equal(F.load(p).counts[set],7);assert.equal(Object.keys(F.load(p).items).length,7);
   assert.ok(c.basicPower()>20);assert.ok(L.critChance(p)>0);
   if(set==='stars'){c.castJobSkill('fireball');assert.equal(c.jobCooldowns.fireball,9.5)}
   if(set==='sun'){c.summonIceShield(1);assert.equal(Math.round(c.iceShield.capacity),110)}
   if(set==='grove')assert.equal(c.currentWeapons()[p.equipment.weapon].range,520);
   if(set==='falcon')assert.ok(c.currentWeapons()[p.equipment.weapon].interval<1);
   if(set==='citadel'){assert.ok(c.incomingDamage(40)<35);assert.equal(F.load(p).buffs.brace,3)}
   if(set==='dragon')assert.ok(F.hit(p,{},'skybreaker',100)>110);
  }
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
 const api=c.LeafJobChapters.active(),plan=api.plan();
 p.story[api.key]={version:1,index:26,count:0,seen:[],items:{},receipts:Object.fromEntries(plan.rows.map(q=>[q.id,true]))};
 const before=JSON.stringify(p.story);
 const door=f.gates().find(d=>c.MAPS[d.to].journey?.i===6);
 assert.ok(door);p.map=door.to;f.enter();f.tick(.2);
 const m=c.mobs[0];assert.ok(m.roadRematch);m.alive=false;m.death=0;
 let n=0;c.Story.scatter=(m,d)=>{assert.equal(d.coins,0);n++};
 f.killed(m);f.killed(m);assert.equal(n,1);assert.ok(!c.xp);
 assert.equal(JSON.stringify(p.story),before);
 f.tick(1);assert.equal(c.mobs.length,0);f.tick(12);assert.ok(c.mobs[0].roadRematch);
});

test('all drop rates and class-specific source labels match the real roads',()=>{
 const c=setup(),seen=new Set();
 for(const item of c.items)for(const src of c.LeafFirstJobDrops.get(item).sources){
  const label=c.F.source({job:src.job},item);
  assert.ok(label.includes(src.monsterName)&&label.includes(src.mapName)&&label.includes(src.jobName));
  assert.equal(parseFloat(src.chanceText),Math.round(src.chance*1000)/10);
  seen.add(src.chanceText);
 }
 for(const n of ['2.5%','1.2%','0.6%'])assert.ok(seen.has(n));
});
test('comparison calculates both set thresholds and exact UID without mutating the save',()=>{
 const {p,L,F}=setup(),model=L.session(p,0).model;
 const add=id=>model.receive(id);
 for(const id of ['shared_rabbit_hat','shared_rabbit_gloves','shared_fairy_cape']){
  const row=add(id);assert.ok(F.equip(p,0,F.get(id).slot,row.uid));
 }
 const row=add('shared_fairy_hat'),other=add('shared_fairy_hat');
 row.enhance=3;
 const before=JSON.stringify(p),facts=F.detail(p,row).facts;
 assert.ok(facts.some(([k,v,t])=>t==='loss'&&v.includes('보행')));
 assert.ok(facts.some(([k,v,t])=>t==='gain'&&v.includes('공격력')));
 assert.ok(facts.some(([k,v])=>k==='치명타 확률'&&v.includes('+3%p')));
 assert.ok(!F.detail(p,other).facts.some(([k])=>k==='치명타 확률'));
 assert.equal(JSON.stringify(p),before);
});
test('hero and relic use distinct beams and game effects bus with a pickup cooldown',()=>{
 let notes=0,rects=0;
 const mute=()=>{},ac={state:'running',currentTime:1,createOscillator:()=>({frequency:{},connect:mute,start(){notes++},stop:mute}),
 createGain:()=>({connect:mute,gain:{setValueAtTime:mute,exponentialRampToValueAtTime:mute}})};
 const c={window:{},leafSound:{storyBus:()=>({ac,out:{}})}};
 vm.runInNewContext(fs.readFileSync(__dirname+'/dist/gear/loot-fx.js','utf8'),c);
 const fx=c.window.LeafLootFX,gradient=()=>({addColorStop:mute});
 const g={createLinearGradient:gradient,createRadialGradient:gradient,fillRect(){rects++}};
 const draw=tile=>{rects=0;fx.draw(g,{type:'gear',tile,x:1,y:2,age:.4});return rects};
 assert.ok(draw(21)>draw(14)&&draw(14)>draw(7));assert.equal(notes,0);
 fx.pickup(7);assert.equal(notes,0);fx.pickup(14);fx.pickup(14);assert.equal(notes,3);
 fx.pickup(21);assert.equal(notes,8);ac.state='suspended';ac.currentTime=3;fx.pickup(21);assert.equal(notes,8);
});
