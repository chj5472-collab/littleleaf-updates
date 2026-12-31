'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');

function game(){
 const math=Object.create(Math);math.random=()=>.55; // Guaranteed first clear, no random rematch drops.
 let saves=[];
 const p={x:1530,y:574,level:60,xp:0,job:'warrior',secondJob:'paladin',hp:500,mp:500,potions:0,coins:3000,
  story:{id:'patrol',status:'done',history:{},journal:{finale:{chapter:5,books:Array.from({length:6},()=>({step:4,first:0,last:0,clues:[],boss:0}))}}},
  equipment:{weapon:'swordShield',armor:false}};
 const c=vm.createContext({p,started:true,activeCharacterSlot:0,menuOpen:null,GROUND:574,MAPS:[],mobs:[],
  Windhaven:{data:{springs:{}},arrive(){}},ElinaHome:{},Math:math,cam:0,cameraForPlayer:()=>0,
  dispatchEvent(){},CustomEvent:class{},performance,StoryTrial:{active:()=>false},
  spawn:(x,y)=>({x,y,base:y,home:x,alive:true}),maxHP:()=>500,maxMP:()=>500,hud(){},msg(){},refreshMenus(){},
  currentWeapons:()=>({swordShield:{}}),xpToNextLevel:()=>5000,Image:class{async decode(){}cloneNode(){return new this.constructor()}},
  keys:new Set(),action:null,keyName:code=>code?.replace(/^Key/,'')||'',bindings:{left:'ArrowLeft',right:'ArrowRight',pickup:'KeyZ'}});
 c.window=c;
 for(const file of ['dist/maps/story-field','dist/maps/elina-yard','story',...['model','ledger','weapon-catalog','first-job-data','first-job-drops',
  'shared-armor','first-job','options','materials','expedition-shop'].map(s=>'dist/gear/'+s),
  'dist/events/life','dist/events/consumables','dist/events/springs','dist/events/last-leaf','dist/events/memory-groves','dist/events/finale'])
  vm.runInContext(fs.readFileSync(__dirname+'/'+file+'.js','utf8'),c,{filename:file});
 const [s,ledger]=vm.runInContext('[Story,StoryLedger]',c);
 const model=ledger.session(p,0).model;
 c.LeafFinale.install(c.MAPS,s.ids);
 c.save=()=>{saves.push(JSON.parse(JSON.stringify(c.p)));return true};
 // As in game.js, gainXP saves immediately unless the hero is already capped.
 c.gainXP=n=>{if(c.p.level>=60)return;c.p.xp+=n;c.save()};
 c.loadMap=i=>{c.p.map=i;s.arrive();c.save()};
 const enter=stage=>c.loadMap(s.ids['finale_5_'+stage]);
 const kill=()=>{const m=c.mobs[0];assert(m.alive);p.x=m.x;p.y=m.y;m.alive=false;c.LeafFinale.killed(m);c.LeafFinale.killed(m)};
 const tick=n=>{for(let i=0;i<n;i++)s.collectField(.02)};
 enter(0);assert(c.LeafConsumables.buy('return_nearest',1,0).ok);
 const back=()=>{assert(c.LeafConsumables.use('return_nearest',0).ok);assert.equal(p.map,s.ids.finale_5_0)};
 const clear=()=>{saves=[]};
 return {p,c,s,ledger,model,enter,kill,tick,back,clear,saves:()=>saves};
}

for(const n of [0,1,26,50])test('first clear Z then town scroll after '+n+' frames settles exactly once',()=>{
 const g=game(),{p,c,s}=g,coins=p.coins;
 g.enter(4);g.kill();s.pickup();g.tick(n);g.back();
 const saved=g.saves().at(-1);
 assert.equal(saved.gear.inventory.length,1);assert.equal(saved.coins,coins+445);
 assert.equal(saved.story.journal.finale.books[5].boss,1);
 assert.equal(saved.story.journal.finale.books[5].step,5);
 assert(c.LeafEquipment.gradeOf(p.gear.inventory[0])>=3);
 g.enter(4);p.x=1010;assert(c.LeafFinale.talk());assert(c.mobs[0].finaleRematch);
 g.kill();s.pickup();g.tick(1);p.x=760;assert(c.LeafFinale.talk());
 assert.equal(p.gear.inventory.length,1);assert.equal(p.coins,coins+890);
});

test('no automatic equipment or coins without a nearby pickup input',()=>{
 for(const key of ['none','far','slot','newHero']){
  const g=game(),{p,c,s}=g,coins=p.coins;
  g.enter(4);g.kill();
  if(key==='far')p.x=100;
  if(key!=='none')s.pickup();
  g.tick(1);
  if(key==='slot')c.activeCharacterSlot=1;
  if(key==='newHero')c.p=JSON.parse(JSON.stringify(p));
  g.enter(0);
  assert.equal(c.p.gear.inventory.length,0,key);assert.equal(c.p.coins,coins,key);
 }
});

test('a full bag keeps the requested boss item pending across reload until there is room',()=>{
 const g=game(),{p,c,s,model,ledger}=g;
 const id=c.LeafFirstJob.craftPool(p,60)[0].id;
 for(let i=0;i<ledger.capacity;i++)assert(model.receive(id));
 g.enter(4);g.kill();s.pickup();g.tick(25);g.back();
 assert.equal(model.pending().length,1);
 const restored=c.p=g.saves().at(-1);ledger.restore(restored);
 const after=ledger.session(restored,0).model;
 assert.equal(after.pending().length,1);
 const drop=after.pending()[0];assert(c.LeafEquipment.gradeOf(drop)>=3);
 assert(after.discardBatch([after.bag()[0]]));
 after.collectPending();assert.equal(after.pending().length,0);
 assert.equal(after.bag().filter(row=>row.uid===drop.uid).length,1);
});

for(const stage of [1,3])test('the first saved frame of each stage '+stage+' kill has matching XP, tally and step',()=>{
 const g=game(),{p,c}=g,q=p.story.journal.finale.books[5],key=stage===1?'first':'last';
 const goal=c.LeafFinale.goal(5,stage);
 for(const [level,count] of [[55,0],[55,19],[55,39],[55,goal-1],[60,1],[60,goal-1]]){
  p.level=level;p.xp=0;q.step=stage;q[key]=count;q.trail=[0,0,0,0];q.trail[stage]=count;
  g.enter(stage);g.clear();const base=c.mobs[0].xp;g.kill();
  const bonus=count===19||count===39||count===goal-1?1000:0;
  assert.equal(p.xp,level===60?0:base+bonus);
  assert(g.saves().length>0);
  for(const snapshot of g.saves()){
   const saved=snapshot.story.journal.finale.books[5];
   assert.equal(saved[key],count+1);assert.equal(saved.trail[stage],count+1);
   assert.equal(saved.step,count+1===goal?stage+1:stage);
   assert.equal(snapshot.xp,p.xp);assert.equal(snapshot.kills,p.kills);
  }
 }
});

test('deep encounter blocks scroll, death returns to registered spring, next victory saves the best time only',()=>{
 const g=game(),{p,c}=g,journey=p.story.journal.finale,q=journey.books[5];
 journey.ended=true;q.step=6;q.boss=1;
 p.x=1040;assert(c.LeafSprings.interact());
 const spring=p.map;
 const challenge=()=>{g.enter(4);p.x=1270;assert(c.LeafFinale.talk());assert(c.mobs[0].deep)};
 challenge();assert.equal(c.LeafConsumables.use('return_nearest',0).code,'blocked');
 p.hp=0;assert(c.LeafSprings.revive());
 assert.equal(p.map,spring);assert.equal(p.x,1040);assert.equal(p.hp,c.maxHP());
 assert.equal(q.boss,1);assert.equal(q.best,undefined);
 challenge();c.LeafFinale.tick(15);g.kill();assert.equal(q.best,15);
 challenge();c.LeafFinale.tick(25);g.kill();
 assert.equal(g.saves().at(-1).story.journal.finale.books[5].best,15);
 g.back();assert.equal(p.map,spring);
});

test('hidden grove: return and reload keep collected materials and prevent duplicate claims',async()=>{
 const g=game(),{p,c,s}=g;
 c.StoryEvents={active:()=>false,play:async()=> 'skip'};
 g.enter(3);
 const trail=c.MAPS[p.map].finale.trail;
 Object.assign(p,{x:trail.x,y:trail.y});assert(c.LeafFinale.portal());
 const grove=c.MAPS[p.map];assert(grove.finale.grove);
 const tree=c.LeafGroves.treeX(grove.finale.chapter);
 for(const b of grove.platforms.slice(0,3)){Object.assign(p,{x:b.x+b.w/2,y:b.y});assert(c.LeafFinale.talk())}
 Object.assign(p,{x:tree,y:c.GROUND});assert(c.LeafFinale.talk());
 assert.equal(p.story.materials.gather_amber,1);
 g.back();c.p=g.saves().at(-1);c.LeafFinale.restore();
 assert.equal(c.p.map,s.ids.finale_5_0);
 c.loadMap(s.ids[grove.storyId]);Object.assign(c.p,{x:tree,y:c.GROUND});
 assert(c.LeafFinale.talk());await new Promise(r=>setImmediate(r));
 assert.equal(c.p.story.materials.gather_amber,1);
 assert.equal(c.p.story.journal.finale.groves[5].reply,undefined);
});

test('the first save of a third clue or paid report already points to the next objective',async()=>{
 const g=game(),{p,c,s}=g,journey=p.story.journal.finale;
 const q=journey.books[4];p.level=55;journey.chapter=4;journey.books.length=5;
 q.step=2;q.clues=[0,1];
 c.StoryEvents={active:()=>false,play:async steps=>{steps.find(row=>row.type==='choice')?.select(1);return 'complete'}};
 const talk=async(stage,x)=>{
  c.loadMap(s.ids['finale_4_'+stage]);p.x=x;g.clear();
  assert(c.LeafFinale.talk());await new Promise(r=>setImmediate(r));
  assert(g.saves().length);return g.saves()[0];
 };
 const clues=await talk(2,2430);
 assert.equal(clues.story.journal.finale.books[4].response,1);
 assert.equal(clues.story.journal.finale.books[4].step,3);
 assert.equal(clues.xp,600);
 q.boss=1;q.step=5;
 const coins=p.coins,report=await talk(0,650);
 assert.equal(report.story.journal.finale.books[4].step,6);
 assert.equal(report.story.journal.finale.chapter,5);
 assert.equal(report.story.journal.finale.books[5].step,0);
 assert.equal(report.coins,coins+1400);
});

// Use the same click handlers as the guide's noticeboard without simulating
// the canvas. The ledger, spring, field and achievement code stay live.
function noticeboard(g){
 const {p,c}=g,arc=p.story.journal.finale;
 for(const a of arc.books)Object.assign(a,{boss:1,step:6});
 arc.ended=true;p.x=545;
 let panel;
 const element=type=>({type,children:[],attrs:{},setAttribute(k,v){this.attrs[k]=v},
  append(child){this.children.push(child)},showModal(){panel=this;this.open=true},
  close(){this.open=false},remove(){},focus(){}});
 c.document={body:element('body'),createElement:element,querySelector:()=>panel?.open?panel:null};
 c.clearHeldInputs=()=>{};c.$=()=>element('canvas');
 return ()=>{
  assert(c.LeafFinale.talk());assert(panel.open);
  const lines=panel.children.find(e=>e.type==='section').children;
  const footer=panel.children.find(e=>e.type==='footer').children;
  return {panel,lines,footer,town:i=>lines[i].children[2],boss:i=>lines[i].children[3]};
 };
}
test('ended routes let the hero reach each deep challenge, return and revisit without free clears',()=>{
 const g=game(),{p,c,s}=g,open=noticeboard(g),arc=p.story.journal.finale,coins=p.coins;
 for(let i=0;i<6;i++){
  const view=open();
  assert.equal(view.lines.length,6);
  view.boss(i).onclick();
  assert.equal(s.paused,false);
  assert.equal(p.map,s.ids['finale_'+i+'_4']);assert.equal(p.x,1270);
  assert.equal(c.mobs.length,0);assert.equal(arc.books[i].best,undefined);
  if(i===0){
   p.x=220;c.LeafFinale.restore();c.LeafFinale.enter();assert.equal(p.x,760);
   assert.equal(c.mobs.length,0);assert.equal(arc.books[i].best,undefined);p.x=1270;
  }
  assert(c.LeafFinale.talk());assert(c.mobs[0].deep);
  c.LeafFinale.tick(11+i);g.kill();assert.equal(arc.books[i].best,11+i);
  p.x=760;assert(c.LeafFinale.talk());assert.equal(p.map,s.ids['finale_'+i+'_0']);
  p.x=650;const next=open();assert(next.town(i).disabled);assert.match(next.lines[i].children[1].children[1].textContent,/심층 최고/);
  next.town((i+1)%6).onclick();assert.equal(p.map,s.ids['finale_'+((i+1)%6)+'_0']);
 }
 assert.equal(p.coins,coins);assert.equal(arc.chapter,5);assert(arc.ended);
 c.p=g.saves().at(-1);c.p.map=-1;c.LeafFinale.restore();assert.equal(c.p.map,s.ids.finale_0_0);
 assert.deepEqual(c.p.story.journal.finale.books.map(a=>a.best),[11,12,13,14,15,16]);
});
test('noticeboard shortcuts respect slot identity, cancel, victory receipts and real book entry points',()=>{
 const g=game(),{c,p,s}=g,open=noticeboard(g),arc=p.story.journal.finale;
 const coins=p.coins;let medals=0,codex=0;c.LeafMedals={toggle(){medals++}};c.LeafGearUI={openBook(){codex++}};
 open().footer[0].onclick();open().footer[1].onclick();assert.equal(medals,1);assert.equal(codex,1);
 const first=open();first.panel.oncancel({preventDefault(){}});first.boss(3).onclick();assert(!s.paused);
 arc.books[2].boss=0;const second=open();assert(second.boss(2).disabled);second.boss(2).onclick();
 const third=open();c.activeCharacterSlot=1;third.town(4).onclick();
 assert.equal(p.map,s.ids.finale_5_0);assert.equal(p.coins,coins);
 c.activeCharacterSlot=0;arc.ended=false;
 assert.equal(c.LeafFinale.talk(),false);assert(!s.paused);
});

test('ending and six-region achievements pay through the existing receipt ledger only once across reload',()=>{
 const g=game(),{c,p}=g,open=noticeboard(g),arc=p.story.journal.finale,coins=p.coins;
 c.characterCreated=true;c.secondJobTestVisit=false;
 c.LeafAtlasData={visit:()=>null};c.LeafQuestLog={snapshot:()=>({slot:0,quests:[]})};
 c.LeafMedals={owns:(hero,slot)=>hero===c.p&&slot===c.activeCharacterSlot};
 c.leafSound={play(){}};
 vm.runInContext(fs.readFileSync(__dirname+'/dist/events/achievements.js','utf8'),c);
 const claim=id=>c.LeafAchievements.claim(c.p,0,id),ids=['story-main:leaf-veins','first-dawn','all-letters','deep-watch'];
 for(const book of arc.books.slice(0,-1)){book.posted=true;book.best=34}
 assert.equal(claim('deep-watch'),false);assert.equal(claim('all-letters'),false);
 assert.equal(claim('story-main:leaf-veins'),15);assert.equal(claim('first-dawn'),1000);
 arc.books[5].posted=true;arc.books[5].best=23;
 const panel=open();assert.match(panel.footer[0].textContent,/수령 가능/);panel.panel.oncancel({preventDefault(){}});
 assert.equal(p.coins,coins+1015);assert.equal(claim('all-letters'),1500);assert.equal(claim('deep-watch'),3000);
 c.p=g.saves().at(-1);c.LeafFinale.restore();
 for(const id of ids)assert.equal(claim(id),false);
 assert.equal(c.p.coins,coins+5515);
});

test('reunion from each hub reads the original choice and completed errand without another reward',async()=>{
 const g=game(),{p,c,s}=g,open=noticeboard(g),arc=p.story.journal.finale;
 vm.runInContext(fs.readFileSync(__dirname+'/dist/events/afterword.js','utf8'),c);
 let lines;
 c.StoryEvents={play:async steps=>{lines=steps.at(-1).lines;return 'complete'}};
 for(let i=0;i<6;i++){
  c.loadMap(s.ids['finale_'+i+'_0']);p.x=650;
  const distinct=new Set();
  for(const choice of [undefined,0,1]){
   const b=arc.books[i];b.response=choice;
   const next=arc.books[i+1];if(next)delete next.afterword;
   for(const returned of next&&choice!=null?[false,true]:[false]){
    if(returned)next.afterword={choice,step:3};
    const view=open(),before=JSON.stringify(p),btn=view.footer[2];
    assert.equal(+btn.attrs['data-reunion'],i);
    lines=null;btn.onclick();await new Promise(resolve=>setImmediate(resolve));
    assert(lines?.length);assert.equal(lines[0].npcId,c.LastLeaf.rows[i].speaker[0]);
    assert(!distinct.has(lines[0].line));distinct.add(lines[0].line);
    assert.equal(JSON.stringify(p),before);assert(!view.panel.open);
   }
  }
  assert.equal(distinct.size,i===5?3:5);
 }
 const old=open();c.activeCharacterSlot=1;lines=null;
 old.footer[2].onclick();await new Promise(resolve=>setImmediate(resolve));assert.equal(lines,null);
});

for(let i=0;i<6;i++)test('keeper '+i+' · optional pickup, new binding, town hint and return target',()=>{
 const g=game(),{c,p,s}=g,story=p.story.journal.finale;
 story.chapter=i;story.books.length=i+1;
 const chamber=s.ids['finale_'+i+'_4'],town=s.ids['finale_'+i+'_0'];
 c.loadMap(chamber);g.kill();
 const q=()=>c.LeafFinale.log()[i],book=story.books[i];
 assert.equal(q().map,town);assert.equal(q().status,'ready');assert.equal(book.step,5);
 assert.equal(q().keeperHint,'Z · 수호자 장비 줍기');
 c.bindings.pickup='KeyV';assert.equal(q().keeperHint,'V · 수호자 장비 줍기');
 delete c.bindings.pickup;assert.match(q().keeperHint,/줍기 키 지정/);
 c.bindings.pickup='KeyV';p.x=100;assert.match(q().keeperHint,/이동 →/);
 assert(book.keeperDrop);const item=book.keeperDrop.itemId;
 c.loadMap(town);assert.equal(q().keeperHint,undefined);
 assert(q().description.includes(c.MAPS[chamber].name));assert.match(q().description,/첫 처치 장비/);
 c.loadMap(chamber);p.x=1120;p.y=c.GROUND;
 assert.equal(q().keeperHint,'V · 수호자 장비 줍기');
 s.pickup();assert.equal(q().keeperHint,undefined);c.loadMap(town);
 assert.doesNotMatch(q().description,/첫 처치 장비/);
 assert.equal(q().status,'ready');assert.equal(q().map,town);
 assert.equal(p.gear.inventory.filter(r=>r.itemId===item).length,1);assert.equal(book.boss,1);
});
