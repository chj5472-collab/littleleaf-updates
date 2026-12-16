'use strict';
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const root=process.argv[2]||path.join(__dirname,'../overlay/dist');
const p={job:'archer',secondJob:'shadowArcher',level:30,jobSkills:{},equipment:{weapon:'shortbow'},hp:1000,mp:1000,x:500,y:600,dir:1,vy:0};
const shots=[],hits=[],mobs=[],jobFX=[];
const context=vm.createContext({isQiMaster:()=>false,isWildcard:()=>false,isBreaker:()=>false,p,mobs,jobFX,projectiles:shots,custom:{gender:'male'},WORLD:3000,GROUND:600,platforms:[],started:true,menuOpen:null,action:null,cool:0,jobCooldowns:{},shadowEnchantTime:0,shadowStepReady:false,shadowPad:null,kingFight:null,leafSound:{play(){}},fx(){},addPlayerProjectile:r=>shots.push(r),monsterHitHeight:()=>80,damageMob:(m,id,dir,amount)=>hits.push({m,id,amount}),segmentCrossesMonster:()=>true,save(){},hud(){},msg(){},learnedQuickSkill(){},refreshMenus(){},maxMP:()=>1000,maxHP:()=>1000,KING_WELCOME:10,WELCOME_MENTOR_X:790,CAPITAL_ROAD:11,CAPITAL_GATE:14});
const run=src=>vm.runInContext(src,context);
for(const file of ['jobs-data.js','jobs.js'])run(fs.readFileSync(path.join(root,file),'utf8'));
context.basicPower=()=>100; context.maxHP=()=>1000; context.equippedWeapon=()=>({range:530});
const caps={shadowEnchant:17,blackShade:15,spiralVolley:15,abyssPiercer:15,crowStrike:15,moonHunt:15,shadowStep:1,shadowLegion:1};
for(const [id,max] of Object.entries(caps))assert.equal(run(`JOB_SKILLS.${id}.max`),max,id);
for(const [id,mp] of Object.entries({shadowEnchant:30,spiralVolley:22,abyssPiercer:80,crowStrike:100,moonHunt:120,shadowLegion:250}))assert.equal(run(`JOB_SKILLS.${id}.mp`),mp,id);
assert.equal(run('JOB_SKILLS.shadowLegion.questOnly'),true);
run('initJobState()'); assert.equal(p.jobSkills.shadowStep,1);assert.equal(p.jobSkills.shadowEnchant,1);assert.equal(run('advancementPoints()'),1);
assert.equal(run("learnJobSkill('shadowEnchant')"),true);assert.equal(run('advancementPoints()'),0);assert.equal(run("learnJobSkill('blackShade')"),false);
p.level=31;assert.equal(run('advancementPoints()'),3);
p.level=60;p.jobSkills={...caps};assert.equal(run('shadowSpent()'),91); assert.equal(run('advancementPoints()'),0);
run('initJobState()');assert.equal(p.jobSkills.shadowEnchant,17);assert.equal(p.jobSkills.blackShade,15);
p.jobSkills={shadowStep:1,shadowEnchant:1,blackShade:5,spiralVolley:1,abyssPiercer:1,crowStrike:1,moonHunt:1,shadowLegion:1};
run('initJobState()');assert.equal(run('advancementPoints()'),82);assert.equal(p.jobSkills.shadowLegion,1);
p.level=40;run('initJobState()');assert.equal(p.jobSkills.shadowLegion,1); // previously learned ultimate remains.
p.level=60;p.jobSkills={...caps,shadowLegion:0};assert.equal(run("learnJobSkill('shadowLegion')"),false);
const ranges={shadowEnchant:[50,80],blackShade:[150,250],spiralVolley:[18,35],abyssPiercer:[650,1100],crowStrike:[25,80],moonHunt:[180,350],huntFinish:[450,800]};
for(const [id,[lo,hi]] of Object.entries(ranges)){
 const max=caps[id==='huntFinish'?'moonHunt':id];
 const vals=Array.from({length:max},(_,i)=>run(`shadowPercent('${id}',${i+1})`));
 assert.equal(vals[0],lo,id);assert.equal(vals.at(-1),hi,id);assert(vals.every((v,i)=>i===0||v>=vals[i-1]),id);
}
assert.equal(run('shadowEnchantSeconds(1)'),5);assert.equal(run('shadowEnchantSeconds(17)'),10);
assert.equal(run('shadowSplitCount(9)'),1);assert.equal(run('shadowSplitCount(10)'),2);
const source={x:600,y:600,alive:true},left={x:700,y:600,alive:true},right={x:800,y:600,alive:true};
mobs.push(source,left,right);context.source=source;
for(const [rank,split,damage] of [[1,1,50],[9,1,65],[10,2,67],[17,2,80]]){
 p.jobSkills.shadowEnchant=rank;shots.length=0;
 run(`splitShadowArrow({dir:1,amount:100,enchantRank:${rank}},source)`);
 assert.equal(shots.length,split);assert(shots.every(r=>Math.abs(r.amount-damage)<1e-7));
}
for(const [rank,damage] of [[1,150],[15,250]]){p.jobSkills.blackShade=rank;source.darkMarks=0;run('jobFX.length=0;for(let i=0;i<5;i++)markDarkTarget(source,1)');assert.equal(run('jobFX.length'),1);assert.equal(run('jobFX[0].amount'),damage);}
for(const [rank,amount] of [[1,650],[15,1100]]){shots.length=0;run(`releaseGreatArrow(1,${rank})`);assert.equal(shots[0].amount,amount);}
for(const [rank,amount] of [[1,25],[15,80]]){shots.length=0;run(`releaseCrowMarker(1,${rank})`);assert.equal(shots[0].amount,amount);}
for(const [rank,normal,last] of [[1,180,450],[15,350,800]]){
 hits.length=0;mobs.splice(0,mobs.length,source);p.x=500;p.y=600;
 run(`advanceHunt({elapsed:2.1,shots:0,marked:new Set(),lines:[],origin:{x:500,y:600},facing:1,dir:1,power:100,rank:${rank}})`);
 assert.equal(hits.filter(h=>h.amount===normal).length,5);assert.equal(hits.filter(h=>h.amount===last).length,5);
}
// Exercise the actual casting branches for the enchant and rotating arrows.
for(const [rank,duration,amount,count] of [[1,5,18,1],[10,7.8,29,2],[17,10,35,2]]){
 p.jobSkills.shadowEnchant=rank;p.jobSkills.spiralVolley=Math.min(15,rank);p.mp=1000;
 run('action=null;jobCooldowns={}');
 assert.equal(run("castJobSkill('shadowEnchant')"),true);assert.equal(run('shadowEnchantTime'),duration);assert.equal(p.mp,970);
 run('action=null');shots.length=0;
 assert.equal(run("castJobSkill('spiralVolley')"),true);assert.equal(p.mp,948);
 run('action.elapsed=1.14;advanceSpiralVolley(action)');assert.equal(shots.length,40);
 assert(shots.every(r=>r.enchanted&&r.enchantRank===rank&&r.amount===amount));assert.equal(run(`shadowSplitCount(${rank})`),count);
}
// Load the actual quest functions without initializing the browser-only game renderer.
const game=fs.readFileSync(path.join(root,'game.js'),'utf8');
run(game.slice(game.indexOf('function shadowLegionQuestActive()'),game.indexOf('function renderQuestBoard(map)')));
p.jobSkills={...caps,shadowLegion:0};p.shadowLegionQuest=null;run('action=null');
p.x=790;p.map=10;p.level=49;assert.equal(run('talkShadowLegionQuest()'),false);
p.level=50;assert.equal(run('talkShadowLegionQuest()'),true);assert.equal(p.shadowLegionQuest,0);
p.map=9;run('recordShadowLegionQuestKill()');assert.equal(p.shadowLegionQuest,0);
p.map=11;run('for(let i=0;i<19;i++)recordShadowLegionQuestKill()');assert.equal(p.shadowLegionQuest,19);
run('initJobState()');assert.equal(p.shadowLegionQuest,19);
p.map=10;assert.equal(run('talkShadowLegionQuest()'),true);assert.equal(p.jobSkills.shadowLegion,0);
p.map=12;run('recordShadowLegionQuestKill();recordShadowLegionQuestKill()');assert.equal(p.shadowLegionQuest,20);
p.map=10;const sp=run('advancementPoints()');assert.equal(run('talkShadowLegionQuest()'),true);assert.equal(p.jobSkills.shadowLegion,1);assert.equal(p.shadowLegionQuest,null);assert.equal(run('advancementPoints()'),sp);
console.log('PASS Shadow Archer free ranks / 91 SP / rank damage and durations / split at 10 / legacy saves / quest-only ultimate');
