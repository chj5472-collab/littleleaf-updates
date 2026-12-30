'use strict';
// From story-dev: LEAF_TEST_DIST=/path/to/original/resources/dist node checks/continuity/pace/last-mile-time.cjs
// Optional trailing paths: all four last-mile.cjs result.json files (any order).
// stdout JSON only. No Chromium, network, gameplay clock or save-file writes.
// A ledger rerun uses the original game's XP and thresholds, not elapsed play time.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {execFileSync}=require('node:child_process');
if(!process.execArgv.includes('--expose-internals')){
 // text.cjs uses Node's internal JS parser, as in audit.cjs.
 process.stdout.write(execFileSync(process.execPath,['--expose-internals',__filename,...process.argv.slice(2)],{encoding:'utf8'}));
 return;
}
assert(process.env.LEAF_TEST_DIST,'Set LEAF_TEST_DIST to the verified original resources/dist');
const read=f=>fs.readFileSync(f,'utf8'),sum=xs=>xs.reduce((a,b)=>a+b,0),rounded=n=>+n.toFixed(3);
const jobs=['warrior','mage','archer','fighter'],receipts={};
for(const file of process.argv.slice(2)){
 const r=JSON.parse(read(file));assert(jobs.includes(r.job)&&!receipts[r.job]);receipts[r.job]=r;
}
assert([0,4].includes(Object.keys(receipts).length),'Supply all four receipts or none');
// Reuse private pure helpers without invoking either CLI or changing their source.
// Stop on an unfamiliar driver boundary instead of executing a file writer.
function helpers(file,until,exports){
 const src=read(path.join(__dirname,file)).replace(/\r\n/g,'\n'),i=src.indexOf(until);
 assert(i>0&&i===src.lastIndexOf(until),'Check '+file+' driver');
 return vm.compileFunction(src.slice(0,i)+'\nreturn {'+exports+'}', ['require','__dirname'],{filename:file})(require,__dirname);
}
function audit(main){
 Object.assign(process.env,{MAIN_JOURNEY:+main+'',FIRST_ROUTE:'skill',WAYBOARD:'0',ESCORT:main?'0':'1',
  EARLY_REPORT:main?'0':'1',PASSAGE_RUN:'full',PACE_LEGACY:'0',RESCUE_SKILL:'1',OUTPUT:'-'});
 delete require.cache[require.resolve('./text.cjs')];
 return helpers('audit.cjs','(async()=>{\n const output=','early,late,model,atJob,portal,walk,cps,advance,careers,moveSeconds,assisted');
}
const primary=audit(true),post=audit(false);
const {arrive,activate,flush,gap,expected}=helpers('catch-up.cjs','async function mainRoute()','arrive,activate,flush,gap,expected');
const vows=JSON.parse(execFileSync(process.execPath,[path.join(__dirname,'oath-delta.cjs')],{encoding:'utf8'}));
const {prev}=require('./inputs.json');
const coeff={earlyKillsPerMinute:prev.earlyKpm,portalSeconds:primary.portal,walk:primary.walk,
 charsPerSec:primary.cps,advanceSec:primary.advance,choiceSec:vows.rate.decisionSeconds,
 boardInputSec:primary.moveSeconds[1],boardInteractionSec:prev.assumptions.interactSec[1],
 otherInteractionSec:1.5,dispatchGoalSec:30};
assert.equal(coeff.charsPerSec,vows.rate.charsPerSecond);
assert.equal(coeff.advanceSec,vows.rate.advancePerPage);
// Reproduce last-mile order: claim the old records, finish any field requests,
// then solve and separately report each board. Tally what the dialogue engine
// was asked to display. The hint solver is not a measurement of thinking time.
async function segment(job){
 const {c,route,entry}=await arrive(job),{p,LeafJobChapters:j,LeafRoads:r}=c;
 const key=entry.key,war=job==='warrior',receipt=receipts[job],before=gap(c);
 const puzzles=activate(c),play=c.StoryEvents.play,doors=[],stages=[];
 const raw={chars:0,pages:0,choices:0,motionMs:0,goals:0,gatherSec:0,boardInputs:0,dispatchInputs:0,
  boardInteractions:0,otherInteractions:0,townPx:0};
 const add=t=>{assert.equal(typeof t,'string');raw.chars+=Array.from(t).length};
 c.StoryEvents.play=async steps=>{
  for(const step of steps){
   if(step.type==='choice'){
    raw.choices++;raw.pages++;[step.title,step.prompt,...step.options].forEach(add);
   }
   if(step.type==='dialogue')for(const v of step.lines){add(v.line);raw.pages++}
   raw.motionMs+=step.ms||0;
  }
  return play(steps);
 };
 const here=()=>c.MAPS[p.map].storyId;
 const record=phase=>{
  const left=gap(c);
  stages.push({phase,level:p.level,xp:p.xp,paid:before-left,left:Math.max(0,left),
   remaining:r.trainingKills(c.Story.ids[entry.trainingField])});
 };
 const mentor=c.MAPS[p.map].width/2;
 let townX=mentor;
 const touch=async(x,board=false)=>{
  if(here()===key){raw.townPx+=Math.abs(townX-x);townX=x}
  raw[board?'boardInteractions':'otherInteractions']++;
  Object.assign(p,{x,y:c.GROUND});assert(r.talk(),here()+' '+x);await flush();
 };
 const gate=to=>{
  doors.push([here(),to]);route.walk(to);
  if(to===key)townX=p.x;
 };
 record('main');
 assert.equal(stages[0].remaining,expected[job]);
 await touch(j.archive().x);await touch(j.archive().x);record('maren');
 if(!war){
  const d=c.LeafDispatch,client=d.client(key).x;
  await touch(client);
  let gathered=0;
  for(let i=1;i<=5;i++){
   gate(key+'_'+i);
   const map=c.MAPS[p.map];
   if(map.journey.story){await touch(j.archive().x);continue}
   const a=d.spot();raw.goals+=a.field.scene.goals.length;await touch(a.x);
   if(gathered<2){
    const node=r.gatherNodes(map).at(-1);raw.gatherSec+=node.seconds;
    await touch(node.x);for(let n=0;n<24;n++)r.tick(.25);
    assert(p.story.gathering.cooldowns[node.id]);gathered++;
   }
  }
  // Recorded QA routes. A previously cleared keep offers a short exit;
  // the archer run backtracks. Both alternatives are checked against game gates.
  const pathBack=receipt?receipt.doors.slice(5).map(v=>v[1]):
   [...(job==='archer'?[4,3,2,1]:[6]).map(i=>key+'_'+i),key];
  for(const to of pathBack)gate(to);
  assert.equal(here(),key);assert.equal(gathered,2);
  await touch(j.archive().x);record('local');
  await touch(client);record('resident');
 }
 for(let i=0;p.level<30;i++){
  assert(i<(war?2:4));
  const b=c.LeafWayboard.spot();await touch(b.x,true);await touch(b.x,true);record('board'+(i+1));
 }
 raw.townPx+=Math.abs(townX-mentor);p.x=mentor;
 assert(j.promotionReady());assert.equal(p.level,30);assert.equal(p.kills,entry.kills);
 for(const a of puzzles)raw[a.id.startsWith('wayboard:')?'boardInputs':'dispatchInputs']+=a.actions.length;
 if(receipt){
  assert.deepEqual(receipt.errors,[]);assert.equal(receipt.extraKills,0);
  assert.equal(receipt.gained,stages.at(-1).paid);assert.equal(receipt.carry,p.xp);
  assert.deepEqual(doors,receipt.doors);
  assert.deepEqual(puzzles.map(a=>a.actions.length),receipt.puzzles.map(z=>z.keys.length));
 }
 // Assume the skill branch in FIRST_ROUTE and no optional Ashgate beacons
 // on the warrior main route. The two original teacher lines are in audit.
 const vow=vows.jobs[job].variants.find(v=>war?Array.isArray(v.prior)&&!v.prior.length:v.prior===1).results[0];
 const c0=coeff;
 const sec={
  text:raw.chars/c0.charsPerSec+raw.pages*c0.advanceSec+raw.choices*c0.choiceSec+raw.motionMs/1000,
  board:raw.boardInputs*c0.boardInputSec+raw.boardInteractions*c0.boardInteractionSec,
  dispatch:raw.goals*c0.dispatchGoalSec,other:raw.otherInteractions*c0.otherInteractionSec,
  town:raw.townPx/c0.walk,portals:doors.length*c0.portalSeconds,gather:raw.gatherSec,oath:vow.deltaSeconds
 };
 return {stages,doors,raw,seconds:sec,minutes:sum(Object.values(sec))/60,
  browser:receipt?{second:receipt.second,assists:receipt.assists,extraKills:receipt.extraKills}:null};
}
const kills=rows=>sum(rows.map(r=>sum(r.kills)));
// Keep raw field totals alongside the historical model. Later comparisons
// can replace just the observed fights, without touching training or rooms.
function fieldLedger(rows,model){
 return rows.filter((_,i)=>i%2).map(row=>{
  const index=(row.level-30)/5;
  return {level:row.level,hp:row.hp,kills:row.kills,extra:row.extra,baseHP:row.baseHP,
   kpm:model.rates[index],carryIn:rows[index-1].carry};
 });
}
async function estimate(job){
 const added=await segment(job),carry=added.stages.at(-1).xp,n=expected[job];
 const e=await primary.early(job),text=primary.atJob(job,e.keys);
 assert.equal(e.extra.at(-1),n);assert(!e.board.length);
 const old=await primary.late(job,e.carry,0),base=primary.model(job,e,old,text,'base');
 const next={...e,regular:[...e.regular.slice(0,-1),e.regular.at(-1)-n],extra:e.extra.map(()=>0),carry};
 const after=await primary.late(job,carry,0),changed=primary.model(job,next,after,text,'base');
 assert.equal(base.earlyWalk-changed.earlyWalk,10);
 // Hybrid: substitute only the Lv.30+ practice ledger, retaining the main
 // early route above. Practice already includes Maren and earlier board work.
 const opt=await post.late(job,carry,40),hybrid=post.model(job,next,opt,post.atJob(job,next.keys),'base');
 const team=primary.model(job,next,after,text,'base',true);
 const mixedTeam=post.model(job,next,opt,post.atJob(job,next.keys),'base',true);
 const minutes=changed.minutes+added.minutes;
 const mixed=minutes-changed.byZone.late-changed.byZone.dungeon+hybrid.byZone.late+hybrid.byZone.dungeon;
 return {secondJobSample:primary.careers[job],before30Extra:[n,added.stages.at(-1).remaining],carry:[e.carry,carry],
  fields:{main:fieldLedger(after,changed),regional:fieldLedger(opt,hybrid)},
  lateKills:{base:kills(old),recovered:kills(after),withRegionalQuests:kills(opt)},
  minutes:{base:rounded(base.minutes),removedHunt:rounded(n/coeff.earlyKillsPerMinute[job]),
   removedPortals:rounded(10*coeff.portalSeconds/60),lateDelta:rounded(changed.byPart.lateFight-base.byPart.lateFight),
   added:rounded(added.minutes),recovered:rounded(minutes),withRegionalQuests:rounded(mixed),
   withCooperation:rounded(team.minutes+added.minutes),regionalCooperation:rounded(mixed-hybrid.byZone.dungeon+mixedTeam.byZone.dungeon)},
  cooperation:{...primary.assisted,skippedFormations:18,addedMinutes:rounded(team.byPart.dungeonCooperation),
   removedCombatMinutes:rounded(changed.byPart.dungeonFight-team.byPart.dungeonFight)},
  byZone:{base:base.byZone,recovered:{...changed.byZone,early:changed.byZone.early+added.minutes},
   withRegionalQuests:{...changed.byZone,early:changed.byZone.early+added.minutes,late:hybrid.byZone.late,dungeon:hybrid.byZone.dungeon}},
  added};
}
(async()=>{
 const results={};for(const job of jobs)results[job]=await estimate(job);
 console.log(JSON.stringify({coeff,fieldClock:process.env.PACE_CLOCK||'wall',assumptions:[
  'PACE_CLOCK=game uses simulation seconds for levels 35 through 59 and the shared dungeon rates only. Wall is the historical default. These are two estimates of one route.',
  'Minutes are estimates. No full run, purchase, travel, survival or puzzle thinking time was measured here.',
  'Base is audit MAIN_JOURNEY=1 FIRST_ROUTE=skill PASSAGE_RUN=full. Keep its Lv.1–10 opening, warrior Lv.13/15/20/25 supplementation and common event budgets.',
  'Replace only the final training hunt and its ten portal transfers. Dialogue and puzzle counts come from the game. Optional browser receipts verify inputs, gains and door order, not elapsed time.',
  'Use portal sample median including approach. Only separate town legs and base gathering duration are added. Last field interactions count directly. No extra field walk, death, missed hint, equipment or UI surcharge.',
  'Use audit board key and interaction coefficients and dispatch cost per goal, not both goal and key costs. Answer 0 of oath-delta is added once to the recovered route only.',
  'Recalculate Lv.30–60 from actual carry. withRegionalQuests instead uses EARLY_REPORT, RESCUE_SKILL, ESCORT and 40 second-field kills each chapter. Both routes include all six passages. Neither adds the four optional endings in route-options.',
  'Post-promotion combat assumes the historical sample careers, which can differ from the browser verification choices.'
 ],results},null,2));
})().catch(error=>{console.error(error.stack);process.exitCode=1});
