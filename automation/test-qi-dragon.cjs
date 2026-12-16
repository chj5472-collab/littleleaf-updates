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
for(const id of qiMasterSkills)p.jobSkills[id]=JOB_SKILLS[id].max;
assert.equal(qiPoints(),0);assert.equal(qiRequiredLevel('qiDragon',16),60);
assert.equal(qiRequiredLevel('qiDragon',1),45);
assert.equal(qiMasterSkills.slice(-3).join(','),'energyPalm,qiDragon,spiritBomb');
for(const dir of [-1,1])for(const dt of [.016,.05,.37,3.1]){
 sounds.length=0;hits.length=0;
 mobs=Array.from({length:12},(_,i)=>({alive:true,x:p.x+dir*(90+i),y:p.y,king:i===0}));
 const a={elapsed:0,dir};startAzureDragon(a,16);
 while(a.elapsed<3){a.elapsed+=dt;advanceAzureDragon(a);if(a.elapsed>2&&a.elapsed<2.25){assert.ok(mobs[1].y<500);assert.equal(mobs[0].y,574);}}
 assert.equal(a.targets.size,10);assert.equal(hits.length,100);
 assert.equal(hits.reduce((s,v)=>s+v,0),38000);assert.ok(mobs.every(m=>m.y===574));
 assert.equal(sounds.join(','),'dragonGather,dragonBreak,dragonRise,dragonBurst');
}
`,ctx);
assert(jobs.includes('startAzureDragon(action,rank)')&&game.includes('advanceAzureDragon(action)')&&game.includes('drawAzureEffects(ctx,action)'));
console.log('PASS Azure Dragon: paid SP unchanged, 10 targets, 6+3+1 hits, both directions, boss anchoring, repeated use and long frames');
