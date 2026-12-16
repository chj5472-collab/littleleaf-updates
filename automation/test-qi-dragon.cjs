'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(process.argv[2],f+'.js'),'utf8');
const data=read('jobs-data'),fighter=read('fighter'),jobs=read('jobs'),game=read('game');
const ctx=vm.createContext({assert,console});
vm.runInContext(data+'\n'+fighter.slice(fighter.indexOf('// Azure dragon.'))+`
const p={job:'fighter',secondJob:'qigong',jobSkills:{},level:60,x:960,y:574,dir:1},WORLD=2500;
function isQiMaster(){return true;}
const leafSound={play:n=>sounds.push(n)},sounds=[],hits=[];
let mobs=[];
function monsterHitHeight(){return 75;}
function monsterHitHalfWidth(){return 25;}
function damageMob(m,k,d,power){hits.push(power);}
function basicPower(){return 100;}
p.level=30;initQiRanks();
assert.equal(qiPoints(),1);assert.equal(p.jobSkills.qiWave,1);
assert.ok(qiMasterSkills.slice(1).every(id=>p.jobSkills[id]===0));
assert.equal(JOB_SKILLS.spiritBomb.freeSP,true);
assert.equal(JOB_SKILLS.spiritBomb.max,1);
assert.equal(qiRequiredLevel('spiritBomb',1),50);
assert.equal(qiCycleRecovery(1),20);assert.equal(qiCycleRecovery(10),50);
assert.equal(qiCycleMaxMP(10),300);assert.equal(innerQiHP(10),300);
for(const [id,lo,hi,mp] of [['qiWave',250,400,20],['qiVolley',250,400,35],['qiVortex',150,300,50],['energyPalm',150,300,70]]){
 assert.equal(qiPercent(id,1),lo);assert.equal(qiPercent(id,JOB_SKILLS[id].max),hi);assert.equal(JOB_SKILLS[id].mp,mp);
}
assert.equal(qiPercent('energyPalm',1,true),100);assert.equal(qiPercent('energyPalm',15,true),200);
assert.equal(qiPalmSpeed(1),15);assert.equal(qiPalmSpeed(15),30);
assert.deepEqual([0,1,2].map(i=>azurePercent(1,i)),[200,300,800]);
assert.deepEqual([0,1,2].map(i=>azurePercent(15,i)),[400,500,1100]);
p.level=60;p.hp=100;
for(const id of qiMasterSkills)p.jobSkills[id]=JOB_SKILLS[id].max;
assert.equal(qiPoints(),0);
for(let i=0;i<12;i++)gainInnerQi();
assert.equal(activeInnerQi(),10);assert.equal(qiSpeedMultiplier(),2.5);
energyPalmTime=10;assert.equal(qiSpeedMultiplier(),2.8);energyPalmTime=0;innerQiStacks=0;assert.equal(JOB_SKILLS.qiDragon.max,15);
assert.equal(qiRequiredLevel('qiDragon',1),45);
assert.equal(qiMasterSkills.slice(-3).join(','),'energyPalm,qiDragon,spiritBomb');
for(const dir of [-1,1])for(const dt of [.016,.05,.37,3.1]){
 sounds.length=0;hits.length=0;
 mobs=Array.from({length:12},(_,i)=>({alive:true,x:p.x+dir*(90+i),y:p.y,king:i===0}));
 const a={elapsed:0,dir};startAzureDragon(a,15);
 while(a.elapsed<3){a.elapsed+=dt;advanceAzureDragon(a);if(a.elapsed>2&&a.elapsed<2.25){assert.ok(mobs[1].y<500);assert.equal(mobs[0].y,574);}}
 assert.equal(a.targets.size,10);assert.equal(hits.length,100);
 assert.equal(hits.reduce((s,v)=>s+v,0),50000);assert.ok(mobs.every(m=>m.y===574));
 assert.equal(sounds.join(','),'dragonGather,dragonBreak,dragonRise,dragonBurst');
}
`,ctx);
assert(jobs.includes('startAzureDragon(action,rank)')&&game.includes('advanceAzureDragon(action)')&&game.includes('drawAzureEffects(ctx,action)'));
console.log('PASS Azure Dragon: paid ranks, 10 targets, 6+3+1 hits, both directions, boss anchoring, repeated use and long frames');
