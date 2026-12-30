'use strict';
// Four paths, all using native thresholds and credits. Do not extrapolate
// a 29th-level field sample to earlier chapters or to boss and travel time.
const fs=require('node:fs'),assert=require('node:assert/strict'),cp=require('node:child_process'),path=require('node:path');
const shots={...require('../maren/rank5.json').results,...require('./melee29.json').results};
const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'leaf-time-'));
const r=x=>Math.round(x*100)/100;
for(const route of ['main','reports','escorts','practice']){
 const main=route==='main',escort=route==='escorts'||route==='practice',file=path.join(dir,route+'.json');
 const env={...process.env,WAYBOARD:route==='practice'?'1':'0',MAIN_JOURNEY:main?'1':'0',FIRST_ROUTE:'skill',ESCORT:escort?'1':'0',EARLY_REPORT:escort?'1':'0',OUTPUT:file};
 cp.execFileSync(process.execPath,['--expose-internals',path.join(__dirname,'audit.cjs')],{env,stdio:['ignore','ignore','inherit']});
 const {inputs,jobs}=JSON.parse(fs.readFileSync(file,'utf8'));
 for(const [job,{e,arr,cases}]of Object.entries(jobs)){
  const p=cases.base,g=e.training29,s=shots[job]?.last,prior=g.kills/inputs.lowKpm[job];
  assert(g.kills<=e.extra.at(-1));assert(g.remaining>=0&&g.remaining<=3200);
  assert(s?.level===29&&s.wall>=300&&s.xp>0);
  const estimate=g.remaining*s.wall/(60*s.xp);
  const log={route,job,oath:{...e.oath,minutes:r(p.byPart.earlyOath)},minutes:r(p.minutes),fast:r(cases.fast.minutes),slow:r(cases.slow.minutes),
   zones:Object.fromEntries(Object.entries(p.byZone).map(([k,n])=>[k,r(n)])),
   ...(route==='practice'?{board:e.board,practiceTime:r(p.byPart.earlyPractice),carry:e.carry}:{}),field30:e.extra.at(-1),before30:g,beforeEachBoss:arr.map(row=>row.extra),
   elites:arr.map(x=>x.elites),sample:{rate:r(s.xp*60/s.wall),previous29:r(prior),field29:r(estimate),revised:r(p.minutes-prior+estimate)}};
  console.log('PACE47',JSON.stringify(log));
 }
}
