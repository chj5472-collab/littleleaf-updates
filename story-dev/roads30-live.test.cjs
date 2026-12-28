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
 dist('events/last-leaf.js');dist('events/finale.js');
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
 const f=c.LeafRoads;f.install();
 c.loadMap=i=>{
  discovered.add(c.MAPS[i].storyId);
  if(native)run('drops=[]');
  c.mobs=[];Object.assign(c.p,{map:i,x:220,y:574});c.WORLD=c.MAPS[i].width;s.arrive();c.save();
 };
 c.loadMap(1);
 const warrior=job==='warrior',start=warrior?'caldeonAcademy':'landing_'+job;
 const i=s.ids[start]=c.MAPS.push({storyId:start,width:1980,landingJob:job})-1;
 Object.assign(c,{cameraForPlayer:()=>0,levelUpPending:false,StoryEvents:{active:no,play:async()=>c.decision||'complete'},
  openMenu:id=>c.menuOpen=id,StoryDialogue:{active:no}});
 Object.assign(p,{level:warrior?25:10,job:warrior?job:null});
 Object.assign(p.story,{journal:{windhaven:{arrivedJob:job},harvest:{i:warrior?22:0},entries:{},pins:[],muted:[]},history:{}});
 c.loadMap(i);p.x=350;
 return {c,s,f,run,dist};
}
const {journey,flush}=require('./second-sim.cjs');
const jobs=['warrior','mage','archer','fighter'];
for(const job of jobs)for(const branch of [0,3,4]){
 test(job+' · patched portal, damage, ground pickup, reload and second job · '+branch,{skip:!available},async()=>{
  const {c,s,f,run}=world(job),j=c.LeafJobChapters;
  const map=()=>c.MAPS[c.p.map],bag=()=>c.p.gear?.inventory||[];
  let coins=0,items=0,bosses=0;
  c.decision=branch===4?'skip':'complete';
  const {kills,levels}=await journey(c,branch,{
   say:()=>c.talk(),travel:()=>c.travelPortal(),
   start(q){
    assert.equal(q.map,map().storyId);
    for(const d of f.gates()){
     const dest=c.MAPS[d.to]?.journey;
     if(dest){assert.equal(dest.job,job);assert(Math.abs(map().journey.part-dest.part)<=1)}
    }
   },
   hit(m,n,q){
    const p=c.p,before=p.coins,old=bag().length;
    if(m.roadBoss){
     bosses++;assert.match(c.LeafPerfect.status(),/도전 중/);
     if(branch===3){c.LeafPerfect.hit();assert.match(c.LeafPerfect.status(),/실패/)}
    }
    p.x=m.x;p.y=m.base;
    c.damageMob(m,job==='mage'?'bolt':job==='archer'?'arrow':'basic',1,100000);
    assert(!m.alive);assert(m.paid);assert(m.xp>0);c.floats.length=0;
    if(m.roadBoss)assert.equal(p.achievements?.records['perfect:'+m.source],branch===3?undefined:1);
    assert.equal(p.coins,before);assert.equal(bag().length,old);
    if(branch)c.keys.add('KeyZ');else s.pickup();
    for(let i=0;i<23;i++)s.collectField(1/30);
    c.keys.clear();p.y=574;
    const amount=m.roadBoss?10+map().journey.part*5:1;
    assert.equal(p.coins,before+amount,q.id);coins+=amount;items+=bag().length-old;
   },
   reload(q){
    const old=c.p;c.save();c.p=JSON.parse(c.saved);
    run('StoryLedger.restore(p)');s.restore();
    assert.equal(c.p.map,old.map);assert.equal(c.p.coins,old.coins);assert.equal(c.p.xp,old.xp);
    assert.equal(bag().map(i=>i.uid).join(),(old.gear?.inventory||[]).map(i=>i.uid).join());
    c.loadMap(c.p.map);
   }
  });
  assert.equal(c.p.kills,kills);assert.equal(c.p.coins,coins);assert(items>0);
  assert.equal(bosses,job==='warrior'?1:4);assert.equal(levels.at(-1)[0],30);
  c.p.x=map().width/2;assert(j.promotionReady());c.talk();await flush();assert.equal(c.menuOpen,'secondJob');
 });
}
