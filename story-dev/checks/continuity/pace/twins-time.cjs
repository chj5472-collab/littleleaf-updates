'use strict';
// Keep the optional route separate from the duration of the main story.
// This is wall time, including test screenshots. No extra thinking time.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const v={};v.window=v;
for(const file of ['last-leaf','twin-voices'])vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../../../dist/events/'+file+'.js'),'utf8'),v);
const base=JSON.parse(fs.readFileSync(process.env.PACE_INPUT||path.join(__dirname,'result.json'),'utf8')),{cps,advance}=base.inputs;
// Chromium 141 1280x720, druid, level 35, from first portal landing to return.
// Relative ms from twins-keys.cjs. Remove all six dialogue intervals before
// adding the actual character-specific line counts at the normal reading rate.
const sample=[["arrival",0],["start0",452],["post dialogue",2713],["gold2",16352],["post dialogue",19495],["start1",24660],["post dialogue",26964],["gold4",44541],["post dialogue",46938],["start2",54387],["post dialogue",57154],["gold7",78039],["post dialogue",81653],["arrival",84454]];
const t=sample.map(e=>e[1]);
let steps=t.at(-1);
for(let i=1;i<t.length-1;i+=2){
 assert.equal(sample[i+1][0],'post dialogue');
 steps-=t[i+1]-t[i];
}
const sum=a=>a.reduce((x,y)=>x+y,0),round=x=>Math.round(x*10)/10;
const totals={sample,steps,cps,advance,jobs:{}};
for(const [job,value] of Object.entries(base.jobs)){
 let seconds=0;
 const byChapter=v.LeafTwinVoices.entries.map((e,c)=>{
  const text=[0,1,2].flatMap(n=>['start','end'].flatMap(p=>v.LeafTwinVoices.lines(c,n,job,p)));
  const chars=sum(text.map(r=>Array.from(r.line).length)),lines=text.length,read=chars/cps+lines*advance;
  seconds+=read+steps/1000;
  return {name:e.title,chars,lines,readSec:round(read),combinedSec:round(read+steps/1000)};
 });
 const prior=value.cases.base.minutes,added=seconds/60;
 totals.jobs[job]={byChapter,before:round(prior),optional:round(added),withTwins:round(prior+added)};
 console.log(job,round(prior),round(added),round(prior+added));
}
if(process.env.OUTPUT)publish(process.env.OUTPUT,JSON.stringify(totals,null,2)+'\n');
// Never truncate an existing evidence file shared with another snapshot.
function publish(file,body){
 const tmp=file+'.'+process.pid+'.tmp';
 fs.writeFileSync(tmp,body,{flag:'wx'});
 try{fs.renameSync(tmp,file)}finally{fs.rmSync(tmp,{force:true})}
}
