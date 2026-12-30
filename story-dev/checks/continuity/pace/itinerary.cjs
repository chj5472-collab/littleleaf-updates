'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../../..');
const {setup}=require(root+'/harvest-maps.test.cjs'),{world,journey,nativeXP}=require(root+'/second-sim.cjs');
const trace=require('../new-game.json');
function setupRoute(){
 const c=setup();
 c.MAPS[0].portals=[];c.Windhaven.data.windhaven={portals:[]};c.LeafWindhaven={list:()=>[]};
 Object.assign(c.Story,{here:()=>true,shopAt:()=>null,exit:()=>undefined});
 for(const file of ['maps/harbor','events/chapter','events/consumables'])vm.runInContext(fs.readFileSync(path.join(root,'dist',file+'.js'),'utf8'),c);
 vm.runInContext('LeafHarbor.install(MAPS,Story.ids)',c);
 return c;
}
// LEAF_TEST_DIST=<original resources/dist> node itinerary.cjs
// Read-only. Compare paths with accelerated in-game traces, never their elapsed times.
const env={...process.env,OUTPUT:'-',MAIN_JOURNEY:'0',FIRST_ROUTE:'skill',WAYBOARD:'1',
 ESCORT:'1',EARLY_REPORT:'1',PASSAGE_RUN:'full',PACE_LEGACY:'0',RESCUE_SKILL:'1'};
const {inputs,jobs}=JSON.parse(require('node:child_process').execFileSync(process.execPath,
 ['--expose-internals',path.join(__dirname,'audit.cjs')],{env,encoding:'utf8',maxBuffer:5e6}));
const log=trace.warrior.road.filter(s=>s.includes(' enter ')).map(l=>l.split(' ')[3]);
const academy='caldeonAcademy',afterOath=log.indexOf(academy,log.lastIndexOf('caldeonBarracks')),
 lastAcademy=log.indexOf('dawnwall')-1;
assert.equal(log[lastAcademy],academy);
const minutes=n=>+(n*inputs.portal/60).toFixed(2);
function timing(job,portals,scrolls=0){
 // For the non-warrior routes audit.cjs already charges two hall transitions
 // in earlyOath. When substituting this route, leave that item unchanged.
 const hall=jobs[job].e.oath.lines?2:0;
 const earlyWalk=portals-hall,old=jobs[job].cases.base.earlyWalk;
 return {portals,scrolls,portalMinutes:minutes(portals),sameCostMinutes:minutes(portals+scrolls),
  auditBase:{hallAlreadyCounted:hall,previousEarlyWalk:old,replacementEarlyWalk:earlyWalk,
   deltaMinutes:minutes(earlyWalk-old),sameCostDeltaMinutes:minutes(earlyWalk+scrolls-old)}};
}
function road(stock,grind,enable=true){
 const c=setupRoute(),C=c.LeafConsumables;
 const m=id=>c.MAPS[c.Story.ids[id]],links=id=>(m(id).fieldLinks||m(id).localLinks||m(id).harvest?.links||[]).map(l=>l.to);
 function path(from,to){
  const queue=[[from]],seen=new Set([from]);
  for(const row of queue){
   if(row.at(-1)===to)return row.slice(1);
   for(const next of links(row.at(-1)))if(!seen.has(next)){
    seen.add(next);queue.push(row.concat(next));
   }
  }
  throw Error(from+' -> '+to);
 }
 c.p.story.chapter=true;
 Object.assign(c.p.story.journal.windhaven,{index:3,gatePermit:true});
 const data=c.p.story.consumables={version:1,counts:{...stock},until:{},visited:{}};
 const routes=[],blocked=[],teleports=[],planned=[],intro=[];
 let section='academy';
 function arrive(id){c.go(id);C.arrive()}
 for(let i=1;i<=afterOath;i++){
  const pair=[log[i-1],log[i]];
  (links(pair[0]).includes(pair[1])?intro:teleports).push(pair);
 }
 // First oath is taken verbatim from the log, not optimized with scrolls.
 arrive('caldeonCity');arrive(academy);
 let pos=academy,portals=intro.length,scrolls=0;
 planned.push(academy);
 function leg(q,to,kind){
  const from=pos,normal=path(from,to),moves=[];
  planned.push(...normal);
  while(pos!==to){
   const steps=path(pos,to);
   let used=false;
   if(enable&&steps.length>1&&['report','transfer','extraReturn'].includes(kind)){
    // Between distinct field objectives allow the shared 10s cooldown to expire.
    data.until.scroll=0;
    for(const id of ['return_boriyeoul','return_nearest','return_caldeon']){
     const r=C.previewReturn(id,0);
     if(r.code==='blocked'){blocked.push({pos,id});break}
     if(!r.ok||!steps.includes(r.mapId)||steps.indexOf(r.mapId)<1)continue;
     assert(C.use(id,0).ok);assert.equal(c.MAPS[c.p.map].storyId,r.mapId);
     moves.push({id,from:pos,to:r.mapId});pos=r.mapId;C.arrive();scrolls++;used=true;break;
    }
   }
   if(!used){pos=steps[0];arrive(pos);portals++;moves.push(pos)}
  }
  routes.push({section,id:q.id,npc:q.npcId,x:q.x,from,to,kind,moves});
 }
 function loop(q,extra){
  leg(q,q.field,extra?'extraHunt':'hunt');leg(q,q.home,extra?'extraReturn':'report');
 }
 const patrols=c.LeafChapter.debugPatrols(),stages=c.LeafHarvest.debugStages();
 const events=kind=>trace.warrior.road.filter(s=>s.split(' ')[2]===kind);
 const paid=events('commander').filter(s=>/paid: [1-9]/.test(s));
 assert.deepEqual(paid.map(s=>[+s.match(/from: (\d+)/)[1],s.split(' ')[3]]),
  Array.from(patrols).filter(q=>q.field&&!q.need&&!q.visit).map(q=>[q.stage,q.home]));
 assert.deepEqual(events('report').map(s=>[+s.match(/from: (\d+)/)[1],s.split(' ')[3]]),
  Array.from(stages,q=>[q.i,q.home]));
 for(const q of patrols){
  if(q.visit)continue;
  if(q.need){
   if(grind&&inputs.city.gates[q.need===13?0:1])loop(q,true);
  }else if(q.field)loop(q,false);
 }
 for(const q of stages){
  if(q.i===0)section='toBoriyeoul';
  if(q.i===1)section='boriyeoul';
  if(q.i===12)section='toAshgateViaRoad';
  if(q.i===14)section='ashgate';
  if(q.i===21)section='commanderReturn';
  c.p.level=q.level||20;
  c.p.story.journal.harvest={i:q.i,kills:0,items:0,sites:[],accepted:true,paid:[]};
  if(grind&&q.i===11&&inputs.grain.extra[0])loop({...q,field:'brookwoodTrail'},true);
  if(grind&&q.i===19&&inputs.grain.extra[1])loop({...q,field:'ag_span'},true);
  leg(q,q.home,q.i===21?'transfer':'meet');
  if(q.field)loop(q,false);
 }
 if(!grind)assert.deepEqual(planned,log.slice(afterOath,lastAcademy+1));
 assert(data.boriyeoulGift);
 const segments={oath:{portals:intro.length,scrolls:0}};
 for(const step of routes){
  const totals=segments[step.section]??={portals:0,scrolls:0};
  for(const move of step.moves)totals[typeof move==='string'?'portals':'scrolls']++;
 }
 if(stock.return_nearest>=20){
  assert(blocked.some(b=>b.pos==='ag_keep'));
  const bossExit=routes.find(r=>r.from==='ag_keep');
  assert.equal(bossExit.moves[0],'ag_span');
  assert.equal(bossExit.moves[1].to,'ashgate');
 }
 const value=counts=>Object.entries(counts).reduce((acc,[id,n])=>acc+n*C.catalog()[id].buy,0);
 assert.equal(Object.values(stock).reduce((s,n)=>s+n,0)+1,Object.values(data.counts).reduce((s,n)=>s+n,0)+scrolls);
 return {intro,teleports,routes,blocked,stock,carriedValue:value(stock),gift:1,left:data.counts,
  paidStockConsumed:value(stock)-value({...data.counts,return_boriyeoul:0}),
  segments,portals,scrolls};
}
async function chapters(job){
 const c=world(job),moves=[],quests=[];
 nativeXP(c);c.p.xp=job==='warrior'?inputs.grain.xp:inputs.launchXP;
 const here=()=>c.MAPS[c.p.map];
 await journey(c,0,{circuit:true,survey:false,travel(){
  const from=here();const ok=c.LeafRoads.portal();
  moves.push({from:from.storyId,to:here().storyId,returnBlocked:!!from.returnBlocked});return ok;
 },start(q){
  const plan=c.LeafJobChapters.active().plan();
  quests.push({id:q.id,kind:q.kind,map:here().storyId,npc:q.who,name:plan.people[q.who]});
 }});
 const live=trace[job].road;
 if(job==='warrior'){
  assert.deepEqual(moves.map(s=>s.to),log.slice(lastAcademy+1,log.indexOf('finale_0_0')));
 }else{
  // completeFirstOath deliberately checks re-entry via a redundant dock round trip.
  const test=moves.splice(3,2);
  assert.equal(test[0].to,'landing_'+job);assert.equal(test[1].to,test[0].from);
  assert.equal(moves[3].to,live[0].map);
  assert.equal(moves.length-4,live.at(-1).portals);
  assert.equal(live.at(-1).event,'promotion');
 }
 assert.equal(quests.length,job==='warrior'?13:52);
 const chapters=quests.length/13,returns=moves.filter(m=>m.returnBlocked);
 assert.equal(returns.length,chapters);
 const reportMaps=quests.filter((q,i)=>i%13===12);
 assert.deepEqual(returns.map(m=>m.to),reportMaps.map(q=>q.map));
 if(job==='warrior'){
  assert.deepEqual(live.filter(s=>s.split(' ')[2]==='dawnwall').map(s=>s.split(' ')[3]),quests.map(q=>q.map));
 }else{
  assert.deepEqual(live.filter(r=>r.event==='report').map(r=>[r.cleared,r.map]),reportMaps.map(q=>[q.id,q.map]));
 }
 const optional=jobs[job].e.extra;
 assert(optional.every(n=>n===0),'New training detour must be accounted for');
 return {moves,quests,optional,blockedBossExits:returns,tracePortalsAfterResume:job==='warrior'?undefined:live.at(-1).portals};
}
(async()=>{
 const scenarios={},summary={},byJob={};
 for(const job of Object.keys(jobs)){
  const route=byJob[job]=await chapters(job);
  if(job!=='warrior')summary[job]=timing(job,route.moves.length);
 }
 const stores={walk:null,gift:{},limited:{return_nearest:5,return_caldeon:1},nearest10:{return_nearest:10},stocked:{return_nearest:30,return_caldeon:12}};
 for(const grind of [false,true])for(const [key,stock] of Object.entries(stores)){
  const id='warrior_'+key+(grind?'_extra':''),row=scenarios[id]=road(stock||{},grind,!!stock);
  const portals=row.portals+byJob.warrior.moves.length;
  summary[id]={...timing('warrior',portals,row.scrolls),paidStockConsumed:row.paidStockConsumed};
 }
 console.log(JSON.stringify({summary,secondsPerPortal:inputs.portal,extraKills:[...inputs.city.gates,...inputs.grain.extra],
  assumptions:[
   'Scope starts at the Lv10 landing and ends at the final Lv30 report. Final promotion teleport excluded.',
   'Accelerated new-game.json provides event order, not duration. Warrior quest legs checked map by map. Other jobs verify totals from first field onward. Chapter gates executed in second-sim.',
   'Commander, harvest and chapter reports are matched by quest stage or ID and map. NPC identities come from game data. Each blocked chapter exit directly links to its report town.',
   'Walk and gift assume zero bought scrolls. Limited, nearest10 and stocked are hypothetical carried inventory, not observed purchases. One Boriyeoul gift on entry. Use only when skipping at least two gates on a return. No purchase time, new shop visits or key delay.',
   'Extra variants assume one additional round trip after each level shortfall at 13, 15, 20 and 25. No extra leg if done while on site. Optional training after the last chapter is not costed.',
   'No purchase or income is assumed. paidStockConsumed is the catalogue coin value of consumed non-gift scrolls. A minimum of ten seconds between uses is assumed.',
   'auditBase applies a delta to existing earlyWalk only and preserves separate detour and oath charges. Each scenario replaces the previous one. Never add the two deltas together.',
   'Portal minutes use the audit median per transition. sameCostMinutes assumes one portal-equivalent per scroll instead. Do not add both or count first oath hall travel twice.',
   'No separate cost attributed to non-link intro changes, extra walking inside a map outside typical portal approach, side trips, off-route training, re-entry tests, dialogue, combat, cutscenes or respawn.'
  ],byJob,scenarios},null,2));
})().catch(err=>{console.error(err);process.exitCode=1});

