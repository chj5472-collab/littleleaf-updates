'use strict';
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=process.argv[2]||path.join(__dirname,'../overlay/dist');
const p={job:'archer',secondJob:'heavyArcher',level:30,jobSkills:{},equipment:{weapon:'longbow'},hp:1000,mp:1000,x:500,y:600,dir:1,vy:0,map:0};
const hits=[],mobs=[],projectiles=[],jobFX=[],learned=[];
const context=vm.createContext({p,mobs,projectiles,jobFX,jobCooldowns:{},started:true,menuOpen:null,action:null,cool:0,platforms:[],GROUND:600,WORLD:4000,W:1280,H:720,cam:0,playerWalkSpeed:260,custom:{gender:'male'},isQiMaster:()=>false,isWildcard:()=>false,isBreaker:()=>false,pistonRank:()=>0,cardTempoRank:()=>0,statValue:()=>0,maxMP:()=>1000,maxHP:()=>1000,leafSound:{play(){},stopBarrage(){}},save(){},hud(){},msg(){},refreshMenus(){},learnedQuickSkill(id){learned.push(id)},playUltimateCutin(){},Image:class{},portraitLayer:()=>({decode:()=>Promise.resolve()}),monsterHitHeight:()=>80,monsterHitHalfWidth:()=>20,segmentCrossesMonster:()=>true,damageMob:(m,id,dir,amount)=>hits.push({m,id,amount}),performance:{now:()=>0},scholarInput:'KeyA',fieldArtScale:{player:1},bombReady:false,bombChargeTime:0,fx(){},KING_WELCOME:30,WELCOME_MENTOR_X:220,CAPITAL_ROAD:31,CAPITAL_GATE:35});
const run=src=>vm.runInContext(src,context),read=n=>fs.readFileSync(path.join(root,n),'utf8');
for(const file of ['jobs-data.js','jobs.js','archer.js','sky-bomb.js','siege-march.js'])run(read(file));
const game=read('game.js');
const extract=(from,to)=>{const a=game.indexOf('function '+from+'('),b=game.indexOf('function '+to+'(',a+1);assert(a>=0&&b>a,from);run(game.slice(a,b));};
extract('siegeAim','drawBloom');
extract('chargeStage','drawChargeArrow');
extract('heavyProjectileDamage','skillLocksMovement');
extract('siegeMarchQuestActive','renderQuestBoard');
const caps={fiveVolley:17,bombArrow:15,fragmentBloom:15,lockOn:15,chargeShot:15,skyBomb:15};
const unlocks={siegeMode:30,fiveVolley:30,bombArrow:30,fragmentBloom:35,lockOn:40,chargeShot:45,skyBomb:48,siegeMarch:50};
const costs={siegeMode:0,fiveVolley:30,fragmentBloom:50,lockOn:100,chargeShot:120,skyBomb:150,siegeMarch:60};
assert.equal(run("advancementSkills().join(',')"),Object.keys(unlocks).join(','));
// Each Heavy Archer skill has its own independent 128x128 artwork.
const skillIcons={"siegeMode":"siege-mode-skill-icon","fiveVolley":"five-volley-skill-icon","bombArrow":"bomb-arrow-skill-icon","fragmentBloom":"fragment-bloom-skill-icon","lockOn":"lock-on-skill-icon","chargeShot":"charge-shot-skill-icon","skyBomb":"sky-bomb-skill-icon","siegeMarch":"siege-march-skill-icon"};
for(const [id,name] of Object.entries(skillIcons)){
 assert.equal(run(`JOB_SKILLS.${id}.icon`),'heavy-archer/'+name,id);
 const bytes=fs.readFileSync(path.join(root,'assets/heavy-archer',name+'.webp'));
 assert.equal(bytes.toString('ascii',0,4),'RIFF',id);assert.equal(bytes.toString('ascii',8,12),'WEBP',id);
}

assert.equal(run("JOB_SKILLS.heavyPierce"),undefined);
for(const [id,max] of Object.entries({...caps,siegeMode:1,siegeMarch:1}))assert.equal(run(`JOB_SKILLS.${id}.max`),max,id);
for(const [id,min] of Object.entries(unlocks))assert.equal(run(`JOB_SKILLS.${id}.min`),min,id);
for(const [id,cost] of Object.entries(costs))assert.equal(run(`JOB_SKILLS.${id}.mp`),cost,id);
run('initJobState()');assert.equal(p.jobSkills.siegeMode,1);assert.equal(p.jobSkills.fiveVolley,1);
assert.equal(run('advancementPoints()'),1);
assert.equal(p.jobSkills.bombArrow,0);assert.equal(p.jobSkills.fragmentBloom,0);assert.equal(p.jobSkills.siegeMarch,0);
assert.equal(run("learnJobSkill('fragmentBloom')"),false);
assert.equal(run("learnJobSkill('bombArrow')"),true);assert.equal(run('advancementPoints()'),0);
p.level=31;assert.equal(run('advancementPoints()'),3);
p.level=60;p.jobSkills={siegeMode:1,...caps,skyBomb:14,siegeMarch:0};assert.equal(run('advancementPoints()'),1);
assert.equal(run("learnJobSkill('skyBomb')"),true);assert.equal(run('heavySpent()'),91);assert.equal(run('advancementPoints()'),0);
assert.equal(run("learnJobSkill('siegeMarch')"),false);assert.equal(run("learnJobSkill('fiveVolley')"),false);
// Migration clamps invalid ranks and budgets, preserves already-learned ultimates, removes old Pierce.
p.level=34;p.jobSkills={...caps,siegeMode:1,heavyPierce:1,siegeMarch:1};run('initJobState()');
assert.equal(p.jobSkills.fragmentBloom,0);assert.equal(p.jobSkills.siegeMarch,0);assert.equal(p.jobSkills.heavyPierce,undefined);
assert.equal(run('heavySpent()'),13);assert.equal(run('advancementPoints()'),0);
p.level=45;p.jobSkills={fiveVolley:1,bombArrow:5,siegeMarch:1,heavyPierce:1};run('initJobState()');
assert.equal(p.jobSkills.siegeMarch,1);assert.equal(run('heavySpent()'),5);assert.equal(p.siegeMarchQuest,null);
// Quest path (new characters only, zero SP); kills outside the road don't count.
p.level=49;p.jobSkills={...caps,siegeMode:1,siegeMarch:0};p.siegeMarchQuest=null;p.map=30;p.x=220;
assert.equal(run('talkSiegeMarchQuest()'),false);
p.level=60;const before=run('advancementPoints()');assert.equal(run('talkSiegeMarchQuest()'),true);
assert.equal(p.siegeMarchQuest,0);p.map=35;run('recordSiegeMarchQuestKill()');assert.equal(p.siegeMarchQuest,0);
p.map=31;run('for(let i=0;i<19;i++)recordSiegeMarchQuestKill()');assert.equal(p.siegeMarchQuest,19);
p.map=30;assert.equal(run('talkSiegeMarchQuest()'),true);assert.equal(p.jobSkills.siegeMarch,0);
p.map=31;run('recordSiegeMarchQuestKill();recordSiegeMarchQuestKill()');assert.equal(p.siegeMarchQuest,20);
p.map=30;assert.equal(run('talkSiegeMarchQuest()'),true);assert.equal(p.jobSkills.siegeMarch,1);
assert.equal(p.siegeMarchQuest,null);assert.equal(run('advancementPoints()'),before);assert.equal(learned.at(-1),'siegeMarch');
const ranges={fiveVolley:[100,200],bombArrow:[200,350],fragmentBloom:[150,300],bloomFire:[30,50],lockOn:[150,300],chargeQuick:[150,450],chargeHalf:[500,750],chargeFull:[800,1100],skyBomb:[1000,1300]};
for(const [id,[lo,hi]] of Object.entries(ranges)){
 const max=run(`JOB_SKILLS[heavySkillOwners['${id}']||'${id}'].max`);
 const values=Array.from({length:max},(_,i)=>run(`heavyPercent('${id}',${i+1})`));
 assert.equal(values[0],lo,id);assert.equal(values.at(-1),hi,id);assert(values.every((v,i)=>!i||v>=values[i-1]));
}
assert.equal(run('heavyBombSeconds(1)'),7);assert.equal(run('heavyBombSeconds(15)'),3);
p.jobSkills={...caps,siegeMode:1,bombArrow:0,siegeMarch:1};const normal=run('attackPowerMultiplier()');
for(const rank of [1,5,14]){p.jobSkills.bombArrow=rank;assert.equal(run('attackPowerMultiplier()'),normal);}
p.jobSkills.bombArrow=15;assert.equal(run('attackPowerMultiplier()'),normal*1.1);
// Actual cast and projectile paths. Fix basic attack power to 100 to measure coefficients.
context.basicPower=()=>100;const ordinary={x:650,y:600,alive:true,base:600},boss={x:700,y:600,alive:true,base:600,boss:true};
mobs.push(ordinary,boss);
const approx=(a,b,label)=>assert(Math.abs(a-b)<1e-7,`${label}: ${a} != ${b}`);
const cast=(id,siege,rank)=>{
 p.jobSkills[id]=rank; p.mp=1000;context.cool=0;
 run("jobCooldowns={};bombReady=false;bombChargeTime=0;projectiles.length=0;action=null");
 if(siege)assert.equal(run("castJobSkill('siegeMode')"),true);
 const src=run('action');
 assert.equal(run(`castJobSkill('${id}')`),true,id);
 assert.equal(p.mp,1000-costs[id],id);
 if(siege)assert.equal(run('action.resumeSiege'),src,id);
};
for(const siege of [false,true]){
 const m=siege?1.5:1;
 for(const [rank,volley,frag,fire,lock,quick,half,full,sky] of [[1,100,150,30,150,150,500,800,1000],[15,200,300,50,300,450,750,1100,1300]]){
  cast('fiveVolley',siege,rank===15?17:1);run('applyHit(action)');
  assert.equal(projectiles.length,5);for(const arrow of projectiles){approx(arrow.amount,volley*m,'volley');assert.equal(arrow.pierce,Infinity);}
  cast('lockOn',siege,rank);run('applyHit(action)');
  assert.equal(projectiles.length,2);
  for(const q of projectiles){
   context.q=q;context.ordinary=ordinary;context.boss=boss;
   approx(run('heavyProjectileDamage(q,ordinary)'),lock*m,'lock normal');approx(run('heavyProjectileDamage(q,boss)'),800*m,'lock boss');
   assert.equal(q.pierce,Infinity);
  }
  for(const [held,stage,percent] of [[0,1,quick],[1.499,1,quick],[1.5,2,half],[2.999,2,half],[3,3,full]]){
   cast('chargeShot',siege,rank);run(`action.elapsed=${held};releaseChargeShot(action);releaseChargeShot(action)`);
   assert.equal(projectiles.length,1);assert.equal(projectiles[0].chargeStage,stage);
   approx(projectiles[0].amount,percent*m,'charge');
  }
  cast('skyBomb',siege,rank);run('action.targetX=650;releaseSkyBomb(action)');assert.equal(projectiles.length,1);
  const shell=projectiles[0];approx(shell.amount,sky*m,'sky');
  hits.length=0;context.shell=shell;run('advanceSkyBomb(shell,1.01)');assert(hits.some(h=>h.m===ordinary&&h.amount===sky*m));
  cast('fragmentBloom',siege,rank);run('applyHit(action)');assert.equal(projectiles.length,1);
  context.seed=projectiles[0];run('advanceBloom(seed,1)');assert.equal(projectiles.length,7);
  const bomb=projectiles[1];assert.equal(bomb.bloomRank,rank);assert.equal(bomb.amount,100*m);
  Object.assign(bomb,{x:ordinary.x,y:599,vx:0,vy:100});context.bomb=bomb;hits.length=0;
  run('advanceBloom(bomb,.1)');assert(hits.some(h=>h.m===ordinary&&h.amount===frag*m));
  hits.length=0;run('advanceBloom(bomb,.5)');assert(hits.some(h=>h.m===ordinary&&h.amount===fire*m));
 }
}
for(const [rank,base] of [[1,200],[15,350]]){
 cast('fiveVolley',false,17);p.jobSkills.bombArrow=rank;
 context.bombReady=false;context.bombChargeTime=0;
 run('tickBombArrow(heavyBombSeconds()-.01)');assert.equal(run('bombReady'),false);run('tickBombArrow(.01)');assert.equal(run('bombReady'),true);
 run('applyHit(action)');assert.equal(projectiles.filter(q=>q.bombPower).length,1);approx(projectiles[0].bombPower,base,'bomb');
}
for(const [id,cost] of Object.entries(costs)){
 if(!cost)continue;
 p.jobSkills[id]=1;run('action=null;jobCooldowns={};cool=0');p.mp=cost-1;
 assert.equal(run(`castJobSkill('${id}')`),false,id);
}
p.jobSkills.siegeMarch=1;cast('siegeMarch',false,1);assert.equal(run('action.power'),3500);
console.log('PASS Heavy Archer / 91 paid SP / unlock migration / quest / passive piercing / actual rank damage and siege bonuses / mana');
