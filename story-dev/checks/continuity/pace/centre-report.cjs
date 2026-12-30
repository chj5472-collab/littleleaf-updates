'use strict';
// After centre-lane.cjs: node checks/continuity/pace/centre-report.cjs "$OUTPUT"
// Accepts one or more directories so two serial pairs can be combined.
// Refuse ambiguous or partial results. Write only the report to stdout.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const dirs=process.argv.slice(2);
if(!dirs.length&&process.env.OUTPUT)dirs.push(process.env.OUTPUT);
assert(dirs.length,'Provide sample directory');
const round=n=>+n.toFixed(2),mean=a=>a.reduce((sum,x)=>sum+x,0)/a.length;
const careers={warrior:'darkKnight',mage:'druid',archer:'shadowArcher',fighter:'qigong'};
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const traces={};
let region;
function measure(job){
 const name=job+'-58',matching=dirs.filter(d=>fs.existsSync(path.join(d,name+'-sample.json')));
 assert.equal(matching.length,1,'Missing or duplicate '+name);
 const prefix=path.join(matching[0],name);
 const {errors,state,build}=read(prefix+'.json'),s=read(prefix+'-sample.json');
 assert.equal(s.job,job);assert.equal(build.second,careers[job]);
 assert.equal(s.start,58);assert.equal(state.area,'finale_5_3');assert(s.seconds>=116&&s.seconds<=120);
 assert.equal(s.region.base,6238);assert.equal(s.region.slots,32);
 if(region)assert.deepEqual(s.region,region);else region=s.region;
 assert.deepEqual(errors,[]);assert(state.hp>0);
 assert.deepEqual(build.thresholds,[8275,8450,190]);
 assert.equal(build.firstRanks.length,6);assert(build.firstRanks.every(([,r,cap])=>r===10&&r===cap));assert.equal(build.sp,0);
 assert.equal(build.items.length,7);assert(build.items.every(v=>v.grade===2));
 assert.equal(build.stats.vigor,41);assert.equal(Math.max(...Object.values(build.stats)),103);
 const hits=state.hits,trace=traces[job]=build.trace;
 // Crow Strike launches the archer, and Moon Hunt moves to up to five
 // targets. These are real skill movements, not inputs from the driver.
 assert(trace.length>0&&trace[0][2]===state.ground,'Invalid starting floor');
 const groundPct=round(100*trace.filter(v=>v[2]===state.ground).length/trace.length);
 assert.equal(hits.length,s.kills);assert.equal(hits.reduce((n,m)=>n+m.max,0),s.taken);
 assert.equal(hits.filter(m=>m.echo).length,s.echo);assert.equal(hits.filter(m=>!m.echo&&m.elite).length,s.elite);
 assert.equal(hits.reduce((n,m)=>n+m.xp,0),s.xp);
 assert.equal(s.xp,39*(s.kills-s.elite-s.echo)+64*s.elite+117*s.echo);
 assert.equal(s.points,Math.min(190,s.kills+2*s.echo));
 const award=1655*((s.kills>=20)+(s.kills>=40)+(s.points>=190));
 assert.equal(s.xp+award,s.total);
 assert.equal(s.total,state.total);assert.equal(s.level,state.level);
 const rate=n=>round(60*n/s.seconds);
 return {job,second:build.second,build:s.build,initialPower:round(build.power),unspentSecondSP:build.sp2,
  seconds:round(s.seconds),wallSeconds:round(s.wall),kills:s.kills,elite:s.elite,captain:s.echo,upper:s.upper,patrolPoints:s.points,
  killXP:s.xp,oneOffXP:award,level:s.level,killsPerMin:rate(s.kills),killXPPerMin:rate(s.xp),
  enemyHPPerMin:rate(s.taken),potions:{hp:s.hp,mp:s.mp,mixed:s.mixed},
  groundPct,meanTargetErrorPx:round(mean(trace.map(v=>Math.abs(v[1]-v[3]))))};
}
const results=Object.keys(careers).map(measure);
const positions=[];
for(const [i,x] of Object.keys(careers).entries())for(const y of Object.keys(careers).slice(i+1)){
 const differences=[];
 for(const [sec,px] of traces[x]){
  if(sec<8)continue;
  const q=traces[y].reduce((a,b)=>Math.abs(a[0]-sec)<Math.abs(b[0]-sec)?a:b);
  if(Math.abs(q[0]-sec)<=.35)differences.push(Math.abs(q[1]-px));
 }
 assert(differences.length>0);
 positions.push(round(mean(differences)));
}
const pace=results.map(r=>r.killXPPerMin);
console.log(JSON.stringify({
 field:region,conditions:'Lv58, zero XP, 103 primary and 41 vigor, six first skills at rank 10, seven grade-2 crafted pieces. Ground sweep x1460–2260, period 27s after 8s travel. Serial Chromium, keyboard inputs, no jump key. Skill-driven movement is allowed.',
 scope:'One sample per job. Rates use game time. Kill XP excludes ecology and patrol bonuses. Crafted options, spawns, skill priorities and spare second-job SP differ. The patrol follows a shared x target. groundPct measures sampled player positions at ground level. No gearing or travel time.',
 results,comparison:{maxKillXpRateRatio:round(Math.max(...pace)/Math.min(...pace)),pairwiseMeanDistancePxRange:[Math.min(...positions),Math.max(...positions)]}
},null,2));
