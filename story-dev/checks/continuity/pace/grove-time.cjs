'use strict';
// Run with node grove-time.cjs from any working directory. Travel samples include
// the portal loads, pauses on the path and time spent landing after a jump.
// No time is added for a second reading, wrong moves or looking for entrances.
const path=require('node:path'),vm=require('node:vm'),fs=require('node:fs');
const samples=require('./grove-sample.json'),prior=require('./twins-time.json');
const context={};context.window=context;vm.createContext(context);
for(const name of ['last-leaf','memory-groves']){
 const file=path.join(__dirname,'../../../dist/events',name+'.js');
 vm.runInContext(fs.readFileSync(file,'utf8'),context,{filename:name});
}
function estimate(samples,prior,groves,writer){
 const jobs={warrior:'darkKnight',mage:'elementalMaster',archer:'shadowArcher',fighter:'qigong'};
 const result={},round=n=>+n.toFixed(1);
 if(samples.length!==6||samples.some((m,i)=>m.c!==i||![m.enterMs,m.gatherMs,m.backMs].every(q=>q>0)))throw Error('incomplete movement data');
 const pathSec=samples.reduce((sum,m)=>sum+m.enterMs+m.gatherMs+m.backMs,0)/1000;
 const {cps,advance}=prior;
 for(const [job,secondJob] of Object.entries(jobs)){
  const records=samples.map(({c})=>({step:3,claimed:true,reply:c%2}));
  const hero={job,secondJob,story:{journal:{finale:{groves:records}}}};
  const pages=records.flatMap((_,c)=>groves.pages(hero,c)[0].lines.flat());
  const lines=pages.concat(writer.lines(groves.ending(hero)));
  const chars=lines.reduce((n,r)=>n+r.line.length,0);
  const readSec=chars/cps+advance*lines.length;
  const minutes=(readSec+pathSec)/60;
  const base=prior.jobs[job].withTwins;
  result[job]={secondJob,lines:lines.length,chars,readSec:round(readSec),before:base,extra:round(minutes),includingGroves:round(base+minutes)};
 }
 return {cps,advance,pathSec:round(pathSec),jobs:result};
}
console.log(JSON.stringify(estimate(samples,prior,context.LeafGroves,context.LastLeaf),null,2));
