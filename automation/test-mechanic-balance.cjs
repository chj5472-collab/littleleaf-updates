'use strict';
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=process.argv[2]||path.join(__dirname,'../overlay/dist');
const p={job:'archer',secondJob:'mechanic',level:30,jobSkills:{},equipment:{weapon:'crossbow'},hp:1000,mp:1000,x:500,y:600,dir:1,vy:0,map:0};
const hits=[],mobs=[],projectiles=[];
const context=vm.createContext({p,mobs,projectiles,jobFX:[],jobCooldowns:{},started:true,menuOpen:null,action:null,cool:0,platforms:[],GROUND:600,WORLD:4000,W:1280,cam:0,playerWalkSpeed:260,custom:{gender:'male'},isQiMaster:()=>false,isWildcard:()=>false,isBreaker:()=>false,pistonRank:()=>0,cardTempoRank:()=>0,statValue:()=>0,maxMP:()=>1000,leafSound:{play(){},stopBarrage(){}},save(){},hud(){},msg(){},refreshMenus(){},learnedQuickSkill(){},playUltimateCutin(){},Image:class{},portraitLayer:()=>({decode:()=>Promise.resolve()}),monsterHitHeight:()=>80,monsterHitHalfWidth:()=>20,segmentCrossesMonster:()=>true,damageMob:(m,id,dir,amount)=>hits.push({m,id,amount})});
const run=src=>vm.runInContext(src,context);
for(const file of ['jobs-data.js','jobs.js','archer.js','toolbox.js','ragnarok.js'])run(fs.readFileSync(path.join(root,file),'utf8'));
context.maxHP=()=>1000;
const caps={laserArm:16,machineMastery:15,clockNest:15,steamWalker:15,airship:15,royalTitan:15,ragnarok:1};
const unlocks={laserArm:30,machineMastery:30,clockNest:35,steamWalker:40,airship:45,royalTitan:48,ragnarok:50};
const costs={laserArm:25,clockNest:50,steamWalker:80,airship:100,royalTitan:150,ragnarok:250};
for(const [id,max] of Object.entries(caps)){assert.equal(run(`JOB_SKILLS.${id}.max`),max,id);assert.equal(run(`JOB_SKILLS.${id}.min`),unlocks[id],id);}
for(const [id,mp] of Object.entries(costs))assert.equal(run(`JOB_SKILLS.${id}.mp`),mp,id);
assert.equal(run("advancementSkills().join(',')"),Object.keys(caps).join(','));
run('initJobState()');assert.equal(p.jobSkills.laserArm,1);assert.equal(run('advancementPoints()'),1);
assert.equal(Object.entries(p.jobSkills).filter(([id,r])=>r>0&&id in caps).length,1);
assert.equal(run("learnJobSkill('clockNest')"),false);assert.equal(run("learnJobSkill('machineMastery')"),true);assert.equal(run('advancementPoints()'),0);
p.level=31;assert.equal(run('advancementPoints()'),3);p.level=60;
p.jobSkills={...caps,ragnarok:0};assert.equal(run('advancementPoints()'),1);assert.equal(run("learnJobSkill('ragnarok')"),true);assert.equal(run('mechanicSpent()'),91);assert.equal(run('advancementPoints()'),0);
run('initJobState()');assert.equal(p.jobSkills.laserArm,16);assert.equal(p.jobSkills.ragnarok,1);
p.level=34;p.jobSkills={...caps};run('initJobState()');assert.equal(p.jobSkills.clockNest,0);assert.equal(run('mechanicSpent()'),13);assert.equal(run('advancementPoints()'),0);
p.level=60;p.jobSkills={laserArm:1,machineMastery:5,clockNest:1,steamWalker:1,airship:1,royalTitan:1,ragnarok:1};run('initJobState()');assert.equal(run('advancementPoints()'),81);assert.equal(p.jobSkills.laserArm,1);
const ranges={laserArm:[80,200],clockNest:[100,250],steamWalker:[150,300],masteryMobile:[5,20],airshipGun:[120,300],airshipBomb:[150,350],airshipLaser:[300,550],titanMissile:[80,150],titanShock:[250,450],titanLaser:[250,450],titanFinish:[800,1100]};
for(const [id,[lo,hi]] of Object.entries(ranges)){const owner=run(`mechanicSkillOwners['${id}']||'${id}'`);const vals=Array.from({length:caps[owner]},(_,i)=>run(`mechanicPercent('${id}',${i+1})`));assert.equal(vals[0],lo,id);assert.equal(vals.at(-1),hi,id);assert(vals.every((v,i)=>i===0||v>=vals[i-1]),id);}
p.jobSkills={...caps,machineMastery:0};
const normal=run('attackPowerMultiplier()');
for(const rank of [1,5,14]){p.jobSkills.machineMastery=rank;assert.equal(run('attackPowerMultiplier()'),normal);}
p.jobSkills.machineMastery=15;assert.equal(run('attackPowerMultiplier()'),normal*1.1);
for(const [rank,seconds,mobile] of [[0,0,0],[1,1,5],[15,5,20]]){p.jobSkills.machineMastery=rank;assert.equal(run('mechanicMasterySeconds()'),seconds);assert.equal(run('mechanicMobileBonus()'),mobile);for(const id of ['clockNest','airship','royalTitan'])assert.equal(run(`mechanicInstallSeconds('${id}')`),10+seconds);assert.equal(run("mechanicInstallSeconds('laserArm',1)"),5+seconds);assert.equal(run("mechanicInstallSeconds('laserArm',16)"),10+seconds);}
// Isolate the skill coefficients (the mastery +10% global attack is tested above).
context.basicPower=()=>100;
const target={x:620,y:600,alive:true};mobs.push(target);context.target=target;
for(const [rank,mastery,lifetime,laser,bird,walker] of [[1,0,5,80,100,150],[16,15,15,200,250,360]]){
 p.jobSkills={...caps,laserArm:rank,machineMastery:mastery,clockNest:Math.min(rank,15),steamWalker:Math.min(rank,15)};
 hits.length=0;run(`throwLaserArm({dir:1,rank:${rank}})`);assert.equal(run('laserArm.lifetime'),lifetime);
 run('updateLaserArm(1.5)');assert.equal(hits[0].amount,laser);
 hits.length=0;run('startClockNest(1);flyClockBirds(2.6);for(let i=0;i<50;i++)flyClockBirds(.01)');
 assert.equal(run('clockNest.lifetime'),10+(mastery?5:0));assert(hits.some(h=>h.id==='clockNest'&&Math.abs(h.amount-bird)<1e-6));
 run('summonSteamWalker(1)');assert(Math.abs(run('steamWalker.power')-walker)<1e-6);
 run('globalThis.testTrain=startRagnarok();');assert(Math.abs(run('testTrain.power')-100*(mastery?1.2:1))<1e-6);
 run('testTrain.elapsed=trainFinishAt+1');hits.length=0;run('advanceRagnarok(testTrain)');
 assert(hits.some(h=>h.id==='ragnarok'&&Math.abs(h.amount-1000*(mastery?1.2:1))<1e-6));
}
// Each gun, bomb, and sweep uses the rank-selected coefficient.
for(const [rank,mastery,gun,bomb,beam] of [[1,0,120,150,300],[15,15,300,350,550]]){
 p.jobSkills={...caps,airship:rank,machineMastery:mastery};
 run('summonAirship()');assert.equal(run('airship.duration'),10+(mastery?5:0));
 hits.length=0;run("airship.age=1.2;airship.traces=[{target,at:1,from:{x:500,y:500},x:target.x,y:target.y-40}];airship.shells=[{age:.45,x:target.x,y:target.y-40}];updateAirship(.02)");
 assert(hits.some(h=>Math.abs(h.amount-gun)<1e-6));assert(hits.some(h=>Math.abs(h.amount-bomb)<1e-6));
 hits.length=0;run('airship.age=airshipArrival+airship.duration;airship.station=target.x-60;airship.x=airship.station;airship.dir=1;airship.beam=null;airship.swept.clear();updateAirship(.44)');
 assert(hits.some(h=>Math.abs(h.amount-beam)<1e-6),'Airship final sweep dmg');
}
// Titan normally fights for 10 seconds plus mastery duration, then exactly 20 final hits.
for(const [rank,mastery,missile,shock,laser,total] of [[1,0,80,250,250,800],[15,15,150,450,450,1100]]){
 p.jobSkills={...caps,royalTitan:rank,machineMastery:mastery};run('summonTitan()');assert.equal(run('titan.duration'),10+(mastery?5:0));
 hits.length=0;run('titan.age=0;titan.missiles=[{age:.45,ox:titan.x,oy:titan.y,end:target.x,rise:70,target}];updateTitan(.02)');assert(hits.some(h=>Math.abs(h.amount-missile)<1e-6),'missile');
 hits.length=0;run('titan.age=2.4;titan.land=target.x;titan.floor=target.y;updateTitan(.01);updateTitan(.14)');assert(hits.some(h=>Math.abs(h.amount-shock)<1e-6),'shock');
 hits.length=0;run('titan.age=3;titan.missiles=[];updateTitan(.01);updateTitan(.31)');assert(hits.some(h=>Math.abs(h.amount-laser)<1e-6),'laser');
 hits.length=0;run('titan.age=titan.duration-.1;titan.missiles=[];titan.tx=null;updateTitan(.1)');
 run('titan.tx=target.x;titan.ty=target.y');run('for(let i=0;i<72;i++)updateTitan(.05)');
 assert.equal(hits.length,20);assert(Math.abs(hits.reduce((sum,h)=>sum+h.amount,0)-total)<1e-6);
 assert.equal(run('titan.burstHits'),20);
 run('updateTitan(1.4)');assert.equal(run('titan'),null);
}
// A second input can command the existing Titan, even during cast/mid-combat cooldown.
for(const [age,rank,mastery,total] of [[-.84,1,0,800],[2,15,15,1100],[14.95,15,15,1100]]){
 p.jobSkills={...caps,royalTitan:rank,machineMastery:mastery};p.level=60;p.mp=150;target.boss=true;
 run('action=null;cool=0;jobCooldowns={};titan=null');
 assert.equal(run("castJobSkill('royalTitan')"),true);assert.equal(p.mp,0);
 run(`titan.age=${age};cool=.2;action={kind:'basic'}`);
 assert.equal(run('titanCanFinish()'),true);
 const originalCooldown=run('jobCooldowns.royalTitan');
 const originalTitan=run('titan');
 assert.equal(run("castJobSkill('royalTitan')"),true);
 assert.equal(run('titan'),originalTitan);assert.equal(p.mp,0);assert.equal(run('jobCooldowns.royalTitan'),originalCooldown);
 assert.equal(run("action.kind"),'basic');
 assert.equal(run('titan.age'),run('titan.duration'));assert.equal(run('titan.pose'),'burst');assert.equal(run('titan.frame'),0);
 assert.equal(run('titanCanFinish()'),false);assert.equal(run("castJobSkill('royalTitan')"),false);
 assert.equal(run('titan.tx'),target.x);
 hits.length=0;run('for(let i=0;i<72;i++)updateTitan(.05)');
 assert.equal(hits.length,20);assert(Math.abs(hits.reduce((sum,h)=>sum+h.amount,0)-total)<1e-6);
 assert.equal(run("castJobSkill('royalTitan')"),false);assert.equal(run('titan.burstHits'),20);
 run('updateTitan(1.4)');assert.equal(run('titan'),null);assert.equal(run('titanCanFinish()'),false);
 target.boss=false;
}
run('cool=0');
// Actual cast paths use requested MP; even a high-level character cannot invest beyond cap.
p.jobSkills={...caps};p.level=60;
for(const [id,cost] of Object.entries(costs)){
 run('action=null;jobCooldowns={};laserArm=null;clockNest=null;steamWalker=null;airship=null;titan=null');p.mp=cost-1;
 assert.equal(run(`castJobSkill('${id}')`),false,id);
 p.mp=cost;assert.equal(run(`castJobSkill('${id}')`),true,id);assert.equal(p.mp,0,id);
}
console.log('PASS Mechanic paid skills / unlock levels / MP / mastery / actual summon damage / Titan 20-hit total and recast / Ragnarok mobile bonus');
