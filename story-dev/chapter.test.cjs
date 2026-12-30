'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function world(expanded=false,withAudio=false){
 const noop=()=>{};
 const c=vm.createContext({started:true,characterCreated:true,secondJobTestVisit:null,activeCharacterSlot:0,menuOpen:false,W:1280,H:720,GROUND:574,WORLD:2050,cam:0,
  MAPS:[{},...['mage','warrior','archer','fighter'].map(job=>({room:true,job,width:1920}))],JOB_GATE:0,ROUTES:{mage:1,warrior:2,archer:3,fighter:4},mobs:[],ElinaHome:{},SkyTrial:{enter(){}},WindhavenArt:{},
  CustomEvent:class{},dispatchEvent:noop,Image:class{},performance,bindings:{},keyName:x=>x,StoryEvents:{active:()=>false},StoryTrial:{active:()=>false},
  StoryDialogue:{active:()=>false,open(q,mode,finish){finish()}},StoryRewards:{show:noop},StoryMotionArt:{prepareActor:noop},
  p:{level:5,coins:0,x:300,y:574,xp:0,hp:100,mp:100,skills:{rock:1},story:{id:'rage',status:'ready',count:0,place:'ruins',items:['검은 잎'],history:{ash:{}}}},
  save:noop,hud:noop,msg:noop,cameraForPlayer:()=>0,maxHP:()=>100,maxMP:()=>100,spentStats:()=>0,
  spawn:(x,y=574)=>({x,y,home:x,base:y,alive:true}),xpToNextLevel:l=>l===10?750:50*l,
  gainXP(n){const p=c.p;p.xp+=n;while(p.xp>=c.xpToNextLevel(p.level)){p.xp-=c.xpToNextLevel(p.level);p.level++}}
 });
 c.window=c;
 for(const path of ['dist/gear/model','dist/gear/ledger','dist/maps/story-field','dist/maps/elina-yard','dist/maps/windhaven-data','dist/maps/windhaven','story','dist/events/quest-log','dist/events/consumables','dist/events/springs','dist/events/windhaven-quests','dist/events/chapter','dist/events/achievements','dist/events/perfect'])
  vm.runInContext(fs.readFileSync(__dirname+'/'+path+'.js','utf8'),c,{filename:path});
 if(expanded)for(const file of ['wind-forest','leon-training','sun-mushroom','star-crystal','highland-routes','highlands'])
  vm.runInContext(fs.readFileSync(__dirname+'/dist/maps/'+file+'.js','utf8'),c,{filename:file});
 if(withAudio)for(const file of ['starflower-grove','campfire','crystal-heart'])
  vm.runInContext(fs.readFileSync(__dirname+'/dist/maps/'+file+'.js','utf8'),c);
 const s=vm.runInContext('Story',c);
 s.register(c.MAPS);s.installPaths(c.MAPS);
 c.loadMap=(i,right=false)=>{c.p.map=i;c.WORLD=c.MAPS[i].width;c.p.x=right?c.WORLD-210:220;c.p.y=574;s.arrive()};
 return {s,c,L:c.LeafChapter};
}
function migrationWorld(){
 const w=world(true),{c}=w;
 for(const file of ['terrain-traversal','ascent','ascent-hunt'])
  vm.runInContext(fs.readFileSync(__dirname+'/dist/maps/'+file+'.js','utf8'),c,{filename:file});
 vm.runInContext('AscentFields.install(MAPS,Story.ids)',c);
 return w;
}
function resumeTraining({s,c,L},known=false){
 const p=c.p;
 if(known)p.story.springs={active:{spring_windhaven:true},last:'spring_windhaven'};
 s.restore();assert.equal(p.map,s.ids.windhaven);c.loadMap(p.map);
 assert.equal(L.current().id,'windhaven:training-04');assert.equal(L.marker(),3050);
 if(!known){
  L.tick();assert.equal(L.current().status,'active');
  p.x=2700;s.talk();assert.equal(L.current().status,'ready');
 }
 p.x=L.marker();assert(s.talk());
 assert.equal(L.current().status,'active');
 const goal=L.current().objectives[0];
 const expected=[L.number(),goal.count,p.xp,p.coins];
 p.story=JSON.parse(JSON.stringify(p.story));s.restore();c.loadMap(p.map);
 assert.deepEqual([L.number(),L.current().objectives[0].count,p.xp,p.coins],expected);
 return goal;
}
test('old mushroom hunt resumes at 12/30 after the spring with no duplicate payout',()=>{
 for(const known of [false,true]){
  const w=migrationWorld(),{c,s,L}=w,p=c.p;
  Object.assign(p.story,{id:'hunt',status:'active',count:12,place:'mushroom'});
  p.story.history.rage={coins:10};p.coins=10;p.xp=33;
  const q=resumeTraining(w,known);
  assert.deepEqual([q.key,q.count,q.total],['mushroom_slime',12,30]);
  assert.deepEqual([p.coins,p.xp,p.story.history.rage.coins],[10,33,10]);
  assert(L.cross('windhaven','mushroom'));
  const m=c.mobs[0];m.alive=false;s.killed(m,'basic');
  s.restore();assert.equal(L.current().objectives[0].count,13);
 }
});
test('Veron stays on the farm through the grass report, then returns to the village and its atlas',()=>{
 const {s,c}=world(),{p}=c;
 const atlas=vm.runInContext(fs.readFileSync(__dirname+'/dist/gear/world-data.js','utf8')+';LeafAtlasData',c);
 const village=()=>{
  p.map=s.ids.village;p.story.place='village';
  return s.villageResidents().filter(r=>r.npcName==='베론');
 };
 const listed=id=>atlas.pages().flatMap(page=>page.nodes).find(node=>node.id===id)?.npcs.includes('베론');
 p.story={id:'meal',status:'ready',count:0,history:{},items:[]};
 assert.equal(village().length,0);assert.equal(listed('village'),false);
 s.converse();assert.equal(p.story.id,'meal');assert.equal(s.destination(),s.ids.farm);
 assert.equal(village().length,0);assert.equal(s.marker(),null);
 c.loadMap(s.ids.farm);p.x=s.marker();p.y=574;assert.equal(listed('farm'),true);
 s.talk();assert.equal(p.story.id,'farm');
 for(const id of ['farm','grass']){
  assert.equal(village().length,0);
  p.map=s.ids.farm;p.story.place='farm';
  assert.equal(s.current().npc,'베론');assert.ok(Number.isFinite(s.marker()));
  assert.equal(listed('farm'),true);
  p.story.status='active';p.story.count=s.current().total;
  assert.equal(village().length,0);
  p.story=JSON.parse(JSON.stringify(p.story));s.restore();
  assert.equal(listed('village'),false);
  p.map=s.ids.farm;p.story.place='farm';s.converse();
 }
 assert.equal(p.story.id,'fruit');assert.equal(s.marker(),null);
 assert.equal(listed('farm'),false);
 assert.equal(village().length,1);assert.equal(listed('village'),true);
 p.story=JSON.parse(JSON.stringify(p.story));s.restore();
 assert.equal(village().length,1);
 p.story.id='miaMana';assert.equal(village().length,1);
 assert.ok(!s.villageResidents().some(r=>r.npcName==='엘리나'));
 p.story.id='grass';assert.equal(village().length,0);
 assert.equal(listed('village'),false);
});
test('quest badges follow the current NPC and switch from carrots to the next offer at the same spot',()=>{
 const {s,c}=world(),p=c.p;
 p.map=s.ids.farm;
 p.story={id:'farm',place:'farm',status:'active',items:[],history:{},count:4,hoe:true};
 const x=s.marker();
 assert.equal(s.npcQuestState(x),'active');
 p.story.count=5;
 assert.equal(s.npcQuestState(x),'report');
 s.converse();
 assert.equal(p.story.id,'grass');assert.equal(s.npcQuestState(x),'offer');
 p.story.status='active';assert.equal(s.npcQuestState(x),'active');
 p.story.count=5;assert.equal(s.npcQuestState(x),'report');
 s.converse();assert.equal(s.npcQuestState(x),null);
 for(const q of s.stages){
  p.story={id:q.id,place:q.place,status:'ready',count:0,items:[],history:{}};
  p.map=s.ids[q.place];
  if(q.npc==='모험가'){assert.equal(s.npcQuestState(s.marker()),null);continue}
  assert.equal(s.npcQuestState(s.marker()),'offer',q.id);
  for(const n of s.villageResidents())if(n.npcName!==q.npc)assert.equal(s.npcQuestState(n.x),null,n.npcName);
  if(q.total){
   p.story.status='active';
   if(q.id==='meal'){
    assert.equal(s.npcQuestState(s.marker()),null);
    p.map=s.ids.farm;assert.equal(s.npcQuestState(s.marker()),'report');continue;
   }
   assert.equal(s.npcQuestState(s.marker()),q.id==='flower'?null:'active',q.id);
   p.story.count=q.total;
   assert.equal(s.npcQuestState(s.marker()),q.id==='flower'?null:'report',q.id);
  }
 }
});
test('Leon uses journal status for his quest badge',()=>{
 const {s,c,L}=world();
 c.p.map=s.ids.wind;c.p.story={id:'patrol',chapter:1,place:'wind',history:{},journal:{windhaven:{index:2}}};
 for(const [status,mark] of [['available','offer'],['active','active'],['ready','report']]){
  L.current=()=>({status});
  assert.equal(s.npcQuestState(s.marker()),mark);
 }
 c.p.story.actorCue='leonExit';assert.equal(s.npcQuestState(480),null);
});
function playOpening(s,c){
 const p=c.p;
 const src=fs.readFileSync(require('node:path').join(process.env.LEAF_TEST_DIST,'game.js'),'utf8');
 const blank=vm.runInNewContext(src.slice(src.indexOf('const CHARACTER_SLOT_COUNT'),src.indexOf('const MAPS='))+';p',{GROUND:574,localStorage:{getItem:()=>null},SAVE:'qa'});
 for(const k of Object.keys(p))delete p[k];
 Object.assign(p,blank,{skills:{rock:0},hp:100,mp:100,coins:0});
 assert.equal(p.level,1);assert(!p.story);
 let clock=10000;c.Date={now:()=>clock};
 vm.runInContext(fs.readFileSync(__dirname+'/dist/gear/host.js','utf8'),c);
 c.StoryActors=c.StoryRaid={tick(){}};
 s.start();
 for(const q of s.stages.slice(0,14)){
  clock+=10000;assert.equal(s.current().id,q.id);
  if(p.map!==s.ids[q.place])c.loadMap(s.ids[q.place]);
  s.accept(true);
  if(q.id==='meal'){
   assert.equal(s.exit(),s.ids.farm);c.loadMap(s.exit());p.x=s.marker();p.y=574;s.talk();
   assert.equal(p.story.id,'farm');assert(p.story.history.meal);continue;
  }
  if(q.id==='farm')s.practice('farm');
  if(q.id==='stone'){assert.equal(s.lesson()[0],'skills');p.skills.rock=1}
  for(let i=0;i<q.total;i++){
   if(['처치','돌'].includes(q.goal)){
    const m=c.mobs.find(m=>m.alive);m.alive=false;p.x=m.x;p.y=m.y;
    s.killed(m,q.id==='stone'?'rock':'basic');s.pickup();s.collectField(.7);
   }else if(q.id==='heal')assert.ok(c.LeafConsumables.use('mixed_potion',0).ok);
   else if(q.id==='miaMana'){
    p.x=2573;p.y=574;
    const result=i?c.LeafConsumables.use('mp_potion',0):c.LeafConsumables.buy('mp_potion',1,0);
    assert(result.ok,result.message);
   }else if(q.id==='veronTrade'){
    p.x=1682;p.y=574;
    if(!i){
     vm.runInContext('StoryLedger',c).connect({bind(h){c.desk=h;return ()=>{}}},p,0,'male');
     assert(c.desk.open(s.shopAt()));
     const uid=p.story.saleIds[0],itemId=p.gear.inventory.find(r=>r.uid===uid).itemId;
     assert(c.desk.perform('sell',{uid,shop:'duncan',quoted:c.desk.price('sell','duncan',itemId)}));
    }else if(i===1){
     assert(c.desk.perform('buy',{itemId:'straw_hat',shop:'duncan',quoted:c.desk.price('buy','duncan','straw_hat')}));
     c.desk.close();
    }else assert(c.desk.perform('equip',{uid:p.story.hatUid}));
   }
   else if(q.id==='knife')assert.ok(s.wearKnife(p.story.knifeUid));
   else {[p.x,p.y]=s.target();s.talk()}
   assert.equal(p.story.count,i+1,q.id);
  }
  p.y=574;s.complete();delete p.story.actorCue;delete p.story.raidEnd;
  Object.assign(p,JSON.parse(JSON.stringify(p)));s.restore();c.loadMap(p.map);
 }
 assert.equal(p.level,5);
}
function fresh(){
 const {s,c,L}=world(true);playOpening(s,c);
 return JSON.parse(JSON.stringify(c.p));
}
test('new character inventory and village',{skip:!process.env.LEAF_TEST_DIST},()=>assert.equal(fresh().story.id,'rage'));
test('blade lesson stat point stays through job change without adding normal points',()=>{
 const c=vm.createContext({started:true,p:{level:5,story:{trainingPoint:true},hp:5,mp:5},maxHP:()=>100,maxMP:()=>100,menuOpen:'character',save(){},refreshCharacter(){},hud(){}});
 vm.runInContext(fs.readFileSync(__dirname+'/dist/events/chapter-stats.js','utf8'),c);
 c.initializeStats();assert.equal(c.investStat('vigor'),true);assert.equal(c.investStat('spirit'),false);
 c.p.job='mage';c.p.level=11;c.initializeStats();
 assert.equal(c.p.stats.vigor,1);assert.equal(vm.runInContext('availableStats()',c),3);
});
test('ash report switches route once and blocks premature exits',()=>{
 const {c,s,L}=world();
 const a=c.p.story;
 Object.assign(a,{id:'ash',status:'active',count:1,items:[],history:{}});
 c.p.level=4;c.loadMap(s.ids.ruins);s.complete();
 assert.equal(L.number(),1);assert.equal(L.on(),true);assert.equal(s.exit(),s.ids.wind);
 for(const to of ['training','camp','mushroom','cave','trial','hall','windhaven'])assert.equal(L.open({to}),false);
});

// Run the same engine functions Start-Story patches, including the generic portal fallback.
function installTravel(c){
 let src=fs.readFileSync(require('node:path').join(process.env.LEAF_TEST_DIST||__dirname+'/../overlay/dist','game.js'),'utf8');
 for(const [f,a,b] of require('./rules.json'))if(f==='game.js'){
  assert.equal(src.split(a).length,2,a);src=src.replace(a,()=>b);
 }
 Object.assign(c,{inAdvancementRoom:()=>false,KING_COURT:201,KING_LOBBY:202,kingFight:null,
  ROUTE_FIELDS:{mage:[101]},fighterImage(){},closeMenu(){c.menuOpen=false}});
 for(const name of ['previousMapIndex','nextMapIndex','travelPortal','enterJobRoute','nearbyMentor']){
  const i=src.indexOf('function '+name+'(');assert.ok(i>=0);
  vm.runInContext(src.slice(i,src.indexOf('\n}',i)+2),c);
 }
 return src;
}
function simulateDeath(c,src){
  const p=c.p;
  const reaction=fs.readFileSync(__dirname+'/dist/gear/entry.js','utf8');
  Object.assign(c,{addEventListener(){},clearHeldInputs(){},action:null,playerHitFlashUntil:0,adventurerLandingTime:0,adventurerHitTime:0});
  vm.runInContext(reaction.slice(reaction.indexOf('window.LeafFieldReaction=')),c);
  delete c.addEventListener;
  const death=src.match(/if\(p.hp<=0\)\{window.LeafFieldReaction.begin\(.*?\}\);return;\}/);
  p.hp=0;vm.runInContext('((m)=>{'+death[0]+'})({albert:false})',c);
  assert(c.LeafFieldReaction.tick(.4));assert(!c.LeafFieldReaction.tick(.4));
 }
function roads(n,counts,level=10){
 const {s,c,L}=world(true),p=c.p,w=vm.runInContext('Windhaven',c);
 const src=installTravel(c);
 if(n===5){
  for(const file of ['terrain-traversal','ascent','ascent-hunt'])
   vm.runInContext(fs.readFileSync(__dirname+'/dist/maps/'+file+'.js','utf8'),c);
  vm.runInContext('AscentFields.install(MAPS,Story.ids)',c);
 }
 p.level=level;p.story.chapter=1;
 p.story.journal={windhaven:{version:1,route:n>=5?1:undefined,index:n-1,items:{},history:c.LeafWindhaven.list().slice(0,n-1).map(q=>q.id),active:counts?{counts,seen:[]}:null}};
 s.restore();
 function move(from,to,x){
  assert.equal(p.map,w.indexOf(from),from);
  const e=w.linksFrom(from).find(e=>e.to===to);
  p.x=e.x;p.y=e.y;assert.ok(c.travelPortal(),e.id);
  assert.deepEqual([p.map,p.x,p.y],[w.indexOf(to),x??e.arrival.x,e.arrival.y],e.id);
 }
 const die=()=>simulateDeath(c,src);
 return {s,c,L,w,p,move,die};
}
const engine={skip:!process.env.LEAF_TEST_DIST};
test('chapter gates respect both axes, locks, first arrival and repeat visits',engine,()=>{
 const {c,p,s,L,w,move}=roads(4,null,5);
 c.loadMap(s.ids.wind);
 p.x=4350-63;assert.equal(c.travelPortal(),false);assert.equal(p.map,s.ids.wind);
 p.x=4350;p.y=553;assert.equal(c.travelPortal(),false);
 move('wind','windhaven',220);L.tick();
 for(const e of w.linksFrom('windhaven').filter(e=>e.to!=='wind')){
  p.x=e.x;assert(!L.open(e));c.travelPortal();assert.equal(p.map,s.ids.windhaven,e.to);
 }
 move('windhaven','wind');move('wind','windhaven',300);
 p.x=150+62;p.y=554;assert.ok(c.travelPortal());assert.equal(p.map,s.ids.wind);
 p.x=150;c.travelPortal();assert.equal(p.map,s.ids.wind);
});
test('retired first-job maps leave no portal or route and restore to a live map',()=>{
 const {s,c,L}=world(true),p=c.p,w=vm.runInContext('Windhaven',c);
 assert.deepEqual(Object.keys(c.ROUTES),[]);assert.equal(s.ids.ridge,undefined);
 assert.deepEqual(Array.from(w.linksFrom('hall'),e=>e.to),['windhaven']);
 assert(!w.data.links.some(e=>[e.from,e.to].some(id=>/^(ridge|mentor_)/.test(id))));
 const old=c.MAPS.flatMap((m,i)=>m.retiredFirstJob?[i]:[]);assert.equal(old.length,5);
 for(const i of old){
  Object.assign(p,{map:i,level:10,story:{id:'patrol',chapter:1,status:'done',items:[],place:'ridge',history:{patrol:{xp:30}}}});
  s.restore();assert.equal(p.map,s.ids.windhaven);assert.equal(p.story.history.patrol.xp,30);
  assert(!L.hasBroom());
 }
});
test('hall returns to town at Lv.10 and leaves the unfinished statue task available',engine,()=>{
 const {s,c,p,L,move}=roads(4,null,10);
 Object.assign(c,{initializeStats(){},restoreCharacterQuickbar(){}});
 s.jump(c.LeafWindhaven.trialId);p.x=3050;s.talk();
 const door=c.MAPS[p.map].fieldLinks.find(e=>e.to==='hall');
 p.level=9;assert(!L.open(door));p.level=10;assert(L.open(door));
 move('windhaven','hall');L.tick();move('hall','windhaven');
 assert.equal(L.route()?.to,'hall');assert.equal(p.x,4790);
});
test('promoted characters revive at their saved spring across regions, including at full health',engine,()=>{
 const {s,c,p,die}=roads(5,[0],10);
 c.loadMap(s.ids.windhaven);p.x=2700;assert(c.LeafSprings.interact());
 p.story.status='done';
 for(const job of ['warrior','mage','archer','fighter']){
  p.job=job;
  c.loadMap(s.ids.mushroom);
  const field=c.MAPS[p.map];field.journey={job,i:1};
  die();delete field.journey;
  assert.deepEqual([p.map,p.x,p.y,p.hp,p.mp],[s.ids.windhaven,2700,574,100,100]);
 }
 c.loadMap(s.ids.mushroom);p.story.springs.last='spring_missing';
 assert.equal(c.LeafSprings.revive(),false);
 p.story.springs.last='spring_windhaven';c.MAPS[p.map].reviveBlocked=true;
 assert.equal(c.LeafSprings.revive(),false);
});
test('registered springs restore the correct town and keep blocked and dry maps out',engine,()=>{
 const {s,c,p,move}=roads(5,[0],6);
 c.loadMap(s.ids.windhaven);p.x=2700;assert.ok(c.LeafSprings.interact());
 move('windhaven','mushroom');p.hp=p.mp=1;
 assert.ok(c.LeafSprings.revive());assert.deepEqual([p.map,p.x,p.y,p.hp,p.mp],[s.ids.windhaven,2700,574,100,100]);
 assert.equal(c.LeafSprings.snapshot().state,'revive');
 for(const map of ['trial','fire','ruins']){c.loadMap(s.ids[map]);assert.equal(c.LeafSprings.revive(),false)}
 const old=world();old.c.p.story={id:'grass',status:'active',history:{},count:0,items:[]};old.c.loadMap(old.s.ids.village);old.c.p.x=2156;
 assert.ok(old.c.LeafSprings.interact());old.c.loadMap(old.s.ids.farm);assert.ok(old.c.LeafSprings.revive());
 assert.deepEqual([old.c.p.map,old.c.p.x,old.c.p.y],[old.s.ids.village,2156,574]);
 old.c.p.story.history={alarm:{}};old.c.loadMap(old.s.ids.farm);assert.equal(old.c.LeafSprings.revive(),false);
});
test('ordinary hunt portals and the optional return scroll both lead back to town',engine,()=>{
 for(const scroll of [false,true]){
  const {s,c,L,move,p}=roads(5,[0],6);c.loadMap(s.ids.windhaven);
  move('windhaven','mushroom');
  if(scroll){assert(c.LeafConsumables.giveWindhavenScroll());assert(c.LeafConsumables.use('return_windhaven',0).ok)}
  else move('mushroom','windhaven');
  assert.equal(p.map,s.ids.windhaven);assert.equal(L.current().status,'active');
 }
});
test('retired rock lesson resumes with Leon at the spring at every dialogue stage',()=>{
 for(const active of [null,{counts:[0],seen:[]},{counts:[1],seen:[]}]){
  const w=world(),{c,L}=w,p=c.p;
  const history=Array.from({length:8},(_,i)=>'windhaven:0'+(i+1));
  const windhaven={version:1,pace:2,index:8,history,items:{},active};
  Object.assign(p.story,{chapter:1,id:'skill',place:'training',journal:{windhaven}});
  p.level=6;p.skills.rock=1;p.mp=13;
  assert.equal(resumeTraining(w).count,0);
  assert(!L.log().some(q=>q.id==='windhaven:09'));
  assert.equal(c.LeafWindhaven.accept(0,'windhaven:09','leon'),false);
  assert.deepEqual([p.xp,p.coins,p.mp,p.skills.rock],[0,0,100,1]);
 }
});
test('old drill keeps its receipts and counts separate from the mushroom hunt',()=>{
 const w=world(),p=w.c.p;
 const history=Array.from({length:9},(_,i)=>'windhaven:0'+(i+1));
 Object.assign(p.story,{chapter:1,id:'drill',place:'training',journal:{windhaven:{
  version:1,pace:2,index:9,history,items:{},active:{counts:[12],seen:[]}}}});
 p.story.history['windhaven:09']={xp:120};p.xp=120;
 assert.equal(resumeTraining(w,true).count,0);
 assert.equal(p.story.journal.windhaven.legacyTraining.journal.active.counts[0],12);
 assert.equal(p.story.history['windhaven:09'].xp,120);assert.equal(p.xp,120);
});
test('legacy Leon saves skip old training and do not reset the opening',()=>{
 const w=world(),p=w.c.p;
 Object.assign(p.story,{id:'skill',place:'training',status:'active',count:1,actorCue:'rescue'});
 assert.equal(resumeTraining(w).key,'mushroom_slime');
 assert(p.story.history.ash);assert(!p.story.actorCue);
});
test('spring revival, reload and lab retry preserve current mushroom hunt progress',engine,()=>{
 const {s,c,L,move,p,die}=roads(5,[0],6);c.loadMap(s.ids.windhaven);
 p.x=2700;assert.ok(c.LeafSprings.interact());move('windhaven','mushroom');
 const m=c.mobs[0];m.alive=false;p.x=m.x;p.y=m.y;s.killed(m,'basic');s.pickup();s.collectField(.7);
 const check=()=>assert.deepEqual([L.number(),...L.current().objectives.map(o=>o.count)],[5,1]);
 check();const loads=[],load=c.loadMap;c.loadMap=i=>{loads.push(i);load(i)};
 die();check();assert.deepEqual(loads,[s.ids.windhaven]);assert.equal(p.hp,100);
 Object.assign(p,JSON.parse(JSON.stringify(p)));s.restore();c.loadMap(p.map);check();
 assert.equal(L.route()?.to,'mushroom');s.restart();assert.ok(L.on());check();
});
test('Leon stays at his rescue position for the next offer',engine,()=>{
 const {s,c,L,p}=roads(2,null,5);c.loadMap(s.ids.wind);
 p.x=2000;p.story.actorX=2100;s.talk();assert.equal(L.number(),3);
 assert.equal(L.marker(),2100);assert.equal(L.current().status,'active');
 for(let i=0;i<30;i++){if(!c.mobs.length)L.respawn(14);const m=c.mobs[0];m.alive=false;s.killed(m,'basic')}
 c.action=null;c.cam=1400;c.StoryEvents.play=()=>({then:finish=>finish('complete')});
 vm.runInContext(fs.readFileSync(__dirname+'/dist/events/actors.js','utf8'),c);
 assert.equal(L.focus()[0],2100);assert.equal(s.exit(),undefined);
 s.talk();assert.equal(s.exit(),s.ids.windhaven);
});
test('without a spring death still returns to the map entrance',engine,()=>{
 const {s,c,p,die}=roads(5,[0],6);c.loadMap(s.ids.mushroom);
 p.x=1250;die();assert.deepEqual([p.map,p.x,p.hp,p.mp],[s.ids.mushroom,220,100,100]);
});
test('town loading shares one list until departure and refreshes on return',()=>{
 const {s,c}=world(true),town=c.MAPS[s.ids.windhaven];
 c.loadMap(s.ids.windhaven);
 const first=town.leafField.images();
 assert.equal(new Set(first).size,5);
 for(let i=0;i<120;i++)assert.equal(town.leafField.images(),first);
 c.loadMap(s.ids.wind);c.loadMap(s.ids.windhaven);
 assert.ok(town.leafField.images().every(img=>!first.includes(img)));
});
test('field music follows map metadata, ignores stale decodes and reuses the last two tracks',engine,async()=>{
 const {s,c}=world(true,true),full=c.MAPS;
 const ids=s.ids;
 let src=fs.readFileSync(require('node:path').join(process.env.LEAF_TEST_DIST,'audio.js'),'utf8');
 for(const [f,a,b] of require('./rules.json'))if(f==='audio.js'){
  assert.equal(src.split(a).length,2);src=src.replace(a,()=>b);
 }
 let pending,starts=0,stops=0;
 const noop=()=>{},node=()=>({connect:noop,disconnect:noop,start(){starts++},stop(){stops++}});
 const ac={state:'running',currentTime:1,createGain:node,createBufferSource:node,decodeAudioData:x=>x};
 const fx={ambience:noop,birds:noop,audio:noop,sound:noop};
 const host={ac,window:{addEventListener:noop},document:{hidden:false},p:c.p,MAPS:full,started:true,
  fetch:url=>new Promise(resolve=>{pending=()=>resolve({ok:true,arrayBuffer:()=>url})})};
 for(const key of ['ElinaHome','ElinaYard','StarflowerGrove','WindForest','LeonTraining','SunMushroom','Campfire','SkyTrial','StarCrystal','CrystalHeart','Windhaven'])host[key]=fx;
 const api=vm.runInNewContext(src.slice(0,src.indexOf(' return {storyBus,'))+
  ' ctx=ac;synthBus=ac.createGain();tone=()=>{};return {setTheme,leaveTitle,switchTheme,fieldTracks,tunes,tick,prefs,get:()=>theme};})();leafSound',host);
 for(const map of full){
  if(map.retiredFirstJob)continue;
  const key=map.music??(map.room?map.job:null);
  assert.ok(api.fieldTracks[key]||api.tunes[key],map.storyId||map.name||key);
 }
 assert.equal(full[ids.village].music,'sunleafMorning');
 for(const id of ['farm','hill'])assert.equal(full[ids[id]].music,'sunleafMorning');
 assert.equal(api.fieldTracks.title.file,'first-light.ogg');
 assert.equal(api.fieldTracks.sunleafMorning.file,'sunleaf-breeze.ogg');
 assert.equal(full[ids.fire].music,'burningVillage');
 assert.equal(full[ids.ruins].music,'villageAftermath');
 assert.equal(full[ids.windhaven].music,'windhaven');
 const go=id=>{c.p.map=ids[id];api.setTheme(c.p.map,full[c.p.map].music);assert.equal(api.get(),full[c.p.map].music)};
 const flush=()=>new Promise(resolve=>setImmediate(resolve));
 go('wind');const late=pending;go('training');pending();await flush();late();await flush();
 assert.equal(starts,1);assert.ok(!api.fieldTracks.windForest.buffer);
 for(const id of ['mushroom','crystal']){go(id);pending();await flush()}
 assert.equal(Object.values(api.fieldTracks).filter(t=>t.buffer).length,2);
 go('mushroom');assert.equal(starts,4);assert.equal(stops,3);
 host.document.hidden=true;api.tick();assert.equal(stops,4);
 host.document.hidden=false;api.prefs.music=0;api.tick();assert.equal(starts,4);
 api.prefs.music=10;api.tick();assert.equal(starts,5);
 go('windhaven');assert.equal(stops,5);
 api.switchTheme('title');pending();await flush();
 assert.equal(api.fieldTracks.title.buffer,'assets/music/first-light.ogg');
 api.setTheme(ids.village,full[ids.village].music);
 assert.equal(api.get(),'title');
 api.leaveTitle();pending();await flush();
 assert.equal(api.fieldTracks.sunleafMorning.buffer,'assets/music/sunleaf-breeze.ogg');
 assert.equal(starts,7);
 const before=stops;
 go('farm');go('hill');go('village');
 api.setTheme(ids.farm,'forest');assert.equal(api.get(),'sunleafMorning');
 api.setTheme(0);assert.equal(api.get(),'sunleafMorning');
 assert.equal(stops,before);assert.equal(starts,7);
 assert.equal(c.ROUTES.mage,undefined);
 assert.equal(starts,7);
 for(const file of ['terrain-traversal','harbor','east-road'])
  vm.runInContext(fs.readFileSync(__dirname+'/dist/maps/'+file+'.js','utf8'),c);
 vm.runInContext('LeafHarbor.install(MAPS,Story.ids);EastRoad.install(MAPS,Story.ids)',c);
 assert.equal(full[ids.caldeonEastGate].music,'caldeon');
 go('eastCaravan');pending();await flush();
 assert.equal(api.fieldTracks.cloverCaravan.buffer,'assets/music/clover-caravan.ogg');
 assert.equal(api.fieldTracks.cloverCaravan.loopEnd,36);
 const playing=starts,stopped=stops;
 for(const id of ['cloverMeadow','dandelionWay','cloverMeadow','eastCaravan']){
  go(id);assert.equal(api.get(),'cloverCaravan');
  assert.equal(starts,playing);assert.equal(stops,stopped);
 }
 go('caldeonEastGate');assert.equal(stops,stopped+1);
});
test('entry waits once per image even when equipment reuses the same object',engine,()=>{
  let src=fs.readFileSync(require('node:path').join(process.env.LEAF_TEST_DIST,'game.js'),'utf8');
  for(const [f,a,b] of require('./rules.json'))if(f==='game.js')src=src.replace(a,()=>b);
  const i=src.indexOf('function mapEntryImages(');
  const a={id:1},b={id:2},d={id:3};
  const images=vm.runInNewContext(src.slice(i,src.indexOf('\n}',i)+2)+';mapEntryImages(0)',{
   GIYU_TRAINING:1,KING_WELCOME:2,KING_LOBBY:3,KING_COURT:4,MAPS:[{}],travelPortalArt:b,levelUpArt:a,starterSceneImages:()=>[a,null,b],jobEquipmentImages:()=>[b,d,d]});
  assert.deepEqual([...images],[a,b,d]);
});

test('Both forest journal versions require 30 kills and a report before town',()=>{
 for(const pace of [undefined,2]){
  const {c,L,s}=world(),p=c.p;
  Object.assign(p.story,{id:'patrol',chapter:1,place:'wind',journal:{windhaven:{version:1,pace,index:2,items:{},
   history:['windhaven:01','windhaven:02'],active:{counts:[15,0],seen:[]}}}});
  s.restore();c.loadMap(s.ids.wind);
  assert.equal(L.current().objectives[0].total,30);assert.equal(L.reward(2).xp,75);
  assert(!L.record('kill','grass_slime'));
  for(let n=0;n<15;n++){if(!c.mobs.length)L.respawn(14);const m=c.mobs[0];m.alive=false;s.killed(m,'basic')}
  assert.equal(p.xp,56);assert(!L.open({to:'windhaven'}));
  c.action=null;c.StoryEvents.play=()=>({then:finish=>finish('complete')});
  vm.runInContext(fs.readFileSync(__dirname+'/dist/events/actors.js','utf8'),c);
  p.x=L.marker();L.talk('leon');assert(L.open({to:'windhaven'}));
  assert(!L.record('kill','grass_slime'));assert.equal(p.xp,131);
 }
});
test('crystal retry returns to the same job town and has no XP, drop, or chapter payout',()=>{
 const {c,s}=world(),p=c.p;
 p.job='mage';p.level=11;
 Object.assign(p.story,{status:'done',id:'gate',chapter:1,history:{'windhaven:24':{},'windhaven:20':{}}});
 const town=c.MAPS.push({storyId:'stillwater',journey:{job:p.job,i:0},width:2880})-1;
 c.LeafRoads={enter(){}};
 const load=c.loadMap;c.loadMap=i=>{c.mobs=[];load(i)};
 c.loadMap(town);
 const challenge=c.LeafPerfect,base=p.coins;
 for(const hit of [true,false]){
  assert(challenge.canRetry());
  challenge.retry(p,0);
  assert.equal(c.p.map,s.ids.cave);assert.equal(c.mobs.length,1);
  assert.equal(p.story.place,'stillwater');assert.equal(challenge.home(),town);
  const m=c.mobs[0];assert(m.storyBoss&&m.alive&&m.source==='echo');
  if(hit)challenge.hit();
  m.alive=false;s.killed(m,'basic');s.killed(m,'basic');
  assert.equal(!!p.achievements?.records?.[challenge.common.id],!hit);
  assert.equal(p.coins,base);assert.equal(p.xp,0);
  assert.equal(Object.keys(p.story.history).length,2);
  assert(challenge.retreat());assert.equal(p.map,town);assert(!challenge.retreat());
 }
 assert(!challenge.canRetry());
});
const said=entry=>typeof entry==='string'?entry:entry.line;
function dialogue(c){
 const noop=()=>{},nodes=new Map();
 function node(key){
  if(!nodes.has(key))nodes.set(key,{setAttribute:noop,append:noop,focus:noop,animate:noop,showModal:noop,
   close:noop,querySelector:node,children:[],style:{},dataset:{},classList:{add:noop,remove:noop,toggle:noop}});
  return nodes.get(key);
 }
 let press;
 Object.assign(c,{custom:{name:'모험가'},leafSound:{play:noop},clearHeldInputs:noop,setTimeout:noop,clearTimeout:noop,
  addEventListener:(event,fn)=>{if(event==='keydown')press=fn},
  document:{body:node('body'),createElement:node,getElementById:node}});
 node('.ld-choices').children=[node('accept'),node('later')];
 const box=vm.runInContext(fs.readFileSync(__dirname+'/dist/dialogue/dialogue.js','utf8')+';StoryDialogue',c);
 delete c.addEventListener;
 return {box,node,key:(code='Space')=>press({code,stopImmediatePropagation:noop,preventDefault:noop})};
}
test('dialogue portraits switch between sheets and full images in both directions',()=>{
 const {c}=world(),{box,key,node}=dialogue(c);
 c.custom.gender='female';
 const face=node('.ld-portrait');
 const check=(id,size,position)=>{
  assert.equal(face.dataset.face,id);
  assert.equal(face.style.backgroundSize,size);
  assert.equal(face.style.backgroundPosition,position);
 };
 box.open({id:'caravan-portraits',fieldLines:[
  {speaker:'로웬',line:'어디 갔었소?'},
  {speaker:'모험가',line:'저는…'},
  {speaker:'모험가',expression:'apologetic',line:'죄송해요.'},
  {speaker:'로웬',expression:'angry',line:'이보시오!'},
  {speaker:'카일',npcId:'kyle',expression:'camp-serious',line:'돌아가시죠.'},
  {speaker:'카일',npcId:'kyle',line:'잘했어.'},
  {speaker:'테오',line:'여기요!'}
 ]},'field',()=>{});
 check('rowen','contain','center bottom');
 key();key();check('adventurers1','400% 300%','100% 0%');
 assert.equal(face.style.transform,'scaleX(-1)');
 key();key();check('adventurers-apologetic1','200% 100%','100% 0%');
 key();key();check('rowen-angry','contain','center bottom');
 assert.equal(face.style.transform,'none');
 key();key();check('kyle-serious','contain','center bottom');
 key();key();check('kyle','400% 300%',100/3+'% 0%');
 assert.match(face.style.backgroundImage,/expressions\/kyle[.]webp/);
 key();key();check('theo','contain','center bottom');
 key('Backspace');check('kyle','400% 300%',100/3+'% 0%');
 key('Backspace');check('kyle-serious','contain','center bottom');
 assert.match(face.style.backgroundImage,/kyle-serious-face[.]webp/);
 key('Backspace');check('rowen-angry','contain','center bottom');
 key('Backspace');check('adventurers-apologetic1','200% 100%','100% 0%');
 key('Backspace');check('adventurers1','400% 300%','100% 0%');
 key('Backspace');check('rowen','contain','center bottom');
 key('Escape');
});
test('forest entry waits for loading, opens the original monologue automatically and never needs a self-report',()=>{
 for(const chapter of [false,true]){
  const {s,c,L}=world(),p=c.p,{box,node,key}=dialogue(c);
  if(chapter)s.restore();
  c.loadMap(s.ids.ruins);L.tick();assert(!box.active());
  c.leafLoading=true;c.loadMap(s.ids.wind);L.tick();assert(!box.active());
  c.leafLoading=false;L.tick();assert(box.active());key();
  assert.equal(node('#ld-line').textContent,'…또 한 마리.');
  assert.equal(node('#ld-name').textContent,'모험가');
  assert.equal(s.soloLabel(),'');assert.equal(s.marker(),null);
  if(chapter){for(let i=0;i<5;i++)key()}else key('Escape');
  assert(!box.active());assert.equal(p.story.id,'rescue');assert.equal(p.story.actorCue,'rescue');
  assert.equal(c.mobs.length,0);assert(!L.open({to:'windhaven'}));
  c.loadMap(s.ids.wind);L.tick();assert(!box.active());
  c.action=null;c.StoryEvents.play=steps=>({then:finish=>finish('complete')});
  vm.runInContext(fs.readFileSync(__dirname+'/dist/events/actors.js','utf8')+';StoryActors.tick()',c);
  assert(box.active());key();assert.equal(node('#ld-name').textContent,'레온');
  assert.match(node('#ld-line').textContent,/뒤꿈치/);
  for(let i=0;i<40&&node('.ld-choices').hidden;i++)key();
  assert.equal(node('.ld-choices').hidden,false);
  assert.equal(node('.ld-brief').querySelector('strong').textContent,'레온의 첫 수련');
  assert.match(node('.ld-brief').querySelector('span').textContent,/30/);
  key();assert(!box.active());assert.equal(L.current().status,'active');
  for(let i=0;i<30;i++){
   if(i===14){Object.assign(p,JSON.parse(JSON.stringify(p)));s.restore();c.loadMap(p.map)}
   if(!c.mobs.length)L.respawn(14);const m=c.mobs[0];m.alive=false;s.killed(m,'basic');s.killed(m,'basic');
   assert.equal(L.current().objectives[0].count,i+1);assert(!L.open({to:'windhaven'}));
  }
  assert.equal(L.current().status,'ready');L.respawn(14);assert(c.mobs.length>0);
  p.x=L.marker();p.y=574;s.talk();assert(box.active());key();key();key();
  assert.match(node('#ld-line').textContent,/바람결 마을/);assert(!L.open({to:'windhaven'}));
  key();assert(!box.active());assert.equal(p.level,6);assert.equal(p.xp,2.5);
  assert.equal(s.exit(),s.ids.windhaven);assert.equal(L.number(),4);
  assert(!L.open({to:'training'}));
  assert(L.cross('wind','windhaven'));assert.equal(p.x,220);
  assert.equal(L.current().objectives[0].kind,'spring');
 }
});
test('existing forest saves retain patrol progress and skip paid reports',()=>{
 for(const [id,status,count] of [['patrol','ready',0],['patrol','active',17],['patrol','active',30],['patrol','training',30],['stat','ready',0]]){
  const {s,c,L}=world(),p=c.p;
  const paid=status==='training'||id==='stat';
  Object.assign(p.story,{id,status,count,place:'wind',history:paid?{patrol:{xp:75,coins:25}}:{}});
  s.restore();c.loadMap(s.ids.wind);assert.equal(L.on(),!paid);
  if(paid){assert.equal(L.number(),4);assert.equal(s.exit(),s.ids.windhaven)}
  else{
   assert.equal(L.number(),3);assert.equal(L.current().objectives[0].count,count);
   assert.equal(L.current().objectives[0].total,30);assert(!L.open({to:'windhaven'}));
  }
  assert.equal(p.coins,0);assert.equal(p.xp,0);
 }
});
test('a partially paid old intro moves to Leon with no more kills and no duplicate XP',()=>{
 const {s,c,L}=world(),p=c.p;
 p.story.chapter=1;p.story.place='wind';p.xp=12;
 p.story.journal={windhaven:{version:1,pace:2,index:0,history:[],items:{},active:{counts:[6],seen:[]}}};
 s.restore();c.loadMap(s.ids.wind);L.tick();L.tick();
 assert.equal(L.number(),2);assert.equal(p.xp,45);assert.equal(p.story.actorCue,'rescue');
});
test('retired 20-kill drill leads to current town quests, with or without a journal',()=>{
 for(const chapter of [false,true]){
  const w=migrationWorld(),{c,L}=w,p=c.p;
  p.level=6;p.xp=60;
  Object.assign(p.story,{id:'drill',count:20,status:'active',place:'training'});
  if(chapter)Object.assign(p.story,{chapter:1,journal:{windhaven:{version:1,pace:2,index:9,
   history:c.LeafWindhaven.list().slice(0,8).map(q=>q.id),items:{},active:{counts:[20],seen:[]}}}});
  assert.equal(resumeTraining(w).total,30);assert.equal(p.xp,60);
  assert.equal(p.level,6);assert.equal(L.route().to,'mushroom');
  assert(!c.LeafQuestLog.snapshot().quests.some(q=>q.id==='windhaven:11'||q.id==='avoid'));
 }
});
test('old drill and flag saves reach Leon even with obsolete journal slots',()=>{
 for(const n of [10,11,12])for(const count of n===10?[20,28,35]:[null,0,1]){
  const w=world(),p=w.c.p;
  const history=Array.from({length:n-1},(_,i)=>'windhaven:'+String(i+1).padStart(2,'0'));
  Object.assign(p.story,{chapter:1,place:'training',journal:{windhaven:{version:1,pace:2,index:n-1,
   history,items:{},active:count===null?null:{counts:[count],seen:[]}}}});
  assert.equal(resumeTraining(w).count,0);
  assert.equal(p.coins,0);assert.equal(p.xp,0);
 }
 for(const id of ['avoid','drill']){
  const w=world();Object.assign(w.c.p.story,{id,status:id==='avoid'?'active':'training',place:'training'});
  assert.equal(resumeTraining(w).key,'mushroom_slime');
 }
});
test('old two-counter mushroom journal transfers kills only and caps them at the current goal',()=>{
 for(const count of [16,35]){
  const w=world(),p=w.c.p;
  Object.assign(p.story,{chapter:1,id:'patrol',place:'mushroom',journal:{windhaven:{
   version:1,index:12,items:{},history:Array(12).fill({}),active:{counts:[count,7],seen:[]}}}});
  p.story.springs={active:{spring_windhaven:true},last:'spring_windhaven'};
  w.s.restore();w.c.loadMap(p.map);p.x=w.L.marker();w.s.talk();
  assert.equal(w.L.current().objectives[0].count,Math.min(count,30));
  assert.equal(w.L.current().status,count>=30?'ready':'active');
  assert.equal(p.xp,0);
 }
});
test('paid legacy mushroom hunt leads to the crystal hunt with no second reward',()=>{
 const w=world(),p=w.c.p;
 Object.assign(p.story,{id:'test',status:'active',place:'crystal',count:11});
 p.story.history.hunt={coins:25,xp:100};p.xp=100;p.coins=25;
 const goal=resumeTraining(w,true);
 assert.deepEqual([goal.key,goal.count,goal.total],['crystal_slime',11,35]);
 assert.deepEqual([p.coins,p.xp],[25,100]);
});
test('patrol retains the old forest drop chances and does not repeat credited kills',()=>{
 const {s,c}=world(),p=c.p;
 Object.assign(p.story,{id:'patrol',status:'active',count:0,place:'wind',chapter:1,
  journal:{windhaven:{version:1,pace:2,index:2,history:['windhaven:01','windhaven:02'],items:{},forestIntro:true,introKills:3,active:{counts:[0],seen:[]}}}});
 s.restore();c.loadMap(s.ids.wind);
 vm.runInContext('Math.random=()=>.10',c);
 const ledger=vm.runInContext('StoryLedger',c);
 const drop=()=>ledger.defeat(p,0,{alive:false,storyMob:true,source:'story',monsterId:'grass_slime'},s.current(),'basic');
 assert.equal(drop().item.itemId,'traveler_leather_hat');assert.equal(drop(),undefined);
 p.story.count=6;assert.equal(drop().item.itemId,'traveler_leather_hat');
 p.story.count=7;assert.equal(drop().item,null);
 vm.runInContext('Math.random=()=>0',c);
 p.story.count=8;assert.equal(drop().item.itemId,'iron_dagger');
});

test('F8 completes Leon training without rewards or replacing live monsters and persists the town portal',()=>{
 for(const count of [null,0,17,30]){
  const {s,c,L}=world(),p=c.p;
  Object.assign(p.story,{id:'patrol',status:count===null?'ready':'active',count:count??0,place:'wind'});
  s.restore();c.loadMap(s.ids.wind);
  assert(s.match());assert(!L.open({to:'windhaven'}));
  const present=c.mobs.slice(),book=JSON.stringify(p.story.history);
  s.complete();assert(L.on());
  s.complete(true);
  assert.equal(L.current(),null);assert.equal(p.story.status,'done');
  assert.equal(p.story.count,30);assert.equal(s.exit(),s.ids.windhaven);
  assert(c.mobs.length>0);assert(present.every(m=>c.mobs.includes(m)));
  assert.equal(p.xp,0);assert.equal(p.coins,0);assert.equal(JSON.stringify(p.story.history),book);
  s.complete(true);c.p=JSON.parse(JSON.stringify(p));s.restore();c.loadMap(s.ids.wind);
  assert.equal(c.p.story.journal.windhaven.history.filter(id=>id==='windhaven:03').length,1);
  assert.equal(s.exit(),s.ids.windhaven);assert(L.cross('wind','windhaven'));
  assert.equal(c.p.map,s.ids.windhaven);
 }
});

function trainingWorld(known,fromStart=false){
 const {s,c,L}=world(true),p=c.p;
 for(const file of ['terrain-traversal','ascent','ascent-hunt'])
  vm.runInContext(fs.readFileSync(__dirname+'/dist/maps/'+file+'.js','utf8'),c,{filename:file});
 vm.runInContext('AscentFields.install(MAPS,Story.ids)',c);
 const {box,node,key}=dialogue(c);
 function finish(){
  const text=[];
  for(let i=0;box.active()&&i<50;i++){key();text.push(node('#ld-line').textContent)}
  assert(!box.active());return text.join(' ');
 }
 if(fromStart){
  Object.assign(p,fresh());s.restore();c.loadMap(s.ids.wind);L.tick();finish();
  c.action=null;c.StoryEvents.play=steps=>({then:finish=>finish('complete')});
  vm.runInContext(fs.readFileSync(__dirname+'/dist/events/actors.js','utf8')+';StoryActors.tick()',c);finish();
  assert.equal(L.current().objectives[0].total,30);
  for(let i=0;i<30;i++){
   if(!c.mobs.length)L.respawn(14);
   const m=c.mobs[0];m.alive=false;s.killed(m,'basic');
  }
  p.x=L.marker();p.y=574;s.talk();finish();
  assert.equal(L.number(),4);
 }else Object.assign(p.story,{id:'patrol',status:'done',count:30,place:'wind'});
 if(known)p.story.springs={active:{spring_windhaven:true}};
 s.restore();c.loadMap(s.ids.wind);
 assert(L.cross('wind','windhaven'));L.tick();
 if(known){
  assert(!box.active());p.x=L.marker();s.talk();assert.match(finish(),/어떻게 알았니/);
 }else{
  assert(box.active());assert.match(finish(),/생명의 샘/);
  assert.equal(L.current().status,'active');assert.equal(L.focus()[0],2700);
  p.x=2700;s.talk();assert.equal(L.current().status,'ready');
  p.x=L.marker();s.talk();finish();
 }
 assert.equal(L.current().objectives[0].total,30);assert.equal(L.current().status,'active');
 return {s,c,p,L,finish};
}
test('registered spring skips re-registration and asks how the hero learned',()=>trainingWorld(true));
function toSanctuary(fromStart){
 const {s,c,p,L,finish}=trainingWorld(false,fromStart);
 function travel(to){
  assert(L.cross(c.MAPS[p.map].storyId,to),to);
  assert.equal(p.map,s.ids[to]);
 }
 function reload(){Object.assign(p,JSON.parse(JSON.stringify(p)));s.restore();c.loadMap(p.map)}
 function hunt(){
  let m=c.mobs.find(m=>m.alive);
  if(!m){L.respawn(14);for(const d of c.mobs)d.t=0;vm.runInContext('AscentHunt.respawn()',c);m=c.mobs.find(m=>m.alive)}
  assert(m);m.alive=false;s.killed(m,'basic');s.killed(m,'basic');
 }
 const fields=['mushroom','crystal','mistVale'];
 for(const [i,total] of [30,35,40].entries()){
  assert.equal(s.marker(),3050);assert.equal(L.current().objectives[0].total,total);
  for(const to of fields.slice(0,i+1)){
   assert.equal(L.route().to,to);travel(to);assert.equal(s.marker(),null);
   if(to!==fields[i]){hunt();assert.equal(L.current().objectives[0].count,0)}
  }
  assert(!L.guide());
  const budget=c.xpToNextLevel(L.current().level),before=p.xp,startLevel=p.level;
  for(let j=1;j<=total;j++){
   hunt();assert.equal(L.current().objectives[0].count,j);
   if(j===total){
    let earned=p.xp-before;
    for(let level=startLevel;level<p.level;level++)earned+=c.xpToNextLevel(level);
    assert.equal(earned,budget*.45);
    assert.equal(L.reward(L.number()-1).xp,budget*.30);
   }
   if(j===10)reload();
   if(i===2&&j===39){travel('camp');assert.equal(s.marker(),null);travel('mistVale')}
  }
  assert.equal(L.current().status,'ready');
  if(i===2){
   assert.equal(L.route().to,'camp');
   for(const to of ['crystal','mushroom','windhaven'])travel(to);
   p.x=s.marker();s.talk();assert.match(finish(),/야영지에서 만나자/);
   assert.equal(L.current().status,'ready');assert.equal(L.current().targetMapId,'camp');
   for(const to of [...fields,'camp'])travel(to);
   reload();assert.equal(s.marker(),1160);
  }else{
   for(const to of ['windhaven',...fields.slice(0,i)].reverse()){assert.equal(L.route().to,to);travel(to)}
   assert.equal(s.marker(),3050);
  }
  p.x=s.marker();s.talk();assert.match(finish(),[/습격/,/검은 잎/,/무사히/][i]);
 }
 assert.equal(L.current().targetNpcId,'camp');reload();assert.equal(s.marker(),1160);
 for(const to of ['mistVale','crystal','mushroom','windhaven']){travel(to);assert.equal(s.marker(),null)}
 for(const to of [...fields,'camp'])travel(to);
 p.x=922;
 const greet=cb=>vm.runInContext('Windhaven',c).greet(s.shopAt(),cb);
 let shop=false;
 assert(greet(()=>shop=true));const text=finish();
 for(const name of ['수도 칼데온','마법도시 아르카나','솔바람 초소','청운도'])assert(text.includes(name),text);
 assert(!text.includes('전직'));assert(!shop);assert.equal(L.current().targetNpcId,'leon');
 assert(greet(()=>shop=true));finish();assert(shop);
 reload();p.x=s.marker();s.talk();assert.match(finish(),/가까운 마을 귀환 주문서/);
 const supplies=c.LeafConsumables,id='return_windhaven',count=()=>supplies.snapshot().counts[id];
 assert.equal(count(),1);reload();p.x=s.marker();s.talk();finish();assert.equal(count(),1);
 assert(!L.route());assert(L.awaitingScroll());
 p.x=922;assert.equal(supplies.sell(id,1,0).code,'lesson');
 assert.equal(supplies.sellBasket([{kind:'supply',itemId:id,count:1,quoted:3,quantity:1}],0,'camp').code,'lesson');
 for(const to of ['mistVale','crystal','mushroom','windhaven'])travel(to);
 assert(L.awaitingScroll());assert.equal(s.marker(),null);assert.equal(count(),1);
 travel('mushroom');
 assert.equal(supplies.previewReturn(id,0).mapId,'windhaven');
 const load=c.loadMap;c.loadMap=()=>{};
 assert(!supplies.use(id,0).ok);assert.equal(count(),1);assert(L.awaitingScroll());c.loadMap=load;
 assert(supplies.use(id,0).ok);assert.equal(count(),0);
 assert.equal(p.map,s.ids.windhaven);assert.equal(p.x,2700);
 assert.equal(L.current().status,'ready');reload();assert.equal(s.marker(),3050);
 assert(!c.StoryDialogue.active());assert(!p.gear?.claimed?.['story.leonForgeBlade']);
 p.x=s.marker();s.talk();
 const lesson=finish();
 for(const phrase of ['스탯','스킬 레벨','강화','강철 사냥칼','공격력 +8','고유 옵션','희귀','보든'])assert(lesson.includes(phrase),phrase);
 assert.equal(L.current().id,c.LeafWindhaven.smithId);reload();assert.equal(s.marker(),3050);
 const blade=p.gear.inventory.find(i=>i.uid===p.story.forgeBladeUid&&i.itemId==='steel_hunting_knife');
 assert.equal(blade.enhance,0);assert.equal(blade.baseRoll,8);assert.equal(blade.options.length,1);
 assert.equal(c.LeafEquipment.intrinsic(blade).rank,2);assert.equal(c.LeafEquipment.gradeOf(blade),1);
 assert.equal(c.LeafEquipment.levelOf(blade.itemId),5);
 assert.equal(c.LeafEquipment.bestGrade(p.gear,blade.itemId),1);
 if(fromStart)assert(p.gear.equipped.blade);else assert.equal(p.gear.equipped.blade,null);assert.equal(L.log().at(-2).status,'completed');
 assert.equal(L.log().at(-2).reward.items[0],blade.itemId);
 assert.equal(p.story.forgeBladeUid,blade.uid);
 p.x=s.marker();s.talk();assert.match(finish(),/보든/);
 assert.equal(L.current().targetNpcId,'windhaven_smith');reload();
 p.x=s.marker();assert.equal(L.focus()[0],2000);assert.equal(L.guide()[0],'left');
 p.x=2000;assert(greet(()=>shop=true));assert.match(finish(),/레온이 보냈나/);
 for(const name of ['forge','host'])vm.runInContext(fs.readFileSync(__dirname+'/dist/gear/'+name+'.js','utf8'),c);
 const {model,link}=vm.runInContext('StoryLedger',c).session(p,0);
 const other=model.receive(blade.itemId);
 assert(!model.sell(blade.uid,5));assert(!model.discardBatch([other,p.gear.inventory.find(r=>r.uid===blade.uid)]));
 let host,desk;
 c.LeafForgeScreen={mount(root,config){desk=config;return {}}};
 c.attachLeafGearHost({ui:{bind(x){host=x;return ()=>{}}},model,link,quote:()=>0,manualEquip:()=>{},changed:()=>{}});
 assert(host.open(s.shopAt()));assert(host.forge({},()=>true));assert.equal(desk.lessonUid,blade.uid);
 p.coins=5;const forge=desk.start();assert.equal(forge.quote(blade.uid).reason,'funds');
 p.coins=20;
 assert(!L.record('enhance',blade.itemId,{uid:blade.uid}));
 desk.settled(forge.attempt(forge.quote(other.uid)));assert.equal(L.current().status,'active');
 const q=forge.quote(blade.uid);assert.equal(q.chance,100);assert.equal(q.cost,6);
 c.activeCharacterSlot=1;assert.equal(forge.attempt(q),null);c.activeCharacterSlot=0;
 const result=forge.attempt(forge.quote(blade.uid));assert.equal(result.level,1);desk.settled(result);
 assert.equal(p.coins,8);assert.equal(L.current().status,'ready');assert.equal(L.focus()[0],3050);
 assert.equal(forge.quote(blade.uid).reason,'leon');
 assert(!L.talk('leon'));host.close();reload();assert.equal(L.current().status,'ready');
 p.x=s.marker();s.talk();const lines=finish();
 for(const word of ['한결 반듯','추가 옵션','6코인','새 옵션'])assert(lines.includes(word),word);
 assert.equal(L.current().id,c.LeafWindhaven.optionId);assert.equal(L.current().status,'active');
 assert.equal(p.story.forgeBladeUid,blade.uid);assert.equal(p.coins,8);
 reload();assert.equal(L.focus()[0],2000);p.x=2000;
 assert(greet(()=>shop=true));assert.match(finish(),/옵션 재설정/);
 vm.runInContext(fs.readFileSync(__dirname+'/dist/gear/options.js','utf8'),c);
 const now=vm.runInContext('StoryLedger',c).session(p,0);
 c.LeafOptionScreen={mount(root,config){desk=config;return {}}};
 c.attachLeafGearHost({ui:{bind(x){host=x;return ()=>{}}},model:now.model,link:now.link,optionPolicy:c.LeafOptions,
  quote:()=>0,manualEquip:()=>{},changed:()=>{}});
 assert(host.open(s.shopAt()));assert(host.forge({},()=>true));assert.equal(desk.optionLesson,blade.uid);
 assert(!desk.lessonUid);assert(host.options({},()=>true));assert.equal(desk.lessonUid,blade.uid);
 const options=desk.start(),target=p.gear.inventory.find(r=>r.uid===blade.uid);
 assert(!now.model.sell(blade.uid,5));assert.equal(target.enhance,1);
 p.coins=18;
 const draw=uid=>{const offer=options.draw(options.quote(uid));desk.settled({phase:'draw',...offer});return offer};
 const replace=offer=>{assert(options.resolve(offer,true));desk.settled({phase:'replace',...offer})};
 replace(draw(other.uid));assert.equal(L.current().status,'active');
 const kept=draw(blade.uid);assert(options.resolve(kept,false));assert.equal(L.current().status,'active');
 const offer=draw(blade.uid);assert.notEqual(offer.before.text,offer.after.text);
 assert.equal(L.current().status,'active');assert.equal(p.coins,0);
 replace(offer);assert.equal(L.current().status,'ready');assert.equal(L.focus()[0],3050);
 assert.equal(target.enhance,1);assert.equal(target.baseRoll,8);assert.equal(target.options.length,1);
 assert.equal(c.LeafOptions.describe(target.options).text,offer.after.text);
 assert(!L.talk('leon'));host.close();reload();assert.equal(L.current().status,'ready');
 p.x=s.marker();s.talk();assert.match(finish(),/준비가 됐구나/);
 assert.equal(L.current().id,c.LeafWindhaven.backId);assert.equal(p.story.forgeBladeUid,undefined);
 assert.equal(L.log().at(-2).status,'completed');assert.equal(p.coins,0);
 assert.equal(p.gear.inventory.find(r=>r.uid===blade.uid).enhance,1);
 assert.equal(s.marker(),null);reload();assert.equal(L.current().targetMapId,'camp');
 for(const to of [...fields,'camp']){assert.equal(L.route().to,to);travel(to)}
 assert.equal(s.marker(),1160);assert.equal(count(),0);
 p.x=922;assert(!L.talk('camp'));p.x=1160;s.talk();
 assert.match(finish(),/단풍뿔 사슴 45마리/);assert.equal(count(),0);
 const maps=['mapleDusk','whisperWood','darkSanctum'];
 for(const [i,total] of [45,50,55].entries()){
  const id=L.current().id;
  assert.equal(L.current().status,'active');assert.equal(L.current().objectives[0].total,total);
  assert.equal(L.current().reportMapId,'camp');
  for(const to of maps.slice(0,i+1)){
   assert.equal(L.route().to,to);travel(to);
   if(to!==maps[i]){hunt();assert.equal(L.current().objectives[0].count,0)}
  }
  assert(!L.guide());
  const budget=c.xpToNextLevel(L.current().level),before=p.xp,startLevel=p.level;
  for(let j=1;j<=total;j++){
   hunt();assert.equal(L.current().objectives[0].count,j);
   if(j===total){
    let earned=p.xp-before;
    for(let level=startLevel;level<p.level;level++)earned+=c.xpToNextLevel(level);
    assert.equal(earned,budget*.45);
    assert.equal(L.reward(L.number()-1).xp,budget*.30);
   }
   if(j===total-1){reload();assert.equal(L.current().status,'active')}
  }
  assert.equal(L.current().status,'ready');assert(!L.talk('leon'));
  assert(!p.story.history[id]);reload();
  for(const to of ['camp',...maps.slice(0,i)].reverse()){assert.equal(L.route().to,to);travel(to)}
  assert.equal(s.marker(),1160);p.x=1160;s.talk();
  const report=finish();
  assert.match(report,[/엘리나/,/검은 잎/,/잘 돌아왔다/][i]);
  if(i<2)assert.match(report,[/가시등 멧돼지 50마리/,/침식된 석상병 55기/][i]);
  else for(const phrase of ['세 번','10레벨','이끼거북','붉은 포탈'])assert(report.includes(phrase),phrase);
  assert.equal(p.story.history[id].xp,budget*.30);
 }
 // The larger hunt payouts now reach Lv.10 at the camp report.
 assert.equal(p.level,10);
 assert(p.story.history[c.LeafWindhaven.levelId]);
 assert.equal(L.current().id,c.LeafWindhaven.bossId);assert.equal(L.current().status,'active');
 assert.equal(s.marker(),1160);assert.match(s.brief(L.current()),/바람결 마을 레온/);
 vm.runInContext(fs.readFileSync(__dirname+'/dist/events/crystal.js','utf8'),c);
 for(const to of [...maps,'cave']){
  assert.equal(L.route().to,to);
  if(to==='cave'){assert(L.route().bossGate);assert.match(L.instruction(),/붉은 포탈/)}
  travel(to);
 }
 const boss=c.mobs.find(m=>m.mossback);assert(boss&&boss.alive);assert.equal(boss.level,10);
 assert(!L.record('kill',boss.monsterId,{mob:boss}));
 const fake={...boss,source:'debug',alive:false,paid:true};c.mobs.push(fake);
 assert(!L.record('kill',fake.monsterId,{mob:fake}));c.mobs.pop();
 boss.alive=false;s.killed(boss,'basic');s.killed(boss,'basic');
 assert.equal(L.current().status,'ready');assert.equal(L.current().objectives[0].count,1);
 assert(!p.story.history[c.LeafWindhaven.bossId]);assert(p.story.mossbackCleared);
 reload();assert(!c.mobs.some(m=>m.mossback));assert.equal(L.current().status,'ready');
 assert(!L.talk('leon'));
 assert.equal(L.current().targetMapId,'windhaven');assert.match(L.instruction(),/바람결 마을/);
 for(const to of ['camp',...maps].reverse()){assert.equal(L.route().to,to);travel(to)}
 assert.equal(s.marker(),null);p.x=1160;assert(!L.talk('leon'));
 assert(!c.LeafWindhaven.report(0,c.LeafWindhaven.bossId,'leon'));
 for(const to of ['mistVale','crystal','mushroom','windhaven']){assert.equal(L.route().to,to);travel(to)}
 assert.equal(s.marker(),3050);assert.equal(L.focus()[0],3050);
 p.x=3050;s.talk();assert.match(finish(),/정말 수고 많았다/);
 assert(p.story.history[c.LeafWindhaven.bossId].xp>0);
 assert.equal(L.current().id,c.LeafWindhaven.trialId);reload();assert.equal(L.route().to,"hall");
 const paid=p.xp;p.x=3050;s.talk();assert.match(finish(),/성소/);assert.equal(p.xp,paid);
 assert.equal(L.log().at(-2).status,'completed');
 return JSON.parse(JSON.stringify(p));
}
test('Leon stays in town until 30/35/40 and leads the return to camp for 45/50/55, including save reloads',()=>toSanctuary(false));
test('fresh reaches sanctuary',engine,()=>assert.equal(toSanctuary(true).level,10));

test('Robin demonstrates the throw at Lv.2, reserving the first SP even across cancellation and reload',()=>{
 const {s,c}=world(),p=c.p;
 const rules=JSON.parse(fs.readFileSync(__dirname+'/rules.json','utf8'));
 const patch=prefix=>rules.find(r=>r[1].startsWith(prefix))[2];
 vm.runInContext(patch('const skillBudget=')+`
 const SKILLS={punch:{min:2,max:4},rock:{min:2,max:4}};
 const skillPoints=()=>skillBudget()-Object.values(p.skills).reduce((a,b)=>a+b,0);
 `+patch('function learnSkill(id)')+`
 if(!def||p.level<def.min||skillPoints()<1)return false;p.skills[id]++;return true;}`,c);
 Object.assign(p,{level:1,xp:0,skills:{rock:0,punch:0,highJump:0},story:{id:'dream',history:{},items:[]}});
 for(const [id,xp] of [['dream',12],['meal',25],['farm',37],['grass',42],['fruit',47]]){
  assert.equal(s.current().id,id);p.map=s.ids[s.current().place];p.story.place=s.current().place;
  p.story.status='active';p.story.count=s.current().total;
  if(id==='meal'){p.map=s.destination();p.story.place='farm';p.x=s.marker();p.y=574;s.talk()}
  else s.complete();
  assert.equal(p.level,1);assert.equal(p.xp,xp);assert(!c.learnSkill('punch'));
 }
 const {key,box}=dialogue(c);
 const demo=()=>{for(let i=0;i<6;i++)key()};
 s.converse(true);demo();key('Escape');assert.equal(p.level,1);
 s.converse();assert.equal(p.level,1);demo();assert(box.active());
 assert.equal(p.level,2);assert.equal(p.xp,0);assert.equal(p.skills.rock,0);
 key('Backspace');key();key('Escape');assert(!c.learnSkill('punch'));
 Object.assign(p,JSON.parse(JSON.stringify(p)));s.restore();
 assert.equal(p.story.status,'ready');assert(!c.learnSkill('punch'));
 s.converse();for(let i=0;box.active()&&i<20;i++)key();
 assert.equal(p.story.status,'active');assert.equal(p.xp,0);assert(!c.learnSkill('punch'));
 assert(c.learnSkill('rock'));assert(!c.learnSkill('punch'));
 p.story.count=5;s.complete();assert.equal(p.level,3);assert.equal(p.xp,0);assert(c.learnSkill('punch'));
});
test('old Lv.2 Lumi saves keep the original XP split without a second level-up at Robin',()=>{
 const {s,c}=world(),p=c.p;
 Object.assign(p,{level:2,xp:0,map:s.ids.hill,skills:{rock:0,punch:1,highJump:0},
  story:{id:'fruit',place:'hill',status:'active',count:1,history:{grass:{xp:13}},items:[]}});
 s.restore();s.complete();assert.equal(p.xp,50);assert.equal(p.level,2);
 s.converse();assert.equal(p.xp,50);assert.equal(p.skills.punch,1);
 p.skills.rock=1;p.story.count=5;s.complete();
 assert.equal(p.level,3);assert.equal(p.xp,0);assert.equal(p.story.id,'heal');
});

test('forest kills refill independently after 14s and never carry timers across maps',()=>{
 const {s,c,L}=world(),p=c.p;
 Object.assign(p.story,{id:'patrol',status:'done',count:30,place:'wind'});
 s.restore();c.loadMap(s.ids.wind);
 const cap=c.mobs.length;assert(cap>1);
 function kill(){const m=c.mobs[0];m.alive=false;m.t=14;s.killed(m,'basic');s.killed(m,'basic')}
 kill();L.respawn(4);kill();L.respawn(9.5);assert.equal(c.mobs.length,cap-2);
 L.respawn(.5);assert.equal(c.mobs.length,cap-1);
 L.respawn(4);assert.equal(c.mobs.length,cap);
 kill();L.respawn(12);c.loadMap(s.ids.wind);
 assert.equal(c.mobs.length,cap);kill();L.respawn(2);assert.equal(c.mobs.length,cap-1);
 L.respawn(12);assert.equal(c.mobs.length,cap);
});

test('old town reunion saves offer the blade lesson; preview, escape, slot changes and a full bag are safe',()=>{
 const {s,c,L}=world(true),p=c.p,E=c.LeafEquipment,api=c.LeafWindhaven;
 const old=api.list().slice(0,8).map(row=>row.id);
 Object.assign(p.story,{chapter:1,place:'windhaven',id:'patrol',status:'done',count:30,
  journal:{version:1,entries:{},pins:[],muted:[],windhaven:{version:1,pace:2,index:8,route:1,items:{},history:old,active:null}}});
 p.story.history[old[7]]={xp:0,coins:0,items:[]};
 const m=E.create({slot:0,player:p});for(let i=0;i<50;i++)m.receive('straw_hat');
 const {key,box,node}=dialogue(c);
 const finish=()=>{for(let n=0;n<40&&box.active();n++)key();assert(!box.active())};
 s.restore();c.loadMap(s.ids.windhaven);
 assert.equal(L.current().id,api.forgeId);assert.equal(L.marker(),3050);
 assert(!L.talk('leon'));p.x=L.marker();
 assert(L.replay());finish();assert.equal(p.gear.inventory.length,50);
 s.talk();key();assert.match(node('#ld-line').textContent,/앞길이 막힐/);
 key();key();key();assert.equal(node('.ld-blade').dataset.focus,'base');
 key('Escape');assert.equal(p.gear.inventory.length,50);assert.equal(L.current().status,'available');
 s.talk();c.activeCharacterSlot=1;finish();c.activeCharacterSlot=0;
 assert.equal(p.gear.inventory.length,50);assert(!p.gear.claimed['story.leonForgeBlade']);
 const before=[p.xp,p.coins];s.talk();finish();
 assert.deepEqual([p.xp,p.coins],before);assert.equal(L.current().id,api.smithId);
 const blade=p.gear.inventory.at(-1);assert.equal(blade.itemId,'steel_hunting_knife');assert(blade.pending);
 assert(!E.bestGrade(p.gear,blade.itemId));
 p.gear=JSON.parse(JSON.stringify(p.gear));p.gear.inventory.shift();
 const ledger=vm.runInContext('StoryLedger',c);ledger.restore(p);ledger.resume(p,0);
 assert.equal(p.gear.inventory.length,50);assert(!p.gear.inventory.at(-1).pending);
 assert.equal(E.bestGrade(p.gear,blade.itemId),1);
 assert.equal(E.intrinsic(p.gear.inventory.at(-1)).rank,2);
 assert(ledger.grantLeonBlade(p,0));assert.equal(p.gear.inventory.length,50);
});
test('Boden recognizes a prior lesson save, including an already enhanced or missing gift',()=>{
 for(const state of ['owned','enhanced','missing']){
  const {s,c,L}=world(true),p=c.p,api=c.LeafWindhaven;
  const old=api.list().slice(0,9).map(q=>q.id);
  Object.assign(p.story,{chapter:1,place:'windhaven',id:'patrol',status:'done',count:30,
   journal:{version:1,entries:{},pins:[],muted:[],windhaven:{version:1,pace:2,index:9,route:1,items:{},history:old,active:null}}});
  p.story.history[api.forgeId]={xp:0,coins:0,items:['steel_hunting_knife']};
  const ledger=vm.runInContext('StoryLedger',c),row=ledger.grantLeonBlade(p,0);
  delete p.story.forgeBladeUid;
  if(state==='enhanced')row.enhance=1;
  if(state==='missing')p.gear.inventory.length=0;
  s.restore();c.loadMap(s.ids.windhaven);p.x=L.marker();
  assert.equal(L.current().id,api.smithId);assert(L.talk('leon'));
  assert.equal(p.gear.inventory.length,1);
  assert.equal(p.story.forgeBladeUid,p.gear.inventory[0].uid);
  assert.equal(L.current().status,state==='enhanced'?'ready':'active');
  assert.equal(p.coins,0);
 }
});
function labChoice(get,key,value){
 const picker=get('lab-'+key);
 assert(picker.options.some(o=>o.value===value),key+' / '+value);
 picker.value=value;picker.onchange();
}
function pickStage(get,job,id){
 labChoice(get,'job',job);
 for(const option of get('lab-section').options){
  labChoice(get,'section',option.value);
  if(get('lab-stage').options.some(o=>o.value===id))return labChoice(get,'stage',id);
 }
 assert.fail(job+' / '+id);
}
function labWorld(){
 const {s,c,L}=world(true),p=c.p;
 vm.runInContext(fs.readFileSync(__dirname+'/dist/events/warrior-lab.js','utf8'),c);
 for(const file of ["terrain-traversal","ascent","ascent-hunt"])vm.runInContext(fs.readFileSync(__dirname+"/dist/maps/"+file+".js","utf8"),c);
 vm.runInContext("AscentFields.install(MAPS,Story.ids)",c);
 const nodes={},node=()=>({options:[],style:{},dataset:{},append(){},prepend(){},setAttribute(){},focus(){},
  children:[],replaceChildren(){this.options=[];this.children=[]},add(option){this.options.push(option)},
  appendChild(group){this.children.push(group);group.appendChild=o=>this.add(o)},showModal(){this.open=true},close(){this.open=false}});
 const get=id=>nodes[id]??=node();
 let f8;
 Object.assign(c,{KING_COURT:-1,initializeStats(){},restoreCharacterQuickbar(){},custom:{name:'test'},action:null,
  document:{createElement:node,body:node(),head:node(),getElementById:get},$:get,
  Option:class{constructor(text,value){Object.assign(this,{text,value})}},clearHeldInputs(){},
  addEventListener(type,cb){if(type==='keydown')f8=()=>cb({code:'F8',preventDefault(){},stopImmediatePropagation(){}})},
  StoryTutorial:{enabled:()=>true},damage:()=>1});
 c.loadMap(s.ids.wind);
 vm.runInContext(fs.readFileSync(__dirname+'/lab.js','utf8'),c);
 delete c.addEventListener; // Use the headless field after binding the F8 key.
 return {s,c,L,p,get,f8};
}
test('F8 farm accept opens the offer and waits for dialogue confirmation',()=>{
 const {s,c,p,get,f8}=labWorld();
 s.jump('farm');
 let confirm;
 c.StoryDialogue.open=(q,mode,finish)=>{
  assert.equal(q.id,'farm');assert.equal(mode,'offer');confirm=finish;
 };
 f8();get('lab-accept').onclick();
 assert.equal(typeof confirm,'function');assert.equal(p.story.status,'ready');
 confirm();assert.equal(p.story.status,'active');
});
test('F8 map travel keeps the original route first and includes trial and harbor',()=>{
 const {s,c,L,p,get,f8}=labWorld(),select=get('lab-map');
 const route=['homeYard','home','village','farm','hill','flowers','fire','ruins','wind','windhaven',
  'mushroom','crystal','mistVale','camp','mapleDusk','whisperWood','darkSanctum','cave'];
 s.ids.leafHarbor=c.MAPS.push({storyId:'leafHarbor',name:'바람잎 항구'})-1;
 s.jump(c.LeafWindhaven.bossId);s.talk();
 assert.equal(L.current().status,'active');
 const history=JSON.stringify(p.story.history);
 for(const [i,id] of route.entries()){
  f8();
  assert.deepEqual(select.options.slice(0,route.length).map(o=>c.MAPS[Number(o.value)].storyId),route);
  assert.equal(select.value,String(p.map));
  const option=select.options[i];
  assert(option.text.includes(c.MAPS[s.ids[id]].name));
  select.value=option.value;get('lab-go').onclick();
  assert.equal(p.map,s.ids[id]);assert.equal(p.story.place,id);
 }
 assert.match(select.options[route.length-1].text,/암흑잎의 봉인전.*Lv\.10 보스/);
 assert.equal(c.mobs.filter(m=>m.storyBoss&&m.mossback&&m.alive&&m.level===10).length,1);
 assert.equal(L.current().id,c.LeafWindhaven.bossId);assert.equal(L.current().status,'active');
 assert.equal(JSON.stringify(p.story.history),history);
 c.loadMap(s.ids.training);f8();
 assert.equal(select.value,String(s.ids.training));
 assert(!get('lab-return').disabled);get('lab-return').onclick();assert.equal(p.map,s.ids.cave);
 f8();select.value='';get('lab-go').onclick();assert.equal(p.map,s.ids.cave);
 f8();select.value=String(s.ids.trial);get('lab-go').onclick();assert.equal(p.map,s.ids.trial);
});
function harborLab(){
 const lab=labWorld(),{c}=lab;
 vm.runInContext(fs.readFileSync(__dirname+'/dist/maps/harbor.js','utf8')+';LeafHarbor.install(MAPS,Story.ids)',c);
 return lab;
}
test('F8 lists active fields and excludes retired rooms and overlook',()=>{
 const {c,p,get,f8}=harborLab();
 for(const file of ['events/job-chapters','events/stonewind','events/ashgate','events/frostkeep','events/dawnwall',
  'events/stillwater','events/wordfall','events/unbound','events/vowelspring','events/pinewatch','events/reedveil',
  'events/saltflight','events/nightpine','events/emberstep','events/tidebreak','events/cinderpit','events/openhand','maps/roads30'])
  vm.runInContext(fs.readFileSync(__dirname+'/dist/'+file+'.js','utf8'),c);
 c.LeafRoads.install();
 const select=get('lab-map'),history=JSON.stringify(p.story.history);
 f8();const options=select.options.filter(o=>Number.isInteger(Number(o.value)));f8();
 const current=c.MAPS.filter(m=>!m.retiredFirstJob);
 assert.equal(new Set(options.map(o=>o.value)).size,current.length);
 assert.equal(options.length,current.length);assert(options.every(o=>!c.MAPS[Number(o.value)].retiredFirstJob));
 assert.equal(select.children.filter(g=>g.label==='(전사)').length,1);
 for(const o of options){
  const m=c.MAPS[Number(o.value)];
  assert.equal(o.text.startsWith('(전사)'),!!m.caldeon||[m.landingJob,m.job,m.journey?.job].includes('warrior'));
  assert(!o.text.includes('undefined'));
  f8();select.value=o.value;c.mobs=[];get('lab-go').onclick();
  assert.equal(p.map,Number(o.value),o.text);
 }
 assert.equal(JSON.stringify(p.story.history),history);
});
test('F8 night barracks shares the day room, cleaning state and return portal',()=>{
 const {s,c,p,get,f8,L}=harborLab(),i=s.ids.caldeonBarracks,room=c.MAPS[i].leafField;
 f8();const map=get('lab-map'),night=map.options.find(o=>o.text.includes('생활관 · 침실 (밤)'));
 assert.match(night.text,/^\(전사\)/);
 map.value=night.value;get('lab-go').onclick();
 assert.equal(p.map,i);assert(room.isNight());
 f8();assert.equal(map.value,night.value);
 pickStage(get,'warrior','caldeon:cleaning');get('lab-jump').onclick();
 assert(!room.isNight());assert.equal(c.mobs.length,10);
 const before=JSON.stringify(p.story);
 f8();map.value=night.value;get('lab-go').onclick();
 assert(room.isNight());assert.equal(JSON.stringify(p.story),before);
 p.x=119;assert(L.portal());assert.equal(p.map,s.ids.caldeonAcademy);
 p.x=1494;assert(L.portal());assert.equal(p.map,i);assert(!room.isNight());
});
test('F8 starts departure, city scenes and all warrior journal objectives without payouts',()=>{
 const {s,c,L,p,get,f8}=harborLab(),select=get('lab-stage'),history=JSON.stringify(p.story.history);
 p.story.springs={active:{spring_windhaven:true}};
 const routes=L.debugRoutes();
 assert.deepEqual(Array.from(routes.filter(q=>!q.scene),q=>q.id),['caldeon:spring','caldeon:armorMerchant',
  'caldeon:royalCommander','caldeon:knightCommander','caldeon:cleaning','caldeon:cleanReport','caldeon:rest',
  'caldeon:morning','caldeon:roomAgain','caldeon:morningReport','caldeon:drill']);
 for(const q of [...routes,routes.find(q=>q.step===0)]){
  f8();pickStage(get,q.job,q.id);
  assert.equal(get('lab-job').value,q.job);
  assert(select.options.every(o=>routes.some(r=>r.id===o.value&&r.job===q.job)));
  c.mobs=[];get('lab-jump').onclick();
  assert.equal(p.map,q.map);assert.equal(p.level,10);
  L.restore();assert.equal(L.debugRouteId(),q.id);
  if(q.map===s.ids.leafHarbor)assert.equal(p.story.journal.windhaven.items['pass_'+q.job],1);
  if(!q.scene)assert.equal(L.capitalTask().id,q.id);
  if(q.npcId)assert.equal(p.x,c.MAPS[p.map].npcs.find(n=>n.npcId===q.npcId).x-52);
  if(q.step===4){assert(L.hasBroom());assert(!L.broomWorn());assert.equal(c.mobs.length,10)}
  if(q.step===0){assert(!L.hasBroom());assert(!p.story.springs.active.spring_caldeon)}
  assert(p.story.springs.active.spring_windhaven);
  c.loadMap(s.ids.windhaven);f8();assert.equal(select.value,q.id);assert(!get('lab-return').disabled);
  get('lab-return').onclick();assert.equal(p.map,q.map);
  assert.equal(JSON.stringify(p.story.history),history);assert.equal(p.coins,0);
 }
});
test('F8 lists all stages once and starts every Windhaven quest at the actual giver',()=>{
 const {s,c,L,p,get,f8}=labWorld();
 const select=get('lab-stage');
 for(const [i,row] of L.debugStages().entries()){
  f8();
  const ids=[];
  for(const group of get('lab-section').options){
   labChoice(get,'section',group.value);ids.push(...select.options.map(o=>o.value));
  }
  assert.equal(ids.length,32);assert.equal(new Set(ids).size,32);
  pickStage(get,'common',row.id);
  assert(select.options.some(o=>o.value===row.id&&o.text.includes(row.title)));
  get('lab-jump').onclick();
  assert.equal(L.number(),i+1);assert.equal(L.current().title,row.title);
  assert.equal(p.map,s.ids[row.place]);assert.equal(p.level,row.lv);
  s.restore();assert.equal(L.number(),i+1);
  f8();assert.equal(select.value,row.id);assert(get('lab-progress').textContent.startsWith((i+1)+' / '+L.total));
  if(i<3){f8();continue}
  assert(!get('lab-accept').disabled);get('lab-accept').onclick();
  if(i===7){
   assert.equal(L.current().targetNpcId,'leon');assert(L.debugNear());s.talk();
   assert(L.awaitingScroll());assert(c.LeafConsumables.use('return_windhaven',0).ok);
   assert.equal(p.map,s.ids.windhaven);
  }else if(i===8)assert.equal(L.current().id,c.LeafWindhaven.smithId);
  else if(i===9||i===10){
   if(i===10)assert.equal(p.gear.inventory.find(r=>r.uid===p.story.forgeBladeUid).enhance,1);
   assert.equal(L.current().targetNpcId,'windhaven_smith');assert(L.debugNear());
   assert.equal(s.shopAt().target,'windhaven_smith');
  }else assert.equal(L.current().status,'active');
 }
 assert.equal(p.gear.inventory.filter(r=>r.itemId==='steel_hunting_knife').length,1);
 assert.equal(p.coins,12);
});
test('F8 direct forge starts preserve receipts and do not duplicate blades or lower balances',()=>{
 const {s,c,L}=world(true),p=c.p;Object.assign(c,{initializeStats(){},restoreCharacterQuickbar(){}});
 p.coins=100;
 for(let i=0;i<2;i++){
  s.jump(c.LeafWindhaven.smithId);assert.equal(p.coins,100);assert.equal(p.gear.inventory.length,1);
  assert(L.talk('leon'));assert.equal(L.current().targetNpcId,i===0?'windhaven_smith':'leon');
  assert(L.debugSkip());assert.equal(L.current().id,c.LeafWindhaven.optionId);assert(L.debugSkip());assert.equal(L.current().id,c.LeafWindhaven.backId);assert(!p.story.history[c.LeafWindhaven.smithId]);
 }
});
test('F8 skips across the town and camp without overwriting existing XP or reward history',()=>{
 const {s,c,L}=world(true),p=c.p;Object.assign(c,{initializeStats(){},restoreCharacterQuickbar(){}});
 s.jump(L.debugStages()[3].id);
 const receipts=JSON.stringify(p.story.history);
 for(let i=3;i<L.total;i++){
  assert.equal(L.number(),i+1);
  assert(s.match());s.complete(true);
  assert.equal(JSON.stringify(p.story.history),receipts);assert.equal(p.xp,0);
 }
 assert(!L.on());s.restore();assert(!L.on());
});
test('Option lesson recovers a completed forge save and only changes the extra line on acceptance',()=>{
 const {s,c,L}=world(true),p=c.p;
 const old=c.LeafWindhaven.list().slice(0,10).map(q=>q.id);
 Object.assign(p.story,{chapter:1,place:'windhaven',id:'patrol',status:'done',count:30,
  journal:{version:1,entries:{},pins:[],muted:[],windhaven:{version:1,pace:2,index:10,route:1,items:{},history:old,active:null}}});
 const ledger=vm.runInContext('StoryLedger',c),blade=ledger.grantLeonBlade(p,0);
 blade.enhance=1;delete p.story.forgeBladeUid;
 const duplicate=ledger.session(p,0).model.receive(blade.itemId);
 Object.assign(duplicate,{baseRoll:8,options:[{walkPct:1}]});
 s.restore();c.loadMap(s.ids.windhaven);
 assert.equal(p.story.forgeBladeUid,blade.uid);assert.equal(L.current().id,c.LeafWindhaven.optionId);
 assert(L.debugNear());assert(L.talk('leon'));assert(L.debugNear());
 vm.runInContext(fs.readFileSync(__dirname+'/dist/gear/options.js','utf8'),c);
 const session=c.LeafOptions.session({player:p,slot:0,current:()=>true,lessonUid:blade.uid,random:()=>.85});
 p.coins=5;assert.equal(session.quote(blade.uid).reason,'funds');
 p.coins=6;const result=session.draw(session.quote(blade.uid));
 assert.notEqual(result.before.text,result.after.text);assert.equal(p.coins,0);
 session.close();assert.equal(blade.options[0].walkPct,1);
 assert.equal(L.current().status,'active');assert.equal(blade.enhance,1);
});
test('a save ending at the option lesson can decline and resume the return to camp without a second scroll',()=>{
 const {s,c,L}=world(true),p=c.p,api=c.LeafWindhaven;
 for(const file of ['terrain-traversal','ascent','ascent-hunt'])
  vm.runInContext(fs.readFileSync(__dirname+'/dist/maps/'+file+'.js','utf8'),c);
 vm.runInContext('AscentFields.install(MAPS,Story.ids)',c);
 const history=api.list().slice(0,11).map(q=>q.id);
 Object.assign(p.story,{chapter:1,place:'windhaven',id:'patrol',status:'done',count:30,
  journal:{version:1,entries:{},pins:[],muted:[],windhaven:{version:1,pace:2,index:11,route:1,items:{},history,active:null}}});
 p.story.history[api.optionId]={xp:0,coins:0,items:[]};
 s.restore();c.loadMap(s.ids.windhaven);
 assert.equal(L.current().id,api.backId);assert.equal(L.current().status,'available');
 const {key,box}=dialogue(c);
 const finish=()=>{for(let i=0;box.active()&&i<50;i++)key();assert(!box.active())};
 p.x=3050;s.talk();key('Escape');assert.equal(L.current().status,'available');assert.equal(s.marker(),3050);
 s.talk();finish();assert.equal(L.current().status,'active');assert.equal(s.marker(),null);
 c.loadMap(s.ids.camp);assert.equal(s.marker(),1160);assert(!L.talk('leon'));
 p.x=1160;s.talk();key('Escape');assert.equal(L.current().status,'available');
 assert.equal(L.current().objectives[0].total,45);assert.equal(p.xp,0);
 assert.equal(c.LeafConsumables.snapshot().counts.return_windhaven,0);
 s.talk();finish();assert.equal(L.current().status,'active');assert.equal(L.route().to,'mapleDusk');
});
test('level ten accepts an actual level-up outside the sanctum and requires Leon before the boss',()=>{
 const {s,c,L}=world(true),p=c.p,api=c.LeafWindhaven;
 for(const file of ['terrain-traversal','ascent','ascent-hunt'])
  vm.runInContext(fs.readFileSync(__dirname+'/dist/maps/'+file+'.js','utf8'),c);
 vm.runInContext('AscentFields.install(MAPS,Story.ids)',c);
 const old=api.list().slice(0,15).map(q=>q.id);
 Object.assign(p.story,{chapter:1,place:'camp',id:'patrol',status:'done',count:30,mossbackCleared:true,
  journal:{version:1,entries:{},pins:[],muted:[],windhaven:{version:1,pace:2,index:15,route:1,atCamp:true,items:{},history:old,active:null}}});
 p.level=9;p.xp=449;s.restore();c.loadMap(s.ids.camp);assert.equal(L.marker(),1160);
 p.x=1160;s.talk();assert.equal(L.current().id,api.levelId);
 assert.equal(L.current().status,'active');assert(!L.record('level','ten'));
 assert(!api.report(0,api.levelId,'leon'));assert(!api.accept(0,api.bossId,'leon'));
 assert(L.cross('camp','mapleDusk'));assert(!L.guide());
 const deer=c.mobs.find(m=>m.monsterId==='mapleFawn');deer.alive=false;s.killed(deer,'basic');
 assert.equal(p.level,10);L.tick();assert.equal(L.current().status,'ready');
 assert.equal(L.route().to,'camp');assert(!L.talk('leon'));
 Object.assign(p,JSON.parse(JSON.stringify(p)));s.restore();c.loadMap(s.ids.mapleDusk);
 assert(L.cross('mapleDusk','camp'));p.x=1160;s.talk();
 assert.equal(L.current().id,api.bossId);assert.equal(L.current().status,'active');
 assert.equal(L.current().objectives[0].count,0);assert.equal(L.current().targetMapId,'cave');
});
test('older guardian saves put Leon in Windhaven after the kill, including scroll returns',()=>{
 for(const done of [false,true]){
  const {s,c,L}=world(true),p=c.p,api=c.LeafWindhaven;
  for(const file of ['terrain-traversal','ascent','ascent-hunt'])
   vm.runInContext(fs.readFileSync(__dirname+'/dist/maps/'+file+'.js','utf8'),c);
  vm.runInContext('AscentFields.install(MAPS,Story.ids)',c);
  const quests=api.list(),bossIndex=quests.findIndex(q=>q.id===api.bossId);
  const history=quests.slice(0,bossIndex+Number(done)).map(q=>q.id);
  Object.assign(p.story,{chapter:1,place:'camp',id:'patrol',status:done?'done':'active',count:1,mossbackCleared:true,
   consumables:{version:1,counts:{return_windhaven:1},until:{},visited:{windhaven:true}},
   journal:{version:1,entries:{},pins:[],muted:[],windhaven:{version:1,pace:2,index:history.length,route:1,atCamp:true,
    items:{},history,active:done?null:{counts:[1],seen:[]}}}});
  p.level=10;s.restore();c.loadMap(s.ids.camp);assert.equal(s.marker(),null);
  assert(c.LeafConsumables.use('return_windhaven',0).ok);assert.equal(p.map,s.ids.windhaven);
  assert.equal(s.marker(),3050);assert.equal(p.x,2700);p.x=3050;
  let lines;c.StoryDialogue.open=(q,mode,finish)=>{lines=q.fieldLines;finish()};
  s.talk();assert.equal(lines[0],'무사히 돌아왔구나. 정말 수고 많았다.');
  for(const path of Object.values(api.paths))assert(lines.join('').includes(path.name));
  assert(!lines.join('').includes('2차'));assert.equal(L.current().id,api.trialId);assert.equal(L.current().status,'active');assert.equal(p.xp>0,!done);
 }
});
test('Lv.5–10 hunts pay exactly 45% per cycle and 30% on report regardless of player level',()=>{
 const {c,L,s}=world(true);
 const quests=c.LeafWindhaven.list();
 const expected=[
  ['wind',30,112.5,75],['mushroom',30,112.5,75],['crystal',35,135,90],
  ['mistVale',40,157.5,105],['mapleDusk',45,180,120],['whisperWood',50,202.5,135],['darkSanctum',55,337.5,225]
 ];
 for(const [map,total,kills,report] of expected){
  const i=quests.findIndex(q=>q.objectives[0].kind==='kill'&&q.objectives[0].mapId===map);
  const q=quests[i];assert.equal(q.objectives[0].total,total);
  assert.match(s.brief(q),/45%.*30%/);
  for(const level of [5,9,11]){
   c.p.level=level;
   for(let n=0;n<7;n++)L.huntXP(map);
   let earned=0;
   for(let n=0;n<total;n++){
    if(n===12)c.p.story=JSON.parse(JSON.stringify(c.p.story));
    earned+=L.huntXP(map);
   }
   assert.equal(earned,kills);assert.equal(L.reward(i).xp,report);
   assert.equal(earned+report,c.xpToNextLevel(q.level)*75/100);
  }
 }
 c.p.level=10;assert.equal(L.reward(quests.findIndex(q=>q.id===c.LeafWindhaven.bossId)).xp,225);
});
test('F8 resets XP but an actual fresh forest report still pays exactly once',()=>{
 for(const prior of [null,'patrol','windhaven:03']){
  const {s,c,L}=world(true),p=c.p;
  Object.assign(c,{initializeStats(){},restoreCharacterQuickbar(){},action:null});
  c.StoryEvents.play=()=>({then:finish=>finish('complete')});
  vm.runInContext(fs.readFileSync(__dirname+'/dist/events/actors.js','utf8'),c);
  if(prior)p.story.history[prior]={xp:62.5,coins:0};
  const receipts=[];
  c.StoryRewards.show=(q,r)=>receipts.push(r.xp);
  s.jump('patrol');p.x=L.marker();s.talk();
  assert.equal(L.current().status,'active');
  for(let i=0;i<30;i++){
   if(!c.mobs.length)L.respawn(14);
   const m=c.mobs[0];m.alive=false;s.killed(m,'basic');
  }
  assert.equal(p.xp,112.5);
  Object.assign(p,JSON.parse(JSON.stringify(p)));s.restore();c.loadMap(p.map);
  p.x=L.marker();s.talk();
  assert.equal(p.xp,187.5);assert.deepEqual(receipts,[75]);
  assert(!c.LeafWindhaven.report(0,'windhaven:03','leon'));
  s.restore();assert.equal(p.xp,187.5);
  if(prior)assert.equal(p.story.history[prior].xp,62.5);
 }
});
for(const job of ['warrior','mage','archer','fighter'])test('statue trial and single harbor ticket for '+job,()=>{
 const {s,c,L}=world(),p=c.p,api=c.LeafWindhaven;
 Object.assign(c,{initializeStats(){},restoreCharacterQuickbar(){}});
 vm.runInContext(fs.readFileSync(__dirname+'/dist/maps/harbor.js','utf8')+';LeafHarbor.install(MAPS,Story.ids)',c);
 let choose,lines;
 c.StoryTrial.choosePath=(paths,confirm)=>{choose=confirm};
 c.StoryDialogue.open=(q,mode,finish)=>{lines=q.fieldLines.map(said).join(' ');finish()};
 s.jump(api.trialId);p.x=3050;s.talk();assert.equal(L.current().status,'active');
 assert(!c.MAPS[p.map].portals.some(e=>e.to==='hall'));
 function enter(){p.x=4790;assert(L.portal());assert.equal(p.map,c.JOB_GATE)}
 function leave(){p.x=1360;assert(L.portal());assert.equal(p.map,s.ids.windhaven);assert.equal(p.x,4790)}
 enter();assert(L.record('trial','fighter'));assert(!L.record('trial','fighter'));leave();
 p.story=JSON.parse(JSON.stringify(p.story));s.restore();c.loadMap(s.ids.windhaven);
 p.x=3050;s.talk();assert(!choose);enter();
 for(const key of ['mage','warrior','archer'])assert(L.record('trial',key));
 assert.equal(L.current().status,'ready');leave();
 p.x=3050;s.talk();assert(choose);assert(!api.report(0,api.trialId,'leon','fake'));
 s.talk();choose(job);assert(lines.includes(({warrior:'수도 칼데온으로',mage:'마법도시 아르카나로',archer:'솔바람 초소로',fighter:'청운도로'})[job]+' 가거라'));assert.match(lines,/바람잎 항구에서 만나자/);
 choose('fighter');s.talk();assert(!p.job);assert(!L.on());
 p.story=JSON.parse(JSON.stringify(p.story));s.restore();c.loadMap(s.ids.windhaven);
 const state=p.story.journal.windhaven;assert.equal(state.destinationJob,job);
 assert.deepEqual(Object.entries(state.items).filter(([k,v])=>v&&k.startsWith('pass_')),[[api.paths[job].ticket,1]]);
 const passes=c.LeafQuestItems.snapshot().filter(r=>r.count>0&&r.id.startsWith('pass_'));assert.equal(passes.length,1);assert.equal(passes[0].name,api.paths[job].town+'행 승선권');
 assert.equal(L.route().to,'leafHarbor');p.x=4310;assert(L.portal());assert.equal(p.map,s.ids.leafHarbor);p.x=140;assert(L.portal());assert.equal(p.map,s.ids.windhaven);
});
test('Caldeon checks the traveler once, opens the city after dialogue and keeps both return paths',()=>{
 const {s,c,L}=world(),p=c.p;
 Object.assign(c,{initializeStats(){},restoreCharacterQuickbar(){}});
 vm.runInContext(fs.readFileSync(__dirname+'/dist/maps/harbor.js','utf8')+';LeafHarbor.install(MAPS,Story.ids)',c);
 s.jump(c.LeafWindhaven.trialId);
 const src=installTravel(c);
 Object.assign(c,{platforms:[],StoryActors:{minimapEntries:()=>[]},LeafMinimap:{render:d=>c.mini=d},$:()=>null,druidGardenRank:()=>0});
 vm.runInContext(src.match(/function drawLocalMap\(\)\{[^]*?\n\}/)[0],c);
 function pins(...xs){c.drawLocalMap();assert.deepEqual(Array.from(c.mini.portals,e=>e.x),xs)}
 const state=p.story.journal.windhaven;
 state.history.push(c.LeafWindhaven.trialId);state.index++;state.active=null;
 Object.assign(state,{destinationJob:'warrior',passageJob:'warrior',arrivedJob:'warrior'});
 const go=id=>c.loadMap(s.ids[id]),at=id=>assert.equal(p.map,s.ids[id]);
 function reload(){p.story=JSON.parse(JSON.stringify(p.story));s.restore();c.loadMap(p.map)}
 for(const job of ['fighter','mage','archer','warrior']){
  const id='landing_'+job;go(id);reload();at(id);
  pins(...(job==='warrior'?[126]:[]));
  p.x=540;assert(!c.travelPortal());assert.equal(s.exit(),undefined);
 }
 p.x=126;assert(c.travelPortal());at('caldeonGate');assert.equal(p.x,1510);
 pins(1670,212);assert.equal(c.mini.npcs[0].name,'수호병');assert(!s.talk());
 const gate=c.MAPS[p.map],edge=gate.fieldLinks.find(e=>e.to==='caldeonCity');
 let end,dialog,clock=0,active=false;
 c.performance={now:()=>clock};
 c.StoryDialogue.active=()=>active;
 c.StoryDialogue.open=(q,mode,next)=>{assert.equal(q.npc,'수호병');dialog=q;end=next;active=true};
 p.x=86;assert(s.talk());active=false;end();assert(!L.open(edge));
 p.x=275;assert(!c.travelPortal());assert(!L.cross('caldeonGate','caldeonCity'));
 p.x=212;assert(c.travelPortal());at('caldeonGate');assert(!L.open(edge));
 assert.equal(dialog.id,'caldeon-entry');assert.equal(dialog.caldeonFace,0);assert.match(dialog.fieldLines.map(said).join(' '),/햇살잎.*너도 그 사람들이구나.*얼마나 버틸지/);
 assert(!c.travelPortal());assert(p.x>edge.x+edge.rangeX);
 const field=gate.leafField;
 for(const img of field.images())img.naturalWidth=1;
 const ctx={save(){},scale(){},translate(){},drawImage(){},restore(){}};
 const draw=ms=>{clock+=ms;field.draw(ctx,0,1280,0);return gate.npcs[0].x};
 s.npcName=()=>{};
 assert.equal(draw(400),212);
 active=false;draw(1);assert.equal(draw(500),86);assert(!L.open(edge));
 p.x=212;assert(c.travelPortal());active=false;
 c.activeCharacterSlot=1;end();c.activeCharacterSlot=0;assert(!p.story.journal.windhaven.gatePermit);
 const ui=dialogue(c);
 p.x=212;assert(c.travelPortal());assert(ui.box.active());
 assert.equal(ui.node('.ld-portrait').dataset.face,'gate-guard');
 assert.match(ui.node('.ld-portrait').style.backgroundImage,/gate-guard[.]webp/);
 ui.key('Escape');assert(!L.open(edge));assert(!ui.box.active());
 p.x=212;assert(c.travelPortal());assert.equal(draw(400),212);
 for(let i=0;i<32&&ui.box.active();i++)ui.key();
 assert(!ui.box.active());assert(L.open(edge));draw(1);assert.equal(draw(500),86);
 reload();at('caldeonGate');assert(p.story.journal.windhaven.gatePermit);
 pins(1670,212);p.x=212;assert(c.travelPortal());at('caldeonCity');assert.equal(p.x,10520);reload();at('caldeonCity');
 pins(10610,5090,3640);p.x=5090;assert(c.travelPortal());at('caldeonPalace');assert.equal(p.x,1530);
 reload();at('caldeonPalace');pins(1670);assert.equal(c.mini.npcs.length,5);
 p.x=130;assert(!c.travelPortal());assert(!L.cross('caldeonPalace','caldeonAcademy'));
 p.x=1670;assert(c.travelPortal());at('caldeonCity');assert.equal(p.x,5210);assert(!c.travelPortal());
 p.x=3640;assert(c.travelPortal());at('caldeonAcademy');assert.equal(p.x,265);assert(!c.travelPortal());
 for(const [x,id,back] of [[509,'caldeonCommander',1798],[1494,'caldeonBarracks',119],[1897,'caldeonYard',90]]){
  pins(117,509,1494,1897);
  p.x=x;assert(c.travelPortal());at(id);assert(!c.travelPortal());
  reload();at(id);pins(back);
  p.x=back;assert(c.travelPortal());at('caldeonAcademy');assert(!c.travelPortal());
 }
 p.x=117;assert(c.travelPortal());at('caldeonCity');assert.equal(p.x,3520);assert(!c.travelPortal());
 p.x=10610;assert(c.travelPortal());at('caldeonGate');assert.equal(p.x,322);
 p.x=1670;assert(c.travelPortal());at('landing_warrior');assert.equal(p.x,278);
});

test('camp return credits either scroll on Windhaven arrival and preserves the remaining stack',()=>{
 for(const [id,stock] of [['return_nearest',2],['return_windhaven',2],['return_windhaven',0]]){
  const {s,c,L,finish}=trainingWorld(false),p=c.p,api=c.LeafConsumables;
  assert(L.debugStart(L.debugStages()[7].id));
  c.loadMap(s.ids.camp);
  p.story.consumables.counts[id]=stock;
  p.x=922;assert(L.talk('camp'));finish();
  assert(L.debugNear());assert(L.talk('leon'));finish();assert(L.awaitingScroll());
  const before=api.snapshot().counts;
  assert.equal(before.return_windhaven,id==='return_nearest'?1:stock+1);
  assert.equal(api.previewReturn(id,0).mapId,'windhaven');
  assert(api.use(id,0).ok);
  assert.equal(p.map,s.ids.windhaven);
  assert.equal(L.current().status,'ready');
  assert.equal(api.snapshot().counts[id],before[id]-1);
  if(id==='return_nearest')assert.equal(api.snapshot().counts.return_windhaven,1);
  Object.assign(p,JSON.parse(JSON.stringify(p)));s.restore();c.loadMap(p.map);
  assert.equal(L.current().status,'ready');
  p.x=s.marker();s.talk();finish();assert.equal(L.current().id,c.LeafWindhaven.smithId);
 }
});

test('Leon accepts both return scrolls from every hunting field along the camp route',()=>{
 const route=['wind','windhaven','mushroom','crystal','mistVale','camp','mapleDusk','whisperWood','darkSanctum'];
 for(const id of ['return_nearest','return_windhaven']){
  for(const field of route.filter(x=>!['windhaven','camp'].includes(x))){
   const {s,c,L,finish}=trainingWorld(false),p=c.p,api=c.LeafConsumables;
   assert(L.debugStart(L.debugStages()[7].id));
   c.loadMap(s.ids.camp);
   p.story.consumables.counts[id]=1;
   p.x=922;assert(L.talk('camp'));finish();
   assert(L.debugNear());assert(L.talk('leon'));finish();
   const end=route.indexOf(field),step=Math.sign(end-route.indexOf('camp'));
   for(let i=route.indexOf('camp');i!==end;i+=step)assert(L.cross(route[i],route[i+step]),field);
   assert(L.awaitingScroll());
   assert.equal(api.previewReturn(id,0).mapId,'windhaven',field);
   assert(api.use(id,0).ok,field);
   assert.equal(p.map,s.ids.windhaven);
   assert.equal(L.current().status,'ready',field);
   assert.equal(api.snapshot().counts[id],id==='return_nearest'?0:1);
   p.x=s.marker();s.talk();finish();assert.equal(L.current().id,c.LeafWindhaven.smithId);
  }
 }
});

test('the camp scroll objective also works during a hunting collection revisit',()=>{
 for(const id of ['return_nearest','return_windhaven']){
  const {s,c,L,finish}=trainingWorld(false),p=c.p,api=c.LeafConsumables;
  assert(L.debugStart(L.debugStages()[7].id));
  c.loadMap(s.ids.camp);
  p.story.consumables.counts[id]=1;
  p.x=922;assert(L.talk('camp'));finish();
  assert(L.debugNear());assert(L.talk('leon'));finish();
  const drop=c.LeafEquipment.huntDrops().find(r=>r.scene==='farm');
  p.story.history[drop.quest]={};c.closeMenu=()=>{};
  s.revisit(drop.itemId);
  assert.equal(p.map,s.ids.farm);
  assert.equal(api.previewReturn(id,0).mapId,'windhaven');
  const load=c.loadMap,before=api.snapshot().counts[id];
  c.loadMap=()=>{};
  assert.equal(api.use(id,0).code,'move');
  assert.equal(api.snapshot().counts[id],before);
  assert.equal(p.story.huntTrip,drop.itemId);assert(L.awaitingScroll());
  c.loadMap=load;
  assert(api.use(id,0).ok);
  assert.equal(p.story.huntTrip,undefined);
  assert.equal(p.map,s.ids.windhaven);
  assert.equal(L.current().status,'ready');
 }
});

test('Windhaven arrival while loading restores Leon after nearest scroll, including reload',()=>{
 for(const mode of ['loading','reload','legacy','portal']){
  const {s,c,L,finish}=trainingWorld(false),p=c.p,api=c.LeafConsumables;
  assert(L.debugStart(L.debugStages()[7].id));
  c.loadMap(s.ids.camp);
  const supplies=p.story.consumables;
  supplies.counts.return_nearest=2;
  supplies.until.scroll=1;
  p.x=922;assert(L.talk('camp'));finish();
  assert(L.debugNear());assert(L.talk('leon'));finish();assert(L.awaitingScroll());
  const load=c.loadMap;
  if(mode==='portal'){
   load(s.ids.windhaven);
  }else if(mode==='legacy'){
   delete p.story.journal.windhaven.active.scrollUsed;
   supplies.until.scroll=Date.now()-60000;
   supplies.counts.return_nearest--;
   load(s.ids.windhaven);
  }else{
   c.loadMap=i=>{c.leafLoading=true;load(i)};
   assert(api.use('return_nearest',0).ok);
   assert.equal(p.map,s.ids.windhaven);
  }
  if(mode!=='loading'){
   Object.assign(p,JSON.parse(JSON.stringify(p)));s.restore();load(p.map);
  }
  c.leafLoading=false;L.tick();L.tick();
  if(mode==='portal'){assert(L.awaitingScroll());assert.equal(s.marker(),null);continue}
  assert.equal(s.marker(),3050,mode);
  assert.equal(L.current().status,'ready');
  assert.equal(api.snapshot().counts.return_nearest,1);
  assert.equal(api.snapshot().counts.return_windhaven,1);
  p.x=s.marker();s.talk();finish();
  assert.equal(L.current().id,c.LeafWindhaven.smithId);
 }
});

test('Caldeon residents have separate dialogue faces, interaction spots and minimap pins',engine,()=>{
 const {s,c}=world(),p=c.p;
 vm.runInContext(fs.readFileSync(__dirname+'/dist/maps/harbor.js','utf8')+';LeafHarbor.install(MAPS,Story.ids)',c);
 const src=installTravel(c);
 Object.assign(c,{platforms:[],StoryActors:{minimapEntries:()=>[]},LeafMinimap:{render:d=>c.mini=d},$:()=>null,druidGardenRank:()=>0});
 vm.runInContext(src.match(/function drawLocalMap\(\)\{[^]*?\n\}/)[0],c);
 const {node,key,box}=dialogue(c),seen=new Set();
 s.restore();p.story.journal.windhaven.gatePermit=true;
 for(const [id,count] of [['landing_warrior',0],['caldeonGate',1],['caldeonCity',5],['caldeonPalace',5]]){
  c.loadMap(s.ids[id]);
  const map=c.MAPS[p.map];
  c.drawLocalMap();assert.equal(c.mini.npcs.length,count);
  assert.equal(map.npcs.length,count);
  if(id==='caldeonCity'){
   assert.deepEqual(Array.from(map.npcs,n=>n.npcId),['blacksmith','weaponMerchant','armorMerchant','nora','caldeonMilly']);
   const labels=['브루노 · 대장장이','셀린 · 무기 상점','루벤 · 방어구 상점','노라 · 잡화상점'];
   assert.deepEqual(Array.from(map.shops,d=>d.name),labels);
   assert.deepEqual(Array.from(c.mini.npcs,n=>n.name),[...labels,'밀리']);
   const child=map.npcs.find(n=>n.npcId==='caldeonMilly');
   assert.equal(s.shopAt(child.x,child.y),null);
   assert(!s.shopAt(5710,574));
   for(const desk of map.shops){
    p.x=desk.x;p.y=574;assert.equal(s.shopAt(),desk);assert.equal(s.shopAt(p.x+85),null);
    if(desk.target==='caldeon_potion'){
     const stock=c.LeafConsumables.snapshot().stock;
     assert.equal(stock.filter(id=>id.includes('potion')).length,5);
     assert.deepEqual(Array.from(stock).filter(id=>!id.includes('potion')).sort(),['return_caldeon','return_nearest']);
    }
   }
  }
  for(const x of ({landing_warrior:[342,575],caldeonGate:[716,1090,1350],caldeonCity:[5710,74,238,407,579,801,1060,1248,1420]}[id]||[])){
   p.x=x;p.y=574;assert(!s.talk());assert(!box.active());
  }
  for(const n of map.npcs){
   assert(c.mini.npcs.some(v=>v.x===n.x&&v.name.startsWith(n.npcName)));
   assert(!map.fieldLinks.some(e=>Math.abs(e.x-n.x)<100));
   assert(!map.npcs.some(b=>b!==n&&Math.abs(b.x-n.x)<160));
   if(map.harborFloor)assert.equal(map.harborFloor(n.x,1),n.y);
   p.x=n.x;p.y=n.y;assert(s.talk(),n.npcName);
   assert.equal(node('#ld-name').textContent,n.npcName);
   const face=node('.ld-portrait');
   if(n.npcId==='caldeonMilly'){
    assert.equal(face.dataset.face,'caldeon-milly');
    assert.match(face.style.backgroundImage,/milly-face[.]webp/);
   }else if(n.npcId==='caldeonGuard'){
    assert.equal(face.dataset.face,'gate-guard');
    assert.match(face.style.backgroundImage,/gate-guard[.]webp/);
    assert.equal(face.style.backgroundSize,'contain');
    assert.equal(face.style.backgroundPosition,'center bottom');
   }else if(n.npcId==='royalCommander'||n.npcId==='knightCommander'){
    assert.equal(face.dataset.face,'caldeon-'+n.frame);
    assert.equal(face.style.backgroundSize,'400% 300%');
    assert.match(face.style.backgroundImage,/expressions\/(royal|knight)-commander[.]webp/);
   }else{
    assert.equal(face.dataset.face,'caldeon-'+n.frame);
    assert.match(face.style.backgroundImage,/caldeon\/portraits/);
    assert.equal(face.style.backgroundSize,'400% 400%');
   }
   seen.add(face.style.backgroundImage+face.style.backgroundPosition);
   for(let i=0;i<(n.npcId==='caldeonMilly'?12:6)&&box.active();i++)key();
   assert(!box.active());
  }
 }
 assert.equal(seen.size,8);
 for(const job of ['mage','fighter','archer'])assert.equal(c.MAPS[s.ids['landing_'+job]].npcs.length,0);
});

test('academy interview switches portraits and grants the broom only on the final reply',()=>{
 for(const gender of ['male','female']){
  const {s,c,p,L}=harborLab(),{node,box,key}=dialogue(c);
  c.custom.gender=gender;c.custom.name='모험가1';
  const q=L.debugRoutes().find(row=>row.id==='caldeon:knightCommander');
  assert(L.debugRouteStart(q));c.loadMap(q.map);p.x=350;
  const face=()=>node('.ld-portrait').dataset.face,name=()=>node('#ld-name').textContent;
  assert(s.talk());assert(box.active());assert.equal(name(),'기사단장');assert.equal(face(),'caldeon-3');
  key();key();key();key();key();
  assert.equal(name(),'모험가1');assert.equal(face(),gender==='female'?'adventurers1':'adventurers0');
  assert.equal(node('.ld-portrait').dataset.expression,'determined');
  assert.match(node('#ld-line').textContent,/아까 말씀드린 대로/);
  key('Backspace');assert.equal(name(),'기사단장');assert.equal(face(),'caldeon-3');
  key('Escape');assert(!box.active());assert(!L.hasBroom());assert.equal(L.capitalTask().id,q.id);
  assert(s.talk());
  for(let i=0;i<60&&box.active();i++){assert(!L.hasBroom());key()}
  assert(!box.active());assert(L.hasBroom());assert.equal(L.capitalTask().id,'caldeon:cleaning');
 }
});
test('Caldeon spring through warrior promotion, including a fresh character with LEAF_TEST_DIST',async()=>{
 for(const skip of [false,true]){
  const {s,c,L}=world(),p=c.p,noop=()=>{};
  vm.runInContext(fs.readFileSync(__dirname+'/dist/maps/east-road.js','utf8'),c);
  Object.assign(c,{initializeStats:noop,restoreCharacterQuickbar:noop});
  vm.runInContext(fs.readFileSync(__dirname+'/dist/maps/harbor.js','utf8')+';LeafHarbor.install(MAPS,Story.ids)',c);
  if(process.env.LEAF_TEST_DIST){
   Object.assign(p,toSanctuary(true));c.Date=class extends Date{static now(){return Date.now()+600000}};s.restore();c.loadMap(s.ids.windhaven);
   let choose;
   c.StoryTrial.choosePath=(_,confirm)=>{choose=confirm};
   p.x=4790;assert(L.portal());assert.equal(p.map,c.JOB_GATE);
   for(const job of ['warrior','archer','mage','fighter'])assert(L.record('trial',job));
   p.x=1360;assert(L.portal());assert.equal(p.map,s.ids.windhaven);
   p.x=3050;s.talk();choose('warrior');assert(!p.job);
   p.x=4310;assert(L.portal());assert.equal(p.map,s.ids.leafHarbor);
   const harbor=vm.runInContext('LeafHarbor',c);
   p.x=harbor.focus()[0];assert(harbor.talk());
   let skipVoyage;
   const panel={getContext:noop,remove:noop,append:noop,showModal:noop,style:{},close:noop,setAttribute:noop};
   Object.assign(c,{AbortController,custom:{gender:skip?'female':'male'},document:{body:panel,createElement:()=>panel,getElementById:noop},
    LeafVoyage:{silenceField:noop,prepare:()=>new Promise(noop)},LeafStoryOutfit:{maskOf:()=>0},
    LeafFieldPreview:{sync:()=>({owner:p,sex:c.custom.gender,slot:0,mask:0,clips:{walk:[],idle:[]}})},
    addEventListener:(k,f)=>skipVoyage=f,removeEventListener:noop,clearHeldInputs:noop,
    clearTimeout:noop,setTimeout:noop,cancelAnimationFrame:noop});
   c.Image.prototype.decode=noop;
   p.x=harbor.focus()[0];assert(harbor.talk());skipVoyage({code:'Escape',stopImmediatePropagation:noop,preventDefault:noop});
   assert.equal(p.map,s.ids.landing_warrior);
   delete c.document;delete c.addEventListener;
   p.x=126;assert(L.portal());assert.equal(p.map,s.ids.caldeonGate);
   p.x=212;assert(L.portal());assert(p.story.journal.windhaven.gatePermit);
   p.x=212;assert(L.portal());assert.equal(p.map,s.ids.caldeonCity);
  }else{
   s.jump(c.LeafWindhaven.trialId);
   const j=p.story.journal.windhaven;
   j.history.push(c.LeafWindhaven.trialId);j.index++;j.active=null;
   Object.assign(j,{destinationJob:'warrior',arrivedJob:'warrior',gatePermit:true});
   s.restore();c.loadMap(s.ids.caldeonCity);
  }
  let time=0,frame,press;
  const nodes={},node=k=>nodes[k]??={style:{},dataset:{},querySelector:node,focus:noop,showModal:noop,
   close:noop,setAttribute:noop,append:noop,classList:{add:noop,remove:noop}};
  Object.assign(c,{action:null,playerWalkSpeed:220,custom:{name:'여행자'},clearHeldInputs:noop,
   document:{body:node('body'),addEventListener:noop,createElement:node,getElementById:node},
   requestAnimationFrame:f=>{frame=f;return 1},cancelAnimationFrame:noop,performance:{now:()=>time},
   addEventListener:(k,f)=>{if(k==='keydown')press=f},$:node});
  const events=vm.runInContext(fs.readFileSync(__dirname+'/dist/events/sequence.js','utf8')+';StoryEvents',c);
  delete c.addEventListener;
  const key=code=>press({code,stopImmediatePropagation:noop,preventDefault:noop});
  c.leafLoading=true;L.tick();assert(!events.active());c.leafLoading=false;
  L.tick();assert(events.active());assert.equal(p.x,10520);assert(!L.cityQuest());
  if(!skip){
   events.cancel();await new Promise(setImmediate);assert(!L.cityQuest());L.tick();
   const lines=[];
   for(let i=0;i<220&&events.active();i++){
    const x=p.x;frame(time+=60);assert(p.x<=x&&x-p.x<8);
    if(!node('.ls-caption').hidden&&events.active()){lines.push(node('span').textContent);key('Space')}
   }
   assert.match(lines.join(' '),/여기가 칼데온.*레온이라면.*등록/);
  }else key('Escape');
  await new Promise(setImmediate);
  assert(!events.active());assert.equal(p.x,10034);assert.equal(L.cityQuest().status,'active');
  const reload=()=>{p.story=JSON.parse(JSON.stringify(p.story));s.restore();c.loadMap(s.ids.caldeonCity);L.tick();assert(!events.active())};
  reload();s.board();assert.equal(node('questPanel').hidden,false);
  const id='caldeon:spring',log=()=>c.LeafQuestLog.snapshot();
  assert(log().tracked.includes(id));assert(!c.LeafSprings.interact());
  const city=c.MAPS[p.map];assert.equal(L.focus()[0],city.spring.x);
  p.x=city.spring.x;c.LeafSprings.tick();assert(!log().completedIds.includes(id));
  assert(s.talk());assert.equal(p.story.springs.last,'spring_caldeon');
  // Walking up to the spring never starts a conversation before registration.
  const playThrough=async(skipScene=false,onFrame=()=>{})=>{
   assert(events.active());const lines=[];
   if(skipScene)key('Escape');
   for(let i=0;i<1100&&events.active();i++){
    frame(time+=60);onFrame();
    if(!node('.ls-caption').hidden&&events.active()){
     lines.push([node('b').textContent,node('span').textContent]);key('Space');
    }
   }
   await new Promise(setImmediate);
   assert(!events.active());return lines;
  };
  L.tick();assert(!events.active());time+=1500;c.LeafSprings.tick();L.tick();
  const thoughts=await playThrough(skip);
  if(!skip)assert.match(thoughts.flat().join(' '),/이제 어쩐다.*방어구/);
  assert(log().tracked.includes('caldeon:armorMerchant'));
  if(skip)p.story.journal.pins=['caldeon:bran'];
  reload();assert(log().completedIds.includes(id));assert(!log().tracked.includes(id));
  if(skip)assert.deepEqual(Array.from(p.story.journal.pins),['caldeon:armorMerchant']);
  assert.equal(L.capitalTask().npc,'루벤');
  assert.match(L.capitalTask().objectives[0].label,/루벤과 대화/);
  assert(!log().quests.some(q=>q.id==='caldeon:bran'));
  assert.equal(log().quests.filter(q=>q.id===id).length,1);
  c.loadMap(s.ids.caldeonGate);assert(c.LeafSprings.revive());assert.equal(p.map,s.ids.caldeonCity);assert.equal(p.x,city.spring.x);
  const armorer=city.npcs.find(n=>n.npcId==='armorMerchant');
  assert.equal(L.focus()[0],armorer.x);p.x=armorer.x;
  let conversation,finish;
  c.StoryDialogue.open=(q,mode,cb)=>{conversation=q;finish=cb};
  assert(s.talk());assert.match(conversation.fieldLines.map(said).join(' '),/전사.*너도 그 아이들이구나.*왕궁.*마차/);
  assert.equal(conversation.npc,'루벤');
  c.activeCharacterSlot=1;finish();c.activeCharacterSlot=0;assert.equal(L.focus()[0],armorer.x);
  const live=fs.readFileSync(__dirname+'/dist/gear/live.js','utf8');
  c.ACTIONS={talk:()=>s.talk()};c.opened=0;
  vm.runInContext('(()=>{const available=()=>Story.shopAt(),openShop=()=>++opened;'+
   live.slice(live.indexOf(' const talk=ACTIONS.talk;'),live.indexOf(' let progress=null;'))+'})()',c);
  c.ACTIONS.talk();assert.equal(conversation.id,'caldeon-armor-road');finish();
  const route=await playThrough(skip);
  if(!skip)assert.match(route.flat().join(' '),/왕궁 입구로 가 봐야지/);
  reload();assert.equal(c.opened,0);
  assert.equal(L.focus()[0],city.fieldLinks.find(e=>e.to==='caldeonPalace').x);
  p.x=armorer.x;p.y=574;assert.equal(s.shopAt()?.npc,armorer);
  c.ACTIONS.talk();assert.equal(conversation.id,'caldeon-armorMerchant');finish();assert.equal(c.opened,1);
  assert(log().tracked.includes('caldeon:royalCommander'));
  p.x=L.focus()[0];assert(L.portal());assert.equal(p.map,s.ids.caldeonPalace);
  assert.equal(L.focus()[0],900);p.x=920;assert(s.talk());events.cancel();await new Promise(setImmediate);
  assert.equal(p.map,s.ids.caldeonPalace);assert.equal(p.story.journal.windhaven.palaceStep,2);
  const originalOpen=c.StoryDialogue.open,doc=c.document;
  const portraits=dialogue(c);
  c.StoryDialogue=portraits.box;
  c.document=doc;c.custom={name:'여행자',gender:skip?'female':'male'};
  const firstLine=()=>{
   assert(s.talk());
   for(let k=0;k<30&&!portraits.box.active();k++)frame(time+=60);
   assert(portraits.box.active());assert(s.paused);
   assert.equal(portraits.node('.ld-portrait').dataset.face,skip?'adventurers1':'adventurers0');
  };
  firstLine();events.cancel();await new Promise(setImmediate);
  assert(!portraits.box.active());assert(!s.paused);assert.equal(p.story.journal.windhaven.palaceStep,2);
  firstLine();
  const escort=[],audience=[];
  await playThrough(false,()=>{
   if(p.x<900)escort.push(p.x);
   assert(node('.ls-caption').hidden,'palace dialogue must not use captions');
   if(!portraits.box.active())return;
   if(skip)return portraits.key('Escape');
   assert(s.paused);portraits.key();
   const speaker=portraits.node('#ld-name').textContent;
   const face=portraits.node('.ld-portrait').dataset.face;
   assert.equal(face,({'여행자':'adventurers0','수호단장':'caldeon-14','기사단장':'caldeon-3'})[speaker]);
   const mood=portraits.node('.ld-portrait').dataset.expression;
   if(speaker==='수호단장')assert.notEqual(mood,'cold-smile');
   if(portraits.node('#ld-line').textContent.includes('이름을 물어봐야'))assert.equal(mood,'assessing');
   audience.push([speaker,portraits.node('#ld-line').textContent]);
   portraits.key();
  });
  assert(!portraits.box.active());assert(!s.paused);
  const fieldDialogue=portraits.box.open;portraits.box.open=originalOpen;
  if(!skip){
   assert.equal(audience.length,26);
   const memory=audience.flat().join(' ');
   assert.match(memory,/햇살잎 마을이 불탔습니다.*무참히 쓰러져.*옐레나 아주머니.*아무것도 할 수 없었습니다/);
   assert.doesNotMatch(memory,/도망치라고|그 말대로 뛰|제 앞을 막아섰/);
   assert.match(audience.flat().join(' '),/방어구 상점.*멈춰라.*전하.*제가 그 자리에.*기사단장 이게 무슨 일.*창을 거둬라.*내가 데려가겠네.*기사단 훈련소/);
   assert(escort.length>30&&escort.at(-1)===-112);
   assert(escort.every((x,i)=>!i||x<=escort[i-1]&&escort[i-1]-x<15));
   assert(audience.slice(-3).every(([speaker,line])=>speaker==='수호단장'&&/^\(.*\)$/.test(line)));
  }
  assert.equal(p.map,s.ids.caldeonAcademy);assert.equal(p.story.journal.windhaven.palaceStep,3);
  assert.equal(c.MAPS[p.map].npcs[0]?.npcId,'knightCommander');
  assert.equal(p.x,265);assert(p.x<c.MAPS[p.map].npcs[0].x);assert(!events.active());
  p.story=JSON.parse(JSON.stringify(p.story));s.restore();c.loadMap(p.map);
  assert.equal(p.map,s.ids.caldeonAcademy);assert.equal(c.MAPS[p.map].npcs.length,1);
  assert(log().completedIds.includes('caldeon:royalCommander'));
  assert.equal(L.capitalTask().id,'caldeon:knightCommander');
  p.x=L.focus()[0];assert.equal(p.x,388);assert(s.talk());
  assert(!events.active());assert.equal(conversation.npc,'기사단장');
  assert.equal(conversation.caldeonFace,c.MAPS[p.map].npcs[0].frame);
  assert.match(conversation.fieldLines.map(said).join(' '),/옐레나 아주머니.*두 손.*제 손을 떠났습니다/);
  assert.doesNotMatch(conversation.fieldLines.map(said).join(' '),/어서 뛰라고|달아나지 않아도/);
  assert.match(conversation.fieldLines.map(said).join(' '),/왜 전사.*복수.*아이가 죽으면.*자격이 없다.*훈련소 청소.*기사단 생활관/);
  c.activeCharacterSlot=1;finish();c.activeCharacterSlot=0;
  assert.equal(p.story.journal.windhaven.palaceStep,3);
  assert(s.talk());finish();
  assert.equal(p.map,s.ids.caldeonAcademy);assert.equal(p.story.journal.windhaven.palaceStep,4);
  assert(log().completedIds.includes('caldeon:knightCommander'));
  assert(log().tracked.includes('caldeon:cleaning'));
  assert(s.talk());assert(!events.active());assert.match(said(conversation.fieldLines[0]),/생활관/);
  p.story=JSON.parse(JSON.stringify(p.story));s.restore();c.loadMap(p.map);
  assert.equal(c.MAPS[p.map].npcs.length,1);
  assert.equal(L.capitalTask().map,s.ids.caldeonBarracks);assert.equal(L.focus()[0],1494);
  p.x=L.focus()[0];assert(L.portal());assert.equal(p.map,s.ids.caldeonBarracks);
  assert.equal(L.focus().length,0);assert(!events.active());assert.equal(L.capitalTask().id,'caldeon:cleaning');
  assert(L.hasBroom());assert(!L.broomWorn());
  assert.equal(c.mobs.length,10);assert(c.mobs.every(m=>m.dust&&m.xp===0&&m.hp===3));
  assert.match(L.capitalTask().objectives[0].label,/빗자루 장착/);
  if(process.env.LEAF_TEST_DIST){
   const src=installTravel(c),xp=p.xp,coins=p.coins;
   Object.assign(c,{isPaladin:()=>false,isBreaker:()=>false,floats:[],time:1,fieldArtScale:{monster:1},
    clearElementalStatuses:noop,offerSoul:noop,invalidateDruidLinkMonster:noop,offerDruidFertilizer:noop,
    monsterDeathDuration:()=>.38,gainXP:()=>assert.fail('dust gave XP')});
   const hit=vm.runInContext(src.slice(src.indexOf('function damageMob('),src.indexOf('function launchRock('))+';damageMob',c);
   const strike=c.strikeDust=(m,kind='basic')=>hit(m,kind,1,99999,0,false);
   const m=c.mobs[0];
   strike(m);assert.equal(m.hp,3);
   assert(L.toggleBroom(uid=>vm.runInContext('StoryLedger',c).session(p,0).model.unequip('blade')));strike(m,'rock');strike(m,'punch');assert.equal(m.hp,3);
   strike(m);assert.equal(m.hp,2);strike(m);assert.equal(m.hp,1);strike(m);assert(!m.alive);
   L.respawn(100);assert.equal(L.dustTotal(),1);assert.equal(c.mobs.filter(m=>m.alive).length,9);
   p.story=JSON.parse(JSON.stringify(p.story));s.restore();c.loadMap(p.map);
   assert.equal(c.mobs.length,9);assert(L.broomWorn());
   assert.equal(L.capitalTask().objectives[0].count,1);
   for(const other of c.mobs){
    strike(other);strike(other);strike(other);
    if(L.dustTotal()===5){
     L.tick();assert.equal(conversation.fieldLines.length,2);assert.match(said(conversation.fieldLines[0]),/청소 따위/);
     finish();L.tick();assert(!c.StoryDialogue.active());
    }
   }
   assert.equal(L.dustTotal(),10);assert.equal(p.xp,xp);assert.equal(p.coins,coins);
   assert(log().completedIds.includes('caldeon:cleaning'));c.loadMap(p.map);assert.equal(c.mobs.length,0);
   L.tick();assert.match(said(conversation.fieldLines[0]),/다 해치웠다.*보고/);finish();
   assert.equal(L.focus()[0],119);assert.equal(L.capitalTask().id,'caldeon:cleanReport');
  }
  p.x=119;assert(L.portal());assert.equal(p.map,s.ids.caldeonAcademy);
  if(process.env.LEAF_TEST_DIST){
   p.x=L.focus()[0];assert(s.talk());assert.match(conversation.fieldLines.map(said).join(' '),/수고했다.*늦었으니.*생활관/);finish();
   assert.equal(L.capitalTask().id,'caldeon:rest');
   p.x=L.focus()[0];assert(L.portal());assert.equal(p.map,s.ids.caldeonBarracks);
   const room=c.MAPS[p.map].leafField;
   assert(room.isNight());p.story=JSON.parse(JSON.stringify(p.story));s.restore();c.loadMap(p.map);
   assert(room.isNight());p.x=790;assert(!s.talk());
   p.x=L.focus()[0];assert.equal(p.x,440);assert(s.talk());
   const transcript=[];
   const read=(heroSheet='adventurers',kyleFace='kyle')=>{
    assert(node('.ls-caption').hidden);
    if(!portraits.box.active())return;
    portraits.key();
    const who=portraits.node('#ld-name').textContent;
    assert.equal(portraits.node('.ld-portrait').dataset.face,
     ({여행자:heroSheet+(skip?1:0),기사단장:'caldeon-3',카일:kyleFace,로웬:'rowen-angry'})[who]);
    if(who==='여행자'){
     const style=portraits.node('.ld-portrait').style;
     if(heroSheet==='adventurers'){
      assert.equal(style.backgroundImage,'url("dialogue/expressions/hero-'+(skip?'female':'male')+'.webp")');
      assert.equal(style.backgroundSize,'400% 300%');
     }else{
      assert.equal(style.backgroundImage,'url("dialogue/'+heroSheet+'.webp")');
      assert.equal(style.backgroundPosition,skip?'100% 0%':'0% 0%');
     }
     assert.equal(style.transform,'scaleX(-1)');
    }
    if(who==='카일'){
     const style=portraits.node('.ld-portrait').style;
     assert.equal(style.backgroundImage,kyleFace==='kyle'?'url("dialogue/expressions/kyle.webp")':'url("assets/story/caldeon/kyle-serious-face.webp")');
     assert.equal(style.backgroundSize,kyleFace==='kyle'?'400% 300%':'contain');
     assert.equal(style.transform,'none');
    }
    transcript.push(portraits.node('#ld-line').textContent);portraits.key();
   };
   if(!skip){
    for(let i=0;i<100&&room.isNight();i++){frame(time+=60);read()}
    assert(!room.isNight());assert.equal(Number(node('.ls-black').style.opacity),1);
    events.cancel();await new Promise(setImmediate);
    assert(room.isNight());assert.equal(L.capitalTask().id,'caldeon:rest');assert(s.talk());
   }
   const shades=[];
   await playThrough(skip,()=>{read();shades.push(Number(node('.ls-black').style.opacity))});
   if(!skip){
    const black=shades.indexOf(1),partial=v=>v>0&&v<1;
    assert(black>0&&shades.slice(0,black).some(partial)&&shades.slice(black).some(partial));
   }
   assert(!room.isNight());assert(log().completedIds.includes('caldeon:rest'));
   c.loadMap(p.map);assert(!room.isNight());assert(!s.talk());assert.equal(c.mobs.length,0);
   p.x=119;assert(L.portal());assert.equal(L.capitalTask().id,'caldeon:morning');
   const talkChief=async()=>{p.x=L.focus()[0];assert(s.talk());await playThrough(skip,read)};
   await talkChief();assert.equal(L.capitalTask().id,'caldeon:roomAgain');
   p.x=L.focus()[0];assert(L.portal());assert.equal(c.mobs.length,10);
   const clear=m=>{for(let n=0;n<3;n++)c.strikeDust(m);assert(!m.alive)};
   for(const m of c.mobs)clear(m);
   assert.equal(L.capitalTask().id,'caldeon:morningReport');p.x=L.focus()[0];assert(L.portal());
   await talkChief();assert.equal(L.capitalTask().id,'caldeon:drill');assert.equal(c.mobs.length,5);
   for(const m of c.mobs.slice(0,4))clear(m);
   L.tick();assert(!events.active());
   p.story=JSON.parse(JSON.stringify(p.story));s.restore();c.loadMap(p.map);
   assert.equal(c.mobs.length,1);
   c.floats=[];
   const lastDust=c.mobs[0];clear(lastDust);
   assert.equal(lastDust.death,32/24);assert.equal(c.floats.length,3);
   L.tick();assert(!events.active());assert(!s.paused);
   const hits=c.floats;c.floats=[];lastDust.death=1/24;
   L.tick();assert(!events.active()); // Last visible frame still belongs to the field.
   lastDust.death=0;c.floats=hits;
   L.tick();assert(!events.active()); // Even if a damage number outlasts the sprite.
   c.floats=[];L.tick();assert(events.active());
   events.cancel();await new Promise(setImmediate);L.tick();
   const field=c.MAPS[p.map].leafField;
   const art=field.images();art.forEach((img,i)=>img.naturalWidth=[1980,672,1664,1104,1216,480][i]);
   const helpers=fs.readFileSync(__dirname+'/dist/maps/highland-routes.js','utf8');
   vm.runInContext(helpers.slice(0,helpers.indexOf('// Logical pixels')),c);
   let breaks=0,wood=0,chief=0;
   assert.match(art[4].src,/caldeon\/kyle.webp$/);
   const poses=new Set();
   const cues=[];
   c.leafSound.play=id=>{if(['adventurerSwordSwing','hit'].includes(id))cues.push(id)};
   const ctx=new Proxy({clip(){breaks++},drawImage(img,sx,...args){
    if(img===art[4]){
     const [sy,w,h]=args;
     assert.equal(w,304);assert.equal(h,304);
     assert(sx%304===0&&sy%304===0&&sx+w<=1216&&sy+h<=1216);
     poses.add((4*sy+sx)/304);
    }
    if(img===art[3])wood++;
    if(img===art[1]&&sx===288)chief++;
    assert(args.every(Number.isFinite));
   }},{get:(g,k)=>g[k]??noop});
   await playThrough(skip,()=>{field.draw(ctx,380,1280,time/1000);read()});
   assert.deepEqual(cues,skip?[]:['adventurerSwordSwing','hit']);
   if(!skip){
    assert(breaks>0&&wood>0&&chief>0);
    assert(poses.size>=14&&poses.has(10)&&poses.has(11));
    assert(!poses.has(16));
    assert.match(transcript.join(' '),/단 한 번에/);
    assert.doesNotMatch(transcript.join(' '),/두 번[.] 첫 번째|첫 번째 검/);
   }
   if(!skip)assert.match(transcript.join(' '),/내일은.*아침.*생활관 청소.*훈련소 바닥.*침대 밑 찌르기.*카일.*보리여울.*제가 가겠습니다.*안 된다.*허락하마/s);
   assert(log().completedIds.includes('caldeon:drill'));assert(log().completedIds.includes('caldeon:cleaning'));
   c.loadMap(p.map);L.tick();assert(!events.active());assert.equal(c.mobs.length,0);
   const rival=c.MAPS[p.map].npcs.find(n=>n.npcId==='kyle');
   assert.equal(rival.npcName,'카일');assert.equal(rival.frame,undefined);
   poses.clear();p.x=rival.x;assert(s.talk());assert.equal(conversation.npcId,'kyle');
   field.draw(ctx,380,1280,time/1000);assert.deepEqual([...poses],[0]);finish();
   for(const name of ['terrain-traversal','ascent-hunt'])vm.runInContext(fs.readFileSync(__dirname+'/dist/maps/'+name+'.js','utf8'),c);
   vm.runInContext('EastRoad.install(MAPS,Story.ids)',c);
   assert.equal(L.capitalTask().id,'caldeon:meetKyle');
   const crossTo=to=>{p.x=L.focus()[0];assert(L.portal());assert.equal(p.map,s.ids[to])};
   crossTo('caldeonCity');crossTo('caldeonEastGate');
   assert.equal(c.MAPS[p.map].npcs[0].npcId,'kyle');
   const eastField=c.MAPS[p.map].leafField,images=eastField.images();
   for(const img of images)img.naturalWidth=1800;
   const steps=new Set();
   const roadCtx=new Proxy({drawImage(img,x,y){if(img===images[2])steps.add(x+4*y)}},{get:(g,k)=>g[k]??noop});
   p.x=L.focus()[0]+40;assert(s.talk());events.cancel();await new Promise(setImmediate);
   assert.equal(L.capitalTask().id,'caldeon:meetKyle');assert(s.talk());
   let walked=0;
   await playThrough(skip,()=>{
    eastField.draw(roadCtx,0,1280,time/1000);
    if(portraits.box.active()&&p.vx<0&&++walked<50)return;
    read();
   });
   if(!skip){
    assert.equal(steps.size,8);assert(walked>=50);assert.match(transcript.join(' '),/토끼 몬스터.*교역마차.*토벌/);
   }
   assert.equal(p.x,373);assert.equal(L.capitalTask().id,'caldeon:caravan');crossTo('eastCaravan');
   portraits.box.open=fieldDialogue;
   const offer=(x,accept)=>{
    p.x=x;assert(s.talk());
    const faces=new Set(),lines=[];
    for(let i=0;i<20&&portraits.box.active();i++){
     portraits.key();
     const portrait=portraits.node('.ld-portrait'),face=portrait.dataset.face;
     faces.add(face);
     if(face==='marien')assert.match(portrait.style.backgroundImage,/marien-warm-face\.webp/);
     if(face==='rowen')assert.match(portrait.style.backgroundImage,/rowen-face\.webp/);
     if(face==='kyle')assert.equal(portrait.style.backgroundSize,'400% 300%');
     if(['rowen','marien'].includes(face)){
      assert.equal(portrait.style.backgroundSize,'contain');
      assert.equal(portrait.style.backgroundPosition,'center bottom');
     }
     lines.push(portraits.node('#ld-line').textContent);
     if(!portraits.node('.ld-choices').hidden&&!accept)portraits.key('ArrowDown');
     portraits.key();
    }
    assert(!portraits.box.active());assert(faces.has('kyle')&&faces.has('marien')&&faces.has('rowen'));
    assert.match(lines.join(' '),/클로버 토끼 15마리.*솜털토끼 15마리/);
   };
   offer(806,false);assert.equal(L.capitalTask().id,'caldeon:caravan');
   offer(1030,true);portraits.box.open=originalOpen;
   p.story=JSON.parse(JSON.stringify(p.story));s.restore();c.loadMap(p.map);
   const hunt=L.capitalTask();assert.equal(hunt.id,'caldeon:rabbits');
   assert.deepEqual(Array.from(hunt.objectives,v=>v.total),[15,15]);
   assert(log().tracked.includes(hunt.id));crossTo('cloverMeadow');
   c.gainXP=n=>{p.xp+=n};
   const killRabbit=m=>{m.alive=false;s.killed(m,'basic');s.killed(m,'basic')};
   killRabbit(c.mobs[0]);
   assert.deepEqual(Array.from(L.capitalTask().objectives,v=>v.count),[1,0]);
   for(const m of c.mobs.slice(1,skip?12:17))killRabbit(m);
   p.x=150;assert(s.useLocalPortal());assert.equal(p.map,s.ids.dandelionWay);
   for(const m of c.mobs.slice(0,17))killRabbit(m);
   assert.deepEqual(Array.from(L.capitalTask().objectives,v=>v.count),skip?[12,13]:[15,10]);
   p.y=-526;p.x=1070;
   const first=transcript.length,cries=[];
   const clips=[];
   c.Audio=class{
    constructor(src){this.src=src;clips.push(this)}
    play(){cries.push(this.src);this.played=true;this.paused=false;return Promise.resolve()}
    pause(){this.paused=true}
   };
   const encounter=vm.runInContext('RabbitStory',c);
   let shook=false,held=0,departed=false;
   const walkTrace=[];
   const trace=new Proxy({translate(x,y){walkTrace.push([x,y])}},{get:(obj,k)=>obj[k]??noop});
   const hitDuringKill=()=>{
    const hp=p.hp;
    Object.assign(c,{playerHitFlashUntil:c.time+.48,adventurerHitTime:.3,adventurerLandingTime:.1,
     immune:.9,action:{kind:'basic'},projectiles:[{}],floats:[{damage:'player',t:1}]});
    L.tick();assert(events.active());assert.equal(p.hp,hp);
    assert.equal(c.playerHitFlashUntil,0);assert.equal(c.adventurerHitTime,0);
    assert.equal(c.adventurerLandingTime,0);assert.equal(c.action,null);
    assert.equal(c.mobs.length+c.floats.length+c.projectiles.length,0);
   };
   hitDuringKill();await playThrough(skip,()=>{
    const shake=node('world').style.transform?.includes('translate(');
    if(shake){assert.equal(cries.length,1);shook=true}
    encounter.draw(trace,c.MAPS[p.map],c.cam);
    if(portraits.box.active())assert.deepEqual(walkTrace.at(-1),[p.x+132,574]);
    if(portraits.box.active()){
     assert.equal(p.y,574);assert.equal(p.dir,1);assert(!shake);
     if(shook&&held++<25)return;
     read();
    }else if(shook&&transcript.length===first+4)departed=true;
   });
   assert.equal(c.mobs.length,5);assert.equal(p.y,574);
   if(!skip){
    assert.deepEqual(cries,['assets/story/remorse/cry.ogg']);
    assert(held>=25&&departed);
    assert(walkTrace.at(-1)[0]>p.x+c.W/2+120);
    assert(walkTrace.every(([,y])=>y===574));
    assert.equal(clips.find(a=>a.src.endsWith('cry.ogg')).playbackRate,.6);
    assert.match(transcript.slice(first).join(' '),/대단한데.*거봐.*무슨 일이지[?].*야영지/);
   }
   assert(!portraits.box.active());assert(!s.paused);
   assert(!node('world').style.transform?.includes('translate('));
   assert.equal(node('div').textContent,'카일을 쫓아가야 할까?');
   assert.equal(c.mobs.filter(m=>m.monsterId==='cloverRabbit').length,skip?3:0);
   for(const id of ['return_windhaven','return_sunleaf','return_nearest','return_caldeon']){
    p.story.consumables.counts[id]=2;
    assert.equal(c.LeafConsumables.use(id,0).code,'blocked');
    assert.equal(p.story.consumables.counts[id],2);
   }
   p.x=4350;assert(s.useLocalPortal());assert.equal(p.map,s.ids.dandelionWay);
   killRabbit(c.mobs[0]);
   p.story=JSON.parse(JSON.stringify(p.story));s.restore();c.loadMap(p.map);L.tick();
   assert.equal(c.mobs.length,4);
   for(const m of c.mobs)killRabbit(m);
   p.story=JSON.parse(JSON.stringify(p.story));s.restore();
   assert.deepEqual(Array.from(L.capitalTask().objectives,v=>v.count),[15,15]);
   hitDuringKill();await playThrough(skip);assert.equal(p.map,s.ids.eastCaravan);
   const video=node('.ls-leaf'),played=[];
   Object.assign(video,{currentTime:0,hidden:true,play(){played.push(this.src);return Promise.resolve()},
    pause:noop,removeAttribute(k){delete this[k]},load:noop});
   const gain=value=>({value,cancelScheduledValues:noop,setValueAtTime:noop,linearRampToValueAtTime(n){this.value=n}});
   const mix={music:{gain:gain(1)},fx:{gain:gain(.8)},ac:{currentTime:0}};
   c.leafSound.storyBus=()=>mix;c.leafSound.sceneVolume=()=>.27;
   const expected='assets/story/remorse/LittleLeaf-Tears-'+(skip?'Female':'Male')+'.mp4';
   const campStart=transcript.length,speakers=[];
   let heldFrames=0;
   L.tick();assert.equal(video.src,expected);
   await playThrough(false,()=>{
    if(portraits.box.active()){
     assert(video.hidden);assert(s.paused);
     const speaker=portraits.node('#ld-name').textContent;
     if(!speakers.length){
      assert.equal(speaker,'로웬');
      const face=portraits.node('.ld-portrait');
      assert.match(face.style.backgroundImage,/rowen-angry-face[.]webp/);
      assert.equal(face.style.backgroundSize,'contain');
      if(++heldFrames<65)return;
     }
     speakers.push(speaker);read('adventurers-apologetic','kyle-serious');
    }
    if(video.hidden)return;
    const prelude=clips.find(a=>a.src.endsWith('regret.ogg'));
    assert(prelude.played&&prelude.paused&&prelude.volume===0);
    assert(!clips.some(a=>a.src.endsWith('drop.ogg')));
    assert.equal(mix.music.gain.value,0);
    assert.equal(node('.ls-black').style.opacity,0);assert.equal(video.volume,.27);assert(!video.muted);
    video.currentTime+=.06;
    if(skip&&video.currentTime>2)key('Escape');
    else if(video.currentTime>=9)video.ended=true;
   });
   assert.deepEqual(speakers,['로웬','여행자','카일','카일','여행자','카일','카일','카일','카일']);
   assert.match(transcript.slice(campStart).join(' '),/도대체 어디 있다 지금 오는 거요! 저, 저는…….*마리엔 씨 상처.*부축.*칼데온으로 돌아가시죠/);
   assert.equal(mix.music.gain.value,1);assert.equal(mix.fx.gain.value,.8);
   assert.deepEqual(played,[expected]);assert(video.hidden);assert(!video.src);
   assert(video.currentTime>=(skip?2:9));assert.equal(p.map,s.ids.caldeonCity);
   L.tick();await playThrough(skip,()=>read());assert.equal(L.capitalTask().id,"caldeon:returnAcademy");
   assert.equal(L.focus()[0],3640);crossTo('caldeonAcademy');
   assert.equal(L.capitalTask().id,'caldeon:reckoning');
   c.fetch=async()=>({arrayBuffer:async()=>new ArrayBuffer(0)});
   const ledger=vm.runInContext('StoryLedger',c);
   const knife=ledger.session(p,0).model.receive('steel_hunting_knife');
   assert(ledger.session(p,0).model.equip(knife.uid));
   assert(!L.broomWorn());
   const readReturn=()=>{
    if(portraits.box.active())assert(['neutral','serious','happy','angry'].includes(portraits.node('.ld-portrait').dataset.expression));
    read();
   };
   const before=transcript.length;
   p.x=L.focus()[0];assert(s.talk());await playThrough(false,readReturn);
   assert(L.broomWorn());assert(p.gear.inventory.includes(knife));assert.equal(L.capitalTask().id,'caldeon:atonement');
   crossTo('caldeonBarracks');assert.equal(c.mobs.length,5);
   for(const m of c.mobs.slice(0,3))clear(m);
   p.story=JSON.parse(JSON.stringify(p.story));s.restore();c.loadMap(p.map);
   assert.equal(c.mobs.length,2);assert.equal(L.dustTotal(),3);
   for(const m of c.mobs)clear(m);
   L.tick();assert(!events.active());
   c.floats=[];for(const m of c.mobs)m.death=0;
   L.tick();await playThrough(skip,readReturn);
   assert.equal(p.map,s.ids.caldeonAcademy);assert.equal(L.capitalTask().id,'caldeon:seasons');
   assert(!c.MAPS[p.map].npcs.some(n=>n.npcId==='knightCommander'));
   const year='assets/story/caldeon/LittleLeaf-Four-Seasons-'+(skip?'Female':'Male')+'.mp4';
   const posesYear=new Set();video.ended=false;video.currentTime=0;
   L.tick();assert.equal(video.src,year);
   await playThrough(false,()=>{
    const motion=events.heroMotion();
    if(motion?.state==='attack')posesYear.add(motion.index);
    readReturn();
    if(!video.hidden){
     assert.equal(node('.ls-black').style.opacity,0);
     video.currentTime+=.06;
     if(skip&&video.currentTime>1)key('Escape');
     else if(video.currentTime>=30)video.ended=true;
    }
   });
   assert.equal(posesYear.size,7);assert.equal(played.at(-1),year);
   if(!skip)assert.match(transcript.slice(before).join(' '),/다섯 마리.*빗자루.*팔은 좀 어때.*검을 들 자격.*다음에 내가 먼저.*생각해 봤느냐.*뛰어가겠습니다/s);
   assert.equal(p.story.journal.windhaven.palaceStep,16);assert.equal(L.capitalTask().id,'caldeon:firstSword');
   const jobs=fs.readFileSync(require('node:path').join(process.env.LEAF_TEST_DIST,'jobs.js'),'utf8');
   vm.runInContext(jobs.slice(jobs.indexOf('function setFirstJob('),jobs.indexOf('function advanceJob(')),c);
   const {JOBS}=vm.runInNewContext(fs.readFileSync(require('node:path').join(process.env.LEAF_TEST_DIST,'jobs-data.js'),'utf8')+';({JOBS})');
   Object.assign(c,{JOBS,jobCooldowns:{},jobEvents:[],jobFX:[],guardTime:0,
    selectedJob:null,skillTab:'',advancementStarted:0,prepareChangedPlayerArt:noop,refreshMenus:noop});
   L.tick();assert(events.active());events.cancel();await new Promise(setImmediate);
   assert(!p.job&&L.broomWorn());p.story=JSON.parse(JSON.stringify(p.story));s.restore();c.loadMap(p.map);
   const beforeJob=JSON.stringify(p.gear.inventory);
   assert(p.gear.inventory.length>0);
   const stages=new Set(),faces=new Set();
   L.tick();await playThrough(skip,()=>{
    const hand=events.heroMotion()?.hand;if(hand)stages.add(hand);
    if(!portraits.box.active())return;
    portraits.key();faces.add(portraits.node('.ld-portrait').dataset.expression);portraits.key();
   });
   if(!skip){
    assert.deepEqual([...stages],['broom','lower','empty','raise','sword']);
    assert.deepEqual([...faces].sort(),['happy','neutral','serious']);
   }
   assert.equal(p.job,'warrior');assert.equal(p.equipment.weapon,'greatsword');
   assert.equal(c.LeafMilly.badge(),'offer');
   assert.equal(c.LeafMilly.quest()?.status,'available');
   assert.equal(JSON.stringify(p.gear.inventory),beforeJob);
   assert.equal(p.jobSkills[JOBS.warrior.skills[0]],0);assert(!L.hasBroom());assert.equal(L.capitalTask().id,'caldeon:patrolOrders');
   assert.equal(p.story.journal.windhaven.palaceStep,17);
   p.jobSkills[JOBS.warrior.skills[0]]=1;s.restore();c.loadMap(p.map);L.tick();assert.equal(p.jobSkills[JOBS.warrior.skills[0]],1);
   const academy=p.map,deathSource=installTravel(c);
   for(const town of [s.ids.caldeonCity,s.ids.windhaven,s.ids.caldeonCity]){
    const spring=c.MAPS[town].spring;
    if(p.story.springs.last!==spring.id){
     c.loadMap(town);p.x=spring.x;p.y=spring.y;
     assert(s.here());s.talk();assert.equal(p.story.springs.last,spring.id);
    }
    c.loadMap(s.ids.cloverMeadow);
    Object.assign(p,JSON.parse(JSON.stringify(p)));s.restore();c.loadMap(p.map);
    assert.equal(p.map,s.ids.cloverMeadow);
    p.mp=0;simulateDeath(c,deathSource);
    assert.equal(p.hp,c.maxHP());assert.equal(p.mp,c.maxMP());
    assert.deepEqual([p.map,p.x,p.y,p.job],[town,spring.x,spring.y,'warrior']);
    assert.equal(p.story.journal.windhaven.palaceStep,17);
   }
   c.loadMap(academy);
   L.tick();assert(!events.active());assert.equal(c.MAPS[p.map].npcs.filter(n=>n.npcId==='knightCommander').length,1);
   const oldHunt=JSON.stringify(p.story.journal.windhaven.rabbitKills);
   const visit=()=>{
    c.loadMap(academy);p.x=788;p.y=574;
    assert(s.talk());assert.match(conversation.id,/^academy-patrol/);
    const lines=conversation.fieldLines.map(said).join(' ');
    const done=finish;done();done();return lines;
   };
   const engineXP=deathSource.slice(deathSource.indexOf('const jobLevelXp ='),deathSource.indexOf('const advancementArt='));
   c.xpToNextLevel=vm.runInContext(engineXP+';xpToNextLevel',c);
   c.gainXP=worldGain;
   function worldGain(n){
    p.xp+=n;while(p.xp>=c.xpToNextLevel(p.level)){p.xp-=c.xpToNextLevel(p.level);p.level++}
   }
   p.level=10;p.xp=0;
   assert.match(visit(),/클로버 토끼 60마리/);
   assert(log().tracked.includes('caldeon:cloverPatrol'));
   const huntField=(field,n)=>{
    c.loadMap(s.ids[field]);
    for(let i=0;i<n;i++){
     if(!c.mobs.some(m=>m.alive)){c.mobs=[];c.loadMap(s.ids[field])}
     killRabbit(c.mobs.find(m=>m.alive));
     L.tick();assert(!events.active());assert.equal(p.map,s.ids[field]);
    }
   };
   huntField('dandelionWay',1);assert.equal(L.patrol().count,0);
   huntField('cloverMeadow',59);assert.equal(L.patrol().count,59);
   assert.match(visit(),/1마리 남/);assert.equal(L.patrol().stage,1);
   p.story=JSON.parse(JSON.stringify(p.story));s.restore();huntField('cloverMeadow',2);
   assert.equal(L.patrol().count,60);assert.equal(L.capitalTask().map,academy);
   assert.equal(p.xp,62*5);assert.match(visit(),/솜털토끼 60마리/);
   assert.equal(p.xp,62*5+Math.round(c.xpToNextLevel(11)*.2));assert.equal(L.patrol().stage,2);
   huntField('cloverMeadow',1);assert.equal(L.patrol().count,0);
   huntField('dandelionWay',60);assert.equal(L.patrol().count,60);
   assert.equal(JSON.stringify(p.story.journal.windhaven.rabbitKills),oldHunt);
   assert(!p.story.journal.windhaven.rabbitScene);
   if(skip){p.level=12;p.xp=c.xpToNextLevel(12)-Math.round(c.xpToNextLevel(12)*.2)}
   const report=visit();
   if(skip){
    assert.doesNotMatch(report,/다시 내게/);assert.equal(p.level,13);
   }else{
    assert.match(report,/13레벨이 되면/);assert.equal(L.capitalTask().id,'caldeon:patrolLevel');
    assert.match(visit(),/아직 수련/);
    while(p.level<13)huntField('dandelionWay',10);
    assert.equal(L.focus()[0],4350);assert.match(visit(),/13레벨이 됐/);
   }
   assert.match(conversation.fieldLines.map(said).join(' '),/보리여울.*이슬방울개구리 50마리.*돌아와 보고/);
   if(!skip){
    // A character who turned in the Lv.13 report before these orders were added.
    p.story.journal.windhaven.patrol.stage=4;
    s.restore();assert.equal(L.capitalTask().id,'caldeon:barleyOrders');
    assert.match(visit(),/보리여울/);
    huntField('barleyFields',1);assert.equal(L.patrol().count,0);
   }else assert.deepEqual([p.level,p.xp],[13,0]);
   for(const [id,n] of [['dewbrookMeadow',50],['poppyHill',55],['barleyFields',60]]){
    assert.equal(L.capitalTask().id,'caldeon:'+id);
    assert(log().tracked.includes('caldeon:'+id));
    huntField(id,n-1);assert.equal(L.patrol().count,n-1);
    p.story=JSON.parse(JSON.stringify(p.story));s.restore();
    assert.equal(p.map,s.ids[id]);assert.equal(L.patrol().count,n-1);
    if(skip&&id==='barleyFields')assert.equal(p.level,14);
    huntField(id,1);
    assert(!log().completedIds.includes('caldeon:'+id));assert.equal(L.focus()[0],4350);
    assert.equal(L.capitalTask().map,academy);assert.equal(L.patrol().count,n);
    const readyOrder=log().quests.find(q=>q.id==='caldeon:'+id);
    assert.equal(readyOrder.status,'ready');assert.equal(readyOrder.claimed,false);
    assert.equal(readyOrder.targetNpcId,'knightCommander');assert.equal(readyOrder.objectives[0].count,n);
    const reward=L.patrol().xp;
    assert.equal(reward,id==='dewbrookMeadow'?210:230);
    if(skip&&id==='barleyFields')assert.deepEqual([p.level,p.xp],[14,585]);
    if(!skip){
     huntField(id,1);assert.equal(L.patrol().count,n);
     huntField(id==='dewbrookMeadow'?'poppyHill':'barleyFields',1);
     assert.equal(L.capitalTask().id,'caldeon:'+id);
     if(id==='dewbrookMeadow'){p.level=14;p.xp=0}
     if(id==='barleyFields'){p.level=14;p.xp=920}
    }
    p.story=JSON.parse(JSON.stringify(p.story));s.restore();c.loadMap(academy);
    assert.equal(L.focus()[0],788);assert(L.patrol().ready);
    assert.equal(L.capitalTask().reward.xp,reward);
    if(skip&&id==='poppyHill')assert.equal(p.level,13);
    if(!skip&&id==='dewbrookMeadow')assert.equal(p.level,14);
    const prev=p.xp,lv=p.level;
    p.x=788;assert(s.talk());assert.equal(p.xp,prev);assert(L.patrol().ready);
    const lines=visit();
    assert.match(lines,({dewbrookMeadow:/꽃꼬리여우 55마리/,poppyHill:/보리깃꿩 60마리/,barleyFields:skip?/15레벨이 되면 내게 다시/:/보리여울 마을로 가거라/})[id]);
    assert.equal(p.xp+(p.level>lv?c.xpToNextLevel(lv):0),prev+reward);
    assert(log().completedIds.includes('caldeon:'+id));assert.equal(L.focus()[0],117);
    assert.equal(JSON.stringify(p.story.journal.windhaven.rabbitKills),oldHunt);
    assert(!p.story.journal.windhaven.rabbitScene);
   }
   if(skip){
    assert.deepEqual([p.level,p.xp],[14,815]);
    assert.equal(L.capitalTask().id,'caldeon:training15');
    assert.match(visit(),/아직 수련/);
    p.story=JSON.parse(JSON.stringify(p.story));s.restore();
    c.gainXP(335);c.loadMap(s.ids.boriyeoul);
    assert.equal(L.capitalTask().id,'caldeon:training15');assert.equal(L.capitalTask().map,academy);
    assert.match(visit(),/보리여울 마을로 가거라/);
   }
   assert.equal(p.level,15);assert.equal(p.xp,0);
   assert.equal(L.capitalTask().id,'caldeon:boriyeoul');
   c.loadMap(s.ids.barleyFields);assert.equal(L.focus()[0],150);
   p.x=150;assert(s.useLocalPortal());assert.equal(p.map,s.ids.boriyeoul);
   assert(!L.patrol());assert(!L.capitalTask());assert(log().completedIds.includes('caldeon:boriyeoul'));
   const town=c.MAPS[p.map];p.x=town.spring.x;assert(s.talk());assert.equal(p.story.springs.last,'spring_boriyeoul');
   p.x=2170;assert(s.useLocalPortal());assert.equal(p.map,s.ids.barleyFields);
   simulateDeath(c,deathSource);assert.equal(p.map,s.ids.boriyeoul);assert.equal(p.x,town.spring.x);
   assert(!L.capitalTask());
   c.loadMap(academy);
  }
  p.x=117;assert(L.portal());assert.equal(p.map,s.ids.caldeonCity);p.x=5090;assert(L.portal());p.x=900;assert(s.talk());assert(!events.active());
  assert.equal(conversation.npcId,'royalCommander');

 }
});

test('Caldeon and the four ship landings allow direct Windhaven returns without a reverse portal',()=>{
 const {s,c}=world(),p=c.p,api=c.LeafConsumables;
 Object.assign(c,{initializeStats(){},restoreCharacterQuickbar(){},closeMenu(){c.menuOpen=false}});
 vm.runInContext(fs.readFileSync(__dirname+'/dist/maps/harbor.js','utf8')+';LeafHarbor.install(MAPS,Story.ids)',c);
 s.jump(c.LeafWindhaven.trialId);
 const j=p.story.journal.windhaven;
 j.history.push(c.LeafWindhaven.trialId);j.index++;j.active=null;
 Object.assign(j,{destinationJob:'warrior',passageJob:'warrior',farewellJob:'warrior',arrivedJob:'warrior',gatePermit:true,cityIntro:true,palaceStep:2});
 s.restore();
 c.loadMap(s.ids.windhaven);
 const item='return_windhaven',d=p.story.consumables;
 const towns=['caldeonCity','caldeonGate','caldeonPalace','caldeonAcademy','caldeonCommander','caldeonBarracks','caldeonYard',
   'landing_warrior','landing_archer','landing_mage','landing_fighter'];
 for(const id of towns){
  c.loadMap(s.ids[id]);c.menuOpen='inventory';
  d.counts[item]=2;d.until.scroll=0;
  const before=JSON.stringify(p.story);
  assert.equal(api.previewReturn(item,0).mapId,'windhaven',id);
  assert.equal(JSON.stringify(p.story),before);
  assert(api.use(item,0).ok,id);assert.equal(p.map,s.ids.windhaven);
  assert.equal(p.x,c.MAPS[p.map].spring.x);assert.equal(c.menuOpen,false);
  assert.equal(d.counts[item],1);assert.equal(api.use(item,0).code,'cooldown');
  assert.equal(p.story.journal.windhaven.palaceStep,2);
 }
 c.loadMap(s.ids.caldeonAcademy);
 d.counts.return_nearest=1;d.until.scroll=0;
 assert.equal(api.previewReturn('return_nearest',0).mapId,'caldeonCity');
 assert(api.use('return_nearest',0).ok);assert.equal(p.map,s.ids.caldeonCity);
 assert.equal(p.x,c.MAPS[p.map].spring.x);
});
test('F8 east road previews and round trip through all five grasslands',()=>{
 const {s,c,p,get,f8}=harborLab(),ui=get('lab-map');
 const t=vm.runInContext(fs.readFileSync(__dirname+'/dist/maps/east-road.js','utf8')+
  ';EastRoad.install(MAPS,Story.ids);TerrainTraversal',c);
 const city=c.MAPS[s.ids.caldeonCity],milly=city.npcs.find(n=>n.npcId==='caldeonMilly');
 const gateX=id=>city.fieldLinks.find(e=>e.to===id).x;
 assert(gateX('caldeonEastGate')+145<milly.x&&milly.x+145<gateX('caldeonAcademy'));
 const history=JSON.stringify(p.story.history);
 for(const id of ['caldeonEastGate','eastCaravan','dandelionWay','dewbrookMeadow','poppyHill','barleyFields','cloverMeadow']){
  f8();const option=ui.options.find(o=>o.value===String(s.ids[id]));
  assert.match(option.text,/^\(전사\)/);
  ui.value=option.value;get('lab-go').onclick();assert.equal(p.map,s.ids[id]);
  const m=c.MAPS[p.map],art=m.leafField.enter();
  for(const img of art)[img.naturalWidth,img.naturalHeight]=require('./check-map.cjs').dimensions(__dirname+'/dist/'+img.src);
  for(const view of [0,(m.width-1280)/2,m.width-1280])for(const lift of [0,-m.cameraTop/2,-m.cameraTop]){
   const g={save(){},restore(){},translate(){},scale(){},beginPath(){},ellipse(){},fill(){},fillText(){},fillRect(){},drawImage(img,x,y,w,h,dx,dy,dw,dh){
    if(!w)return;
    assert(x>=0&&y>=0&&x+w<=img.naturalWidth&&y+h<=img.naturalHeight);
    assert(w>=dw&&h>=dh);
   }};
   assert(m.leafField.draw(g,view,1280,0,{},lift));
  }
  if(id==='caldeonEastGate'||id==='eastCaravan'){
   assert.equal(s.localPortals().length,0);assert.equal(m.fieldLinks.length,2);
   assert(!m.traversal);assert.equal(m.platforms.length,0);continue;
  }
  assert.equal(s.localPortals().length,2);
  assert.equal(m.platforms.length,({poppyHill:28,barleyFields:20})[id]??24);
  for(const edge of s.localPortals()){
   const dest=c.MAPS[s.ids[edge.to]];
   assert((dest.localLinks||dest.fieldLinks).some(back=>back.to===id&&Math.abs(back.x-edge.arrival)>140));
  }
  t.enter(m);
  if(m.prairie){
   // The bottom row clears both portals. Test every shelf in both directions at base speed.
   const land=(x,y,vx,vy,dt)=>{
    for(let frame=0;frame<3/dt;frame++){
     const last=y;
     x+=vx*dt;vy+=1550*dt;y+=vy*dt;
     const b=m.platforms.find(o=>t.landed(o,x,last,y,vy));
     if(b)return b.y;
     if(y>=574)return 574;
    }
    assert.fail('unreachable floor');
   };
   const cols=m.platforms.length/4;
   for(const [index,b] of m.platforms.entries()){
    const x=b.x+b.w/2;
    const lower=Math.min(574,...m.platforms.filter(q=>q.y>b.y&&q.x-12<x&&q.x+q.w+12>x).map(q=>q.y));
    for(const dt of [.033,1/60,1/120]){
     assert.equal(land(x,b.y+2,0,110,dt),lower);
     if(index%cols===0)continue;
     const left=m.platforms[index-1];
     assert.equal(land(left.x+left.w-14,left.y,260,-650,dt),b.y);
     assert.equal(land(b.x+14,b.y,-260,-650,dt),left.y);
    }
   }
  }
  for(const r of m.traversal.climbs){
   const on=y=>m.platforms.some(b=>b.y===y&&r.x>b.x+30&&r.x<b.x+b.w-30);
   assert(on(r.top)&&(r.bottom===574||on(r.bottom)));
   const a={x:r.x,y:r.bottom,vx:0,vy:0};
   for(let i=0;i<60&&a.y>r.top;i++)assert(t.stepClimb(m,a,.1,{up:true}));
   assert.equal(a.y,r.top);
   for(let i=0;i<60&&a.y<r.bottom;i++)assert(t.stepClimb(m,a,.1,{down:true}));
   assert.equal(a.y,r.bottom);
  }
 }
 const src=installTravel(c);
 Object.assign(c,{platforms:c.MAPS[p.map].platforms,StoryActors:{minimapEntries:()=>[]},LeafMinimap:{render:d=>c.mini=d},$:()=>null,druidGardenRank:()=>0});
 vm.runInContext(src.match(/function drawLocalMap\(\)\{[^]*?\n\}/)[0],c);
 for(const [x,to,arrival] of [
  [150,'dandelionWay',4180],[150,'dewbrookMeadow',4180],[150,'poppyHill',4180],[150,'barleyFields',4180],[150,'boriyeoul',2000],[2170,'barleyFields',320],
  [4350,'poppyHill',320],[4350,'dewbrookMeadow',320],[4350,'dandelionWay',320],[4350,'cloverMeadow',320]
 ]){
  c.platforms=c.MAPS[p.map].platforms;
  c.drawLocalMap();
  assert.deepEqual(Array.from(c.mini.portals,e=>e.x).sort((a,b)=>a-b),p.map===s.ids.boriyeoul?[2170]:[150,4350]);
  assert(c.mini.portals.some(e=>e.x===x&&e.name===c.MAPS[s.ids[to]].name));
  p.x=x;p.y=474;assert(!c.travelPortal());p.y=574;
  assert(c.travelPortal());assert.equal(p.map,s.ids[to]);assert.equal(p.x,arrival);assert(!c.travelPortal());
 }
 assert.equal(JSON.stringify(p.story.history),history);
});
test('F8 east road story starts each new quest with the right cast',()=>{
 const {s,c,p,L,get,f8}=harborLab();
 vm.runInContext(fs.readFileSync(__dirname+'/dist/maps/east-road.js','utf8')+';EastRoad.install(MAPS,Story.ids)',c);
 for(const id of ['meetKyle','caravan','rabbits','returnAcademy','reckoning','atonement','seasons','firstSword']){
  f8();const q=L.debugRoutes().find(r=>r.id==='caldeon:'+id);
  assert(q);pickStage(get,'warrior',q.id);get('lab-jump').onclick();
  assert.equal(p.map,q.map);assert.equal(L.debugRouteId(),q.id);
  if(q.npcId)assert(c.MAPS[p.map].npcs.some(n=>n.npcId===q.npcId));
 }
});
test('F8 east road rabbits patrol safe spans, strike, stagger, die and respawn',()=>{
 const {s,c,p,get,f8}=harborLab(),ui=get('lab-map'),sounds=[];
 c.immune=0;c.AscentSound={play:(m,i)=>sounds.push([m.monsterId,i])};
 const hunt=vm.runInContext(fs.readFileSync(__dirname+'/dist/maps/east-road.js','utf8')+
  ';EastRoad.install(MAPS,Story.ids);AscentHunt',c);
 for(const [id,species] of [['caldeonEastGate'],['eastCaravan'],['cloverMeadow','cloverRabbit'],['dandelionWay','puffRabbit']]){
  f8();ui.value=String(s.ids[id]);get('lab-go').onclick();
  const map=c.MAPS[p.map];
  if(!species){assert(!c.mobs.some(m=>m.site));continue}
  assert(c.mobs.length>=24);
  for(const m of c.mobs){
   assert.equal(m.monsterId,species);assert.equal(m.level,map.min);
   const {l,h,y}=m.site;
   assert(l<h&&l<=m.x&&m.x<=h);
   if(y===574)assert(l>430&&h<map.width-430);
   else assert(map.platforms.some(b=>b.y===y&&b.x<l&&b.x+b.w>h));
   for(const r of map.traversal.climbs)if(r.top===y||r.bottom===y)assert(l>r.x+90||h<r.x-90);
  }
  const m=c.mobs.find(m=>m.site.h-m.x>=150),idx=c.mobs.indexOf(m);
  m.cool=0;p.x=m.x+100;p.y=m.y;sounds.length=0;
  let hits=0,peak=0;
  for(let i=0;i<91&&(!i||m.swing);i++){
   if(hunt.strike(m,1/60))hits++;
   peak=Math.max(peak,m.base-m.y);
   assert(m.x>=m.site.l&&m.x<=m.site.h);
  }
  assert.equal(hits,map.min===11?1:2);
  assert.equal(sounds.length,hits);assert(sounds.every(([id,i])=>id===species&&i===0));
  assert.equal(m.y,m.base);assert.equal(peak>100,map.min===11);
  m.cool=0;hunt.strike(m,.4);m.hurt=.32;assert(!hunt.strike(m,.02));assert(!m.swing);
  const xp=p.xp;m.alive=false;s.killed(m,'basic');assert(m.paid&&m.death>0&&p.xp>xp);
  const paid=p.xp;s.killed(m,'basic');assert.equal(p.xp,paid);
  m.t=0;p.x=m.home;hunt.respawn();assert(!c.mobs[idx].alive);
  m.t=0;p.x=150;hunt.respawn();assert(c.mobs[idx].alive);assert.equal(c.mobs[idx].monsterId,species);
 }
});
test('Barley road has three independent attacks with dodge windows, stagger, materials and field respawns',()=>{
 const {s,c,p,get,f8}=harborLab();
 c.immune=0;
 const sounds=[];
 c.AscentSound={play:(m,i)=>sounds.push([m.monsterId,i])};
 for(const file of ['gear/materials','maps/barley-hunt','gear/world-data','maps/east-road'])
  vm.runInContext(fs.readFileSync(__dirname+'/dist/'+file+'.js','utf8'),c);
 const hunt=vm.runInContext('EastRoad.install(MAPS,Story.ids);AscentHunt',c);
 const route=vm.runInContext("LeafAtlasData.warriorView({warrior:true,nodes:[]},'barley')",c);
 assert.deepEqual(Array.from(route.nodes,n=>n.id),['caldeonEastGate','eastCaravan','cloverMeadow','dandelionWay','dewbrookMeadow','poppyHill','barleyFields','boriyeoul']);
 assert.equal(route.road.length,7);
 for(const [i,[key,species,material]] of [
  ['dewbrookMeadow','dewFrog','dew_cup'],['poppyHill','poppyFox','fox_poppy'],['barleyFields','barleyPheasant','barley_plume']
 ].entries()){
  const map=c.MAPS[s.ids[key]],lv=13+i;
  assert(!map.rabbit);assert.equal(map.min,lv);
  const marker=route.nodes.find(n=>n.id===key);
  assert.equal(marker.monster,map.mob);assert.equal(marker.level,lv);
  const def=c.LeafMaterials.forMonster(species);
  assert.equal(def.id,material);assert.equal(def.source,map.mob);
  const dim=name=>require('./check-map.cjs').dimensions(__dirname+'/dist/'+name);
  assert.deepEqual(dim(def.image.src),[96,96]);assert.deepEqual(dim('assets/story/'+marker.art+'.webp'),[480,270]);
  assert.deepEqual(dim(hunt.image(map.ascent).src),[448,416]);
  f8();get('lab-map').value=String(s.ids[key]);get('lab-go').onclick();
  assert.equal(p.map,s.ids[key]);assert(c.mobs.length>=20);
  for(const mob of c.mobs){
   assert.equal(mob.monsterId,species);assert.equal(mob.level,lv);
   const {l,h,y}=mob.site;
   assert(l<=mob.x&&mob.x<=h);
   if(y===574)assert(l>430&&h<map.width-430);
   else assert(map.platforms.some(b=>b.y===y&&b.x<l&&l<h&&h<b.x+b.w));
   for(const r of map.traversal.climbs)if(y===r.bottom||y===r.top)assert(l>=r.x+92||h<=r.x-92);
  }
  const index=c.mobs.findIndex(m=>m.base===574&&m.site.h-m.x>130);
  const m=c.mobs[index];assert(m);
  for(const dir of [-1,1])for(const dodge of [false,true]){
   p.x=m.x+(i===2?170:115)*dir;p.y=m.base;m.cool=0;
   let hit=0,peak=0;sounds.length=0;
   for(let j=0;j<100&&(!j||m.swing);j++){
    if(dodge&&j===10)p.x=m.x-dir*350;
    if(hunt.strike(m,1/60))hit++;
    peak=Math.max(peak,m.base-m.y);
    assert(m.x>=m.site.l&&m.x<=m.site.h);
   }
   assert.equal(hit,dodge?0:1,species);assert(!m.swing);assert.equal(m.y,m.base);
   assert.equal(peak>60,i===2);assert.deepEqual(sounds,[[species,0]]);
  }
  m.cool=0;p.x=m.x+115;hunt.strike(m,.25);assert(m.swing);
  m.hurt=.32;assert(!hunt.strike(m,.04));assert(!m.swing);m.hurt=0;
  for(let n=0;n<16;n++)hunt.strike(m,.02);
  const xp=p.xp,book=JSON.stringify(p.story.journal?.windhaven?.rabbitKills);
  vm.runInContext('Math.random=()=>.49',c);
  m.alive=false;s.killed(m,'basic');assert(m.paid&&m.death>0&&p.xp>xp);
  const paid=p.xp;s.killed(m,'basic');assert.equal(p.xp,paid);
  p.x=m.x;p.y=m.base;
  for(let n=0;n<50;n++){s.pickup();s.collectField(.02)}
  assert.equal(p.story.materials[material],1);
  assert(c.LeafMaterials.entries(JSON.parse(JSON.stringify(p))).some(([id,count])=>id===material&&count===1));
  assert.equal(JSON.stringify(p.story.journal?.windhaven?.rabbitKills),book);
  m.t=0;hunt.respawn();assert(!c.mobs[index].alive);
  m.t=0;p.x=150;hunt.respawn();assert.equal(c.mobs[index].monsterId,species);assert(c.mobs[index].alive);
 }
});
test('east road sound banks play separate attack, hurt and death slots without using the boss bank',async()=>{
 const events=[],sources=[],ac={state:'running',currentTime:1,decodeAudioData:async b=>b,
  createBufferSource:()=>({playbackRate:{},connect(){},disconnect(){},stop(){},start(...args){events.push(args)}}),
  createGain:()=>({gain:{},connect(){}})};
 const c={document:{hidden:false},performance,p:{x:500,y:574},
  leafSound:{storyBus:()=>({ac,out:{gain:{value:1}}})},
  fetch:async src=>{sources.push(src);return {ok:true,arrayBuffer:async()=>fs.readFileSync(__dirname+'/dist/'+src)}}};
 c.window=c;vm.runInNewContext(fs.readFileSync(__dirname+'/dist/maps/ascent-sound.js','utf8'),c);
 for(const [ascent,rabbit] of [[4,'cloverRabbit'],[5,'puffRabbit'],[6,'dewFrog'],[7,'poppyFox'],[8,'barleyPheasant']]){
  c.AscentSound.enter(ascent<6?{ascent,rabbit}:{ascent,prairie:rabbit});
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(sources.at(-1),'assets/story/ascent/'+rabbit+'.ogg');
  for(let i=0;i<3;i++){
   c.AscentSound.play({...c.p,monsterId:rabbit},i);
   assert.deepEqual(events.at(-1),[0,1.5*i,1.48]);
  }
 }
 assert.equal(events.length,15);
});
test('Caldeon badges follow the current NPC and both cleaning reports across reloads',()=>{
 const {s,c,p,L}=harborLab();
 vm.runInContext(fs.readFileSync(__dirname+'/dist/maps/east-road.js','utf8')+';EastRoad.install(MAPS,Story.ids)',c);
 const marks=[],noop=()=>{};
 const ctx=new Proxy({},{get:()=>noop});
 s.npcName=(g,name,x,y,color,badge)=>{if(badge)marks.push([name.split(' · ')[0],badge])};
 function visit(id){
  const route=L.debugRoutes().find(q=>q.id==='caldeon:'+id);
  assert(route&&L.debugRouteStart(route),id);
  c.loadMap(route.map);
 }
 function draw(map){
  const field=c.MAPS[p.map=s.ids[map]].leafField;
  for(const img of field.enter())img.naturalWidth=2000;
  marks.length=0;
  assert(field.draw(ctx,0,c.MAPS[p.map].width,1));
  return marks.slice();
 }
 for(const [id,field] of [['cleanReport','dustCleared'],['morningReport','roomDust']]){
  visit(id);
  const report=()=>draw('caldeonAcademy');
  const book=p.story.journal.windhaven;
  assert.deepEqual(report(),[['기사단장','report']]);
  book[field]=1023^(1<<5);
  assert.equal(L.dustTotal(),9);
  assert.deepEqual(report(),[['기사단장','active']]);
  assert.deepEqual(draw('caldeonPalace'),[]);
  book[field]|=1<<5;
  assert.equal(L.capitalTask().id,'caldeon:'+id);
  assert.deepEqual(report(),[['기사단장','report']]);
  p.story=JSON.parse(JSON.stringify(p.story));s.restore();c.loadMap(s.ids.caldeonAcademy);
  assert.deepEqual(report(),[['기사단장','report']]);
  c.StoryDialogue.active=()=>true;
  assert.deepEqual(report(),[]);
  c.StoryDialogue.active=()=>false;c.StoryEvents.active=()=>true;
  assert.deepEqual(report(),[]);
  c.StoryEvents.active=()=>false;
  p.story.journal.windhaven.palaceStep++;
  assert.deepEqual(report(),[]);
 }
 visit('armorMerchant');
 assert.deepEqual(draw('caldeonCity'),[['루벤','offer']]);
 p.job='warrior';
 assert.deepEqual(draw('caldeonCity'),[['루벤','offer'],['밀리','sideOffer']]);
 p.job=null;
 visit('royalCommander');
 assert.deepEqual(draw('caldeonPalace'),[['수호단장','offer']]);
 for(const id of ['knightCommander','morning']){
  visit(id);
  assert.deepEqual(draw('caldeonAcademy'),[['기사단장','offer']]);
 }
 visit('meetKyle');
 assert.deepEqual(draw('caldeonAcademy'),[]);
 assert.deepEqual(draw('caldeonEastGate'),[['카일','offer']]);
 visit('caravan');
 assert.deepEqual(draw('caldeonEastGate'),[]);
 assert.deepEqual(draw('eastCaravan'),[['로웬','offer'],['마리엔','offer']]);
 visit('rabbits');
 assert.deepEqual(draw('eastCaravan'),[]);
});

test('rabbit scenes suppress frozen hit alpha and both drop layers only while playing', {skip:!process.env.LEAF_TEST_DIST},()=>{
 const {c}=world(),src=installTravel(c);
 const render=src.slice(src.indexOf('const flashRemaining='),src.indexOf(" if(action?.kind==='bladeStep')drawBladeStepMarks",src.indexOf('const flashRemaining=')));
 const loot=src.slice(src.indexOf('drawLevelUp();if(!currentMap.rabbit'),src.indexOf('drawConstellation();drawDruidGarden();'));
 assert(render.includes('ctx.globalAlpha=p.secondJob')&&loot.includes('Story.drawField()'));
 const draw=vm.runInContext(`(paused=>{
  const p={},window={LeafFieldReaction:{active:()=>false}},Story={paused,drawField(){shown++}},StoryEvents={active:()=>paused};
  const ctx={globalAlpha:1,save(){}},currentMap={rabbit:true},action=null,adventurerLandingTime=0,adventurerHitTime=0,
   playerHitFlashUntil=.48,time=0,immune=.9,drawLevelUp=()=>{},drawDrops=()=>shown++;
  let shown=0,alpha=0;
  ${render}
   alpha=ctx.globalAlpha;
  }
  ${loot}
  return [alpha,shown];
 })`,c);
 assert.deepEqual([...draw(false)],[.48,2]);
 assert.deepEqual([...draw(true)],[1,0]);
 assert.deepEqual([...draw(false)],[.48,2]);
});
test('눈물 영상 직후부터 기본 표정과 명시한 기쁨·화남·진지만 사용한다',()=>{
 const {c}=world(),{box,node}=dialogue(c),face=node('.ld-portrait');
 const j={palaceStep:11,rabbitScene:'camp'};
 c.p.story.journal={windhaven:j};
 const show=(who,emotion,want)=>{
  assert(box.paintSpeaker(face,who,'착각하지 마.',emotion));
  assert.equal(face.dataset.expression,want);
 };
 show('카일','camp-serious','camp-serious');show('모험가','apologetic','apologetic');
 j.rabbitScene='city';
 show('모험가','apologetic','neutral');show('카일','camp-serious','neutral');
 delete j.rabbitScene;
 for(const step of [12,14,17]){
  j.palaceStep=step;
  show('카일','bashful','neutral');show('카일',undefined,'neutral');
  show('기사단장','proud','neutral');show('수호단장','cold-smile','neutral');
  for(const mood of ['neutral','happy','angry','serious'])show('모험가',mood,mood);
 }
});
test('대화창 표정 60칸을 각 인물의 시트에서 읽고 다른 인물의 고유 표정은 무시한다',()=>{
 const {c}=world(),{box,node}=dialogue(c),face=node('.ld-portrait');
 const common=['neutral','happy','angry','awkward','serious','sad','startled','worried','relieved','determined'];
 for(const [who,sheet,a,b] of [
  ['모험가','hero-male','guilty','holding-back-tears'],['모험가','hero-female','guilty','holding-back-tears'],
  ['카일','kyle','sarcastic','bashful'],['기사단장','knight-commander','disappointed','proud'],
  ['수호단장','royal-commander','assessing','cold-smile']
 ]){
  c.custom.gender=sheet==='hero-female'?'female':'male';
  [...common,a,b].forEach((mood,i)=>{
   assert(box.paintSpeaker(face,who,'멈춰라!',mood));
   assert.equal(face.dataset.expression,mood);
   assert.equal(face.style.backgroundImage,'url("dialogue/expressions/'+sheet+'.webp")');
   assert.equal(face.style.backgroundSize,'400% 300%');
   assert.equal(face.style.backgroundPosition,(i%4*100/3)+'% '+Math.floor(i/4)*50+'%');
   assert.equal(face.style.transform,who==='모험가'?'scaleX(-1)':'none');
  });
 }
 assert(box.paintSpeaker(face,'기사단장','잘했다.','sarcastic'));
 assert.equal(face.dataset.expression,'proud');
 assert(!box.paintSpeaker(face,'하겐','멈춰라!'));
 assert(!box.paintSpeaker(face,'수호병','멈춰라!'));
});
test('미지정 대사는 화자와 문맥으로 선택하고, 수호단장 고유 표정은 따로 지정해야 보인다',()=>{
 const {c}=world(),{box,node,key}=dialogue(c),face=node('.ld-portrait');
 const check=(who,text,expected)=>{
  assert(box.paintSpeaker(face,who,text));assert.equal(face.dataset.expression,expected);
 };
 check('모험가','정말 죄송합니다.','guilty');
 check('모험가','무사히 돌아왔구나.','relieved');
 check('모험가','제가 꼭 지키겠습니다.','determined');
 check('카일','다친 데는 없어? 괜찮아?','worried');
 check('카일','착각하지 마.','bashful');
 check('기사단장','네가 정말 자랑스럽다.','proud');
 check('수호단장','여기서 멈춰라!','angry');
 check('수호단장','(이름을 물어봐야겠군.)','neutral');
 check('수호단장','(이제 전부 계획대로야.)','neutral');
 let slides=0;face.animate=()=>slides++;
 box.open({id:'expression-mixed',npc:'기사단장',npcId:'knightCommander',fieldLines:[
  '실망스럽구나.',{line:'다행이다.',expression:'serious'},'@다행이다.',
  {speaker:'카일',line:'설마 빗자루로?'},{speaker:'수호단장',line:'지켜보겠다.'}
 ]},'field',()=>{});
 assert.equal(face.dataset.expression,'disappointed');
 key();key();assert.equal(face.dataset.expression,'serious');assert.equal(slides,1);
 key();key();assert.equal(face.dataset.expression,'relieved');assert.equal(slides,2);
 key();key();assert.equal(face.dataset.expression,'sarcastic');
 key();key();assert.equal(face.dataset.expression,'neutral');
 key('Backspace');assert.equal(face.dataset.expression,'sarcastic');key('Escape');
});
test('이별과 폐허에서 양쪽 주인공의 표정은 대사와 감정 순서를 따른다',()=>{
 for(const gender of ['male','female']){
  const {c}=world(),{box,node,key}=dialogue(c);
  c.custom.gender=gender;c.StoryRaid={line(){}};
  for(const [id,npc,mode,expected] of [
   ['farewell','엘리나','offer',['worried','awkward','sad','holding-back-tears','startled','holding-back-tears']],
   ['ash','모험가','offer',['startled','serious','worried','serious']],
   ['ash','모험가','report',['serious','serious','sad','determined']],
   ['rage','모험가','offer',['angry','sad','determined']]
  ]){
   const actual=[];box.open({id,npc},mode,()=>{});
   for(let k=0;k<20&&box.active();k++){
    const face=node('.ld-portrait');
    if(face.dataset.face==='adventurers'+Number(gender==='female'))actual.push(face.dataset.expression);
    key();if(box.active())key();
   }
   assert.deepEqual(actual,expected);assert(!box.active());
  }
 }
});

test('150, 230 and 310 equal-level kills fill the respective Lv.10–14, 15–19 and 20–24 bars even across reloads',engine,()=>{
 const {c,L}=world(),p=c.p;
 const src=installTravel(c);
 c.xpToNextLevel=vm.runInContext(src.slice(src.indexOf('const jobLevelXp ='),src.indexOf('const advancementArt='))+';xpToNextLevel',c);
 p.job='warrior';p.level=10;p.xp=0;
 for(let level=10;level<25;level++){
  const goal=level<15?150:level<20?230:310;
  for(let i=1;i<=goal;i++){
   if(i===73)p.story=JSON.parse(JSON.stringify(p.story));
   const preview=L.fieldXP(level,false);
   assert.equal(preview,L.fieldXP(level,false));
   const earned=L.fieldXP(level);assert.equal(earned,preview);
   c.gainXP(earned);
   assert.equal(p.level,i===goal?level+1:level);
  }
  assert.equal(p.xp,0);
 }
 assert.equal(L.fieldXP(25),undefined);
});

function loadFirstJobGear(c){
 c.Image=class{naturalWidth=96;async decode(){}};
 for(const file of ['weapon-catalog','first-job-data','first-job-drops','shared-armor','first-job','options','materials'])
  vm.runInContext(fs.readFileSync(__dirname+'/dist/gear/'+file+'.js','utf8'),c,{filename:file});
}
function eastGearLab(){
 const lab=harborLab(),{c}=lab;
 loadFirstJobGear(c);
 const ledger=vm.runInContext(fs.readFileSync(__dirname+'/dist/maps/east-road.js','utf8')+
  ';EastRoad.install(MAPS,Story.ids);StoryLedger',c);
 return {...lab,ledger};
}
test('codex lists only the actual east-road monsters and preserves the glove quest',()=>{
 const {c,p,ledger}=eastGearLab(),gear=c.LeafFirstJob;
 const rabbits='클로버 토끼, 솜털 토끼',all=rabbits+', 이슬방울개구리, 꽃꼬리여우, 보리깃꿩';
 const pieces=gear.stock.filter(it=>it.level===10);
 const hat=gear.get('shared_rabbit_hat'),boots=gear.get('shared_rabbit_boots');
 for(const item of [...pieces,hat,boots]){
  const expected=item.warriorBasic?all:rabbits;
  assert.equal(gear.source({job:null},item,true),'');
  assert.equal(gear.source({job:'warrior'},item,true),expected);
  assert.equal(ledger.eastRoadSource(item),expected);
  assert.equal(gear.source(p,item),item.warriorBasic?gear.plan(item).acquisition:'');
 }
 for(const it of gear.stock.filter(it=>it.level>10))assert.equal(ledger.eastRoadSource(it),'');
 const gloves=gear.get('shared_rabbit_gloves');
 assert.equal(ledger.eastRoadSource(gloves),'');
 assert.equal(gear.source({job:'warrior'},gloves,true),c.LeafMilly.title);
 assert.equal(gear.source({job:'mage'},hat,true),rabbits);
});
test('five east-road species roll one of nine Lv.10 militia pieces at 3/3/4/4.5/5% total',()=>{
 const {s,c,p,get,f8,ledger}=eastGearLab();
 const api=c.LeafFirstJob,ids=Array.from(api.stock.filter(it=>it.level===10),it=>it.id);
 assert.equal(ids.length,9);assert.equal(api.enabled,false);
 assert.equal(ledger.militiaGear(p,0,'blightGuard',0),null);
 assert.equal(ledger.fieldGear(p,0,'darkSanctum',0).itemId,'iron_dagger');
 for(const [map,species,pct] of [
  ['cloverMeadow','cloverRabbit',3],['dandelionWay','puffRabbit',3],
  ['dewbrookMeadow','dewFrog',4],['poppyHill','poppyFox',4.5],['barleyFields','barleyPheasant',5]
 ]){
  const counts=new Map();
  for(let n=0;n<90000;n++){
   const id=ledger.militiaGear(p,0,species,(n+.5)/90000)?.itemId;
   counts.set(id,(counts.get(id)||0)+1);
  }
  assert.deepEqual(ids.map(id=>counts.get(id)),Array(9).fill(pct*100));
  assert.equal(counts.get(undefined),90000-900*pct);
  assert.equal(ledger.militiaGear(p,0,species,pct/100),null);
  assert.equal(ledger.militiaGear(p,0,species,pct/100-1e-10).itemId,ids.at(-1));
  if(pct>3)assert.deepEqual(Array.from(ledger.eastRoadGear(p,0,species,()=>0),d=>d.itemId),[ids[0]]);
  f8();get('lab-map').value=String(s.ids[map]);get('lab-go').onclick();
  p.job=map==='cloverMeadow'?null:'warrior';p.level=11;
  const m=c.mobs[0];assert.equal(m.monsterId,species);
  p.x=m.x;p.y=m.base;m.alive=false;
  const old=vm.runInContext('Math.random',c);
  vm.runInContext('Math.random=()=>.021',c);
  const count=p.gear?.inventory?.length||0;
  try{s.killed(m,'basic');s.killed(m,'basic');s.pickup();s.collectField(.8)}
  finally{c.randomRestore=old;vm.runInContext('Math.random=randomRestore',c)}
  const expected=[ids[Math.floor(2.1*ids.length/pct)]];
  if(species==='barleyPheasant')expected.push('warrior_basic_15_hat');
  assert.deepEqual(Array.from(p.gear.inventory.slice(count),row=>row.itemId).sort(),expected.sort());
  for(const id of expected)assert(p.gear.collection.includes(id));
  const saved=JSON.stringify(p.gear.inventory.map(r=>r.uid));
  ledger.restore(p);assert.equal(JSON.stringify(p.gear.inventory.map(r=>r.uid)),saved);
 }
});

test('Lv.15 pheasant can drop both tiers and both vampire pieces once, never the quest cape',()=>{
 const {s,c,p,get,f8,ledger}=eastGearLab();
 f8();get('lab-map').value=String(s.ids.barleyFields);get('lab-go').onclick();
 p.job='warrior';p.level=15;
 const m=c.mobs[0],count=p.gear?.inventory?.length||0;
 assert.equal(m.level,15);p.x=m.x;p.y=m.base;m.alive=false;
 c.restoreRoll=vm.runInContext('Math.random',c);
 try{
  vm.runInContext('Math.random=()=>0',c);
  s.killed(m,'basic');s.killed(m,'basic');s.pickup();s.collectField(.8);
  // A fourth piece lands outside the central pickup radius when both coin and material drop.
  p.x=m.x-84;s.pickup();s.collectField(.4);
 }finally{vm.runInContext('Math.random=restoreRoll',c)}
 const ids=['warrior_basic_10_greatsword','warrior_basic_15_greatsword','shared_vampire_shirt','shared_vampire_pants'];
 ledger.restore(p);
 assert.deepEqual(Array.from(p.gear.inventory.slice(count),row=>row.itemId).sort(),ids.sort());
 assert(ids.every(id=>p.gear.collection.includes(id)));
});
test('each rabbit rolls two independent 0.5% bonuses, with no glove or militia requirement',()=>{
 const {p,ledger}=eastGearLab();
 const hat='shared_rabbit_hat',boots='shared_rabbit_boots';
 for(const species of ['cloverRabbit','puffRabbit']){
  const outcome=(...rolls)=>Array.from(ledger.eastRoadGear(p,0,species,()=>rolls.shift()),d=>d.itemId);
  assert.deepEqual(outcome(.03,.005,.005),[]);
  assert.deepEqual(outcome(.03,.004999,.005),[hat]);
  assert.deepEqual(outcome(.03,.005,.004999),[boots]);
  assert.deepEqual(outcome(.03,.004999,.004999),[hat,boots]);
  assert.deepEqual(outcome(0,0,0),['warrior_basic_10_greatsword',hat,boots]);
 }
});

test('rabbit loot lands separately, collects once and retains both wearable pieces on reload',()=>{
 for(const [map,material] of [['cloverMeadow','rabbit_clover'],['dandelionWay','dandelion_fluff']]){
  const {p,c,s,f8,get,ledger}=eastGearLab();
  f8();get('lab-map').value=String(s.ids[map]);get('lab-go').onclick();
  p.job=map==='cloverMeadow'?null:'warrior';p.level=12;
  const m=c.mobs[0],xs=[],initial=p.gear?.inventory?.length||0;
  Object.assign(c,{cam:m.x-300,drawDroppedCoin:x=>xs.push(x),
   ctx:{drawImage(_img,...args){const [x,,w]=args.slice(-4);xs.push(x+w/2)}}});
  p.x=m.x;p.y=m.base;m.alive=false;
  c.restoreRoll=vm.runInContext('Math.random',c);
  try{
   vm.runInContext('Math.random=()=>0',c);
   s.killed(m,'basic');s.killed(m,'basic');
   s.collectField(.5);s.drawField();
   assert.equal(xs.length,5);
   xs.sort((a,b)=>a-b);
   for(let i=1;i<xs.length;i++)assert(xs[i]-xs[i-1]>=39);
   s.pickup();s.collectField(.4);
  }finally{vm.runInContext('Math.random=restoreRoll',c)}
  assert.equal(p.story.materials[material],1);
  const ids=['warrior_basic_10_greatsword','shared_rabbit_hat','shared_rabbit_boots'];
  assert.deepEqual(Array.from(p.gear.inventory.slice(initial),r=>r.itemId),ids);
  p.gear=JSON.parse(JSON.stringify(p.gear));p.job='warrior';ledger.restore(p);
  p.equipment??={};c.menuOpen='inventory';c.refreshMenus=()=>{};
  const api=c.LeafFirstJob;
  for(const id of ids.slice(1)){
   const row=api.rows(p).find(r=>r.itemId===id);
   assert(row&&p.gear.collection.includes(id));
   assert(api.equip(p,0,api.get(id).slot,row.uid));
  }
  assert.equal(api.stat(p,'walkPct'),api.plan(api.get(ids[2])).stat.value+2);
  assert.equal(api.stat(p,'radius'),0);
 }
});

test('Milly accepts only her ribbon drops, saves counts, and trades exactly once for gloves',()=>{
 const {c,p,s,get,f8,ledger}=eastGearLab(),q=c.LeafMilly;
 const labDoc=c.document;
 const enter=id=>{const doc=c.document;c.document=labDoc;f8();get('lab-map').value=String(s.ids[id]);get('lab-go').onclick();c.document=doc};
 enter('caldeonCity');p.level=11;
 const child=c.MAPS[p.map].npcs.find(n=>n.npcId==='caldeonMilly');
 p.x=child.x;p.y=child.y;
 const {key,box}=dialogue(c);
 const finish=()=>{for(let i=0;i<20&&box.active();i++)key();assert(!box.active())};
 const view=()=>c.LeafQuestLog.snapshot().quests.find(r=>r.id===q.id);
 const gear=c.LeafFirstJob,gloves=gear.get('shared_rabbit_gloves');
 p.job=null;
 assert.equal(gear.source(p,gloves,true),'');
 assert.equal(view(),undefined);assert.equal(q.badge(),null);
 assert(s.talk());finish();assert.equal(view(),undefined);
 assert(!p.story.journal?.entries?.[q.id]);
 p.job='warrior';p.equipment={weapon:'greatsword',armor:false};
 assert.equal(view().status,'available');
 assert.equal(gear.source(p,gloves,true),view().title);
 assert.equal(gear.plan(gloves).acquisition,view().title);
 for(const part of ['hat','boots'])assert.notEqual(gear.source(p,gear.get('shared_rabbit_'+part),true),q.title);
 assert.equal(q.roll({monsterId:'cloverRabbit'},()=>0),undefined);
 assert(s.talk());key('Escape');assert.equal(q.badge(),'offer');
 assert(s.talk());finish();
 assert.equal(q.badge(),'active');assert(!JSON.stringify(view()).includes('장갑'));
 p.story.materials={rabbit_clover:7,dandelion_fluff:8};
 assert.deepEqual(Array.from(view().objectives,r=>r.count),[0,0]);
 const rolls=vm.runInContext('Math.random',c);
 for(const [map,item] of [['cloverMeadow','milly_clover'],['dandelionWay','milly_fluff']]){
  enter(map);
  const m=c.mobs[0];
  // Older saves could accept the quest before promotion. Preserve the counts, but hide and freeze it.
  p.job=null;
  assert.equal(view(),undefined);assert.equal(q.badge(),null);
  assert.equal(q.items().length,0);assert.equal(q.roll(m,()=>0),undefined);
  assert.equal(q.collect(item),false);
  p.job='warrior';
  assert.equal(q.roll(m,()=>.10),undefined);
  assert.equal(q.roll(m,()=>.099999),item);
  assert.equal(q.roll({monsterId:'dewFrog'},()=>0),undefined);
  vm.runInContext('Math.random=()=>.08',c);
  for(let i=0;i<5;i++){
   const mob=c.mobs[i];p.x=mob.x;p.y=mob.base;mob.alive=false;
   s.killed(mob,'basic');s.killed(mob,'basic');
   assert(s.questDrop(item));assert.equal(q.items().find(r=>r.id===item)?.count||0,i);
   s.pickup();s.collectField(.8);
   assert.equal(c.LeafQuestItems.snapshot().find(r=>r.id===item).count,i+1);
  }
  assert.equal(q.roll(m,()=>0),undefined);
  p.story=JSON.parse(JSON.stringify(p.story));
 }
 c.restoreRandom=rolls;vm.runInContext('Math.random=restoreRandom',c);
 assert.equal(view().status,'ready');
 enter('caldeonCity');p.x=child.x;p.y=child.y;
 const materials=JSON.stringify(p.story.materials);
 const bag=ledger.session(p,0).model;
 const filler=[];
 for(let i=0;i<51;i++){
  const row=bag.receive('shared_rabbit_boots');if(!row)break;filler.push(row.uid);
 }
 assert(filler.length>0);
 assert(s.talk());finish();
 assert.equal(q.badge(),'report');assert.equal(q.items().length,2);
 p.gear.inventory.splice(p.gear.inventory.findIndex(r=>r.uid===filler[0]),1);
 assert(s.talk());finish();
 assert.equal(view().status,'completed');assert.equal(q.items().length,0);
 assert.equal(JSON.stringify(p.story.materials),materials);
 ledger.restore(p);assert(s.talk());finish();
 assert.equal(p.gear.inventory.filter(i=>i.itemId==='shared_rabbit_gloves').length,1);
 assert(p.gear.collection.includes('shared_rabbit_gloves'));
 assert.equal(gear.detail(p,p.gear.inventory.find(i=>i.itemId===gloves.id)).source,view().title);
});
test('Caldeon errands unlock at 13, persist unique letters, roll 10% drops and require individual reports',()=>{
 const {c,p,s,get,f8}=eastGearLab(),q=c.LeafErrands;
 f8();get('lab-map').value=String(s.ids.caldeonCity);get('lab-go').onclick();
 p.job='warrior';p.level=12;
 Object.assign(p.story.journal.windhaven,{cityIntro:true,palaceStep:17,arrivedJob:'warrior'});
 const go=id=>{c.loadMap(s.ids[id]);c.MAPS[p.map].leafField.enter()};
 const npc=d=>c.MAPS[p.map].npcs.find(n=>n.npcId===d.npcId);
 const {key,box}=dialogue(c);
 const talk=(d,cancel=false)=>{
  const n=npc(d);assert(n,d.npc);p.x=n.x;p.y=n.y;
  assert(s.talk());assert(box.active());if(cancel)key('Escape');
  for(let i=0;i<20&&box.active();i++)key();assert(!box.active());
 };
 go('caldeonCity');assert(!npc(q.defs[1]));assert(!q.quests().length);
 p.level=13;assert.equal(q.quests().length,3);
 for(const d of q.defs){
  go(d.target);assert.equal(q.roll({monsterId:d.monsterId},()=>0),undefined);
  go(d.home);talk(d,true);assert.equal(q.badge(npc(d)),'sideOffer');
  talk(d);assert.equal(q.badge(npc(d)),'active');
 }
 const [,letter]=q.defs;
 go(letter.home);
 const spots=Array.from(q.letters(),r=>r[0]);assert.equal(spots.length,5);
 for(const x of spots){
  p.x=x;p.y=574;assert(s.talk());assert(!q.takeLetter());
  p.story=JSON.parse(JSON.stringify(p.story));go(letter.home);
  assert(!q.letters().some(r=>r[0]===x));
 }
 for(const d of q.defs.filter(d=>d.monsterId)){
  go(d.target);
  const m={monsterId:d.monsterId};
  assert.equal(q.roll(m,()=>.1),undefined);
  assert.equal(q.roll(m,()=>.099999),d.itemId);
  assert.equal(q.roll({monsterId:'puffRabbit'},()=>0),undefined);
  vm.runInContext('Math.random=()=>.08',c);
  for(let i=0;i<5;i++){
   const mob=c.mobs[i];p.x=mob.x;p.y=mob.base;mob.alive=false;
   s.killed(mob,'basic');s.killed(mob,'basic');assert(s.questDrop(d.itemId));
   assert.equal(q.items().find(r=>r.id===d.itemId)?.count||0,i);
   s.pickup();s.collectField(.8);
   assert.equal(c.LeafQuestItems.snapshot().find(r=>r.id===d.itemId).count,i+1);
  }
  assert.equal(q.roll(m,()=>0),undefined);
  p.story=JSON.parse(JSON.stringify(p.story));
 }
 assert(q.quests().every(r=>r.status==='ready'));
 for(const d of q.defs){
  go(d.home);talk(d,true);assert.equal(q.badge(npc(d)),'report');
  const coins=p.coins,xp=p.xp;
  talk(d);assert.equal(q.badge(npc(d)),null);assert(!q.talk(npc(d)));
  assert.equal(p.coins,coins+(d.reward.coins||0));assert.equal(p.xp,xp+d.reward.xp);
 }
 assert(!q.items().length);assert(q.quests().every(r=>r.claimed));
 assert(p.story.consumables.counts.hp_potion>=5);
});

function installMarketLab(c,s){
 const {box,key,node}=dialogue(c);
 c.StoryDialogue=box;
 const source=name=>fs.readFileSync(__dirname+'/dist/gear/'+name+'.js','utf8');
 vm.runInContext(source('host'),c);
 const live=source('live'),part=(a,b)=>live.slice(live.indexOf(a),live.indexOf(b,live.indexOf(a)));
 Object.assign(c,{buttons:{},ACTIONS:{talk:()=>s.talk()},addEventListener(){},LeafMarket:view=>c.market=view,
  LeafWindows:{show(node,close,valid){c.shopWindow={close,valid}},refresh(){}}});
 // Exercise the live action, window lifetime, ledger and transactions with a headless market renderer.
 vm.runInContext('(()=>{'+part(' const owner=',' function cancel()')+
  `const el=()=>({setAttribute(){},append(){},replaceChildren(){},querySelector:()=>null,close(){}}),
    btn=(title,fn)=>{buttons[title]=fn;return el()},ids=[],items=[],info={},glyph=el,read=el,tradeView=()=>({}),grades=[],organizer={},capacity=50,cancel=()=>{},pressed=()=>{},hideTip=()=>{};`+
  part(' const windShop=',' let progress=null;')+'})()',c);
 function load(...files){
  Object.assign(c,{$:()=>({addEventListener(){}}),DEFAULT_BINDINGS:{},ACTION_NAMES:{},setInterval(){},controlArt(){},validKey(){return true}});
  for(const file of files)vm.runInContext(source(file),c);
 }
 return {box,key,node,load};
}
test('잡화상점 keeps the existing merchants, counter IDs and local scroll stock',()=>{
 const {c,p,s}=warriorLabWorld();
 for(const [scene,target,shop,scroll] of [
  ['village','mia','sunleaf','return_sunleaf'],['camp','camp','camp','return_windhaven'],
  ['windhaven','windhaven_general','windhaven','return_windhaven'],['caldeonCity','caldeon_potion','caldeon','return_caldeon']
 ]){
  p.map=s.ids[scene];
  const map=c.MAPS[p.map],point=map.shops?.find(n=>n.target===target)??map.shop;
  p.x=scene==='village'?2573:point.x;p.y=574;
  const desk=s.shopAt(),view=c.LeafConsumables.snapshot();
  assert.equal(desk.target,target);assert.match(desk.name,/잡화상점/);
  const npc=desk.npc??map.campMerchant??map.npcs?.find(n=>n.npcId===target)??desk;
  assert.equal(npc.role,'잡화상점',target);
  assert.equal(view.shop,shop);assert(view.stock.includes(scroll)&&view.stock.includes('hp_potion'));
 }
});
test('Boriyeoul • Rosie opens the general store after greeting, by day and at the festival',async()=>{
 const {c,p,s,select}=warriorLabWorld();
 select('harvest:1');
 loadFirstJobGear(c);
 const {box,key,node,load}=installMarketLab(c,s);
 load('supplies','buyback');
 const map=c.MAPS[p.map],rosie=map.npcs.find(n=>n.npcId==='barley_rosie');
 assert.equal(map.storyId,'boriyeoul');assert.equal(rosie.role,'잡화상점');
 assert.equal(map.npcs.filter(n=>n.npcId===rosie.npcId).length,1);
 Object.assign(p,{coins:100,x:rosie.x,y:rosie.y});
 const desk=s.shopAt(),api=c.LeafConsumables,stock=['small_hp_potion','small_mp_potion','hp_potion','mp_potion','mixed_potion','return_windhaven','return_boriyeoul','return_nearest'];
 assert.equal(desk.name,'로지 · 잡화상점');assert.equal(desk.npc,rosie);
 assert.equal(s.shopAt(rosie.x,rosie.y-21),null);
 assert.equal(s.shopAt(map.npcs.find(n=>n.npcId==='barley_marta').x,rosie.y),null);
 for(const link of map.localLinks)assert.equal(s.shopAt(link.x,rosie.y),null);
 const greet=()=>{
  c.market=null;c.ACTIONS.talk();assert(box.active());assert(!c.market);
  assert.equal(node('.ld-portrait').dataset.face,'barley_rosie');
 };
 const finish=()=>{for(let i=0;i<10&&box.active();i++)key()};
 greet();p.x=rosie.x+101;finish();assert(!c.market);
 for(const night of [false,true]){
  await c.LeafHarvestMaps.setFestival(night);
  assert.equal(c.LeafHarvestMaps.evening(),night);
  p.x=night?rosie.x:map.labSpawn;assert.equal(s.shopAt(),desk);greet();finish();
  assert(c.shopWindow.valid());assert.equal(api.snapshot().shop,'boriyeoul');
  const {supply,host,shop,current}=c.market;
  assert.equal(shop,'boriyeoul_general');assert.deepEqual([...supply.stock],stock);
  const itemId='hp_potion',count=supply.count(itemId),coins=p.coins;
  assert(host.perform('buy',{shop,itemId,count,quantity:2,quoted:10}));
  assert.equal(supply.count(itemId),count+2);assert.equal(p.coins,coins-20);
  assert(host.checkout(shop,[{kind:'supply',itemId,count:count+2,quantity:1,quoted:3}]));
  assert.equal(supply.count(itemId),count+1);assert.equal(p.coins,coins-17);
  let receipt;
  c.LeafBuyback.draw({replaceChildren(){}},current,()=>{},'',undefined,(_,r)=>{receipt=r});
  assert.equal(receipt.id,itemId);assert.equal(receipt.cost,4);
  assert.match(c.LeafBuyback.redeem(p,c.activeCharacterSlot,receipt,current),/재구매 완료/);
  assert.equal(supply.count(itemId),count+2);assert.equal(p.coins,coins-21);
  p.x=rosie.x+81;assert(!current());assert(!c.shopWindow.valid());assert.equal(api.snapshot().shop,null);
  assert(!host.perform('buy',{shop,itemId,count:count+2,quantity:1,quoted:10}));
  c.shopWindow.close();p.x=rosie.x;assert(!current());
 }
});
test('promoted warrior uses all four Caldeon counters after dialogue and loses access on departure',()=>{
 const {c,p,s,get,f8}=eastGearLab();
 f8();get('lab-map').value=String(s.ids.caldeonCity);get('lab-go').onclick();
 p.job='warrior';p.level=13;p.coins=100000;
 Object.assign(p.story.journal.windhaven,{palaceStep:17,cityIntro:true,arrivedJob:'warrior'});
 const {box,key,load}=installMarketLab(c,s);
 for(const at of c.MAPS[p.map].shops.filter(a=>['windhaven_weapon','windhaven_armor'].includes(a.target))){
  p.x=at.x;p.y=574;c.market=null;
  c.ACTIONS.talk();assert(box.active());assert(!c.market);
  for(let i=0;i<10&&box.active();i++)key();
  assert(c.market,at.target);assert(c.shopWindow.valid());
  const {host,shop,current}=c.market;assert(current());assert.equal(shop,at.target);
  const stock=c.LeafFirstJob.stock.filter(it=>host.price('buy',shop,it.id));
  assert(stock.length&&stock.every(it=>c.LeafFirstJob.offer(it.id).shop===shop));
  const itemId=stock[0].id,quoted=host.price('buy',shop,itemId),coins=p.coins;
  assert(host.perform('buy',{shop,itemId,quoted}));
  assert.equal(p.coins,coins-quoted);
  const row=p.gear.inventory.at(-1);assert.equal(row.itemId,itemId);
  p.x=0;assert(!current());assert(!c.shopWindow.valid());
  assert(!host.perform('buy',{shop,itemId,quoted}));assert.equal(p.coins,coins-quoted);
  p.x=at.x;
  const sell=host.price('sell',shop,itemId);
  assert(host.perform('sell',{shop,uid:row.uid,quoted:sell}));assert.equal(p.coins,coins-quoted+sell);
  c.shopWindow.close();assert(!current());
 }
 load('supplies','forge');
 const visit=target=>{
  const at=c.MAPS[p.map].shops.find(r=>r.target===target);
  p.x=at.x;p.y=574;c.market=null;c.shopWindow=null;
  c.ACTIONS.talk();assert(box.active());
  for(let i=0;i<10&&box.active();i++)key();
  assert(c.shopWindow?.valid(),target);
 };
 visit('caldeon_potion');
 const {supply,host,shop}=c.market;
 assert(supply.stock.includes('return_windhaven'));
 assert.equal(host.price('buy',shop,'return_windhaven'),15);
 const id='hp_potion',quoted=host.price('buy',shop,id),count=supply.count(id),before=p.coins;
 assert(quoted>0&&host.perform('buy',{shop,itemId:id,quoted,count,quantity:1}));
 assert.equal(supply.count(id),count+1);assert.equal(p.coins,before-quoted);
 c.shopWindow.close();
 const model=vm.runInContext('StoryLedger.session(p,activeCharacterSlot).model',c);
 const sword=model.receive('warrior_basic_10_greatsword'),blade=model.receive('iron_dagger');
 const mount=(_,config)=>{
  const session=config.start();c.desk={...config,session};
  return {close:()=>session.close()};
 };
 c.LeafForgeScreen={mount};c.LeafOptionScreen={mount};
 visit('windhaven_smith');
 const forge=c.desk.session;
 assert(forge.list().some(r=>r.uid===blade.uid));
 const q=forge.quote(sword.uid),coins=p.coins;
 assert.equal(c.desk.jobItem(q).name,c.LeafFirstJob.get(sword.itemId).name);
 const result=forge.attempt(q);assert(result.success);c.desk.settled(result);
 assert.equal(sword.enhance,1);assert.equal(p.coins,coins-q.cost);
 c.buttons['옵션 재설정']();
 const options=c.desk.session,fee=options.quote(sword.uid),balance=p.coins;
 const draw=options.draw(fee);assert(draw);assert(options.resolve(draw,true));
 c.desk.settled(draw);assert.equal(p.coins,balance-fee.cost);assert(sword.options.length);
 const stale=options.quote(sword.uid);p.x=0;assert(!options.draw(stale));assert(!c.shopWindow.valid());
 c.shopWindow.close();
 assert.equal(c.MAPS[p.map].shops.filter(a=>a.target==='windhaven_weapon'||a.target==='windhaven_armor').length,2);
});

test('promoted HUD shows the clover count above both Milly objectives and only one selected side quest',()=>{
 const {c,p,s,get,f8}=eastGearLab();
 f8();get('lab-map').value=String(s.ids.caldeonCity);get('lab-go').onclick();
 p.job='warrior';p.level=13;
 const j=p.story.journal;
 p.story.springs={active:{spring_caldeon:true}};
 Object.assign(j.windhaven,{palaceStep:17,cityIntro:true,arrivedJob:'warrior',patrol:{stage:1,count:5,paid:{}}});
 const milly=c.LeafMilly.id,main='caldeon:cloverPatrol',other=c.LeafErrands.defs[0].id;
 j.entries[milly]={counts:[3,1]};j.pins=[milly];
 const log=c.LeafQuestLog;
 const js=fs.readFileSync(__dirname+'/dist/gear/journal.js','utf8');
 const render=vm.runInContext('(()=>{const hud={},summary={},ico=()=>"",symbol=()=>"",escape=String,number=String;'+
  js.slice(js.indexOf(' function splitHud('),js.indexOf(' function renderHud('))+
  'return v=>{splitHud(v.tracked.map(k=>v.quests.find(q=>q.id===k)));return hud.innerHTML}})()',c);
 const v=log.snapshot();assert.deepEqual(Array.from(v.tracked),[main,milly]);
 assert.match(render(v),/메인 퀘스트.*클로버 토끼 토벌.*5 \/ 60마리.*일반 퀘스트.*팔찌용 클로버.*3 \/ 5.*팔찌용 솜털.*1 \/ 5/);
 j.entries[other]={counts:[2]};assert(log.track(other,true,0));
 assert.deepEqual(Array.from(log.snapshot().tracked),[main,other]);
 j.entries[other].receipt={};j.entries[milly].counts=[5,5];
 assert.match(render(log.snapshot()),/밀리에게 보고하기/);
 j.windhaven.patrol.count=60;
 const report=log.snapshot(),card=render(report);
 assert.equal(report.quests.find(q=>q.id===main).status,'ready');
 assert.deepEqual(Array.from(report.tracked),[main,milly]);
 assert.match(card,/클로버 토끼 토벌.*60 \/ 60마리.*기사단장에게 보고하기.*일반 퀘스트.*밀리에게 보고하기/);
 assert.equal(card.split('기사단장에게 보고하기').length,2);
});

test('first job gear rolls once at drop, preserves unique lines on reload and reroll, and remembers the highest grade',()=>{
 const {c,p,ledger}=eastGearLab(),E=c.LeafEquipment,F=c.LeafFirstJob,O=c.LeafOptions;
 p.job='warrior';p.level=30;p.coins=1000;
 const low='warrior_basic_10_greatsword',high='warrior_basic_15_greatsword';
 for(const id of [low,'shared_rabbit_hat',high,'warrior_basic_30_cape']){
  const n=[0,0,0,0,0,0];
  for(let i=0;i<10000;i++)n[O.dropCount(i/10000,id)-1]++;
  assert.deepEqual(n,id===low||id==='shared_rabbit_hat'?[7000,2500,500,0,0,0]:[7000,2500,450,50,0,0]);
 }
 for(const [id,roll,rank] of [[low,.70,2],[low,.999,3],[high,.95,3],[high,.995,4],[high,.01,1]]){
  vm.runInContext('Math.random=()=>'+roll,c);
  const drop=ledger.groundGear(p,0,id);
  assert.equal(drop.lines,rank);
  vm.runInContext('Math.random=()=>.1',c);
  const row=ledger.collectGear(p,0,drop);
  assert.equal(row.options.length,rank);
  assert.equal(new Set(row.options.map(o=>Object.keys(o)[0])).size,rank);
  assert.equal(F.detail(p,row).rarity,E.gradeNames[rank-1]);
  assert.equal(E.gradeOf(row),rank);assert(O.describe(row.options).rank>0);
  assert(!ledger.collectGear(p,0,drop));
 }
 const before=JSON.stringify(p.gear.inventory.map(r=>r.options));
 ledger.restore(p);
 assert.equal(JSON.stringify(p.gear.inventory.map(r=>r.options)),before);
 assert.equal(E.bestGrade(p.gear,high),4);
 const row=p.gear.inventory.find(r=>r.options.length===4);
 const session=O.session({player:p,slot:0,current:()=>true,first:true,random:()=>.9});
 const draw=session.draw(session.quote(row.uid));assert(draw&&session.resolve(draw,true));
 assert.equal(row.options.length,4);assert.equal(E.gradeOf(row),4);assert.equal(row.options[3].attackFlat,2);
 p.equipment={weapon:'greatsword'};p.gear.firstEquipped={weapon:row.uid};
 assert.equal(F.stat(p,'attackFlat'),F.plan(F.get(high)).stat.value+2);
});

test('each basic set needs one matching weapon and six armor slots for exactly one percent attack',()=>{
 const {c}=eastGearLab(),F=c.LeafFirstJob;
 for(const level of [10,15,20,25,30])for(const weapon of ['greatsword','dualBlades','swordShield']){
  const items=F.stock.filter(it=>it.level===level&&(!it.kit||it.kit===weapon));
  const player={level,job:'warrior',equipment:{weapon},gear:{version:1,firstEquipped:{},inventory:[]}};
  for(const item of items){
   player.gear.inventory.push({uid:item.id,itemId:item.id,enhance:0,options:[]});
   player.gear.firstEquipped[item.slot]=item.id;
  }
  assert.equal(items.length,7);
  const full=F.stat(player,'attackPct');
  assert.equal(F.setFacts(player,items[0])[1][2],'active');
  F.clear(player,'hat');assert.equal(F.stat(player,'attackPct'),full-1);
  assert.equal(F.setFacts(player,items[0])[1][2],'locked');
 }
});

test('one cog centipede can drop both quests, with separate physical pickups and saved bag counts',()=>{
 const {s,c,p}=warriorLabWorld();
 loadFirstJobGear(c);
 p.map=s.ids.ag_lock;
 const shadow='side:shadow-cloak';
 Object.assign(p,{job:'warrior',level:22,x:720,y:574,hp:20,story:{journal:{windhaven:{arrivedJob:'warrior',palaceStep:17,patrol:{stage:9}},
  harvest:{i:15,accepted:true,kills:0,items:0,sites:[],paid:[]},entries:{[shadow]:{counts:[0],found:[]}}}}});
 c.document={createElement:()=>({getContext:()=>({fillRect(){},translate(){},rotate(){},arc(){},fill(){},beginPath(){},clearRect(){}})})};
 c.LeafRoads.enter();c.LeafRoads.tick(.16);
 const m=c.mobs.find(m=>m.monsterId==='coil');
 assert(m);p.x=m.x;p.y=m.y;m.hp=0;m.alive=false;
 vm.runInContext('Math.random=()=>0',c);
 c.LeafRoads.killed(m);c.LeafRoads.killed(m);
 assert(s.questDrop('ash_shadow'));assert(s.questDrop('hoist_cog'));
 assert.equal(p.story.journal.entries[shadow].counts[0],0);assert.equal(p.story.journal.harvest.items,0);
 s.pickup();s.collectField(.8);
 for(const dx of [-84,84]){p.x=m.x+dx;s.pickup();s.collectField(.4)}
 for(const id of ['warrior_basic_20_greatsword','shared_vampire_shirt','shared_vampire_pants'])
  assert.equal(p.gear.inventory.filter(row=>row.itemId===id).length,1,id);
 assert(!p.gear.collection.includes('shared_vampire_cape'));
 p.story=JSON.parse(JSON.stringify(p.story));
 for(const id of ['ash_shadow','hoist_cog'])assert.equal(c.LeafQuestItems.snapshot().find(it=>it.id===id).count,1);
});

function warriorLabWorld(){
 const lab=harborLab(),{c,s,p}=lab;
 const run=id=>vm.runInContext(fs.readFileSync(__dirname+'/dist/'+id+'.js','utf8'),c,{filename:id});
 Object.assign(c,{queueMicrotask,JOBS:{warrior:{skills:['megaSlash','shieldSpin']}},setFirstJob(job){
  Object.assign(p,{job,secondJob:null,jobSkills:{megaSlash:0,shieldSpin:0},equipment:{}});
 },prepareChangedPlayerArt(){},refreshMenus(){},jobCooldowns:{},jobEvents:[],jobFX:[],guardTime:0,selectedJob:null,skillTab:'',alert(){},confirm:()=>true});
 for(const id of 'job-chapters stonewind ashgate frostkeep dawnwall stillwater wordfall unbound vowelspring pinewatch reedveil saltflight nightpine emberstep tidebreak cinderpit openhand expeditions warrior-harvest harvest-errands'.split(' '))run('events/'+id);
 for(const id of ['roads30','east-road','gate-cast','harvest-attacks','arden-fx','harvest-combat','harvest'])run('maps/'+id);
 vm.runInContext('LeafRoads.install();EastRoad.install(MAPS,Story.ids);LeafHarvestMaps.install(MAPS,Story.ids);LeafHarvest.link()',c);
 const load=c.loadMap;
 c.loadMap=i=>{c.mobs=[];load(i);if(c.MAPS[i].journey)c.LeafRoads.enter()};
 c.StoryEvents.play=async()=> 'complete';
 function select(id,button='jump'){
  lab.f8();
  pickStage(lab.get,s.stages.some(q=>q.id===id)?'common':'warrior',id);
  const action=lab.get('lab-'+button);
  assert(!action.disabled&&!action.hidden,id+' '+button);
  action.onclick();
 }
 return {...lab,select,fx:c.LeafWarriorLab};
}
test('F8 • all warrior stages, eight errands and ordered fields through Lv.25',()=>{
 const {get,f8,c,p,s,fx,select}=warriorLabWorld(),all=fx.rows();
 assert.equal(all.length,45);
 assert.equal(new Set(all.map(q=>q.id)).size,45);
 f8();const maps=get('lab-map').options;
 const road=maps.map(o=>fx.order(c.MAPS[+o.value]?.storyId)).filter(n=>n>=0);
 assert.deepEqual(road,Array.from({length:23},(_,i)=>i));
 labChoice(get,'job','warrior');
 for(const q of all){
  pickStage(get,'warrior',q.id);
  labChoice(get,'filter',String(q.level));
  const options=get('lab-stage').options;
  assert(options.every(o=>o.text.includes('Lv.'+q.level)));
  assert(options.some(o=>o.value===q.id),q.id);
 }
 f8();
 for(const q of all){
  select(q.id);
  assert.equal(p.job,'warrior');assert.equal(p.equipment.weapon,'greatsword');
  assert.equal(fx.current().id,q.id);
  if(q.kind!=='side')assert.equal(p.level,q.level);
  assert.equal(c.MAPS[p.map].storyId,q.kind==='patrol'&&q.field?q.field:q.home,q.id);
  assert.equal(p.coins,0);assert.equal(p.xp,0);
  if(q.kind==='side')assert(fx.info(q),q.id);
 }
});
test('F8 • Arden offer vs combat, map-only inspection, return, level controls and final report',async()=>{
 const {get,f8,c,p,s,select}=warriorLabWorld();
 select('harvest:20');
 assert.equal(p.level,25);assert.equal(p.map,s.ids.ashgate);assert(!c.LeafHarvest.boss());
 assert(Math.abs(p.x-1350)<90);
 f8();get('lab-accept').onclick();await new Promise(done=>setImmediate(done));
 assert(p.story.journal.harvest.accepted);
 f8();get('lab-return').onclick();assert.equal(p.map,s.ids.ag_keep);assert(c.LeafHarvest.boss());
 c.LeafRoads.tick(.1);assert.equal(c.mobs[0].monsterId,'arden');
 const saved=JSON.stringify(p.story.journal.harvest);
 f8();get('lab-map').value=String(s.ids.windmillHill);get('lab-go').onclick();
 assert.equal(p.map,s.ids.windmillHill);assert.equal(JSON.stringify(p.story.journal.harvest),saved);
 select('harvest:20','objective');assert(c.LeafHarvest.boss());
 c.LeafRoads.tick(.1);
 const m=c.mobs[0];m.hp=0;m.alive=false;c.LeafHarvest.roll(m);
 f8();get('lab-return').onclick();assert.equal(p.map,s.ids.ashgate);
 assert.equal(get('lab-stage').value,'harvest:20');
 f8();get('lab-finish').onclick();assert.equal(p.story.journal.harvest.i,20);
 f8();get('lab-finish').onclick();assert.equal(p.map,s.ids.caldeonAcademy);
 f8();get('lab-finish').onclick();assert.equal(p.story.journal.harvest.i,22);
 assert.equal(p.xp,0);assert.equal(p.coins,0);
 f8();const level=get('lab-preset');level.value='15';level.onchange();get('lab-apply').onclick();assert.equal(p.level,15);
});
test('F8 • exact sites, active side targets, no duplicate awards on replay',async()=>{
 const {get,f8,c,p,s,fx,select}=warriorLabWorld();
 select('harvest:9','objective');assert(c.LeafHarvest.talk());assert.deepEqual([...p.story.journal.harvest.sites],[0]);
 f8();get('lab-return').onclick();assert(c.LeafHarvest.talk());assert.deepEqual([...p.story.journal.harvest.sites],[0,1]);
 select('harvest:13');assert(c.LeafHarvest.talk());assert.equal(p.map,s.ids.ag_road);
 select('harvest:17','objective');assert(c.LeafHarvest.talk());assert.equal(p.map,s.ids.ag_under);
 select('harvest:11');assert(c.LeafHarvest.talk());await new Promise(done=>setImmediate(done));
 assert(p.xp>0);const paid=p.story.journal.harvest.paid[10];
 select('harvest:11');assert(c.LeafHarvest.talk());await new Promise(done=>setImmediate(done));
 assert.equal(p.xp,0);assert.equal(p.story.journal.harvest.paid[10],paid);
 for(const q of fx.rows().filter(q=>q.kind==='side')){
  select(q.id,'objective');assert.equal(fx.info(q).status,'active',q.id);
  assert.equal(p.map,fx.info(q).map,q.id);
  if(q.id==='side:lost-sheep'||q.id==='side:mill-repair')assert(Math.abs(p.x-q.sites[0][1])<80);
 }
 const e=p.story.journal.entries['side:shadow-cloak'];e.receipt={xp:80};
 f8();pickStage(get,'warrior','side:shadow-cloak');
 assert(get('lab-jump').disabled&&get('lab-objective').disabled);
});

test('F8 • the twelve side quests accept and can prepare reports without paying',()=>{
 const {get,f8,c,p,fx,select}=warriorLabWorld();
 for(const q of fx.rows().filter(q=>q.kind==='side')){
  select(q.id);
  const npc=c.MAPS[p.map].npcs.find(n=>n.npcId===q.npcId);
  assert(npc,q.id);assert(Math.abs(npc.x-p.x)<=60,q.id);
  f8();get('lab-accept').onclick();
  assert.equal(fx.info(q).status,'active',q.id);
  f8();get('lab-finish').onclick();
  assert.equal(fx.info(q).status,'ready',q.id);
  assert.equal(p.xp,0);assert.equal(p.coins,0);assert(!fx.paid(q));
 }
});
test('F8 • patrol thresholds, training order, saving a warrior then returning to the prologue',()=>{
 const {get,f8,c,p,s,L,fx,select}=warriorLabWorld();
 select('caldeon:patrolOrders');assert.equal(p.map,s.ids.caldeonAcademy);
 f8();get('lab-accept').onclick();assert.equal(L.patrol().stage,1);
 select('caldeon:patrolLevel');
 assert.equal(p.level,12);assert.equal(L.patrol().stage,3);
 f8();get('lab-finish').onclick();assert.equal(p.level,13);assert.equal(L.patrol().stage,5);
 select('caldeon:training15');f8();get('lab-finish').onclick();
 assert.equal(p.level,15);assert.equal(p.map,s.ids.barleyFields);
 f8();get('lab-return').onclick();assert.equal(p.map,s.ids.boriyeoul);assert.equal(fx.current().id,'harvest:1');
 select('harvest:20','objective');
 p.story=JSON.parse(JSON.stringify(p.story));L.restore();
 assert(c.LeafHarvest.boss());assert.equal(fx.current().id,'harvest:20');
 const journal=JSON.stringify(p.story.journal);
 c.confirm=()=>false;select('dream');assert.equal(p.job,'warrior');assert.equal(JSON.stringify(p.story.journal),journal);
 c.confirm=()=>true;select('dream');assert.equal(p.level,1);assert(!p.job);
 select('harvest:22');assert.equal(p.level,25);assert.equal(p.job,'warrior');assert.equal(p.map,s.ids.caldeonAcademy);
});

test('F8 • switching job or section never mixes quest lines or changes the save',()=>{
 const {get,f8,p,c,L,fx,select}=warriorLabWorld();
 const prior=JSON.stringify(p);
 f8();
 const job=get('lab-job'),section=get('lab-section'),stage=get('lab-stage'),level=get('lab-filter');
 assert.equal(job.value,'common');
 assert.deepEqual(job.options.map(o=>o.value),['common','warrior','mage','archer','fighter']);
 const ids=[];
 for(const {value} of job.options){
  labChoice(get,'job',value);
  for(const g of section.options){
   labChoice(get,'section',g.value);
   assert(stage.options.length>0&&stage.options.length<=20);
   for(const o of stage.options){
    const path=L.debugRoutes().find(q=>q.id===o.value);
    const row=fx.rows().find(q=>q.id===o.value);
    assert.equal(value,path?.job||(row?'warrior':'common'),o.value);
    if(row?.kind==='side')assert.equal(section.value,'side');
    if(row?.kind==='harvest')assert.equal(section.value,row.home==='boriyeoul'?'barley':'ashgate');
    ids.push(o.value);
   }
  }
 }
 assert.equal(ids.length,new Set(ids).size);
 assert.equal(ids.length,32+L.debugRoutes().length+fx.rows().length);
 labChoice(get,'job','warrior');labChoice(get,'filter','25');
 assert.equal(section.value,'ashgate');
 assert.deepEqual(stage.options.map(o=>o.value),['harvest:20','harvest:21','harvest:22']);
 labChoice(get,'section','side');assert.equal(level.value,'');
 assert.equal(stage.options.length,8);
 labChoice(get,'job','mage');
 assert.deepEqual(stage.options.map(o=>o.value),['departure:mage']);
 assert.equal(JSON.stringify(p),prior);f8();
 select('harvest:20','objective');f8();
 assert.equal(job.value,'warrior');assert.equal(section.value,'ashgate');
 assert.equal(stage.value,'harvest:20');
 labChoice(get,'job','archer');f8();f8();
 assert.equal(job.value,'warrior');assert.equal(section.value,'ashgate');
 assert(c.LeafHarvest.boss());
});

test('F8 • repeated coin grants save the open character only',()=>{
 const {c,p,f8,get}=labWorld();
 p.coins=345;const saved=[];c.save=()=>saved.push(p.coins);
 f8();const click=get('lab-coins').onclick;click();click();
 assert.deepEqual(saved,[10345,20345]);assert.match(get('lab-wallet').textContent,/20,345/);
 c.activeCharacterSlot=1;click();assert.equal(p.coins,20345);
});

test('Boriyeoul • return from the boar field lands in the village without another gift',()=>{
 const {c,p,s,select}=warriorLabWorld();
 select('harvest:1');
 const api=c.LeafConsumables,id='return_boriyeoul';
 assert.equal(api.snapshot().counts[id],1);
 c.loadMap(s.ids.boarGlen);
 assert.equal(api.previewReturn(id,c.activeCharacterSlot).mapId,'boriyeoul');
 const result=api.use(id,c.activeCharacterSlot);
 assert(result.ok,result.message);
 assert.equal(p.map,s.ids.boriyeoul);assert.equal(api.snapshot().counts[id],0);
});

test('legacy field XP carry converts once on credit and leaves earned XP intact',engine,()=>{
 const {c,L}=world(),p=c.p;
 p.job='warrior';p.xp=316;
 for(const [level,key,oldGoal,goal] of [[15,'barleyXPRemainder',200,230],[20,'ashgateXPRemainder',250,310]]){
  p.level=level;p.story[key]=oldGoal/2;
  c.xpToNextLevel=()=>goal*5+goal/2;
  assert.equal(L.fieldXP(level,false),6);
  assert.equal(p.story[key],oldGoal/2);
  assert.equal(p.story[key+'Goal'],undefined);
  assert.equal(L.fieldXP(level),6);
  assert.equal(p.story[key],0);
  assert.equal(p.story[key+'Goal'],goal);
  assert.equal(L.fieldXP(level),5);
  p.story=JSON.parse(JSON.stringify(p.story));
  assert.equal(L.fieldXP(level),6);
  assert.equal(p.story[key],0);
  assert.equal(p.xp,316);
 }
});
test('job instructors and the archivist use the correct portrait cell and restore the hero proportions',()=>{
 const {c}=world(),{box,key,node}=dialogue(c);
 vm.runInContext(fs.readFileSync(__dirname+'/dist/maps/roads30.js','utf8'),c);
 const face=node('.ld-portrait');
 for(const speaker of ['세라','브란','리안','단','기록관 마렌','제본사 루']){
  const crop=c.LeafRoads.dialogueBust(speaker);assert(crop);
  box.open({id:'job-test',fieldLines:[{speaker,roadSpeaker:true,line:'이 길을 기억하자.'},
   {speaker:'모험가',npcId:'player',line:'네.'}]},'field',()=>{});
  assert(face.style.backgroundImage.includes(crop.url));
  assert.equal(face.style.backgroundSize,'200% 200%');
  assert.equal(face.style.aspectRatio,'');
  assert.equal(face.dataset.face,crop.url+'-'+crop.cell);
  assert.equal(face.style.backgroundPosition,(crop.cell%2*100)+'% '+Math.floor(crop.cell/2)*100+'%');
  key();key();assert.equal(face.style.aspectRatio,'');assert.equal(face.style.backgroundSize,'400% 300%');
  key('Backspace');assert(face.style.backgroundImage.includes(crop.url));
  key('Escape');
 }
});
for(const job of ['mage','archer','fighter','warrior'])test(job+' can sail back after a Windhaven revival without a second ticket or reset',()=>{
 const {s,c,L}=world(),p=c.p;
 Object.assign(c,{initializeStats(){},restoreCharacterQuickbar(){}});
 vm.runInContext(fs.readFileSync(__dirname+'/dist/maps/harbor.js','utf8')+';LeafHarbor.install(MAPS,Story.ids)',c);
 s.jump(c.LeafWindhaven.trialId);
 const w=p.story.journal.windhaven;
 w.history.push(c.LeafWindhaven.trialId);w.index++;w.active=null;
 Object.assign(w,{destinationJob:job,farewellJob:job,passageJob:job,arrivedJob:job});
 if(job==='warrior')Object.assign(w,{palaceStep:17,cityIntro:true,gatePermit:true});
 Object.assign(p,{job,level:13,hp:37});
 p.story.journal.pilgrimage={example:{step:7,count:48}};
 p.story.springs={active:{spring_windhaven:true},last:'spring_windhaven'};
 p.story=JSON.parse(JSON.stringify(p.story));
 s.restore();c.loadMap(s.ids.windhaven);
 assert(!L.on());assert(L.handlesPortal());assert.equal(L.route()?.to,'leafHarbor');
 assert.match(L.passageHint(),/바람잎 항구/);
 const port=vm.runInContext("LeafHarbor",c),xp=p.xp,history=JSON.stringify(p.story.history);
 p.x=4310;p.y=574;assert(L.portal());assert.equal(p.map,s.ids.leafHarbor);
 assert.match(L.passageHint(),/미라/);assert.equal(port.focus()[0],445);
 assert(!port.land(job==='mage'?'archer':'mage'));assert(port.land(job));
 assert.equal(p.map,s.ids['landing_'+job]);assert.equal(L.passageHint(),'');
 assert.equal(p.xp,xp);assert.equal(JSON.stringify(p.story.history),history);
 assert.equal(p.story.journal.pilgrimage.example.count,48);
 assert.equal(p.story.springs.last,'spring_windhaven');
 assert(!p.story.journal.windhaven.items['pass_'+job]);
});
test('partial sail records recover on restore, mismatched or unsupported routes stay closed',()=>{
 const {s,c,L}=world(),p=c.p;
 Object.assign(c,{initializeStats(){},restoreCharacterQuickbar(){}});
 s.jump(c.LeafWindhaven.trialId);
 const w=p.story.journal.windhaven;
 w.history.push(c.LeafWindhaven.trialId);w.index++;w.active=null;
 delete w.debugReplay;
 const fields=['destinationJob','farewellJob','passageJob','arrivedJob'];
 Object.assign(p,{job:'mage',level:13});
 const original=JSON.stringify(p.story);
 for(const missing of fields){
  p.story=JSON.parse(original);
  for(const key of fields)if(key!==missing)p.story.journal.windhaven[key]='mage';
  s.restore();s.restore();
  assert(fields.every(k=>p.story.journal.windhaven[k]==='mage'),missing);
  assert(!p.story.journal.windhaven.items.pass_mage);
 }
 p.story=JSON.parse(original);
 Object.assign(p.story.journal.windhaven,{arrivedJob:'mage',destinationJob:'fighter'});
 s.restore();assert(!p.story.journal.windhaven.passageJob);
 p.story=JSON.parse(original);s.restore();assert(!p.story.journal.windhaven.passageJob);
 Object.assign(p.story.journal.windhaven,{destinationJob:'mage',history:[]});
 s.restore();assert(!p.story.journal.windhaven.passageJob);
 Object.assign(p,{level:60,secondJob:'druid'});
 p.story=JSON.parse(original);p.story.journal.windhaven.arrivedJob='mage';s.restore();
 c.loadMap(s.ids.windhaven);
 assert(!L.passageHint());assert(L.handlesPortal());
 assert(L.open({to:'wind',from:'windhaven'}));
});
