'use strict';
// Drive the patched game handlers, including the real lesson, dialogue and ground loot.
// Simulate walking to a target and delivering a lethal hit. No XP or receipts are injected.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const root=process.env.LEAF_TEST_DIST||__dirname+'/../overlay/dist';
const read=name=>fs.readFileSync(name,'utf8');
const rules=require('./rules.json'),tag=rules.find(r=>r[2].includes('events/job-chapters.js'))[2];
const events=Array.from(tag.slice(tag.indexOf('events/job-chapters.js')).matchAll(/events\/[\w-]+\.js/g),m=>m[0]);
const available=fs.existsSync(root+'/game.js');
let game=available&&read(root+'/game.js');
if(game)for(const [file,a,b] of rules)if(file==='game.js'){
 assert.equal(game.split(a).length,2,a);game=game.replace(a,()=>b);
}
class Node{
 children=[];style={};dataset={};
 append(n){this.children.push(n)} replaceChildren(){this.children=[]}
 setAttribute(){} focus(){} querySelector(){return new Node()}
 showModal(){this.open=true} close(){this.open=false}
}
function world(job){
 const sheet=new Node(),ui={},noop=()=>{},no=()=>false,zero=()=>0;
 let seed=18391;
 const p={job,level:10,xp:0,hp:500,mp:200,map:1,x:350,y:574,coins:0,potions:0,kills:0,loot:{},
  equipment:{weapon:null,armor:true},story:{id:'gate',chapter:1,status:'done',history:{'windhaven:24':{}}},
  rewards:[],questAccepted:[],mapKills:[0,0,0]};
 const c={p,started:true,activeCharacterSlot:1,GROUND:574,W:1280,H:720,cam:0,performance,
  MAPS:[{room:true,job,width:2450},{leonX:350,width:1920},{job,width:4025,stage:0,goal:5,reward:370,min:10,name:'수련장'}],
  ROUTES:{[job]:0},ROUTE_FIELDS:{[job]:[2]},MENTORS:{[job]:{x:350}},JOBS:Object.fromEntries(['warrior','mage','archer','fighter'].map(j=>[j,{name:j,skills:['test']}])),
  JOB_SKILLS:{test:{name:'수련'}},JOB_GATE:-1,KING_LOBBY:-2,KING_WELCOME:-3,GIYU_TRAINING:-4,KING_COURT:-5,CAPITAL_GATE:-6,
  leafSound:{play:noop},Windhaven:{arrive:noop,indexOf:()=>1,npc:noop,data:{springs:{}}},mobs:[],floats:[],kingFight:null,menuOpen:null,
  Image:class{decode(){return Promise.resolve()}},CustomEvent:class{},dispatchEvent:noop,
  Math:Object.assign(Object.create(Math),{random:()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}),
  document:{body:new Node(),createElement:t=>t==='dialog'?sheet:new Node()},$:id=>ui[id]??=new Node(),
  bindings:{pickup:'KeyZ'},keys:new Set(),keyName:x=>x,controlOnKey:noop,
  msg:noop,save(){c.saved=JSON.stringify(c.p)},hud:noop,refreshMenus:noop,clearHeldInputs:noop,addEventListener:noop,advanceJob:noop,
  jobCooldowns:{},jobEvents:[],jobFX:[],guardTime:0,skillTab:'',closeMenu(){c.menuOpen=null},prepareChangedPlayerArt:noop,
  nearbyMentor:()=>job,JOB_ITEMS:{[job]:{}},advancementStarted:null,StoryRewards:{show:noop},StoryPrologue:{outside:no},
  maxHP:()=>500,maxMP:()=>200,skillBudget:zero,jobBudget:zero,advancementPoints:zero,
  nearRoadRecovery:no,inAdvancementRoom:no,isPaladin:no,isBreaker:no,equippedWeapon:noop,
  clearElementalStatuses:noop,offerSoul:noop,invalidateDruidLinkMonster:noop,offerDruidFertilizer:noop,monsterDeathDuration:zero,
  recordShadowLegionQuestKill:noop,recordSiegeMarchQuestKill:noop,recordWorldTreeQuestKill:noop,
  trainingStats:()=>({hp:118,level:10,xp:150,touch:18})};
 c.window=c;vm.createContext(c);
 const run=(s,file)=>vm.runInContext(s,c,{filename:file});
 const dist=name=>run(read(__dirname+'/dist/'+name),name);
 for(const id of 'model ledger weapon-catalog first-job-data first-job-drops shared-armor first-job options materials'.split(' '))dist('gear/'+id+'.js');
 dist('maps/story-field.js');run(read(__dirname+'/story.js'),'story.js');
 const s=run('Story');s.ids.ridge=1;
 if(fs.existsSync(root+'/jobs.js')){
  const src=read(root+'/jobs.js');run(src.slice(0,src.indexOf('function learnJobSkill(')),'jobs.js');
 }
 for(const file of [...events,'maps/roads30.js','events/trial.js','events/springs.js','events/quest-log.js'])dist(file);
 c.LeafFinaleView={create(act){c.act=act;return {show(v){c.scene=v},close(){c.scene=null}}}};
 dist('events/finale.js');
 dist('events/achievements.js');dist('events/perfect.js');
 const discovered=new Set();
 c.characterCreated=true;c.secondJobTestVisit=null;
 c.LeafAtlasData={visit:()=>({maps:discovered,owner:c.p,slot:c.activeCharacterSlot})};
 const native=fs.existsSync(root+'/loot.js');
 if(native)run(read(root+'/loot.js'),'loot.js');else c.dropRewards=noop;
 for(const [a,b] of [['const isSafeMap=', 'function enterJobRoute('],['function travelPortal(','function acceptFieldQuest('],
   ['function talk(){',"$('potion').onclick"],['const jobLevelXp =','const advancementArt='],['function damageMob(','function launchRock(']]){
  const start=game.indexOf(a),end=game.indexOf(b,start);assert(start>=0&&end>start,a);run(game.slice(start,end),'game.js');
 }
 for(const fn of ['gainXP','spawn'])run(game.split('\n').find(l=>l.startsWith('function '+fn+'(')),'game.js');
 const f=c.LeafRoads;f.install();f.installSecrets();
 c.loadMap=i=>{
  discovered.add(c.MAPS[i].storyId);
  if(native)run('drops=[]');
  c.mobs=[];Object.assign(c.p,{map:i,x:220,y:574});c.WORLD=c.MAPS[i].width;s.arrive();c.save();
 };
 c.loadMap(1);
 function pending(){
  dist('events/windhaven-quests.js');dist('events/chapter.js');
  c.loadMap(0);c.p.job=null;c.p.x=350;c.selectedJob=job;c.menuOpen='mentor';
  Object.assign(c.p.story,{status:'active',history:{},journal:{version:1,entries:{},pins:[],muted:[],windhaven:{
   version:1,pace:2,index:23,history:c.LeafWindhaven.list().slice(0,23).map(r=>r.id),items:{},active:{counts:[1,0],seen:[]}
  }}});
 }
 return {c,s,f,sheet,native,pending};
}
for(const job of ['warrior','mage','archer','fighter'])for(const [branch,legacy] of [[0,false],[1,false],[1,true]]){
 test(job+' · Lv10–30 real reports, portals and loot · '+(legacy?'legacy right portal':branch),{skip:!available},async t=>{
  const {c,s,f,sheet,native,pending}=world(job);
  if(legacy){
   pending();c.p.job=job;c.menuOpen=null;
   // Old completed gate, no new chapter or history. Enter via the actual right portal.
   c.p.story={id:'gate',status:'done',history:{gate:{xp:0}},place:null};
   c.p.xp=200;c.p.x=c.MAPS[0].width-150;c.p.y=574;
   assert(c.travelPortal());assert.equal(c.p.map,f.firstTown());
   assert.equal(c.p.story.journal.windhaven.index,24);assert.equal(c.p.xp,200);assert.equal(c.p.coins,0);
   assert.equal(c.LeafJobChapters.active().current().reward.xp,550);
  }else if(branch&&fs.existsSync(root+'/jobs.js')){
   pending();c.advanceJob(job);sheet.children.at(-1).children.at(-1).onclick();
   assert.equal(c.p.map,f.firstTown());assert.equal(c.p.coins,15);
  }
  const map=()=>c.MAPS[c.p.map],api=()=>c.LeafJobChapters.active(),bag=()=>c.p.gear?.inventory||[];
  const visited=new Set(),hidden=new Set(),leon=[];
  const towns=c.MAPS.flatMap((m,i)=>m.journey?.job===job&&m.journey.i===0?[i]:[]);
  assert.equal(towns.length,4);
  const old=[2,...[15,20,25].map((min,k)=>c.MAPS.push({job,min,stage:[2,5,9][k]})-1)];
  c.ROUTE_FIELDS[job]=old;
  function checkSave(part){
   const original=c.p;
   for(const from of [0,1,...old]){
    c.p=JSON.parse(JSON.stringify(original));
    c.p.map=from;c.p.story.place=null;
    const before=JSON.stringify(c.p.story);
    c.leafLoading=true;c.started=false;
    s.restore();
    assert.equal(c.p.map,towns[part],job+' load '+from);
    assert.equal(JSON.stringify(c.p.story),before);
    assert.equal(c.p.coins,original.coins);assert.equal(c.p.xp,original.xp);
    c.started=true;c.leafLoading=false;
    assert.equal(api().key,c.MAPS[towns[part]].storyId);
    c.p.level=30;assert.equal(f.resumeTown(),towns[part]);
    if(from!==1)assert.equal(f.redirect(from),towns[part]);
   }
   c.p=original;
  }
  let kills=0,bosses=0,coins=0,equipment=0,doors=0,extra=0;
  function walk(x,y=574){c.p.x=x;c.p.y=y}
  function door(to){
   const gate=f.gates().find(d=>d.to===to);assert(gate,job+' '+map().name+' -> '+c.MAPS[to]?.name);
   walk(gate.x);assert(c.travelPortal());assert.equal(c.p.map,to);doors++;
  }
  function click(label){
   assert(sheet.open,'closed '+label);
   const buttons=sheet.children.at(-1).children;
   const b=buttons.find(n=>n.textContent===label);assert(b,buttons.map(n=>n.textContent).join('/')+' expected '+label);b.onclick();
  }
  function finish(q){
   assert(sheet.open,q.id);
   for(let i=0;i<q.lines.length;i++){
    const seq=q.trail||q.drill;
    if(seq?.page===i)for(const n of seq.order)click(seq.labels[n]);
    else if(q.question?.page===i)click(q.question.options.find(o=>o[1]==='')[0]);
    else if(q.decision?.page===i)click(q.decision.options[branch].label);
    else click(i===q.lines.length-1?'대화 마치기':'다음');
   }
   assert(!sheet.open,q.id);
   assert.equal(!!s.paused,q.level===30&&q.target==='leon',q.id);
  }
  function strike(m){
   c.damageMob(m,job==='mage'?'bolt':job==='archer'?'arrow':'basic',1,100000);
   assert(!m.alive);c.floats.length=0;
  }
  function take(){
   if(branch)c.keys.add('KeyZ');else s.pickup();
   for(let i=0;i<23;i++)s.collectField(1/30);
   c.keys.clear();
  }
  function reload(){
   const old=c.p;c.p=JSON.parse(c.saved);
   vm.runInContext('StoryLedger.restore(p)',c);s.restore();
   assert.equal(c.p.map,old.map);assert.equal(c.p.coins,old.coins);
   assert.deepEqual(bag().map(i=>i.uid).join(),(old.gear?.inventory||[]).map(i=>i.uid).join());
   c.loadMap(c.p.map);
  }
  c.leafLoading=true;s.greet();c.leafLoading=false;await Promise.resolve();
  assert.equal(c.p.map,f.firstTown());assert(f.ready());reload();assert(f.ready());
  for(let step=0;step<104;step++){
   const book=api(),q=book.current();assert(q,[job,step,c.p.level,c.p.xp,book.key,book.log().at(-1)?.title].join(' '));
   const entry=book.log().at(-1);assert.equal(entry.id,q.id);
   const log=c.LeafQuestLog.snapshot();
   assert(log.tracked.includes(q.id),q.id);
   assert.equal(log.quests.find(r=>r.id===q.id).targetMap,entry.map);
   // Replay a previously stuck save separately from the clean run.
   if(!branch&&step===({warrior:31,mage:7,archer:13,fighter:7})[job]){
    const live=c.p,blocked=JSON.parse(JSON.stringify(live));
    c.p=blocked;blocked.level--;blocked.xp=c.xpToNextLevel(blocked.level)-(job==='warrior'?16:13);
    assert(!book.current());
    const previous=book.log().at(-1),paid=blocked.story[book.key].receipts[previous.id];
    paid.xp--;f.recoverHuntXP();assert.equal(blocked.level,live.level-1);paid.xp++;
    c.leafLoading=true;s.greet();c.leafLoading=false;await Promise.resolve();
    assert.equal(blocked.level,live.level);assert.equal(blocked.xp,0);assert.equal(book.current().id,q.id);
    f.recoverHuntXP();assert.equal(blocked.xp,0);assert.equal(blocked.coins,live.coins);
    assert.equal(JSON.stringify(blocked.story),JSON.stringify(live.story));
    c.p=live;c.save();
   }
   const part=Math.floor(step/26);
   assert.equal(c.MAPS[entry.map].journey?.job,job);
   assert.equal(c.MAPS[entry.map].journey.part,part);
   if(step%26===0)checkSave(part);
   if(c.p.map!==entry.map)door(entry.map);
   if(step%26===0&&part){
    door(towns[part-1]);door(towns[part]);
    assert.equal(api().current().id,q.id);
   }
   for(const d of f.gates()){
    const dest=c.MAPS[d.to].journey;
    assert.equal(dest?.job,job);
    assert(dest.part<=part&&Math.abs(dest.part-map().journey.part)<=1);
   }
   if(q.target==='leon'){
    assert.equal(c.p.map,towns[part]);assert(!book.atLeon());
    assert(!q.label.includes('전망대'));leon.push(q.level);
    assert.equal(f.home(),c.p.map);reload();assert.equal(api().current().id,q.id);
   }
   if(map().journey)visited.add(map().storyId);
   if(map().journey?.hollow&&!hidden.has(map().storyId)){
    const parent=c.p.map,portal=map().journey.hollow;
    hidden.add(map().storyId);
    walk(portal.x);door(c.MAPS.findIndex(a=>a.storyId===portal.id));
    assert(map().journey.secret);assert.equal(c.LeafAchievements.read(c.p,1).find(d=>d.id==='secret-4').n,hidden.size);assert.equal(api().current().id,q.id);
    f.board();assert(c.$('questText').textContent.includes(c.MAPS[parent].name),q.id+' return to '+c.MAPS[parent].name);
    door(parent);
   }
   let beforeKillReport;const walletBeforeReport=c.p.coins;
   if(q.kind==='talk'){walk(map().journey?map().width/2:350);c.talk()}
   if(q.kind==='inspect')for(let i=0;i<q.total;i++){
    const n=q.order?Number(q.order[i].split('_').pop()):i+1;
    walk(520+(map().width-1040)*n/(q.total+1));c.talk();
    if(c.p.story[book.key].receipts[q.id]){
     assert.equal(i+1,q.total,q.id);
     assert.equal(c.p.story[book.key].count,0,q.id);
    }else assert.equal(c.p.story[book.key].count,i+1,q.id);
   }
   if(q.kind==='kill'){
    for(let n=1;n<=q.total;n++){
     let m;
     for(let j=0;j<25&&!m;j++){f.tick(.2);m=c.mobs.find(r=>r.alive&&r.monsterId===q.target)}
     assert(m,q.id);walk(m.x,m.base);
     let second;
     if(branch&&!extra&&n===q.total&&!m.roadBoss){
      for(let j=0;j<16;j++)f.tick(.2);
      second=c.mobs.find(r=>r!==m&&r.alive&&r.monsterId===q.target);
     }
     const before=c.p.coins,old=bag().length;
     if(m.roadBoss){
      assert.match(c.LeafPerfect.status(),/도전 중/);
      if(branch){c.LeafPerfect.hit();assert.match(c.LeafPerfect.status(),/실패/)}
     }
     strike(m);f.killed(m);
     if(m.roadBoss)assert.equal(c.p.achievements?.records['perfect:'+m.source],branch?undefined:1);
     assert(m.paid,q.id);
     const full=map().journey.part?c.LeafExpeditions.killXP(10+5*map().journey.part,m.roadBoss):m.roadBoss?100:20;
     assert.equal(m.xp,full,q.id);
     if(second){
      strike(second);f.killed(second);assert(second.paid,q.id);
      extra=second.xp;assert(extra>0&&extra<full);
     }
     assert.equal(c.p.story[book.key].count,n,q.id);
     assert.equal(c.p.coins,before);assert.equal(bag().length,old);
     take();kills++;
     if(second){walk(second.x,second.base);take()}
     const amount=m.roadBoss?10+map().journey.part*5:second?2:1;
     assert.equal(c.p.coins,before+amount,q.id);coins+=amount;
     equipment+=bag().length-old;
     if(m.roadBoss){bosses++;assert(bag().length>old,q.id)}
     if(n===1)reload();
    }
    if(branch)f.tick(.1);
    beforeKillReport=c.p.coins;walk(500);c.talk();
   }
   const before=beforeKillReport??walletBeforeReport;
   if(sheet.open)finish(q);
   else {
    assert(!q.decision&&!q.question&&!q.trail&&!q.drill&&q.level<30,q.id);
    assert(c.p.helpSeen?.npcs?.[q.lines[0][0]],q.id);
    assert(!s.paused,q.id);
   }
   assert.equal(c.p.coins,before+q.reward.coins,q.id);
   assert(c.p.story[book.key].receipts[q.id]);assert(!book.finish(1,q.id));
   if(!step){
    assert.equal(c.p.map,f.firstTown());assert(c.p.rewards[2]);assert.equal(c.p.level,11);
    assert.equal(c.p.xp,0);assert.equal(c.p.potions,5);assert.equal(c.p.mapKills[2],0);
    reload();assert(!f.beginJob());assert.equal(c.p.potions,5);
   }
  }
  assert.deepEqual(leon,[15,20,20,25,25,30]);assert.equal(c.p.map,towns[3]);
  const finalId='main:leaf-veins',initial=c.p.coins;
  assert.equal(c.scene.page,0);assert.equal(c.scene.r.job,job);
  assert.equal(c.scene.line,c.scene.r[branch?'b':'a']);
  assert(c.LeafQuestLog.snapshot().tracked.includes(finalId));
  c.act('exit');assert(!s.paused);
  reload();walk(map().width/2);c.talk();assert.equal(c.scene.page,0);
  c.act('next');c.act('next');c.act('next');c.act(2);c.act(2);c.act('next');
  assert.equal(c.scene.page,3);assert.equal(c.scene.mask,4);
  c.act('exit');reload();walk(map().width/2);c.talk();
  assert.equal(c.scene.page,3);assert.equal(c.scene.mask,4);
  c.act(1);c.act(0);c.act(3);c.act('next');assert.equal(c.scene.page,4);
  for(let i=4;i<14;i++)c.act('next');
  assert.equal(c.scene.art,'end');assert.equal(c.p.coins,initial);
  const stale=c.act;c.activeCharacterSlot=2;stale('next');c.activeCharacterSlot=1;
  assert(!s.paused);assert(!c.p.story.history[finalId]);assert.equal(c.p.coins,initial);
  c.talk();assert.equal(c.scene.art,'end');const pay=c.act;
  pay('next');pay('next');assert.equal(c.p.coins,initial+100);
  assert.equal(c.p.story.finale30.destination,'royal_archive');assert(!s.paused);
  reload();walk(map().width/2);c.talk();assert(c.scene.replay);
  for(let i=0;i<=14;i++){if(i===3)for(let k=0;k<4;k++)c.act(k);c.act('next')}
  assert(!s.paused);assert.equal(c.p.coins,initial+100);
  assert(c.LeafQuestLog.snapshot().completedIds.includes(finalId));
  assert(!c.LeafQuestLog.snapshot().tracked.includes(finalId));
  checkSave(3);assert.equal(c.p.level,30);assert.equal(c.p.xp,extra);assert.equal(Number(!!extra),branch);
  assert.equal(visited.size,28);assert.equal(kills,824);assert.equal(bosses,4);assert.equal(coins,890+branch);
  assert.equal(api().log().filter(q=>q.claimed).length,104);
  assert.equal(new Set(bag().map(i=>i.uid)).size,equipment);
  assert(bag().every(row=>!c.LeafFirstJob.get(row.itemId).job||c.LeafFirstJob.get(row.itemId).job===job));
  const medals=()=>c.LeafAchievements.read(c.p,1);
  for(const id of ['level-30','calling','boss-4','kills-500','towns','hunts','story-main:leaf-veins'])
   assert(medals().find(d=>d.id===id).earned,job+' '+id);
  assert.equal(medals().find(d=>d.id==='secret-4').n,hidden.size);
  assert.equal(medals().find(d=>d.id==='gear-50').n,Math.min(50,new Set(c.p.gear.collection).size));
  // Once the story is complete, retrace all four towns without quest shortcuts.
  const perfect=()=>medals().filter(d=>d.category==='퍼펙트');
  assert.equal(perfect().length,5);
  assert.equal(perfect().filter(d=>d.earned).length,branch?0:4);
  const questState=()=>JSON.stringify(c.p.story,(key,value)=>key==="monsterBook"||key==="roadRespawns"?undefined:value);
  const story=questState(),routeCoins=c.p.coins,bookKills=Object.values(c.p.story.monsterBook.entries).reduce((n,r)=>n+r.kills,0);
  for(let part=3;part>=0;part--){
   const hub=c.p.map;assert.equal(map().journey.part,part);
   const parent=f.gates().find(d=>c.MAPS[d.to].journey?.hollow).to;
   door(parent);const portal=map().journey.hollow;
   walk(portal.x);const side=f.gates().find(d=>d.hidden).to;door(side);
   for(let i=0;i<12;i++)f.tick(.16);
   const rare=c.mobs.find(m=>m.rare);assert(rare);
   walk(rare.x,rare.base);strike(rare);f.killed(rare);take();
   assert.equal(c.p.coins,routeCoins+5*(4-part));
   door(parent);walk(portal.x);door(side);
   for(let i=0;i<12;i++)f.tick(.16);
   assert(!c.mobs.some(m=>m.rare));door(hub);
   if(part)door(towns[part-1]);
  }
  for(const town of towns.slice(1))door(town);
  assert.equal(questState(),story);
  assert.equal(Object.values(c.p.story.monsterBook.entries).reduce((n,r)=>n+r.kills,0),bookKills+4);
  assert(medals().find(d=>d.id==='secret-4').earned);
  for(let part=3;part>=0;part--){
   const hub=c.p.map;
   const arena=f.gates().find(d=>c.MAPS[d.to].journey?.i===6);
   door(arena.to);
   for(let i=0;i<15;i++)f.tick(.2);
   const boss=c.mobs.find(m=>m.roadBoss);assert(boss?.roadRematch);
   const before=c.p.coins;
   strike(boss);assert(boss.paid);
   assert.equal(c.p.coins,before);
   assert.equal(c.p.achievements.records['perfect:'+boss.source],1);
   door(hub);if(part)door(towns[part-1]);
  }
  assert.equal(perfect().filter(d=>d.earned).length,4);
  t.diagnostic(JSON.stringify({job,branch,legacy,doors,kills,bosses,coins,equipment,native,detours:hidden.size}));
 });
}
for(const [job,id] of Object.entries({warrior:'stonewind',mage:'stillwater',archer:'pinewatch',fighter:'emberstep'})){
 test(job+' · job confirmation takes the hero to the town mentor exactly once',{skip:!available||!fs.existsSync(root+'/jobs.js')},()=>{
  const {c,f,sheet,pending}=world(job);pending();
  c.advanceJob(job);sheet.children.at(-1).children[0].onclick();
  assert.equal(c.p.job,null);assert.equal(c.p.map,0);assert.equal(c.p.coins,0);
  c.advanceJob(job);sheet.children.at(-1).children.at(-1).onclick();
  assert.equal(c.p.job,job);assert.equal(c.p.jobSkills.test,0);
  assert.equal(c.MAPS[c.p.map].storyId,id);assert.equal(c.p.story.place,id);
  assert.equal(c.p.story.journal.windhaven.index,24);assert.equal(c.p.coins,15);assert.equal(c.p.level,10);
  assert.equal(c.p.potions,0);assert(f.ready());assert.equal(f.home(),c.p.map);
  const api=c.LeafJobChapters.active();
  assert.equal(api.current().map,id);assert.equal(api.current().reward.xp,750);
  assert(!c.LeafQuestLog.snapshot().quests.some(q=>q.id==='first:'+job));
  assert(!f.beginJob());assert.equal(c.p.coins,15);
  c.loadMap(0);assert.equal(c.nextMapIndex(),f.firstTown());assert(!api.atMentor());
 });
}
test('partial legacy hunt is credited once, completed training is not paid twice',{skip:!available},()=>{
 for(const n of [0,2,5,6]){
  const {c,f}=world('archer'),p=c.p;
  c.loadMap(2);p.questAccepted[2]=true;p.mapKills[2]=Math.min(5,n);
  p.story.pinewatch={version:1,index:1,count:0,seen:[],items:{},receipts:{'pinewatch:01':{xp:0,coins:0,items:[],potions:0}}};
  if(n===6){p.rewards[2]=true;p.level=11;p.potions=2}else p.xp=n*76;
  assert(f.beginJob());assert.equal(p.map,f.firstTown());assert.equal(p.level,11);assert.equal(p.xp,0);
  assert.equal(c.LeafPinewatch.current().id,'pinewatch:02');assert.equal(p.potions,n===6?2:5);
  c.p=JSON.parse(c.saved);assert(!f.beginJob());assert.equal(c.p.potions,n===6?2:5);
 }
});
test('old archer saves can resume before or after the last Leon report without cross-slot claims',{skip:!available},async()=>{
 for(const stage of ['confirmed','ready','ridge']){
  const {c,f,s,pending}=world('archer');pending();
  c.p.job='archer';c.menuOpen=null;
  if(stage!=='confirmed')assert(c.LeafChapter.record('job','first'));
  if(stage==='ridge')c.loadMap(1);
  c.leafLoading=true;s.greet();c.activeCharacterSlot=2;c.leafLoading=false;await Promise.resolve();
  assert.equal(c.p.coins,0);assert.equal(c.p.story.journal.windhaven.index,23);
  c.activeCharacterSlot=1;c.leafLoading=true;s.greet();c.leafLoading=false;await Promise.resolve();
  assert.equal(c.p.map,f.firstTown());assert.equal(c.p.coins,15);assert.equal(c.p.level,10);
  s.greet();await Promise.resolve();assert.equal(c.p.coins,15);assert.equal(c.p.potions,0);
 }
});
test('second job, unrelated mentor, and unconfirmed choice cannot settle a transfer',{skip:!available},()=>{
 const {c,f,pending}=world('archer');pending();
 c.menuOpen=null;assert(!f.beginJob());c.p.job='archer';
 c.MAPS[0].job='mage';assert(!f.beginJob());assert.equal(c.p.coins,0);
 c.MAPS[0].job='archer';c.p.secondJob='ranger';assert(!f.beginJob());assert.equal(c.p.coins,0);
 assert.equal(c.p.story.journal.windhaven.index,23);
});



for(const job of ['warrior','mage','archer','fighter']){
 test(job+' · old Lv11 save on retired field migrates on load with XP, equipment and receipts intact',{skip:!available},()=>{
  for(const missingJournal of [false,true]){
   const {c,s,f,pending}=world(job);pending();
   const p=c.p;p.job=job;c.menuOpen=null;p.map=2;p.level=11;p.xp=682;p.coins=125;p.potions=7;p.rewards[2]=true;
   p.story={id:'gate',status:'done',history:{gate:{xp:0}},place:null};
   if(missingJournal){p.story.chapter=1;p.story.history['windhaven:24']={xp:0,coins:15}}
   c.started=false;c.leafLoading=true;s.restore();
   assert.equal(p.map,f.firstTown());assert.equal(p.level,11);assert.equal(p.xp,682);
   assert.equal(p.coins,125);assert.equal(p.potions,7);assert.equal(p.rewards[2],true);
   assert.equal(p.story.journal.windhaven.index,24);
   if(missingJournal)assert.equal(p.story.history['windhaven:24'].coins,15);
   c.started=true;c.leafLoading=false;c.loadMap(p.map);
   const q=c.LeafJobChapters.active().current();assert.equal(q.map,c.MAPS[p.map].storyId);assert.equal(q.reward.xp,0);
   assert.equal(f.redirect(2),f.firstTown());assert(!f.migrateLegacy());
  }
 });
 test(job+' · confirmed mentor right exit settles pending report once, never falls through',{skip:!available},()=>{
  const {c,f,pending}=world(job);pending();c.p.job=job;c.menuOpen=null;
  c.p.x=c.MAPS[0].width-150;assert(c.travelPortal());
  assert.equal(c.p.map,f.firstTown());assert.equal(c.p.story.journal.windhaven.index,24);
  assert.equal(c.p.coins,15);assert.equal(c.p.level,10);
  c.loadMap(0);c.p.x=c.MAPS[0].width-150;assert(c.travelPortal());
  assert.equal(c.p.map,f.firstTown());assert.equal(c.p.coins,15);
 });
}
test('incomplete journal cannot enter or earn the retired field route',()=>{
 const {c,f,pending}=world('archer');pending();c.p.job='archer';c.menuOpen=null;
 c.p.story={id:'rage',status:'active',chapter:1,history:{},journal:{windhaven:{version:1,index:0,history:[],items:{}}}};
 assert(!f.migrateLegacy());
 assert.equal(f.redirect(2),c.Story?.ids?.ridge??1);
 c.loadMap(2);assert.equal(c.nextMapIndex(),1);
 c.p.x=c.MAPS[2].width-150;assert(c.travelPortal());assert.equal(c.p.map,1);
 assert(!c.p.story.history['windhaven:24']);assert.equal(c.p.coins,0);assert.equal(c.p.xp,0);
});
