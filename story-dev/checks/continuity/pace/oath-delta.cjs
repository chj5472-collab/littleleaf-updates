'use strict';
// node checks/continuity/pace/oath-delta.cjs
// Only the Lv.30 teacher scene. No world travel, first oath, menu, arrival or epilogue.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {world,flush}=require('../../../second-sim.cjs');
const read=file=>fs.readFileSync(__dirname+'/'+file,'utf8');
const text=read('text.cjs'),audit=read('audit.cjs'),chapter=read('../../../dist/events/job-chapters.js');
// Stop if the main estimator starts accounting for this scene itself.
assert.match(text,/if\(i===keys\.length-1\)lines\.push\(\.\.\.vows\[job\]\)/);
assert.equal(text.split('...vows[job]').length,2);
assert.match(audit,/earlyText:sum\(midScript\.map/);
assert(!/secondVows|secondOath|oath-delta|pledge\(/.test(text+audit),'Recheck the baseline before adding this delta');
const vows=vm.runInNewContext('('+chapter.match(/const vows=(\{[\s\S]*?\n \});/)[1]+')');
const chars=lines=>lines.reduce((n,t)=>n+[...t].length,0);
const round=n=>+n.toFixed(4);
const rate={charsPerSecond:7,advancePerPage:.55,decisionSeconds:2};
const readTime=(n,pages)=>n/rate.charsPerSecond+rate.advancePerPage*pages;

async function measure(job,prior,answer){
 const c=world(job),p=c.p,j=p.story.journal,keys=c.LeafJobChapters.paths[job],key=keys.at(-1);
 Object.assign(p,{job,level:30});
 j.pilgrimage=Object.fromEntries(keys.map(k=>[k,{step:13,count:0,seen:[]}]));
 const memory=job!=='warrior'&&prior!==null;
 if(job==='warrior'){
  // Only the presence of the receipts matters. No XP is granted in this fixture.
  j.ashgateSignals=Object.fromEntries(prior.map(id=>[id,{paid:1}]));
 }else{
  j.firstOath={job,stage:7};
  if(memory){
   j.firstTrails={[key]:{pick:prior,direct:true}};
   j.witnesses={['vow:'+key+':6']:{pick:0,hits:3}};
  }
 }
 c.loadMap(c.Story.ids[key]);
 p.x=c.MAPS[p.map].width/2+94; // Already facing the teacher at normal dialogue distance.
 let steps;
 c.StoryEvents.play=async sequence=>{
  assert(!steps);steps=sequence;
  const choices=steps.filter(s=>s.type==='choice');
  assert.equal(choices.length,1);
  choices[0].select(answer); // Replaces the pending reply in the delivered sequence.
  return 'complete';
 };
 assert(c.LeafJobChapters.promotionReady());assert(c.LeafRoads.talk());await flush();
 assert.equal(c.menuOpen,'secondJob');assert.equal(j.secondOath[job],answer);
 const lines=Array.from(steps).flatMap(s=>s.lines?.map(l=>l.line)||[]);
 assert.deepEqual(lines.slice(0,2),Array.from(vows[job]));
 assert.equal(lines.length,memory?8:6);
 const choice=steps.find(s=>s.type==='choice');
 const promptChars=chars([choice.title,choice.prompt,...choice.options]);
 const dialogueChars=chars(lines.slice(2)),pages=lines.length-2+1;
 const motionMs=steps.reduce((n,s)=>n+(s.ms||0),0);
 const seconds=readTime(promptChars+dialogueChars,pages)+rate.decisionSeconds+motionMs/1000;
 return {answer,reply:choice.options[answer],recall:lines.at(-4),dialogueChars,promptChars,pages,motionMs,
  deltaSeconds:round(seconds),deltaMinutes:round(seconds/60)};
}

(async()=>{
 const jobs={};
 for(const job of ['warrior','mage','archer','fighter']){
  const warrior=job==='warrior',history=warrior?'ashgateSignals (paid)':'firstTrails.'+world(job).LeafJobChapters.paths[job].at(-1)+'.pick';
  // First row matches the side-quest + skill route. Each other row is an alternative.
  const variants=[];
  for(const prior of warrior?[['ag_lock','ag_wall'],['ag_lock'],['ag_wall'],[]]:[1,0,null]){
   const results=[];
   for(const answer of [0,1])results.push(await measure(job,prior,answer));
   assert.equal(results[0].recall,results[1].recall);
   variants.push({prior,results});
  }
  if(warrior)assert.deepEqual(variants[0].results,variants[1].results);
  const {deltaSeconds,deltaMinutes}=variants[0].results[0];
  jobs[job]={history,excludedBaseline:{pages:2,chars:chars(vows[job])},deltaSeconds,deltaMinutes,variants};
 }
 console.log(JSON.stringify({rate,
  scope:'Lv.30 teacher scene only. Add once to earlyText + earlyEvents combined. Excludes two lines already in text.cjs.',
  reference:'FIRST_ROUTE=skill (pick 1), warrior side beacons (ag_lock precedes ag_wall), third visit 0 on non-warrior routes with a prior record, answer 0. Other variants replace this delta. Empty or null means no earlier receipt.',
  jobs},null,2));
})().catch(error=>{console.error(error);process.exitCode=1});
