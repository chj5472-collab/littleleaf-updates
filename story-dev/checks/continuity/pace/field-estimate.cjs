'use strict';
// Re-price only the directly sampled fights. Use calculated route HP, not
// repeated hunt simulations. 'wall' includes contention of parallel browsers.
const fs=require('node:fs'),assert=require('node:assert/strict'),cp=require('node:child_process'),path=require('node:path');
const {jobs:roles,samples}=require('./field-samples.json');
const ledge=require('./follow-ledge.json').runs;
const previous=require('../return-journey/duels.json').battles;
const training={...require('../maren/rank5.json').results,...require('./melee29.json').results};
const bosses=require('./visible-keepers.json');
const sum=a=>a.reduce((n,v)=>n+v,0),r=n=>+n.toFixed(2);
const rows=[];
assert.equal(samples.length,24);
for(const job of roles){
 const runs=samples.filter(v=>v.job===job);
 assert.deepEqual(runs.map(v=>v.start),[37,38,47,48,57,58]);
 for(const v of runs){
  assert.equal(30+v.c*5+v.stage,v.start);assert.equal(v.region.min,v.start);
  assert(v.wall>0&&v.seconds>=25&&v.seconds<27&&v.kills>0&&v.xp>0&&v.taken>0);
  // Elite HP rounds once after scaling. Reconstruct before rounding.
  const n=v.start-30,raw=(390+n*25+n*n*.95)*(2.3+.22*v.c);
  assert.equal(v.region.base,Math.round(raw));
  assert.equal(v.region.base*(v.kills-v.elite)+Math.round(raw*1.65)*v.elite,v.taken);
  assert.equal(v.echo,0);assert.equal(v.level,v.start);
 }
}
const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'leaf-route-'));
try{
 for(const route of ['main','passages','reports','escorts','practice']){
  const skip=route==='main',main=skip||route==='passages',escort=route==='escorts'||route==='practice',file=path.join(dir,route+'.json');
  const env={...process.env,PASSAGE_RUN:skip?'skip':'full',WAYBOARD:route==='practice'?'1':'0',MAIN_JOURNEY:main?'1':'0',FIRST_ROUTE:'skill',ESCORT:escort?'1':'0',EARLY_REPORT:escort?'1':'0',OUTPUT:file};
  cp.execFileSync(process.execPath,['--expose-internals',path.join(__dirname,'audit.cjs')],{env,stdio:['ignore','ignore','inherit']});
  const {inputs,jobs}=JSON.parse(fs.readFileSync(file,'utf8'));
  for(const [job,{e,arr,cases}]of Object.entries(jobs)){
   const p=cases.base,g=e.training29,s=training[job].last,prior=g.kills/inputs.lowKpm[job];
   const corrected=p.minutes-prior+g.remaining*s.wall/(60*s.xp);
   const boss=bosses.find(v=>v.job===job);assert(boss?.rejoined&&boss.seconds>0);
   const finale=(boss.seconds-previous[boss.career].win.seconds)/60;
   // Approach to the exit of room 3 is already included in the portal
   // sample. Do not charge the 1940 px walk twice on the full route.
   const walk=skip?0:-6*(2400-310-150)/inputs.walk/60;
   assert(Math.abs(p.byPart.dungeonWalk-(skip?0:6*2*(2400-310-128)/inputs.walk/60))<1e-6);
   const base=corrected-walk; // retain the uncorrected historical comparison
   const run=samples.filter(v=>v.job===job);
   const parts=run.map(v=>{
    const a=arr[v.c],hp=a.hp[v.stage-1],old=hp/a.baseHP/p.rates[v.c];
    assert(hp>=0&&a.level===v.start-v.stage);
    const time=hp/v.taken*v.seconds/60,wall=hp/v.taken*v.wall/60;
    return {level:v.start,old,time,wall,delta:time-old};
   });
   if(main)assert(parts.filter(t=>t.level%5===2).every(t=>!t.old&&!t.time));
   // Recheck the short last-field sample with same-ledge targeting.
   // Keep each targeting policy separate. The crafted options can differ.
   const follow=ledge.find(t=>t.row.job===job),v=follow.row;
   assert.equal(v.start,58);assert(v.follow&&v.seconds>=25&&v.kills>0&&v.xp===v.kills*39);
   assert.equal(v.taken,v.region.base*v.kills);assert.deepEqual(follow.errors,[]);
   const ledgeMinutes=arr[5].hp[2]*v.seconds/v.taken/60;
   const change=sum(parts.map(x=>x.delta));
   const projected=corrected+change+finale;
   rows.push({route,job,baseline:r(base),minutes:r(projected),
    ifFollowingLedges:r(projected-parts[5].time+ledgeMinutes),huntDelta:r(change),walkDelta:r(walk),bossDelta:r(finale),
    ifParallelWallClock:r(projected+sum(parts.map(t=>t.wall-t.time))),
    lastField:{kills:arr[5].kills[2],levelGateExtra:arr[5].extra,minutes:r(parts[5].time),ifFollowingLedges:r(ledgeMinutes)},
    fields:parts.map(t=>({level:t.level,old:r(t.old),now:r(t.time)}))});
  }
 }
}finally{fs.rmSync(dir,{recursive:true,force:true})}
assert.equal(rows.length,20);
for(const r of rows.filter(t=>t.route==='passages')){
 const direct=rows.find(t=>t.route==='main'&&t.job===r.job);
 assert.deepEqual(r.lastField,direct.lastField);
 assert.deepEqual(r.fields,direct.fields);
 assert(r.minutes>direct.minutes);
}
console.log(JSON.stringify(rows,null,1));
