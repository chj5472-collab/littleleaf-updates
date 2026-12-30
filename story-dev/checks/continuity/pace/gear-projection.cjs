'use strict';
// Run with the assembled game directory and story-dev directory as arguments.
// Read-only ledger projection. Zero carry from level 29, all drops picked up. No session data.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const [gameDir,qa]=process.argv.slice(2).map(f=>path.resolve(f)), read=f=>fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n'), pace=qa+'/checks/continuity/pace';
const audit=read(pace+'/audit.cjs'),xp=read(gameDir+'/game.js');
const {world,flush}=require(qa+'/second-sim.cjs'),rescueCredit=require(pace+'/rescue-credit.cjs');
const ev=f=>read(gameDir+'/events/'+f+'.js'),sum=a=>a.reduce((s,n)=>s+n,0);
function nativeXP(c) {
 Object.assign(c,{skillBudget:()=>0,jobBudget:()=>0,advancementPoints:()=>0,levelUpPending:false});
 const a=xp.indexOf('const jobLevelXp ='),b=xp.indexOf('const advancementArt=',a);assert(a>=0&&b>a);
 vm.runInContext(xp.slice(a,b)+'\n'+xp.split('\n').find(l=>l.startsWith('function gainXP(')),c);
}
function route(opts) {
 const c={vm,world,nativeXP,flush,assert,ev,rescueCredit,sum,legacy:false,...opts};
 const src=audit.slice(audit.indexOf('function patrolSlots('),audit.indexOf('const span='));
 return vm.runInNewContext(src+'\nlate',c);
}
const src=read(qa+'/late-gear.test.cjs').split('for(const [job,advancements]')[0];
const {game,jobs}=vm.runInNewContext(src+'\n;({game,jobs})',{require,__dirname:qa});
const {p,api,c,options}=game();
const map=c.MAPS[0];
let roles=0,probes=0;
// Probe probability boundaries in the drop implementation; do not grant drops.
const rate=(stage,rematch=false)=>{
 map.finale={chapter:0,stage};
 const roll=n=>api.roll(p,0,map,{paid:true,alive:false,finale:true,finaleBoss:stage===4,finaleRematch:rematch},()=>n).length;
 if(roll(1-Number.EPSILON))return 1;
 let low=0,high=1;
 for(let i=0;i<48;i++){const mid=(low+high)/2;if(roll(mid))low=mid;else high=mid}
 return +high.toFixed(9);
};
const modes=[rate(1),rate(4),rate(4,true)],chance=modes[0];
assert.deepEqual(modes,[.018,1,.35]);
for(const [job,specialties] of Object.entries(jobs))for(const second of Object.keys(specialties)){
 const {p,c,api}=game(job,second);roles++;
 for(let chapter=0;chapter<6;chapter++)for(let stage=1;stage<=4;stage++){
  const pool=api.expeditionPool(p,chapter,stage),set=new Set(),map=c.MAPS[0];map.finale={chapter,stage};
  assert.equal(pool.length,7);
  for(let j=0;j<7;j++){
   let ix=0;
   const [drop]=api.roll(p,0,map,{paid:true,alive:false,finale:true,finaleBoss:stage===4},()=>ix++===0?0:(j+.5)/7);
   assert.equal(drop.itemId,pool[j].id);if(stage===4)assert(drop.lines>=3);probes++;
   set.add(pool[j].slot);
   assert.equal(pool[j].level,Math.max(31,30+5*chapter+(stage===4?5:0)));
   assert(api.usable(p,pool[j]));
  }
  assert.equal(set.size,7);
 }
}
// k distinct slots lead to k+1 with probability rate * (7-k)/7.
// two is a comparison only, if exactly one duplicate reroll were permitted.
// craft is one missing part picked after the last field, before the boss.
function occupancy(n,initial,policy){
 let p=Array(8).fill(0);p[initial]=1;
 for(let i=0;i<n;i++){
  const q=Array(8).fill(0);
  for(let k=0;k<8;k++){
   const gain=chance*(policy==='two'?1-(k/7)**2:(7-k)/7);
   q[k]+=p[k]*(1-gain);if(k<7)q[k+1]+=p[k]*gain;
  }
  p=q;
 }
 assert(Math.abs(sum(p)-1)<1e-10);
 if(policy==='craft'){p[6]+=p[7];p.pop();p.unshift(0)}
 return {mean:sum(p.map((x,i)=>x*i)),two:sum(p.slice(2)),four:sum(p.slice(4)),six:sum(p.slice(6)),full:p[7]};
}
function pending(n,free){
 let p=Array(free+1).fill(0);p[0]=1;
 for(let i=0;i<n;i++)for(let k=free;k>=0;k--)p[k]=p[k]*(1-chance)+(p[k-1]||0)*chance;
 return 1-sum(p);
}
const frac=n=>+n.toFixed(4);
function rounded(o){return Object.fromEntries(Object.entries(o).map(([k,n])=>[k,frac(n)]))}
const srcF=ev('finale');
const monster=vm.runInNewContext(srcF.slice(srcF.indexOf(' const fieldXP='),srcF.indexOf(' function enter('))+'\nmonster',{current:()=>null,spawn:()=>({}),roles:Array(18).fill('normal'),xpToNextLevel:()=>1});
async function run(){
 const report={assumptions:['Start Lv.30 with zero XP carry, no expedition collection. Input model uses the same kill ledger for every second job, without weapon-specific time or survival estimates.','Keeper first clear awards one piece from the next tier, counted in that tier, including Lv.60. Assume all drops collected, no rematches, crafted gear or purchases in baseline.','Regional route assumes 40 kills in field 2, three escort boards, rescue points and an early collection report each chapter.','Bag overflow is a separate no-selling scenario with 50 available slots or 30 when 20 job items are already stored. Carried adventurer gear is excluded.','Two choices and one targeted craft are comparisons only. Only the latter is currently possible.'],modes,roles,probes,gear:api.late.length,gradeRates:options.gradeRates.expedition,routes:{}};
 for(const main of [true,false]){
   const rows=await route({main,earlyReport:!main,escort:!main})('warrior',0,main?0:40);
   const total=sum(rows.map(r=>sum(r.kills))),data={total,dropQty:frac(total*chance+6),pendingIfEmpty:frac(pending(total,44)),pendingWith20:frac(pending(total,24)),chapters:[]};
   let weaponMissing=1,units=0,full=0,six=0;
   for(const [chapter,r] of rows.entries()){
    const pool=api.expeditionPool(p,chapter,1),bossPool=api.expeditionPool(p,chapter,4);
    const weapon=pool.find(item=>item.slot==='weapon'),n=sum(r.kills);
    const base=chapter===0?0:1;const seen=occupancy(n,base),two=occupancy(n,base,'two');
    const fieldDrop=n*chance;
    const rates={dropQty:fieldDrop+base,duplicates:fieldDrop+base-seen.mean,weaponMissingThisTier:1-seen.mean/7};
    const before=(1-chance/7)**n;
    weaponMissing*=before;
    const boss=monster({min:r.level+5,finale:{chapter,stage:4}},0,0,0,true);
    const stage3=monster({min:r.level+3,finale:{chapter,stage:3}},0,0,0);
    data.chapters.push({level:r.level,kills:r.kills,extra:r.extra,fieldHP:[r.baseHP,stage3.hp],boss:[boss.hp,boss.touch],stats:api.plan(weapon).stat.value,
      ...rounded(rates),beforeBossNoExpeditionWeapon:frac(weaponMissing),afterBossNoExpeditionWeapon:frac(weaponMissing*6/7),seen:rounded(seen),twoChoices:rounded(two),oneTargetedCraft:rounded(occupancy(n,base,'craft'))});
    units+=seen.mean;full+=seen.full;six+=seen.six;
    weaponMissing*=6/7;
   }
   data.expectedUniqueInc60=frac(units+1);data.expectedSixPiece=frac(six);data.expectedFull=frac(full);data.anyFullSet=frac(1-rows.map((row,k)=>1-occupancy(sum(row.kills),k?1:0).full).reduce((a,b)=>a*b,1));data.legendaryAny=frac(1-(1-chance*.005)**total*.995**6);
   report.routes[main?'main':'regional']=data;
 }
 console.log(JSON.stringify(report,null,2));
}
run().catch(e=>{console.error(e);process.exitCode=1});
