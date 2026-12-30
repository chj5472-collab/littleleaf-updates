'use strict';
// LEAF_TEST_DIST points at an unpatched Windows install. Deterministic:
// no RNG, artificial client levels, timers, keyboard combat or saved games.
const assert=require('node:assert/strict');
const {harvest}=require('./harvest.cjs');
const history=require('./main-journey.json');
const rate=require('./inputs.json').prev.earlyKpm.warrior;
// Negative binomial distribution with a minimum kill requirement.
// E[max(min,T)] = min + expected missing items after min / p.
function distribution(need,p,min){
 const bins=Array(need+1).fill(0);bins[0]=1;
 const items=[];
 let i=0,mean;
 while(bins[need]<1-1e-12||i<=min){
  if(i===min)mean=min+bins.reduce((s,q,n)=>s+q*(need-n),0)/p;
  if(i>=min)items.push([i,bins[need]]);
  bins[need]+=bins[need-1]*p;
  for(let j=need-1;j>=1;j--)bins[j]=bins[j]*(1-p)+bins[j-1]*p;
  bins[0]*=1-p;
  assert(++i<2000);
 }
 const at=q=>items.find(([,cdf])=>cdf>=q)[0];
 return {at,stats:[mean,at(.5),at(.9),at(.95)]};
}
const flour=distribution(5,.1,40),cogs=distribution(5,.1,0),wood=distribution(10,.5,50);
assert(Math.abs(cogs.stats[0]-50)<1e-9);
const total=a=>a.reduce((s,v)=>s+v,0);
function route(side,n){
 const prior=history[side?'withRequests':'main'].warrior;
 const city=prior.city,run=(f,g)=>harvest({side,spawnXP:city.left,flour:f,cogs:g});
 const fixed=run(50,50);
 assert.deepEqual(fixed.rewards,prior.grain.rewards);
 assert.deepEqual(fixed.kills,side?[447,437]:[565,762]);
 assert.deepEqual(fixed.extra,side?[97,136]:[215,461]);
 assert.equal(fixed.xp,side?1790.5:1791.5);
 const counts=[0,0],extra=[0,0],npc=city.gates,more=[],all=[];
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){
  const r=run(flour.at((i+.5)/n),cogs.at((j+.5)/n));
  assert.equal(r.hp,25);
  for(let k=0;k<2;k++){counts[k]+=r.kills[k];extra[k]+=r.extra[k]}
  more.push(total(r.extra)+total(npc));all.push(total(r.kills)+city.kills);
 }
 const mean=a=>total(a)/a.length,round=v=>Math.round(v*100)/100;
 const span=a=>{a.sort((a,b)=>a-b);return [round(mean(a)),...[.05,.5,.95].map(p=>a[Math.ceil(a.length*p)-1])]};
 return {gates:npc,regularPlusBoss:counts.map(v=>round(v/n/n)),additional:extra.map(v=>round(v/n/n)),
  fixed50:total(npc)+total(fixed.extra),additional10to25:span(more),all10to25:span(all)};
}
const main=route(false,32),withRequests=route(true,32);
console.log('HUNT_RANGE '+JSON.stringify({itemMeanP50P90P95:[flour.stats,cogs.stats,wood.stats],main,withRequests,
 combatOnlyMinutes:(main.all10to25[0]-withRequests.all10to25[0])/rate}));
