'use strict';
// node checks/continuity/pace/tier-window.cjs
// Requires the archived inputs in keeper-f8c88002 and visibility-6b4a8893.
// Files are read only. Replace just the estimated ordinary HP minutes for
// two observed maps. Nothing in this calculation grants gear or alters XP.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'../../..');
const latest=path.join(__dirname,'../keeper-f8c88002/pace.json');
const history=path.join(__dirname,'../visibility-6b4a8893/gear.json');
const old=path.join(__dirname,'../visibility-6b4a8893/pace.json');
const read=file=>fs.readFileSync(file,'utf8'),data=file=>JSON.parse(read(path.resolve(file)));
const {pace,source}=data(latest),sample=data(history),prev=data(old),duration=JSON.parse(read(path.join(root,'dist/maps/roads30.js')).match(/gatherDuration=(\[[^\]]+\])/)[1]);
const sum=arr=>arr.reduce((n,v)=>n+v,0),r=n=>+n.toFixed(3),close=(a,b)=>assert(Math.abs(a-b)<.002);
assert.equal(sample.samples.length,16);close(sample.seconds,sum(sample.samples.map(t=>t.seconds)));close(sample.wall,sum(sample.samples.map(t=>t.wall)));
const rows=[];
for(const t of pace){
 const {job,career,minutes:m,fields}=t,prevJob=prev.routes[job];assert.deepEqual(fields,prevJob.fields);
 close(m.recovered,m.base-m.removedHunt-m.removedPortals+m.lateDelta+m.added);
 for(const [route,baseline,team] of [['main',m.recovered,m.withCooperation],['regional',m.withRegionalQuests,m.regionalCooperation]]){
  const samples=sample.samples.filter(o=>o.job===job);
  const parts=[48,58].map(level=>{
   const f=fields[route].find(s=>s.level===level-3),hp=f.hp[2],count=f.kills[2];
   const out={level,hp,count,oldMinutes:hp/(f.baseHP*f.kpm)};
   for(const lag of [0,10]){
    const hits=samples.filter(o=>o.start===level&&o.lag===lag);assert.equal(hits.length,1);
    const v=hits[0];assert.equal(v.c*5+30,f.level);assert.equal(v.stage,3);
    assert.equal(v.gear,f.level-lag);assert(v.seconds>0&&v.kills>0&&v.taken>0);
    const k=lag?'prior':'matched';
    out[k]={gear:v.gear,kills:v.kills,minutes:hp*v.seconds/v.taken/60,wall:hp*v.wall/v.taken/60,unspent:[v.sp,v.sp2],uses:v.uses};
   }return out;
  });
  const base=sum(parts.map(p=>p.oldMinutes));const scenario=mode=>{
   const game=sum(parts.map(t=>t[mode].minutes)),wall=sum(parts.map(t=>t[mode].wall));
   return {delta:r(game-base),minutes:r(baseline+game-base),cooperation:r(team+game-base),wallScenario:r(baseline+wall-base)};
  };
  rows.push({job,career,route,baseline,oldBaseline:prevJob.minutes[route==='main'?'recovered':'withRegionalQuests'],originalFieldMinutes:r(base),matched:scenario('matched'),prior:scenario('prior'),parts});
 }
}
const knobs=data(path.join(root,'checks/continuity/pace/inputs.json')).prev.assumptions;
const pickupSec=sum(duration.slice(1));
console.log(JSON.stringify({source,model:'Conditional sensitivity only. Replace ONLY two ordinary fields with one 35-second HP sample per completed seven-piece previous and matched-tier loadout. Do not add these corrections to alt96 or field-estimate outputs. No equipped-set acquisition time, character-level DPS inference, manual timing claim or confidence interval.',notes:['Tested full crafted tier gear with prepared skill allocations. Unspent SP vary by career. Druid garden and rain skill logic subsequently changed.','Ordinary HP estimates count co-op passage and boss time separately. The sample includes movement and waiting while hunting. XP bonuses at kills 20 and 40 are already in the quest ledger.','Increment for six sets of gathered components is gathering action time only, and only if all three materials are separately collected once per region. Do not charge equipment time twice.'],sample:{build:sample.build,n:sample.samples.length,seconds:r(sample.seconds),wall:r(sample.wall)},included:{portalSec:knobs.portalSec[1],managePerStop:knobs.manageSec[1],latePrepMinutes:r(6*knobs.equipmentStops[1]*knobs.manageSec[1]/60),allPrepMinutes:r((10*knobs.equipmentStops[1]+2*knobs.extraPromotionStops[1])*knobs.manageSec[1]/60)},optional:{oneSetSeconds:pickupSec,sixSetsSeconds:r(6*pickupSec),sixSetsWithGatherTool1Seconds:r(6*(duration[1]+duration[2]+duration[3]/1.2))},rows},null,2));
