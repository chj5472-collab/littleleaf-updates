'use strict';
// LEAF_TEST_DIST=<v1.0.675 resources/dist> node catch-up.cjs [--entry mage|all]
// JSON on stdout only. --entry exports a patch for the isolated test character
// prepared by village-offers.cjs, never an entire save or a numeric map index.
// Normal mode recomputes audit.cjs with FIRST_ROUTE=skill, MAIN_JOURNEY=1
// and no wayboard. The launch amounts used for fast --entry are checked there.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../../..');
const {world,journey,nativeXP,flush}=require(root+'/second-sim.cjs');
const {hist}=require('./inputs.json');
const warriorXP=require('./harvest.cjs').warriorEntryXP();
const expected={warrior:268,mage:1065,archer:1089,fighter:1082};
const startXP=job=>job==='warrior'?warriorXP:hist.carry.mage;
const clone=v=>JSON.parse(JSON.stringify(v));
const here=c=>c.MAPS[c.p.map];
const sum=rows=>rows.reduce((n,r)=>n+r.reward.xp,0);
function gap(c){
 let n=-c.p.xp;
 for(let i=c.p.level;i<30;i++)n+=c.xpToNextLevel(i);
 for(let i=30;i<c.p.level;i++)n-=c.xpToNextLevel(i);
 return n;
}
function init(job){
 const c=world(job);nativeXP(c);c.p.xp=startXP(job);c.save=()=>true;return c;
}
async function arrive(job){
 const c=init(job),route=await journey(c,0,{circuit:true,survey:false,train:false});
 const p=c.p,j=c.LeafJobChapters,key=j.active().key,trainingField=j.active().current().training;
 assert.equal(here(c).storyId,key);assert(j.active().current().promotion);
 assert.equal(c.LeafRoads.trainingKills(c.Story.ids[trainingField]),expected[job]);
 assert(!p.story.journal.surveys&&!p.story.journal.wayboard&&!p.story.journal.dispatch);
 const {pilgrimage,routeCarry,firstOath}=p.story.journal;
 const journal={pilgrimage,routeCarry,firstOath};
 // Only main chapter engine kills are counted here (warrior since Lv.25).
 const entry=clone({job,key,level:p.level,xp:p.xp,kills:p.kills,monsterBook:p.story.monsterBook,journal,trainingField});
 return {c,route,entry};
}
// Use game interaction, solver, validation and payment paths. Simulate only
// the display loop and first dialogue choice. No synthetic quest rewards.
function activate(c){
 for(const file of ['gear/materials','events/guild','events/life','events/wayboard','events/dispatch',
  ...(c.p.job==='warrior'?[]:['events/dispatch-'+c.p.job])]){
  vm.runInContext(fs.readFileSync(path.join(root,'dist',file+'.js'),'utf8'),c,{filename:file});
 }
 const puzzles=[];
 c.StoryEvents.play=async steps=>{
  for(const s of steps)if(s.type==='choice')s.select(0);
  return 'complete';
 };
 c.LeafEpisodes={open:async(id,{episode},valid,_,{scene})=>{
  const env={job:c.p.job,key:'Space',time:1,elapsed:.1,prev:null,advised:true,action:''};
  const arrows={'←':'left','→':'right','↑':'up','↓':'down'},actions=[];
  let s=scene.initial(env);
  for(let n=0;n<160;n++){
   assert(valid(),id);
   const hint=scene.advice?null:scene.hint(s,env);
   const action=scene.advice?scene.advice(s):hint.startsWith(env.key)?'use':arrows[hint[0]];
   assert(action,id+' '+hint);actions.push(action);
   const next=clone(s),result=scene.act(next,action,env);
   assert(!scene.valid||scene.valid(next),id);
   episode.state=clone(next);episode.won=!!result?.won;
   if(episode.won){puzzles.push({id,actions});return true}
   env.prev=s;env.action=action;s=next;
  }
  throw Error('Could not finish '+id);
 }};
 return puzzles;
}
async function recover(job){
 const {c,route,entry}=await arrive(job),{key,trainingField}=entry;
 const puzzles=activate(c),{p,LeafJobChapters:j,LeafRoads:r,LeafWayboard:b,LeafDispatch:d}=c;
 const steps=[],states=[],start=gap(c),field=c.Story.ids[trainingField];
 const walk=map=>{route.walk(map);steps.push({map,action:'portal'})};
 const note=phase=>{
  const left=gap(c),kills=r.trainingKills(field),guide=j.log().find(q=>q.id==='vow:'+key)?.oathPlan;
  if(left>0){
   assert.equal(guide?.left,left);assert.equal(guide?.huntOnly,kills);
   assert.equal(guide?.kills,r.trainingKills(field,guide.immediate+guide.local));
  }else{assert.equal(kills,0);assert(!guide)}
  states.push({phase,level:p.level,xp:p.xp,paid:start-left,left:Math.max(0,left),surplus:Math.max(0,-left),kills});
 };
 const talk=async(action,x,rows=[])=>{
  const before=gap(c),amount=sum(rows),map=here(c).storyId;
  assert(Number.isFinite(x));Object.assign(p,{x,y:c.GROUND});
  assert(r.talk(),map+' '+action+' '+x);await flush();
  assert.equal(before-gap(c),amount,action+' wrong receipt');
  steps.push({map,action,x,amount,ids:Array.from(rows,t=>t.id)});
 };
 note('main');assert.equal(states[0].kills,expected[job]);
 const desk=j.archive();
 assert.equal(desk.mark,'sideOffer');await talk('acceptNotes',desk.x);
 const ready=j.archive().ready;
 assert.equal(ready.length,job==='warrior'?2:8);
 assert(ready.every(t=>/:0$|:3$/.test(t.id)));
 await talk('reportNotes',desk.x,ready);assert(!j.archive().ready.length);note('maren');
 // Work the board before leaving town, so a warrior can stop immediately.
 for(let i=0;p.level<30&&b.spot();i++){
  assert(i<4);const site=b.spot(),row=b.log().find(t=>!t.claimed);
  assert.equal(site.i,i);assert.equal(site.mark,'sideOffer');
  await talk('board'+(i+1),site.x);
  assert.equal(b.spot().mark,'report');await talk('reportBoard',site.x,[row]);
  assert(b.log().find(t=>t.id===row.id).claimed);note('board'+(i+1));
 }
 const townOnly=states.at(-1),localReceipt={};
 if(p.level<30){
  const person=d.client(key);assert(person&&person.mark==='sideOffer');
  await talk('acceptDispatch',person.x);assert(d.client(key).book);
  const fields=c.MAPS.filter(m=>m?.journey?.key===key&&m.journey.i>=1&&m.journey.i<=5)
   .sort((a,b)=>a.journey.i-b.journey.i);
  assert.equal(fields.length,5);
  let gathered=0;
  for(const map of fields){
   walk(map.storyId);
   if(map.journey.story){
    const site=j.archive();assert.equal(site.name,'푸른 탁본');
    await talk('rubbing',site.x);assert(!j.archive());continue;
   }
   const site=d.spot();assert(site?.field);
   await talk('dispatch'+site.field.i,site.x);assert(site.book.marks[site.field.i]?.won);
   if(gathered<2){
    const node=r.gatherNodes(map).at(-1);
    await talk('gather',node.x);
    for(let n=0;n<24;n++)r.tick(.25);
    assert(p.story.gathering?.cooldowns?.[node.id],node.id);gathered++;
   }
  }
  assert.equal(gathered,2);
  for(const map of fields.slice(0,-1).reverse())walk(map.storyId);
  walk(key);
  const surveys=j.archive().ready,errands=d.log().filter(t=>t.status==='ready');
  assert.equal(surveys.length,2);assert.equal(errands.length,4);
  assert(surveys.every(t=>t.id.startsWith('survey:'+key+':')&&/:1$|:2$/.test(t.id)));
  assert.equal(gap(c),townOnly.left);
  localReceipt.survey=sum(surveys);localReceipt.dispatch=sum(errands);
  await talk('reportLocal',j.archive().x,surveys);note('localSurvey');
  assert(!j.archive().ready.length);
  await talk('reportDispatch',person.x,errands);note('dispatch');
  assert(d.log().every(t=>t.claimed));
 }
 p.x=here(c).width/2;steps.push({map:key,action:'atMentor',x:p.x});
 assert.equal(p.level,30);assert(j.promotionReady());assert.equal(here(c).storyId,key);
 assert.equal(p.kills,entry.kills);
 assert.deepEqual(clone(p.story.journal.pilgrimage),entry.journal.pilgrimage);
 assert.deepEqual(clone(p.story.monsterBook),entry.monsterBook);
 assert.equal(steps.reduce((s,t)=>s+(t.amount||0),0),states.at(-1).paid);
 return {job,key,town:here(c).name,trainingField,main:states[0].kills,maren:states[1].kills,
  townOnly:townOnly.kills,remaining:states.at(-1).kills,portals:steps.filter(t=>t.action==='portal').length,
  localReceipt,states,steps,puzzles};
}
async function compare(){
 const env={...process.env,OUTPUT:'-',MAIN_JOURNEY:'1',FIRST_ROUTE:'skill',WAYBOARD:'0',PACE_LEGACY:'0',PASSAGE_RUN:'full',ESCORT:'0',EARLY_REPORT:'0'};
 const audit=JSON.parse(require('node:child_process').execFileSync(process.execPath,
  ['--expose-internals',path.join(__dirname,'audit.cjs')],{env,encoding:'utf8',maxBuffer:5e6}));
 const results={};
 for(const job of Object.keys(expected)){
  assert.equal(startXP(job),job==='warrior'?audit.inputs.grain.xp:audit.inputs.launchXP);
  assert.equal(audit.jobs[job].e.extra.at(-1),expected[job]);
  results[job]=await recover(job);
 }
 return {assumptions:[
  'Main quest simulation through the final Lv.30 report desk, before the promotion. Warrior training includes the recommended Lv.19 hedgehogs and the Ashgate route to Lv.25.',
  'Forecast uses native trainingKills with final-field spawn order and XP carry. No additional combat in the recovery route.',
  'Isolated normal quest ledger. NPC interactions, portals, gathering, puzzle steps, and receipts use game logic. Dialogue and puzzle screens are simulated. No elapsed or survival measurement.',
  'No optional reports, rubbing or gathering before the desk. No gear required for basic gathering. Worn out equipped tools must be repaired.',
  'Stops at Lv.30 without claiming the promotion. No previous-town revisits and no second boss kill.'
 ],results};
}
async function mainRoute(){
 const [, ,mode,arg]=process.argv;
 if(mode==='--entry'){
  assert(arg==='all'||Object.hasOwn(expected,arg),'Specify warrior, mage, archer, fighter or all');
  if(arg!=='all')return (await arrive(arg)).entry;
  const entries={};for(const job of Object.keys(expected))entries[job]=(await arrive(job)).entry;
  return entries;
 }
 assert(!mode,'Usage: node catch-up.cjs [--entry mage|all]');
 return compare();
}
mainRoute().then(data=>console.log(JSON.stringify(data,null,2))).catch(err=>{console.error(err);process.exitCode=1});
