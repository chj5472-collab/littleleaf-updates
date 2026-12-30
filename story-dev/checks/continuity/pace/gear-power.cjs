'use strict';
// Tests the equipped gear contribution in the live formula. Crit, active buffs,
// weapon special mechanics, second passives and enhancement are outside this sample. Active 2pc set bonus IS included.
// Basic kit only (no starter cuirass), first skills mastered, no second passives.
// Then add current field weapon, then tunic and pants, all +0 with speed only.
// Stat allocation: floor(72%) primary, remainder HP. No food or potions.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const [gameDir,qa]=process.argv.slice(2).map(f=>path.resolve(f)), read=f=>fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n');
const src=read(qa+'/late-gear.test.cjs').split('for(const [job,advancements]')[0];
const {game,jobs}=vm.runInNewContext(src+'\n;({game,jobs})',{require,__dirname:qa});
const g=f=>read(gameDir+'/'+f+'.js');
const exp=g('game'),host=g('gear/host');
function power(job,second,level,attack,touch){
 const {c,api,p,ledger}=game(job,second);
 Object.assign(c,{sharpEyesTime:0,seasonCrownAttackBonus:()=>0,action:null,guardTime:0,holyState:{barrier:0}});
 const load=s=>vm.runInContext(s,c);
 load(g('fighter').split('\n').filter(l=>l.startsWith('function isBreaker(')||l.startsWith('function isQiMaster(')||l.startsWith('function isWildcard(')||l.startsWith('function cardTempoRank(')||l.startsWith('function pistonRank(')).join('\n'));load(g('stats'));load(g('jobs-data'));
 load(exp.slice(exp.indexOf('const baseHP=maxHP;'),exp.indexOf('function initializeCharacterState()')-2));
 load(g('jobs').split('\n').find(l=>l.startsWith('function incomingDamage(')));
 load(host.slice(host.indexOf("if(typeof StoryLedger!=='undefined'&&typeof basicPower"),host.indexOf("if(typeof incomingDamage===")));
 const stat=load('()=>({power:basicPower(),def:defense()+LeafFirstJob.defenseBonus(p,defense()),hp:maxHP(),hit:incomingDamage(raw-LeafFirstJob.defenseBonus(p,defense()))})');
 c.raw=touch;p.level=level;
 load('p.stats={};initializeStats();p.stats[mainStat()]=Math.floor(availableStats()*.72);p.stats.vigor=availableStats();p.jobSkills=Object.fromEntries(JOBS[p.job].skills.map(id=>[id,10]))');
 const initial=stat();
 const equip=slot=>{
   const it=api.craftPool(p,attack).find(i=>i.slot===slot),row=ledger.session(p,0).model.receive(it.id);
   row.options=[{walkPct:1}];assert(api.equip(p,0,it.slot,row.uid));
 };
 equip('weapon');const armed=stat();
 equip('shirt');equip('pants');const set=stat();
 return {job,second,level,touch,initial,armed,set};
}
const srcF=g('events/finale');
const monster=vm.runInNewContext(srcF.slice(srcF.indexOf(' const fieldXP='),srcF.indexOf(' function enter('))+'\nmonster',{current:()=>null,spawn:()=>({}),roles:Array(18).fill('normal'),xpToNextLevel:()=>1});
const touches=Array.from({length:6},(_,chapter)=>monster({min:35+5*chapter,finale:{chapter,stage:4}},0,0,0,true).touch);
const all=[];
for(const [job,values] of Object.entries(jobs))for(const second of Object.keys(values))for(const [n,touch] of touches.entries())all.push(power(job,second,35+n*5,Math.max(31,30+n*5),touch));
console.log(JSON.stringify(all,null,2));
