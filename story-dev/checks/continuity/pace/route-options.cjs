'use strict';
// LEAF_TEST_DIST=<v1.0.675 resources/dist> node route-options.cjs [bridge.json ...]
// Run from a full development checkout or pass the four per-job bridge logs.
// This is an XP ledger and reading/input model. No wall-clock run or save edits.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const vm=require('node:vm'),{execFileSync}=require('node:child_process');
const read=f=>fs.readFileSync(f,'utf8'),sum=a=>a.reduce((s,n)=>s+n,0),round=n=>+n.toFixed(2);
const careers={warrior:'darkKnight',mage:'druid',archer:'shadowArcher',fighter:'qigong'};
const entries=Object.keys(careers);
const env={...process.env,OUTPUT:'-',MAIN_JOURNEY:'0',FIRST_ROUTE:'skill',WAYBOARD:'1',
 ESCORT:'1',EARLY_REPORT:'1',PASSAGE_RUN:'full',PACE_LEGACY:'0',RESCUE_SKILL:'1'};
assert(env.LEAF_TEST_DIST,'Set LEAF_TEST_DIST to the original resources/dist');
const {inputs,jobs}=JSON.parse(execFileSync(process.execPath,
 ['--expose-internals',path.join(__dirname,'audit.cjs')],{env,encoding:'utf8',maxBuffer:5e6}));
const {walk,cps,advance,escort}=inputs;
assert(inputs.earlyReport&&escort.chapters.length===6&&walk>0);
assert.deepEqual(Object.keys(jobs).sort(),entries.slice().sort());
const speech=lines=>{
 const chars=sum(lines.map(t=>Array.from(t.line).length));
 return {chars,lines:lines.length,seconds:chars/cps+lines.length*advance};
};

// Inspect the current game scripts in an isolated context. Only the dialogue
// data are private. The live hint, puzzle, and offer implementations are used.
const g=vm.createContext({GROUND:574,p:{level:60},xpToNextLevel:()=>8275});
g.window=g;
for(const key of ['last-leaf','episodes','town-days','town-river','town-pass','town-hearth','twin-voices','memory-groves','dusk']){
 let source=read(path.join(__dirname,'../../../dist/events/'+key+'.js'));
 if(key==='dusk')source=source.replace('Object.freeze({marker,scene','Object.freeze({pages,replies,marker,scene');
 vm.runInContext(source,g,{filename:key+'.js'});
}
const dusk=g.LeafDusk;
assert.equal(dusk.offer(5,{step:4}).xp,0);
const files=process.argv.slice(2);
if(!files.length)files.push(path.join(__dirname,'../route-bf41e36d/bridge.json'));
const runs=files.flatMap(f=>JSON.parse(read(f)));
assert.deepEqual(runs.map(r=>r.job).sort(),entries.slice().sort());
function bridge(r){
 assert.deepEqual(r.errors,[]);
 assert.equal(r.data.at(-1).level,60);
 const leaf=r.hints.filter(h=>h.tag.startsWith('leaf')),child=r.hints.filter(h=>h.tag==='child').length;
 // The same escort is already paid for in lateEscort. Never add those
 // moves, hint-key delays or the XP from the prepared Lv.58 test slot.
 const hints=[],env={key:'SPACE'};
 let inputs=0;
 for(let i=0;i<dusk.pages.length;i++){
  const puzzle=dusk.scene(i,{}),state=puzzle.initial(env);
  for(let n=0;n<puzzle.goals.length;n++){
   const hint=puzzle.hint(state,env),walk=hint.match(/(왼쪽|오른쪽)\s*(\d+)\s*칸/);
   hints.push(hint);assert(walk||hint.includes('제자리'));
   if(walk)for(let step=0;step<Number(walk[2]);step++){
    puzzle.act(state,walk[1]==='왼쪽'?'left':'right',env);inputs++;
   }
   if(hint.includes('뛰기')){puzzle.act(state,'up',env);inputs++}
   const result=puzzle.act(state,'use',env);inputs++;
   assert.notEqual(result.fx,'bad');
  }
  assert(state.done);
 }
 assert.deepEqual(leaf.map(h=>h.text),hints);
 assert.equal(child+leaf.length,r.hints.length);
 assert(child>0&&child<=escort.chapters.at(-1).moves);
 return {recordedHints:r.hints.length,alreadyCountedChild:child,leafTurns:leaf.length,leafKeys:inputs};
}
const checked=runs.map(bridge),trace=checked[0];
for(const row of checked)assert.deepEqual(row,trace);
const secondsPerTurn=[3,8]; // dusk-time.cjs, per decision, not per physical key
const boards=Array.from({length:6},(_,c)=>{
 const scene=g.LeafTownDays.scene(c),env={chapter:c,key:'SPACE',response:c%2};
 const state=scene.initial(env);
 let moves=0;
 do{
  assert(++moves<=100);
  const got=scene.act(state,scene.advice(state),env);
  assert(scene.valid(state));
  if(got?.won)break;
 }while(true);
 const lines=g.LeafEpisodes.dialogue(c,[...scene.intro,...scene.outro(state)]).lines;
 // Directly after the battle, before the report. Visiting a previous
 // chapter during an afterword would use a different route.
 const {x}=g.LeafTownDays.info(c,{boss:1,step:5});
 const s=speech(lines),detour=2*Math.abs(x-650)/walk;
 return {c,x,title:scene.title,moves,chars:s.chars,lines:s.lines,
  seconds:s.seconds+detour+moves*escort.moveSeconds[1]+2*1.5};
});
const town=sum(boards.map(b=>b.seconds))/60;
// twins-time.cjs: strip the six auto-advanced dialogue periods from a
// single Lv.35 browser run. Never add the full sample and reading time.
const twin=require('./twins-time.json'),times=twin.sample;
let twinMs=times.at(-1)[1]-times[0][1];
assert.equal(times.length,14);
for(let i=1;i<times.length-1;i+=2){
 assert.equal(times[i+1][0],'post dialogue');
 twinMs-=times[i+1][1]-times[i][1];
}
assert.equal(twinMs,twin.steps);
assert.equal(g.LeafTwinVoices.entries.length,6);
// grove-time.cjs: the older movement samples include the return portal.
// Codex browsing and machine dialogue waits are not part of this total.
const paths=require('./grove-sample.json');
assert.equal(paths.length,6);
const groveMs=sum(paths.map(({c,enterMs,gatherMs,backMs},i)=>{
 assert(c===i&&enterMs>0&&gatherMs>0&&backMs>0);
 return enterMs+gatherMs+backMs;
}));
function route(job){
 const {e,arr,cases}=jobs[job],base=cases.base.minutes;
 assert.equal(e.training29.kills,0);
 assert.equal(arr.length,6);
 assert(arr.every(row=>row.extra===0));
 assert(cases.base.byPart.lateEscort>0);
 const secondJob=careers[job];
 const history=paths.map(({c})=>({step:3,claimed:true,reply:c%2}));
 const hero={job,secondJob,story:{journal:{finale:{groves:history}}}};
 const garden=history.flatMap((_,c)=>g.LeafGroves.pages(hero,c)[0].lines.flat());
 const groves=speech(garden.concat(g.LastLeaf.lines(g.LeafGroves.ending(hero))));
 const twins=speech(g.LeafTwinVoices.entries.flatMap((_,c)=>[0,1,2].flatMap(n=>
  ['start','end'].flatMap(phase=>g.LeafTwinVoices.lines(c,n,job,phase)))));
 const leon=speech(dusk.pages.flatMap(p=>p.slice(1)).concat(dusk.replies[job]).flatMap(s=>g.LastLeaf.lines(s)));
 const t=(twins.seconds+twinMs*6/1000)/60,h=(groves.seconds+groveMs/1000)/60;
 const d=secondsPerTurn.map(sec=>(leon.seconds+trace.leafTurns*sec)/60);
 return {job,secondJob,wayboards:e.board.length,extraBeforeGuardians:arr.map(row=>row.extra),
  dialogue:{leon,twins,groves},
  addedMinutes:{leon:d.map(round),twins:round(t),groves:round(h),town:round(town)},
  totalMinutes:{practice:round(base),withLeon:d.map(n=>round(base+n)),
   withTwins:round(base+t),withGroves:round(base+h),withTown:round(base+town),
   allFour:d.map(n=>round(base+t+h+town+n))}};
}
const results=entries.map(route);
console.log(JSON.stringify({
 scope:'Estimated minutes, not a timed completion. Each with... column adds only that activity to practice. allFour adds each once. No change to the game or reward table.',
 practice:'sensitivity.cjs practice route. Resident reports, rescues, 18 escort boards, early turn-ins, ecology and all six passages via combat already included. The 18 cooperative skips replace the second fights only in last-mile-time.cjs. Four reference careers only. No retry surcharge.',
 assumptions:{cps,advance,walk,trace,secondsPerTurn,
  leon:'Six scenes after normal patrols have reached Lv.60. No hunting credit, XP or separate portal. Range varies seconds per puzzle turn only.',
  twins:'One chapter 1 sample reused for six chapters. Screenshot pauses remain. No allowance for portal search or the effect of boss recovery.',
  twinMovementMsPerChapter:twinMs,
  groves:'One sample per chapter. Alternating replies, including the notebook ending once. No second reading, notebook browsing or entrance search.',
  groveMovementMs:groveMs,
  town:'Six visits just before the report. Detour from x650 and back. Two direct interactions of 1.5 seconds each. Navigation and thinking speed assumed.',
  secondsPerTownMove:escort.moveSeconds[1],boards
 },results
},null,2));

