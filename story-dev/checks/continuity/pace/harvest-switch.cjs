'use strict';
// Sensitivity only. Reprice ordinary kills from levels 15 through 24 with two
// earlier, keyboard-driven samples. Keep dialogue, portals and bosses fixed.
const assert=require('node:assert/strict');
const {harvest,war}=require('./harvest.cjs');
const journey=require('./main-journey.json');
const opening=require('../fieldwork-3349b0c3/first-fields.json').samples.warrior;
const late=require('./melee29.json').results.warrior;
const old=require('./inputs.json').prev.earlyKpm.warrior;
const reference=require('../mentor-d8ffbe5d/pace.json').wall.warrior.minutes.recovered;
const round=n=>Number(n.toFixed(3));
function rate(sample){
 assert.deepEqual(sample.errors,[]);
 const last=sample.history.at(-1);assert(last.kills>0&&last.wall>0);
 return last.kills*60/last.wall;
}
const start=rate(opening),end=rate(late);
function count(side){
 const ledger=[],prior=journey[side?'withRequests':'main'].warrior;
 const run=harvest({side,spawnXP:prior.city.left,ledger});
 const ordinary=ledger.filter(x=>!x.boss),boss=ledger.filter(x=>x.boss);
 assert.equal(boss.length,1);
 assert.deepEqual(run.kills,side?[447,437]:[565,762]);
 assert.deepEqual(run.extra,side?[97,136]:[215,461]);
 const sum=(rows,fn=x=>x)=>rows.reduce((r,x)=>r+fn(x),0);
 const total=ordinary.length,before=ordinary.filter(x=>x.level<22).length,after=total-before;
 const required=ordinary.filter(x=>!x.extra),extra=ordinary.filter(x=>x.extra);
 assert.equal(sum(run.extra),extra.length);
 const needed=sum(Array.from({length:10},(_,i)=>war.xpToNextLevel(15+i)));
 const earned=run.spawnXP+sum(run.rewards)+sum(ledger,x=>x.xp);
 assert.equal(run.hp,25);assert(Math.abs(earned-needed-run.xp)<1e-4);
 const baseline=total/old,minutes=[baseline,total/start,before/start+after/end,total/end];
 const byLevel=Array.from({length:10},(_,i)=>{
  const group=ordinary.filter(x=>x.level===15+i);
  return [15+i,group.filter(x=>!x.extra).length,group.filter(x=>x.extra).length,round(sum(group,x=>x.xp))];
 });
 assert.equal(sum(byLevel,row=>row[1]+row[2]),total);
 return {side,byLevel,required:required.length,extra:extra.length,total,before,after,
  xp:{carry:run.spawnXP,required:round(sum(required,x=>x.xp)),extra:round(sum(extra,x=>x.xp)),boss:boss[0].xp,
   rewards:run.rewards,needed,remaining:run.xp},combatMinutes:minutes.map(round),
  ...(!side?{recoveredMinutes:minutes.map(m=>round(reference-baseline+m))}:{})};
}
console.log('HARVEST_PACE '+JSON.stringify({kpm:{original:old,opening:start,late:end},
 order:['historical','opening only','switch at level 22','late only'],main:count(false),withRequests:count(true)}));
