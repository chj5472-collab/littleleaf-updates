'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=process.argv[2]||path.join(__dirname,'../overlay/dist');
const p={job:'warrior',secondJob:'bladeDancer',level:60,jobSkills:{bladeFlurry:1},equipment:{weapon:'dualBlades'},hp:1000,mp:1000,x:500,y:600,dir:1,vy:0,vx:0};
const hits=[],mobs=[];
const context=vm.createContext({p,mobs,keys:new Set(),touchActions:new Set(),bindings:{},WORLD:3000,GROUND:600,platforms:[],fieldArtScale:{player:.85},custom:{gender:'male'},action:null,isQiMaster:()=>false,isWildcard:()=>false,isBreaker:()=>false,leafSound:{play(){}},playUltimateCutin(){},monsterHitHeight:m=>m.height??80,monsterHitHalfWidth:m=>m.half??20,damageMob:(m,id,dir,amount)=>hits.push({m,id,amount}),segmentCrossesMonster:()=>true});
const run=src=>vm.runInContext(src,context);
for(const file of ['jobs-data.js','blade-flurry.js','blade-spiral.js','blade-glaive.js','blade-hundred.js'])run(fs.readFileSync(path.join(root,file),'utf8'));
context.basicPower=()=>100;
const caps={bladeFlurry:17,bladeRhythm:15,spiralDash:15,bladeRing:15,bladeStep:15,moonGlaive:15,hundredFlash:1};
for(const [id,max] of Object.entries(caps))assert.equal(run(`JOB_SKILLS.${id}.max`),max,id);
for(const [id,mp] of Object.entries({bladeFlurry:20,spiralDash:15,bladeRing:50,bladeStep:80,moonGlaive:100,hundredFlash:250}))assert.equal(run(`JOB_SKILLS.${id}.mp`),mp,id);
assert.equal(run('JOB_SKILLS.bladeFlurry.cd'),2);assert.equal(run('JOB_SKILLS.hundredFlash.freeSP'),true);
p.level=30;assert.equal(run('advancementPoints()'),1);
p.jobSkills.bladeFlurry=2;assert.equal(run('advancementPoints()'),0);
p.level=60;p.jobSkills={...caps};assert.equal(run('bladeSpent()'),91);assert.equal(run('advancementPoints()'),0);
run('initJobState()');assert.equal(p.jobSkills.bladeFlurry,17);
p.jobSkills={bladeFlurry:1,bladeRhythm:5,spiralDash:1,bladeRing:1,bladeStep:6,moonGlaive:1,hundredFlash:6};
run('initJobState()');assert.equal(p.jobSkills.hundredFlash,1);assert.equal(run('advancementPoints()'),77);
const ranges={bladeFlurry:[80,150],bladeRhythm:[5,20],spiralDash:[120,200],bladeRing:[25,50],bladeStep:[350,550],stepMissing:[30,60],stepTargets:[3,8],moonGlaive:[25,50],glaiveShard:[100,150]};
for(const [id,[lo,hi]] of Object.entries(ranges)){
 const skill=run(`bladeSkillOwners['${id}']||'${id}'`);
 const vals=Array.from({length:caps[skill]},(_,i)=>run(`bladePercent('${id}',${i+1})`));
 assert.equal(vals[0],lo,id);assert.equal(vals.at(-1),hi,id);assert(vals.every((v,i)=>i===0||v>=vals[i-1]),id);
}
p.jobSkills={...caps,bladeRhythm:1,spiralDash:1};
for(let i=0;i<10;i++)run('gainBladeRhythm()');
assert.equal(run('rhythmStacks()'),5);assert.equal(run('rhythmBonus()'),5);
run('tickBladeDancer(4.9);gainBladeRhythm();tickBladeDancer(4.9)');
assert.equal(run('rhythmStacks()'),5);
run('tickBladeDancer(.1)');assert.equal(run('rhythmStacks()'),0);assert.equal(run('rhythmBonus()'),0);
p.jobSkills.bladeRhythm=15;for(let i=0;i<25;i++)run('gainBladeRhythm()');
assert.equal(run('rhythmStacks()'),20);assert.equal(run('rhythmBonus()'),30);
run('tickBladeDancer(5)');assert.equal(run('rhythmBonus()'),10);
for(const [rank,interval,power] of [[1,5,120],[15,3,200]]){
 p.jobSkills.spiralDash=rank;p.spiralDebt=0;
 assert.equal(run('spiralRechargeSeconds()'),interval);
 for(let i=0;i<3;i++)run('startSpiral({dir:1},p.jobSkills.spiralDash)');
 assert.equal(run('spiralCharges()'),0);
 run(`tickBladeDancer(${interval-.01})`);assert.equal(run('spiralCharges()'),0);
 run('tickBladeDancer(.01)');assert.equal(run('spiralCharges()'),1);
 run(`tickBladeDancer(${interval*2})`);assert.equal(run('spiralCharges()'),3);
 p.x=500;p.y=600;mobs.splice(0,99,{x:540,y:600,alive:true});hits.length=0;
 run('const spiralTest'+rank+'={dir:1,elapsed:0};startSpiral(spiralTest'+rank+','+rank+');spiralTest'+rank+'.elapsed=spiralTest'+rank+'.duration;advanceSpiral(spiralTest'+rank+',0)');
 assert(hits.some(x=>x.id==='spiralDash'&&Math.abs(x.amount-power)<1e-6));
}
p.x=500;p.y=600;p.spiralDebt=0;p.jobSkills.spiralDash=1;run('startSpiral({dir:1},1);tickBladeDancer(2.5)');p.jobSkills.spiralDash=15;
assert.equal(run('spiralCharges()'),2);run('tickBladeDancer(1.5)');assert.equal(run('spiralCharges()'),3);
// All six original strokes remain, while the exact sprite hitbox and effect share their 1.5x expansion.
assert.equal(run('flurryFxScale'),2.25);
for(const [rank,amount] of [[1,80],[17,150]]){
 p.x=500;p.y=600;
 const close={x:580,y:600,height:160,half:16,alive:true},expanded={x:740,y:545,height:140,half:5,alive:true},outside={x:950,y:600,alive:true};
 mobs.splice(0,99,close,expanded,outside);hits.length=0;
 run(`advanceBladeFlurry({dir:1,elapsed:1,power:basicPower()*bladePercent('bladeFlurry',${rank})/100},0)`);
 assert.equal(hits.filter(h=>h.m===close).length,6);
 assert(hits.some(h=>h.m===expanded));assert(!hits.some(h=>h.m===outside));
 assert(hits.every(h=>Math.abs(h.amount-amount)<1e-6));
}
// Step target limits stay 3-8; absence bonus and actual burst multiplier grow by rank.
for(const [rank,limit,bonus,power] of [[1,3,.3,350],[15,8,.6,550]]){
 p.x=500;p.y=600;const target={x:620,y:600,alive:true};
 mobs.splice(0,99,...Array.from({length:12},(_,i)=>({x:530+i*30,y:600,alive:true})));
 assert.equal(run(`bladeStepTargets(${rank}).length`),limit);
 context.target=target;hits.length=0;
 run(`(()=>{const a={dir:1,elapsed:0};startBladeStep(a,[target],${rank});a.elapsed=a.burstAt;advanceBladeStep(a)})()`);
 assert.equal(hits.length,1);assert(Math.abs(hits[0].amount-power*(1+bonus*(limit-1)))<1e-6);
}
// Glaive main tick and actual contact of a tracking shard use cast-time rank.
for(const [rank,spin,shard] of [[1,25,100],[15,50,150]]){
 p.x=500;p.y=600;const target={x:820,y:540,height:80,alive:true};mobs.splice(0,99,target);hits.length=0;
 run(`resetGlaive();startGlaive({dir:1},${rank});updateMainGlaive(activeGlaive,.15);updateMainGlaive(activeGlaive,.5)`);
 hits.length=0;
 run('updateMainGlaive(activeGlaive,.25)');assert.equal(hits.length,1);assert(Math.abs(hits[0].amount-spin)<1e-6);
 run('burstGlaive(activeGlaive)');assert.equal(run('glaiveShards.length'),4);
 assert(run(`glaiveShards.every(s=>Math.abs(s.power-${shard})<1e-6)`));
 hits.length=0;
 run('glaiveShards=glaiveShards.slice(0,1);Object.assign(glaiveShards[0],{x:mobs[0].x-1,y:mobs[0].y-monsterHitHeight(mobs[0])/2,angle:0,launch:0,bank:0,speed:190,target:mobs[0]});updateGlaiveShards(.01)');
 assert.equal(hits.length,1);assert(Math.abs(hits[0].amount-shard)<1e-6);
}
// Ultimate keeps the previous mastered coefficients, extends the ellipse, and lands 100+1 hits.
p.x=500;p.y=600;
assert.equal(run('hundredRadiusX'),495);assert.equal(run('hundredRadiusY'),267);
const within={x:1220,y:482,height:80,alive:true},outside={x:1500,y:482,alive:true};
mobs.splice(0,99,within,outside);hits.length=0;
run('const ultimateTest={dir:1};startHundred(ultimateTest,1);ultimateTest.elapsed=hundredBurstAt;advanceHundred(ultimateTest)');
assert.equal(hits.filter(h=>h.m===within&&h.amount===40).length,100);
assert.equal(hits.filter(h=>h.m===within&&h.amount===1000).length,1);
assert(!hits.some(h=>h.m===outside));
console.log('PASS Blade Dancer 91 SP / free ultimate / old save migration / growth / rhythm expiry / 3-5s charge / expanded hits / rank damage');
