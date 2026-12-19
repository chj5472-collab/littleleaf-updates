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
  leafSound:{play:noop},Windhaven:{arrive:noop,data:{springs:{}}},mobs:[],floats:[],kingFight:null,menuOpen:null,
  Image:class{decode(){return Promise.resolve()}},CustomEvent:class{},dispatchEvent:noop,
  Math:Object.assign(Object.create(Math),{random:()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}),
  document:{body:new Node(),createElement:t=>t==='dialog'?sheet:new Node()},$:id=>ui[id]??=new Node(),
  bindings:{pickup:'KeyZ'},keys:new Set(),keyName:x=>x,controlOnKey:noop,
  msg:noop,save(){c.saved=JSON.stringify(c.p)},hud:noop,refreshMenus:noop,clearHeldInputs:noop,addEventListener:noop,advanceJob:noop,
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
 for(const file of [...events,'maps/roads30.js','events/trial.js','events/springs.js','events/quest-log.js'])dist(file);
 const native=fs.existsSync(root+'/loot.js');
 if(native)run(read(root+'/loot.js'),'loot.js');else c.dropRewards=noop;
 for(const [a,b] of [['const isSafeMap=', 'function enterJobRoute('],['function travelPortal(','function acceptFieldQuest('],
   ['function talk(){',"$('potion').onclick"],['const jobLevelXp =','const advancementArt='],['function damageMob(','function launchRock(']]){
  const start=game.indexOf(a),end=game.indexOf(b,start);assert(start>=0&&end>start,a);run(game.slice(start,end),'game.js');
 }
 for(const fn of ['gainXP','spawn'])run(game.split('\n').find(l=>l.startsWith('function '+fn+'(')),'game.js');
 const f=c.LeafRoads;f.install();f.installSecrets();
 c.loadMap=i=>{
  if(native)run('drops=[]');
  c.mobs=[];Object.assign(c.p,{map:i,x:220,y:574});c.WORLD=c.MAPS[i].width;s.arrive();c.save();
 };
 c.loadMap(1);
 return {c,s,f,sheet,native};
}
for(const job of ['warrior','mage','archer','fighter'])for(const branch of [0,1]){
 test(job+' · Lv10–30 real reports, portals and loot · '+branch,{skip:!available},async t=>{
  const {c,s,f,sheet,native}=world(job);
  const map=()=>c.MAPS[c.p.map],api=()=>c.LeafJobChapters.active(),bag=()=>c.p.gear?.inventory||[];
  const visited=new Set(),hidden=new Set();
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
   assert(!sheet.open&&!s.paused,q.id);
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
   if(c.p.map!==entry.map)door(entry.map);
   if(map().journey)visited.add(map().storyId);
   if(map().journey?.hollow&&!hidden.has(map().storyId)){
    const parent=c.p.map,portal=map().journey.hollow;
    hidden.add(map().storyId);
    walk(portal.x);door(c.MAPS.findIndex(a=>a.storyId===portal.id));
    assert(map().journey.secret);assert.equal(api().current().id,q.id);
    f.board();assert(c.$('questText').textContent.includes(c.MAPS[parent].name),q.id+' return to '+c.MAPS[parent].name);
    door(parent);
   }
   if(q.kind==='talk'){walk(map().journey?map().width/2:350);c.talk()}
   if(q.kind==='inspect')for(let i=0;i<q.total;i++){
    const n=q.order?Number(q.order[i].split('_').pop()):i+1;
    walk(520+(map().width-1040)*n/(q.total+1));c.talk();
    assert.equal(c.p.story[book.key].count,i+1,q.id);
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
     strike(m);f.killed(m);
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
    walk(500);c.talk();
   }
   const before=c.p.coins;finish(q);
   assert.equal(c.p.coins,before+q.reward.coins,q.id);
   assert(c.p.story[book.key].receipts[q.id]);assert(!book.finish(1,q.id));
   if(!step){
    walk(c.WORLD-150);assert(c.travelPortal());assert.equal(c.p.map,2);
    walk(350);c.talk();click('수락');
    for(let i=0;i<5;i++){strike(c.spawn(350));take()}
    assert.equal(c.p.mapKills[2],5);assert.equal(c.p.xp,380);
    c.talk();click('보상 받기');assert(c.p.rewards[2]);assert.equal(c.p.level,11);
    if(native)assert(c.p.coins>before+q.reward.coins);
   }
  }
  assert.equal(c.p.map,1);assert.equal(c.p.level,30);assert.equal(c.p.xp,extra);assert.equal(Number(!!extra),branch);
  assert.equal(visited.size,28);assert.equal(kills,824);assert.equal(bosses,4);assert.equal(coins,890+branch);
  assert.equal(api().log().filter(q=>q.claimed).length,104);
  assert.equal(new Set(bag().map(i=>i.uid)).size,equipment);
  assert(bag().every(row=>!c.LeafFirstJob.get(row.itemId).job||c.LeafFirstJob.get(row.itemId).job===job));
  // Once the story is complete, retrace all four towns without quest shortcuts.
  const story=JSON.stringify(c.p.story),routeCoins=c.p.coins;
  door(f.gates()[0].to);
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
   if(part)door(f.gates().find(d=>c.MAPS[d.to].spring).to);
  }
  door(1);
  assert.equal(JSON.stringify(c.p.story),story);
  t.diagnostic(JSON.stringify({job,branch,doors,kills,bosses,coins,equipment,native,detours:hidden.size}));
 });
}
