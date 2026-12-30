// Windows Node: set LEAF_TEST_DIST to the verified resources/dist, then
// node story-dev/checks/continuity/pace/recover.cjs
// Browser-free XP ledger. No character saves, injected kills or time estimates.
'use strict';
const assert=require('node:assert/strict');
const {world,nativeXP,journey,flush}=require('../../../second-sim.cjs');
const {hist}=require('./inputs.json');
const warriorXP=require('./harvest.cjs').warriorEntryXP();
assert(process.env.LEAF_TEST_DIST,'Set LEAF_TEST_DIST to the verified resources/dist directory');
const jobs=['mage','archer','fighter','warrior'];
const state=c=>[c.p.level,c.p.xp];
const surveyBook=c=>c.p.story.journal.surveys||{};
const routes=c=>Array.from(c.LeafJobChapters.paths[c.p.job]);
const stamp=c=>JSON.stringify([c.p.story.journal.pilgrimage,c.p.story.monsterBook,c.p.kills]);
function absolute(c){
 let n=c.p.xp;
 for(let level=10;level<c.p.level;level++)n+=c.xpToNextLevel(level);
 return n;
}
function setup(job){
 const c=world(job);
 nativeXP(c);
 // Same starting points as audit.cjs MAIN_JOURNEY=1. The warrior enters
 // the shared chapter engine at Lv.25 after the main-only harvest.
 c.p.xp=job==='warrior'?warriorXP:hist.carry.mage;
 return c;
}
async function talk(c){
 assert.equal(c.LeafJobChapters.archive()?.x,1070);
 c.p.x=1070;
 assert(c.LeafRoads.talk(),'Maren town interaction was not consumed');
 await flush();
}
function training(c){
 return {survey:false,trainingCap:3000,get train(){return !!c.LeafJobChapters.active()?.current()?.promotion}};
}
// Independent expectation from each chapter's own bestiary and reward levels.
// No gathering, rubbing or regional dispatch is performed on this route.
function expected(c,key){
 const plan=c['Leaf'+key[0].toUpperCase()+key.slice(1)].plan();
 const ids=Object.keys(plan.enemies),level=plan.rows[0].level;
 const killed=id=>(c.p.story.monsterBook?.entries?.[key+'/'+id]?.kills||0)>0;
 const species=ids.slice(0,-1).filter(killed).length;
 assert(species>=4,key+' did not see four species');
 assert(killed(ids.at(-1)),key+' missing boss kill');
 const paid={0:Math.round(c.xpToNextLevel(level)*.2),3:Math.round(c.xpToNextLevel(level+4)*.2)};
 return {key,species,paid,xp:paid[0]+paid[3]};
}
function checkReceipts(c,row,paid){
 const book=surveyBook(c)[row.key];
 assert(book,'survey not accepted: '+row.key);
 assert.deepEqual(JSON.parse(JSON.stringify(book.paid)),paid?row.paid:{},row.key+' wrong receipts');
 const list=c.LeafJobChapters.log();
 for(let i=0;i<4;i++){
  const id='survey:'+row.key+':'+i, q=list.find(v=>v.id===id);
  const earned=i===0||i===3;
  assert.equal(q?.status,earned?(paid?'completed':'ready'):'active',id);
  if(earned)assert.equal(q.reward.xp,row.paid[i],id);
 }
}
async function recover(c){
 const j=c.LeafJobChapters,keys=routes(c),journal=surveyBook(c);
 assert(j.active()?.current()?.promotion&&c.p.level<30);
 assert.equal(c.MAPS[c.p.map].storyId,keys.at(-1));
 const expectedRows=keys.map(key=>expected(c,key));
 const initial=stamp(c),start=absolute(c),before=state(c);
 const missing=expectedRows.filter(r=>!journal[r.key]);
 const unpaid=expectedRows.filter(r=>!journal[r.key]?.paid?.[3]);
 assert(missing.length>0);
 await talk(c);
 assert.equal(absolute(c),start,'accepting must not pay');
 c.p.story=JSON.parse(JSON.stringify(c.p.story));
 assert.deepEqual(Object.keys(surveyBook(c)).sort(),keys.slice().sort(),'All completed chapters must be accepted');
 for(const r of expectedRows)checkReceipts(c,r,!unpaid.includes(r));
 const xp=unpaid.reduce((s,r)=>s+r.xp,0);
 await talk(c);
 assert.equal(absolute(c)-start,xp,'XP must include only ready, unpaid rows');
 c.p.story=JSON.parse(JSON.stringify(c.p.story));
 for(const r of expectedRows)checkReceipts(c,r,true);
 await talk(c);
 assert.equal(absolute(c)-start,xp,'repeated report paid twice');
 assert.equal(stamp(c),initial,'Maren changed a chapter, codex or kill total');
 for(const r of expectedRows)checkReceipts(c,r,true);
 return {before,after:state(c),accepted:missing.length*4,reported:unpaid.length*2,xp,regions:expectedRows};
}
async function compare(job){
 const a=setup(job),b=setup(job);
 const normal=await journey(a,0,training(a));
 assert.equal(a.p.level,30);
 assert.deepEqual(Object.keys(surveyBook(a)),[]);
 // Lv.30 no longer offers cross-region recovery, even in the last town.
 await talk(a);
 assert.deepEqual(Object.keys(surveyBook(a)),[routes(a).at(-1)]);
 let result;
 // Bit 4 only enables the post-report hook in second-sim. Branch bits 1
 // and 2 stay clear, preserving the control's target and inspection order.
 const changed=await journey(b,4,{survey:false,trainingCap:3000,
  get train(){return !!b.LeafJobChapters.active()?.current()?.promotion},
  async reload(){
   if(!result&&b.LeafJobChapters.active()?.current()?.promotion){
    assert.deepEqual(Object.keys(surveyBook(b)),[]);
    result=await recover(b);
   }
  }
 });
 assert(result);
 assert.deepEqual(result.before,normal.beforeTraining.at(-1));
 assert.deepEqual(changed.beforeTraining.at(-1),result.after);
 assert.equal(b.p.level,30);
 assert.equal(normal.kills-normal.extra.at(-1),changed.kills-changed.extra.at(-1));
 assert(changed.extra.at(-1)<normal.extra.at(-1));
 return {job,entryXP:job==='warrior'?warriorXP:hist.carry.mage,
  chapterEnd:normal.beforeTraining,questKillsIncludingBosses:normal.kills-normal.extra.at(-1),
  ...result,extraWithout:normal.extra.at(-1),extraWith:changed.extra.at(-1),
  savedKills:normal.extra.at(-1)-changed.extra.at(-1),carry:[normal.levels.at(-1)[1],changed.levels.at(-1)[1]]};
}
// Compute an alternative with only the final district's unfinished activities.
// The movement of the map cursor is checked separately in wayboard-play.cjs.
// Here the optional field contracts are a projection from the game's own Q rows.
async function localOption(job){
 const c=setup(job),fs=require('node:fs'),vm=require('node:vm');
 for(const id of ['wayboard','dispatch',...(job==='warrior'?[]:['dispatch-'+job])])
  vm.runInContext(fs.readFileSync(__dirname+'/../../../dist/events/'+id+'.js','utf8'),c);
 c.LeafEpisodes={};
 const route=await journey(c,0,{survey:false}),keys=routes(c),hub=keys.at(-1);
 const amount=rows=>rows.reduce((n,r)=>n+r.reward.xp,0);
 const atGate=state(c),last=keys.at(-1);
 const api=c.LeafJobChapters,road=c.LeafRoads;
 const after=await recover(c);
 const initial=absolute(c);
 const notes=api.log().filter(r=>r.id.startsWith('survey:'+hub+':')&&!r.claimed);
 assert.equal(notes.length,2);
 const fields=c.LeafDispatch.log();assert.equal(fields.length,job==='warrior'?0:4);
 const drill=c.LeafWayboard.estimate(),n=job==='warrior'?2:4;
 assert.equal(drill,Array.from({length:n},(_,i)=>Math.round(c.xpToNextLevel(30-n+i)*.2)).reduce((a,b)=>a+b,0));
 const required=Array.from({length:30-c.p.level},(_,i)=>c.xpToNextLevel(i+c.p.level)).reduce((a,b)=>a+b,0)-c.p.xp;
 if(job!=='warrior'){
  const {pack}=c.LeafDispatch.client(last);
  c.p.story.journal.dispatch={[last]:{marks:{[pack.fields[0].i]:{won:true}},paid:{}}};
  const q=c.LeafDispatch.log().find(r=>r.status==='ready');
  assert(q&&q.map===c.p.map&&q.description.includes('보고')&&!q.description.includes('조사.'));
  const remote=c.MAPS[c.p.map],names=road.info(remote).npcs;
  assert(names.includes('[보고] '+pack.npc));
  delete c.p.story.journal.dispatch;
  assert(!road.info(remote).npcs.includes('[보고] '+pack.npc));
  for(let i=keys.length-2;i>=0;i--)route.walk(keys[i]);
  const field=(key,i)=>c.MAPS.find(m=>m?.journey?.key===key&&m.journey.i===i).storyId;
  const first=keys[0],town=c.MAPS[c.p.map],survey=c.p.story.journal.surveys[first];
  survey.copy=true;
  for(let i=1;i<=6;i++){
   route.walk(field(first,i));
   const row=api.log().find(q=>q.id==='survey:'+first+':2');
   assert.equal(row.status,'ready');assert.equal(row.map,c.Story.ids[first]);
   for(const goal of [remote,town]){
    const gate=road.routeGate(goal);
    assert(gate);assert.equal(gate.x,i===6?150:c.MAPS[c.p.map].width-150);
   }
  }
  route.walk(first);
  for(const k of keys.slice(1))route.walk(k);
  assert(c.p.level<29);
  for(let i=1;i<=5;i++){
   route.walk(field(last,i));
   assert.equal(road.routeGate(remote).x,i<4?c.MAPS[c.p.map].width-150:150);
  }
  route.walk(field(last,6));route.walk(last);
 }
 assert.equal(initial,absolute(c));
 const margin=drill+amount(notes)+amount(fields)-required;
 return {job,atGate,recorded:after.xp,remainingAfterRecords:required,fieldRequests:amount(fields),
  localRubbingAndGather:amount(notes),drill,margin,extraTo30:Math.max(0,-margin)};
}
async function localChecks(){
 // Before the last town's first report, previous towns forward only documented notes.
 const a=setup('mage'),last=a.LeafJobChapters.paths.mage.at(-1);
 let visited=false;
 await journey(a,0,{survey:false,async start(q){
  if(q.id!=='vow:'+last+':0')return;
  const x=a.p.x;
  await talk(a);
  const keys=routes(a),ready=a.LeafJobChapters.archive().ready;
  assert.deepEqual(Object.keys(surveyBook(a)).sort(),keys.slice().sort());
  assert.deepEqual(Array.from(ready,r=>r.id).sort(),
   keys.slice(0,-1).flatMap(k=>['survey:'+k+':0','survey:'+k+':3']).sort());
  assert.equal(a.LeafJobChapters.archive().across,false);
  a.p.x=x;visited=true;
 }});
 assert(visited);
 // The first town has no earlier records and pays only its own two reports.
 // Returning to the last town must not re-award those receipts.
 const b=setup('mage'),route=await journey(b,0,{survey:false});
 const towns=routes(b),previous=towns[0];
 function back(t){for(const key of towns.slice(0,-1).reverse())t.walk(key)}
 function onward(t){for(const key of towns.slice(1))t.walk(key)}
 back(route);
 const row=expected(b,previous),before=absolute(b);
 await talk(b);
 assert.deepEqual(Object.keys(surveyBook(b)),[previous]);
 checkReceipts(b,row,false);
 await talk(b);
 assert.equal(absolute(b)-before,row.xp);
 checkReceipts(b,row,true);
 onward(route);
 const res=await recover(b);
 assert.equal(res.reported,6);
 // A single older signature, with only 1 EXP left to 30. Signing the remaining
 // ledgers has to precede every payment, because the next report closes the desk.
 const c=setup('mage'),walked=await journey(c,0,{survey:false});
 back(walked);await talk(c);onward(walked);
 c.p.level=29;c.p.xp=c.xpToNextLevel(29)-1;
 assert.equal(c.LeafJobChapters.archive().mark,'sideOffer');
 const mixed=await recover(c);
 assert.equal(mixed.accepted,12);assert.equal(mixed.reported,8);
 assert.equal(mixed.xp,res.xp+row.xp);assert.equal(c.p.level,30);
 return {beforeFinalReport:true,otherTown:true,creditedEarlier:row.xp,remainingXP:res.xp,
  oneXPto30:{accepted:mixed.accepted,reported:mixed.reported,xp:mixed.xp,after:mixed.after}};
}
(async()=>{
 const results=[];
 for(const job of jobs){
  results.push(await compare(job));
  console.log('LOCALOPTION '+JSON.stringify(await localOption(job)));
 }
 console.log(JSON.stringify({route:'main → late Maren reports only',results,scope:await localChecks()},null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
