'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const flush=()=>new Promise(resolve=>setImmediate(resolve));
// Exercise the real portrait selection and keyboard handling with a minimal DOM.
function dialogue(c){
 const noop=()=>{},nodes=new Map();
 function node(id){
  if(!nodes.has(id))nodes.set(id,{style:{},dataset:{},children:[],querySelector:node,focus:noop,
   setAttribute:noop,append:noop,animate:noop,showModal:noop,close:noop,classList:{add:noop,remove:noop,toggle:noop}});
  return nodes.get(id);
 }
 node('.ld-choices').children=[node('accept'),node('later')];
 let key;
 Object.assign(c,{custom:{name:'모험가'},leafSound:{play:noop},clearHeldInputs:noop,setTimeout:noop,clearTimeout:noop,
  bindings:{talk:'Space'},keyName:code=>code,addEventListener:(type,fn)=>{if(type==='keydown')key=fn},
  document:{body:node('body'),createElement:node,getElementById:node}});
 c.Story.brief=noop;
 c.StoryDialogue=vm.runInContext(fs.readFileSync(__dirname+'/dist/dialogue/dialogue.js','utf8')+';StoryDialogue',c);
 const press=(code='Space')=>key({code,preventDefault:noop,stopImmediatePropagation:noop});
 return {node,press,finish(){
  assert(c.StoryDialogue.active());
  for(let i=0;i<40&&c.StoryDialogue.active();i++)press();
  assert(!c.StoryDialogue.active()&&!c.Story.paused);
 }};
}
const moods=new Set(['neutral','happy','angry','awkward','serious','sad','startled','worried','relieved','determined']);
function setup(){
 const c={started:true,menuOpen:false,activeCharacterSlot:0,GROUND:574,WORLD:2320,MAPS:[],Story:{ids:{},paused:false},
  Windhaven:{data:{springs:{}}},mobs:[],Image:class{},W:1280,cam:0,save(){},hud(){},msg(){},spawn:(x,y)=>({alive:true,x,y}),
  p:{job:'warrior',level:15,hp:100,x:2000,y:574,story:{journal:{windhaven:{arrivedJob:'warrior',palaceStep:17,patrol:{stage:9}}}}},
  StoryDialogue:{active:()=>false},StoryEvents:{active:()=>false,play:async steps=>{
   for(const step of steps){
    if(step.type==='actor')step.update(1);
    if(step.type==='dialogue')for(const {speaker,npcId,line,expression} of step.lines){
     assert(moods.has(expression),speaker+' · '+expression);
     if(npcId==='unknown')continue;
     const face={style:{},dataset:{}};
     assert(c.StoryDialogue.paintSpeaker(face,speaker,line,expression,npcId),speaker);
     // After Tears only these three explicit moods override the neutral portrait.
     const actor=['player','kyle','knightCommander'].includes(npcId);
     const shown=actor&&['happy','angry','serious'].includes(expression)?expression:'neutral';
     assert.equal(face.dataset.expression,shown,speaker+' · '+line);
    }
   }
   c.scenes.push(steps);return c.result||'complete';
  }},scenes:[],xpToNextLevel:l=>l*100,gainXP:x=>c.awards.push(x),awards:[],performance};
 c.window=c;vm.createContext(c);
 dialogue(c);
 const load=f=>vm.runInContext(fs.readFileSync(__dirname+'/dist/'+f,'utf8'),c,{filename:f});
 const tag=require('./rules.json').find(r=>r[2].includes('events/job-chapters.js'))[2];
 for(const [f] of tag.slice(tag.indexOf('events/job-chapters.js')).matchAll(/events\/[\w-]+\.js/g))load(f);
 load('maps/roads30.js');load('events/warrior-harvest.js');
 const h=c.LeafHarvest;
 for(const id of ['boriyeoul','barleyWaves','windmillHill','brookwoodTrail','caldeonAcademy','sparrowField','goatRidge'])
  c.Story.ids[id]=c.MAPS.push({storyId:id,name:id,npcs:[],localLinks:[],width:2320})-1;
 c.LeafRoads.install();
 for(let i=0;i<3;i++){
  c.MAPS[i].localLinks.push({to:c.MAPS[i+1].storyId});
  c.MAPS[i+1].localLinks.push({to:c.MAPS[i].storyId});
 }
 h.link();
 c.Story.scatter=m=>h.roll(m);
 const go=(id,x=500)=>{c.p.map=c.MAPS.findIndex(m=>m.storyId===id);assert(c.p.map>=0);c.p.x=x;c.mobs=[]};
 go('boriyeoul',2000);
 return {c,h,go};
}
test('only a promoted warrior arriving after the Lv15 report can start. No slot bleed or double reward',async()=>{
 const {c,h}=setup(),w=c.p.story.journal.windhaven;
 for(const job of ['fighter','mage','archer']){c.p.job=job;h.tick();assert.equal(h.log().length,0)}
 c.p.job='warrior';w.patrol.stage=8;h.tick();assert.equal(c.scenes.length,0);
 w.patrol.stage=9;h.tick();c.activeCharacterSlot=1;await flush();assert.equal(c.awards.length,0);
 c.result='cancel';h.tick();await flush();assert.equal(c.awards.length,0);
 c.result='skip';h.tick();h.tick();await flush();h.tick();await flush();
 assert.deepEqual(c.awards,[300]);assert.equal(h.log().at(-1).id,'harvest:2');
});
test('22 quests, manual reports, fixed XP, ground pickup, reload and solo Arden encounter',async()=>{
 const {c,h,go}=setup(),s=()=>c.p.story.journal.harvest;
 const check=i=>{assert.equal(s().i,i);assert.equal(h.log().filter(q=>q.status!=='completed').length,Number(i<22));assert.equal(c.awards.length,i)};
 const speak=async(id,x)=>{go(id,x);assert.equal(h.talk(),true,'step '+s().i);await flush()};
 const town=x=>speak('boriyeoul',x),gate=x=>speak('ashgate',x);
 h.tick();await flush();check(1);await town(1590);await town(810);check(3);
 for(const [i,x,map,id,n,item] of [[3,455,'barleyWaves','barleyMouse',60],[4,455,'sparrowField','plumpSparrow',60],
  [5,1260,'windmillHill','strawRaccoon',40,'barley_flour'],[6,310,'goatRidge','stoneGoat',70],
  [9,1400,'brookwoodTrail','chestnutHedgehog',60],[15,990,'ag_lock','coil',0,'hoist_cog'],[18,1660,'ag_span','pike',50]]){
  const report=i>=15?gate:town;
  c.p.level=20;
  check(i);await report(x);check(i);go(map);
  if(item==='hoist_cog'){
   const q=h.log().at(-1);
   assert.match(q.description,/옛 권양소에서 톱니지네를 잡고.*맞물림 톱니 5개/);
   assert.match(q.objectives[0].label,/톱니지네를 잡고 맞물림 톱니 줍기/);
   assert.match(h.instruction(),/톱니지네.*맞물림 톱니.*0 \/ 5/);
   assert.equal(h.roll({alive:false,monsterId:'rust'},()=>0),undefined);
  }
  h.roll({alive:false,monsterId:'wrong'});assert.equal(s().kills,0);
  for(let j=0;j<Math.max(n,6);j++){
   const m={alive:false,monsterId:id};
   const drop=h.roll(m,()=>j===0?.1:.099);
   assert.equal(drop,item&&j>0&&j<=5?item:undefined);
   assert.equal(h.roll(m,()=>0),undefined);
   if(drop){assert.equal(s().items,j-1);assert(h.collect(drop))}
   if(j===3)c.p=JSON.parse(JSON.stringify(c.p));
  }
  check(i);assert.equal(s().kills,n);assert.equal(h.log().at(-1).status,'ready');assert.equal(c.mobs.length,0);
  const ready=h.log().at(-1);
  assert(ready.objectives.length&&ready.objectives.every(o=>o.count===o.total&&o.kind!=='talk'));
  assert.equal(ready.map,c.Story.ids[i>=15?'ashgate':'boriyeoul']??c.MAPS.findIndex(m=>m.storyId==='ashgate'));
  if(i===6)assert.equal(ready.objectives[0].monsterId,'stoneGoat');
  await report(x);check(i+1);assert.equal(c.awards[i],20*h.log()[i].level);
  if(i===6){
   await town(1590);await town(620);await town(225);assert(!h.talk());await town(1180);await town(1870);await town(620);
  }
  if(i===9){
   await town(810);await town(810);
   for(const x of [600,910,1190,1240,1240])await speak('ag_road',x);
   await gate(1350);
  }
  if(i===15){
   await gate(1350);for(const x of [410,905,1450])await speak('ag_under',x);
   await gate(1350);await gate(1660);
  }
 }
 check(19);c.p.level=19;await gate(1350);assert(!s().accepted);
 c.p.level=20;await gate(1350);go('ag_keep');assert(h.boss());
 c.LeafRoads.enter();c.LeafRoads.tick(.2);
 assert.deepEqual(c.mobs.map(m=>m.monsterId),['arden']);
 const boss=c.mobs[0];boss.alive=false;boss.hp=0;c.LeafRoads.killed(boss);
 assert(!h.boss());assert.equal(s().kills,1);assert.equal(s().i,19);
 c.awards.pop();await gate(1350);await gate(1350);await speak('caldeonAcademy',788);check(22);
 assert(!h.talk());assert.equal(s().paid.length,22);
});
test('a partial development update never issues an unreachable hunt, then resumes without replay',async()=>{
 const {c,h,go}=setup(),links=c.MAPS[0].localLinks;
 c.MAPS[0].localLinks=[];h.tick();await flush();go('boriyeoul',1590);assert(h.talk());await flush();
 assert.equal(h.log().length,2);assert(h.log().every(q=>q.claimed));assert(!h.talk());
 c.MAPS[0].localLinks=links;assert.equal(h.log().at(-1).id,'harvest:3');
 h.link();assert.equal(c.MAPS[3].localLinks.filter(e=>e.to==='ashgate').length,1);
 go('ashgate');const ids=c.LeafRoads.gates().map(d=>c.MAPS[d.to].storyId);
 assert.deepEqual(Array.from(ids),['brookwoodTrail','ag_road']);
 assert.equal(c.awards.length,2);
});
function errands(){
 const c=require('./harvest-maps.test.cjs').setup();
 const v={c,go:(id,x)=>{c.go(id);c.p.x=x}};
 c.awards=[];c.gainXP=n=>c.awards.push(n);c.p.level=15;
 c.p.story.journal.entries={};c.p.story.journal.pins=[];c.p.story.journal.muted=[];
 c.p.equipment={weapon:'greatsword'};c.Image=class{async decode(){}};
 for(const f of ['gear/model','gear/ledger','gear/weapon-catalog','gear/first-job-data','gear/first-job-drops',
  'gear/shared-armor','gear/first-job','gear/options','events/harvest-errands'])
  vm.runInContext(fs.readFileSync(__dirname+'/dist/'+f+'.js','utf8'),c,{filename:f});
 c.StoryDialogue.open=(q,mode,callback)=>{c.finish=callback;callback()};
 const api=c.LeafHarvestErrands;
 const speak=(map,x)=>{v.go(map,x);assert(api.talk(),map+' '+x)};
 return {...v,api,speak,ledger:vm.runInContext('StoryLedger',c)};
}
test('Garam trades thirty picked up shadows once, no free cape on a full bag, torso and pants only from kills',()=>{
 const {c,go,api,speak,ledger}=errands(),p=c.p,gear=c.LeafFirstJob;
 p.level=17;go('ashgate',2030);assert(!api.talk());p.level=18;
 const cape='shared_vampire_cape',key='side:shadow-cloak';
 const live=ledger.session(p,0);
 assert.equal(ledger.groundGear(p,0,cape),null);assert.equal(c.LeafFirstJobDrops.get(gear.get(cape)),null);
 assert.equal(gear.source(p,gear.get(cape),true),'어둠을 머금은 망토');
 assert(!gear.offer(cape));
 speak('ashgate',2030);go('ag_lock');
 const map=c.MAPS[p.map],mob=()=>({road:true,roadSlot:0,source:'ashgate',roadMap:'ag_lock',monsterId:'coil',level:18,paid:true,alive:false});
 const rolls=[.06,.004999,.004999];
 const pieces=gear.roll(p,0,map,mob(),()=>rolls.shift());
 assert.deepEqual(Array.from(pieces,m=>m.itemId),['shared_vampire_shirt','shared_vampire_pants']);
 const miss=[.06,.005,.005];
 assert(!gear.roll(p,0,map,mob(),()=>miss.shift()).length);
 for(const drop of pieces){
  assert(ledger.collectGear(p,0,drop));assert(gear.source(p,gear.get(drop.itemId),true).includes('톱니지네'));
 }
 assert(!api.roll({...mob(),roadBoss:true},()=>0));
 assert(!api.roll(mob(),()=>.10));
 for(let i=0;i<30;i++){
  const m=mob(),item=api.roll(m,()=>.099);
  assert.equal(item,'ash_shadow');assert(!api.roll(m,()=>0));
  assert.equal(api.items()[0].count,i);assert(api.collect(item));
  if(i===14)p.story.journal=JSON.parse(JSON.stringify(p.story.journal));
 }
 assert(!api.roll(mob(),()=>0));assert(!api.collect('ash_shadow'));
 assert.equal(api.quests().find(q=>q.id===key).status,'ready');
 while(live.model.receive('shared_rabbit_hat')){}
 speak('ashgate',2030);assert.equal(api.items()[0].count,30);assert.equal(c.awards.length,0);
 p.gear.inventory.pop();speak('ashgate',2030);c.finish();
 assert.equal(p.gear.inventory.filter(r=>r.itemId===cape).length,1);assert.deepEqual(c.awards,[180]);
 assert.equal(api.items().length,0);assert.equal(api.quests().find(q=>q.id===key).status,'completed');
});
test('sheep can be found in any order, survive reload and pay once on report',()=>{
 const {c,api,speak}=errands(),p=c.p;
 assert.equal(api.quests().length,1);
 speak('boriyeoul',805);
 for(const [map,f] of [['barleyWaves',.72],['barleyWaves',.24],['windmillHill',.215],['windmillHill',.755],['brookwoodTrail',.55]]){
  speak(map,Math.round(f*c.MAPS[c.Story.ids[map]].width));assert(!api.talk());p.story.journal=JSON.parse(JSON.stringify(p.story.journal));
 }
 assert.equal(p.coins||0,0);p.level=20;speak('boriyeoul',805);c.finish();
 assert(!api.talk());assert.equal(p.coins,500);assert.deepEqual(c.awards,[225]);
});
test('The five clues for Emil require completed dialogues in order and one manual report',()=>{
 const {c,go,api,speak}=errands(),p=c.p,{press,finish,node}=dialogue(c);
 const id='side:mill-repair',quest=()=>api.quests().find(q=>q.id===id);
 const hill='windmillHill',emil=()=>speak('boriyeoul',380);
 const sites=[.12,.33,.50,.65,.89].map(f=>Math.round(f*c.MAPS[c.Story.ids[hill]].width));
 const reload=()=>{p.story.journal=JSON.parse(JSON.stringify(p.story.journal))};
 assert(!quest());p.level=16;
 assert.equal(quest().title,'밀가루 도둑의 정체');
 emil();press('Escape');assert.equal(quest().status,'available');
 emil();finish();assert.equal(quest().objectives[0].total,5);
 for(const [i,x] of sites.entries()){
  assert.equal(quest().status,'active');assert.equal(quest().map,c.Story.ids[hill]);
  if(i+1<sites.length){go(hill,sites[i+1]);assert(!api.talk())}
  speak(hill,x);press();assert(c.Story.paused);
  assert.equal(node('#ld-name').textContent,'모험가');
  if(i===4)assert.match(node('#ld-line').textContent,/밀짚너구리/);
  press('Escape');assert(!c.Story.paused);assert.equal(quest().objectives[0].count,i);
  assert(api.talk());finish();assert(!api.talk());reload();
  assert.equal(quest().objectives[0].count,i+1);
 }
 assert.equal(quest().status,'ready');assert.equal(quest().map,c.Story.ids.boriyeoul);
 emil();press('Escape');assert(!quest().claimed);assert.equal(p.coins||0,0);assert.deepEqual(c.awards,[]);
 emil();finish();reload();assert(quest().claimed);assert(!api.talk());
 go(hill,sites[0]);assert(!api.talk());
 assert.equal(p.coins,700);assert.deepEqual(c.awards,[240]);
});
test('out-of-order repairs in older saves count towards the new clue trail',()=>{
 const {c,go,api}=errands(),p=c.p,id='side:mill-repair';
 p.level=16;p.story.journal.entries[id]={counts:[2],found:[4,2]};
 const hill='windmillHill',width=c.MAPS[c.Story.ids[hill]].width;
 go(hill,Math.round(.12*width));assert(!api.talk());
 c.LeafMilly={quest:()=>null};c.LeafErrands={quests:()=>[]};
 vm.runInContext(fs.readFileSync(__dirname+'/dist/events/warrior-lab.js','utf8'),c);
 const side=id=>({...api.debugStages().find(d=>d.id===id),kind:'side'});
 const q=side(id);
 c.LeafWarriorLab.target(q);
 assert(Math.abs(p.x-.50*width)<86,'F8 should select the third clue, got x='+p.x);
 assert(api.talk());c.finish();
 const e=p.story.journal.entries[id];
 assert.deepEqual([...e.found],[0,1,2]);assert.equal(e.counts[0],3);
 assert(!api.talk());assert.deepEqual(c.awards,[]);
 c.LeafWarriorLab.target(q);assert(api.talk());assert.equal(e.counts[0],4);
 // The sheep are still independent sites, so rescuing the second one leaves the first.
 const sheep='side:lost-sheep';
 p.story.journal.entries[sheep]={counts:[1],found:[1]};
 go('barleyWaves',500);
 c.LeafWarriorLab.target(side(sheep));assert(api.talk());
 assert.deepEqual([...p.story.journal.entries[sheep].found],[1,0]);
});
test('Lv.15–19 equipment follows live monster levels and both books. Shadows stay on the six gate species',()=>{
 const {c,speak,api}=errands(),p=c.p;
 p.level=20;speak('ashgate',2030);
 const gear=c.LeafFirstJob,stock=Array.from(gear.stock.filter(it=>it.level===15),it=>it.id);
 const set=['shared_vampire_shirt','shared_vampire_pants'],eligible=new Set(['barleyPheasant']),found=new Set();
 assert.equal(stock.length,9);
 for(const id of c.LeafHarvestMaps.hunts){
  const map=c.go(id),gate=id.startsWith('ag_');
  for(let n=0;n<9;n++)c.LeafRoads.tick(.16);
  assert.equal(c.mobs.length,44);
  for(const mob of c.mobs){
   const m={...mob,alive:false,paid:true};
   const allowed=m.level>=15&&m.level<=19;
   if(allowed)eligible.add(m.monsterId);
   assert.deepEqual(Array.from(gear.roll(p,0,map,m,()=>0),d=>d.itemId),allowed?[stock[0],...set]:[],id);
   assert.equal(gear.roll(p,0,map,m,()=>0).length,0);
   assert.equal(api.roll(m,()=>0),gate?'ash_shadow':undefined,id);
   const row=c.LeafRoads.monsterBook().find(r=>r.id==='ashgate/'+m.monsterId);
   const listed=c.LeafRoads.getFieldDrops(row).map(d=>d.id);
   assert(!listed.includes('shared_vampire_cape'));
   for(const item of [...stock,...set])assert.equal(listed.includes(item),allowed,id+' '+item);
   if(gate)found.add(m.monsterId);
  }
 }
 assert.equal(found.size,6);assert.equal(eligible.size,12);
 for(const id of [...stock,...set]){
  const item=gear.get(id),sources=c.LeafFirstJobDrops.get(item).sources,text=gear.source(p,item,true);
  assert.equal(sources.length,12);
  assert.deepEqual(new Set(sources.map(s=>s.monsterId)),eligible);
  assert(!text.includes('사슬기병')&&!text.includes('아르덴'));
  for(const s of sources){
   assert(text.includes(s.monsterName),id+' '+s.monsterName);
   assert.equal(s.chance,stock.includes(id) ? .06/9 : .005);
  }
 }
});
test('Desert stock shares one 6% roll equally. Vampire shirt and pants each roll separately at 0.5%',()=>{
 const {c,ledger}=errands(),p=c.p,gear=c.LeafFirstJob,map=c.go('barleyWaves');
 c.LeafRoads.tick(.16);
 const dead={...c.mobs[0],alive:false,paid:true};
 const outcome=(...rolls)=>Array.from(gear.roll(p,0,map,{...dead},()=>rolls.shift()),d=>d.itemId);
 const [shirt,pants]=['shared_vampire_shirt','shared_vampire_pants'];
 assert.deepEqual(outcome(.06,.005,.005),[]);
 assert.deepEqual(outcome(.06,.004999,.005),[shirt]);
 assert.deepEqual(outcome(.06,.005,.004999),[pants]);
 assert.deepEqual(outcome(.059999,.004999,.004999),['warrior_basic_15_cape',shirt,pants]);
 const ids=Array.from(gear.stock.filter(it=>it.level===15),it=>it.id);
 const counts=new Map();
 for(let i=0;i<9000;i++){
  const [id]=outcome((i+.5)/9000,1,1);
  counts.set(id,(counts.get(id)||0)+1);
 }
 assert.deepEqual(ids.map(id=>counts.get(id)),Array(9).fill(60));
 assert.equal(counts.get(undefined),8460);
 for(const change of [{paid:false},{alive:true},{roadBoss:true},{roadMap:'ag_lock'},{roadSlot:1},{level:14},{level:20},{monsterId:'pike'}])
  assert.equal(gear.roll(p,0,map,{...dead,...change},()=>0).length,0);
 const drops=gear.roll(p,0,map,dead,()=>0);
 assert.equal(drops.length,3);
 for(const drop of drops){
  assert(!ledger.collectGear(p,1,drop));assert(ledger.collectGear(p,0,drop));assert(!ledger.collectGear(p,0,drop));
 }
 ledger.restore(p);
 for(const d of drops)assert(p.gear.collection.includes(d.itemId));
});

test('village entrance tracks the actual arrival and Kyle has room for his sword',async()=>{
 for(const x of [2832,320]){
  const {c,h,go}=setup();
  c.WORLD=3152;go('boriyeoul',x);h.tick();await flush();
  const intro=c.scenes.at(-1),walk=intro.find(e=>e.type==='walk');
  assert.equal(intro.find(e=>e.type==='focus').x,x);
  assert.equal(walk.ms,Math.round(Math.abs(x-walk.x)*1000/260));
  assert.equal(intro.find(e=>e.type==='face').dir,-1);
  assert.equal(intro.find(e=>e.type==='actor'&&e.ms===800)?.ms,800);
  c.p.story.journal.harvest.i=7;
  go('boriyeoul',1590);assert(h.talk());await flush();
  const spar=c.scenes.at(-1);
  assert.equal(spar.find(e=>e.type==='walk').x,1686);
  assert.equal(spar.find(e=>e.type==='face').dir,-1);
  assert.equal(spar.find(e=>e.type==='actor').ms,1120);
  assert.equal(c.mobs.length,0);
 }
});

test('harvest navigation follows live doors, sites, pickups and manual reports after reloading',()=>{
 const c=require('./harvest-maps.test.cjs').setup(),{p,LeafHarvest:h,MAPS,Story}=c;
 const town='boriyeoul',ids=Story.ids;
 ids.caldeonAcademy=MAPS.push({storyId:'caldeonAcademy',width:2200,fieldLinks:[{to:'caldeonCity',x:145}]})-1;
 MAPS[ids.caldeonCity].fieldLinks.push({to:'caldeonAcademy',x:3640,rangeX:62});
 c.go(town);
 const start=(i,extra={})=>p.story.journal.harvest={i,sites:[],paid:[],accepted:false,kills:0,items:0,...extra};
 const follow=goal=>{
  const seen=new Set();
  while(MAPS[p.map].storyId!==goal){
   assert(!seen.has(p.map),'portal loop');seen.add(p.map);
   const m=MAPS[p.map],hint=h.guidance();
   assert.equal(hint[5],true,m.storyId+' → '+goal);
   const e=(m.harvest?.links||m.localLinks||m.fieldLinks).find(d=>d.x===hint[2]);
   assert(e);p.x=e.x;assert.equal(h.guidance()[0],'dropThrough');c.go(e.to);
  }
 };
 start(0);assert.equal(h.guidance().length,0);
 for(const q of h.debugStages().slice(1)){
  const s=start(q.i);follow(q.home);
  if(!q.start)assert.equal(h.guidance()[2],q.i===10?2490:q.x,q.title);
  if(q.order||q.start){
   s.accepted=true;follow(q.field||q.home);
   if(q.sites){
    for(const [i,x] of q.sites.entries()){
     assert.equal(h.guidance()[2],x);s.sites.push(i);
    }
   }else assert.equal(h.guidance().length,0);
   if(q.i===5){
    Story.questDrop=key=>key==='barley_flour'?{x:717,y:414}:undefined;
    assert.equal(h.guidance()[6],'hand');delete Story.questDrop;
   }
   s.items=5;s.kills=h.log().at(-1).objectives.find(o=>o.kind==='kill')?.total||0;
   p.story.journal.harvest=JSON.parse(JSON.stringify(s));
   follow(q.home);assert.equal(h.guidance()[2],q.x);assert.match(h.guidance()[1],/보고/);
  }
 }
 start(22);assert.equal(h.guidance(),undefined);
 start(19);p.level=19;follow('ag_span');assert.equal(h.guidance().length,0);
 p.level=20;follow('ashgate');assert.equal(h.guidance()[2],1350);
});

test('the tutorial draws the next harvest arrow even without a legacy quest',()=>{
 const c=require('./harvest-maps.test.cjs').setup(),noop=()=>{};
 let panel,arrows=0;
 c.go('boriyeoul');c.p.story.journal.harvest={i:1,sites:[],paid:[250]};
 Object.assign(c.Story,{here:()=>true,codexLesson:()=>false});
 Object.assign(c,{fieldArtScale:{player:1},ctx:{save:noop,restore:noop,translate:noop,rotate(){arrows++},fillRect:noop,globalAlpha:1},
  document:{body:{append(n){if(n.id==='leaf-guide')panel=n}},createElement:()=>({children:[{},{},{},{}],style:{},setAttribute:noop})}});
 const ui=vm.runInContext(fs.readFileSync(__dirname+'/dist/events/tutorial.js','utf8').split('const StoryRewards=')[0]+';StoryTutorial',c);
 ui.frame();assert.equal(arrows,1);assert.match(panel.children[2].textContent,/카일/);
 c.Story.paused=true;ui.frame();assert.equal(arrows,1);
 c.Story.paused=false;ui.toggle();ui.frame();assert.equal(arrows,1);
});

test('harvest HUD follows the next door, then the hunt counter and the report instead of a legacy exit',()=>{
 const c=require('./harvest-maps.test.cjs').setup(),ui={},h=c.LeafHarvest;
 c.$=id=>ui[id]??={dataset:{}};
 const s=c.p.story.journal.harvest={i:4,accepted:true,sites:[],kills:0,items:0,paid:[]};
 c.go('boriyeoul');
 assert.equal(h.board(),true);
 assert.equal(ui.questText.textContent,'황금물결 보리밭 이동');
 c.go('barleyWaves');
 assert(c.LeafRoads.board());
 assert.equal(ui.questText.textContent,'참새 둥지 들판 이동');
 c.go('sparrowField');s.kills=45;c.LeafRoads.board();
 assert.equal(ui.questText.textContent,'통통참새 토벌 45 / 60');
 s.kills=60;
 assert.equal(h.nextStop(c.MAPS[c.Story.ids.boriyeoul]),'황금물결 보리밭');
 c.go('boriyeoul');assert.match(h.instruction(),/브루노에게 보고/);
 Object.assign(s,{i:15,kills:0});c.go('ashgate');c.LeafRoads.board();
 assert.equal(ui.questText.textContent,'수레바퀴 고개 이동');
 c.go('ag_lock');s.items=3;assert.match(h.instruction(),/3 \/ 5/);
 Object.assign(s,{i:19,accepted:false,items:0});c.p.level=19;c.go('ag_span');
 assert.equal(h.instruction(),'20레벨 달성');
});

test('Ashgate patrols count 50 local kills each, coexist with shadows and pay once on report',()=>{
 const {c,go,api,speak}=errands(),p=c.p;
 const fields=[['ag_road','ram',2360,17],['ag_roost','beak',1660,18],['ag_wall','rust',1350,18],['ag_kennel','hound',990,19]];
 const quest=id=>api.quests().find(q=>q.id==='side:ashgate-'+id);
 go('ashgate',2360);
 assert(!quest('ram'));
 for(const [field,id,x,level] of fields){
  p.level=level;assert.equal(quest(id).status,'available');
  speak('ashgate',x);const q=quest(id);
  assert.equal(q.status,'active');assert.equal(q.map,c.Story.ids[field]);
  assert(q.description.includes(c.MAPS[q.map].name)&&q.description.includes('50마리'));
  assert.equal(q.objectives[0].monsterId,id);assert.equal(q.objectives[0].total,50);
 }
 speak('ashgate',2030);
 c.Story.scatter=m=>{if(api.roll(m,()=>0))api.collect('ash_shadow')};
 for(const [field,id] of fields){
  c.go(field);c.LeafRoads.tick(.1);
  const kill=m=>{assert.equal(m.monsterId,id);m.alive=false;m.hp=0;c.LeafRoads.killed(m);api.roll(m,()=>0)};
  const first=c.mobs[0];
  for(const change of [{roadSlot:1},{roadMap:'ag_keep'},{roadBoss:true},{source:'debug'},{paid:false}])
   api.roll({...first,alive:false,paid:true,...change},()=>0);
  assert.equal(quest(id).objectives[0].count,0);
  c.mobs.forEach(kill);assert.equal(quest(id).objectives[0].count,44);
  p.story.journal=JSON.parse(JSON.stringify(p.story.journal));
  c.go(field);c.LeafRoads.tick(.1);
  c.mobs.slice(0,5).forEach(kill);assert.equal(quest(id).status,'active');
  c.mobs.slice(5,7).forEach(kill);
  const q=quest(id);assert.equal(q.status,'ready');assert.equal(q.map,c.Story.ids.ashgate);
  assert.equal(q.objectives[0].count,50);assert(!q.claimed);
 }
 assert.equal(api.items()[0].count,30);
 c.awards.length=0;
 for(const [,id,x] of fields){
  speak('ashgate',x);c.finish();assert.equal(quest(id).status,'completed');assert(!api.talk());
 }
 assert.deepEqual(c.awards,[255,270,270,285]);assert.equal(p.coins,2800);
});

test('Bruno counts only accepted grove boars, keeps progress on reload and pays once after report',()=>{
 const {c,go,api,speak}=errands(),p=c.p;
 const q=()=>api.quests().find(r=>r.id==='side:boar-glen');
 p.level=16;go('boriyeoul',620);assert(!q());
 p.level=17;assert.equal(q().status,'available');
 const mob=()=>({monsterId:'maneBoar',road:true,roadMap:'boarGlen',source:'ashgate',alive:false,paid:true,roadSlot:0});
 c.go('boarGlen');api.roll(mob());
 speak('boriyeoul',620);assert.equal(q().region,'늙은 참나무 골짜기');
 assert.match(q().description,/숲갈기멧돼지 50마리/);
 p.level=18;speak('ashgate',2030);
 c.go('brookwoodTrail');api.roll({...mob(),roadMap:'brookwoodTrail'});
 c.go('boarGlen');api.roll({...mob(),monsterId:'ram'});
 assert.equal(q().objectives[0].count,0);
 c.Story.scatter=m=>assert.equal(api.roll(m,()=>0),undefined);
 for(const n of [44,5,1]){
  c.go('boarGlen');c.LeafRoads.tick(.1);
  for(const m of c.mobs.slice(0,n)){
   assert.equal(m.monsterId,'maneBoar');m.alive=false;m.hp=0;c.LeafRoads.killed(m);api.roll(m);
  }
  p.story.journal=JSON.parse(JSON.stringify(p.story.journal));
  if(n===5){assert.equal(q().status,'active');assert.equal(q().objectives[0].count,49)}
 }
 assert.equal(q().status,'ready');assert.equal(q().region,'보리여울 마을');assert(!q().claimed);
 c.awards.length=0;speak('boriyeoul',620);c.finish();
 assert.equal(q().status,'completed');assert.deepEqual(c.awards,[255]);assert.equal(p.coins,700);
});
