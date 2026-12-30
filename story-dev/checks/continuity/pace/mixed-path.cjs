'use strict';
// Run in story-dev with LEAF_TEST_DIST set to original resources/dist:
// node checks/continuity/pace/mixed-path.cjs
// Checks actual hunt, report, guardian and escort receipts. Progression test
// only. No rendering, crowd RNG, wall-time estimate or persistent saves.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(process.env.PACE_ROOT||path.join(__dirname,'../../..'));
const {world,nativeXP,flush}=require(path.join(root,'second-sim.cjs'));
const rescueCredit=require(path.join(root,'checks/continuity/pace/rescue-credit.cjs'));
const jobs={warrior:'darkKnight',mage:'druid',archer:'shadowArcher',fighter:'qigong'};
const survey=[40,40,20,20,20,0];
function carryIn(){
 const env={...process.env,OUTPUT:'-',FIRST_ROUTE:'skill',MAIN_JOURNEY:'0',PASSAGE_RUN:'full',EARLY_REPORT:'0',ESCORT:'0',PACE_LEGACY:'0',WAYBOARD:'0'};
 const audit=path.join(root,'checks/continuity/pace/audit.cjs');
 const {jobs}=JSON.parse(cp.execFileSync(process.execPath,['--expose-internals',audit],{env,encoding:'utf8',maxBuffer:5e6}));
 return Object.fromEntries(Object.entries(jobs).map(([id,row])=>[id,row.e.carry]));
}
// Use the hint from each real board, leaving the win and XP to its own handler.
async function playBoard(c,{episode},live,background,{scene}){
 const env={key:'SPACE'},s=episode.state=scene.initial(env);
 for(let i=0;i<180;i++){
  assert(live());
  const hint=scene.hint(s,env),arrow=hint.match(/[←→↑↓]/)?.[0];
  const cmd=({'←':'left','→':'right','↑':'up','↓':'down'})[arrow]||
   (hint.startsWith('오른쪽')?'right':hint.startsWith('왼쪽')?'left':'use');
  const r=scene.act(s,cmd,env);assert.notEqual(r.fx,'bad',hint);
  if(r.won){episode.won=true;return true}
 }
 throw Error('Escort board '+(c+1)+' did not finish');
}
async function travel(job,carry){
 const g=world(job);nativeXP(g);const p=g.p;
 Object.assign(g,{MAPS:[],mobs:[],Story:{ids:{},here:()=>true,scatter(){},useLocalPortal(){return false}},
  leafSound:{sfx(){},setTheme(){}},spawn:(x,y)=>({x,y,base:y,home:x,alive:true}),
  loadMap(map){p.map=map;p.story.place=g.MAPS[map].storyId;g.LeafFinale.enter()}});
 Object.assign(p,{job,secondJob:jobs[job],level:30,xp:carry,coins:0,kills:0,story:{journal:{}}});
 for(const key of ['last-leaf','finale','escort']){
  const code=fs.readFileSync(path.join(root,'dist/events',key+'.js'),'utf8');
  vm.runInContext(code,g,{filename:key+'.js'});
 }
 const f=g.LeafFinale;f.install(g.MAPS,g.Story.ids);assert(f.begin());
 const arc=p.story.journal.finale,rows=[];
 const talk=async(x,y=574)=>{Object.assign(p,{x,y});assert(f.talk());await flush()};
 const slots=new Set();
 function kill(){
  if(!slots.size)g.mobs.forEach((_,i)=>slots.add(i));
  const captain=g.mobs.findIndex(m=>m.alive&&m.echo);
  const index=captain>=0?captain:slots.values().next().value;
  slots.delete(index);const m=g.mobs[index];assert(m.alive&&!m.paid);
  m.alive=false;f.killed(m);m.t=0;f.tick(.02);
 }
 for(const [c,count] of survey.entries()){
  const a=arc.books[c],target=35+5*c;
  const go=k=>{slots.clear();g.loadMap(g.Story.ids['finale_'+c+'_'+k])};
  const read=()=>{
   const saved=JSON.stringify(p),q=f.log().find(row=>row.id==='lastleaf:'+c);
   assert.equal(JSON.stringify(p),saved);assert.equal(q.map,g.Story.ids['finale_'+c+'_3']);
   return q;
  };
  function patrol(k){
   const before=p.kills;
   rescueCredit(g,k===1?20:30);
   while(a.step===k){assert(p.kills-before<220);kill()}
   assert.equal(a.step,k+1);return p.kills-before;
  }
  go(0);await talk(650);await talk(850);assert.equal(a.step,1);
  go(1);const first=patrol(1);
  go(2);
  for(const b of g.MAPS[p.map].platforms.filter(b=>b.y>434).slice(0,3))await talk(b.x+b.w/2,b.y);
  assert.equal(a.seals.length,3);
  for(const x of [740,1590,2430])await talk(x);
  assert.equal(a.step,3);
  const proposed=read().surveyTip?.recommend;
  assert.equal(proposed,count||undefined,job+' route '+c);
  for(let i=0;i<count;i++)kill();
  const hint=read();assert(!hint.surveyTip?.recommend);
  if(c===0){
   const expected=Math.round(g.xpToNextLevel(32)*.2);
   assert(hint.survey.includes('베티에게 먼저 보고'));assert(hint.survey.includes('+'+expected+' EXP'));
   assert.equal(hint.fieldPlan.tasks[0].offer,'lastleaf:post:0');
   const xp=p.xp,level=p.level;
   go(1);go(0);await talk(850);assert(a.posted);
   assert.equal(p.xp-xp+(p.level>level?g.xpToNextLevel(level):0),expected);
   go(1);go(2);assert(!read().survey?.includes('먼저 보고'));
  }else assert(!hint.survey?.includes('먼저 보고'));
  go(3);g.LeafEpisodes={active:()=>false,open:playBoard};g.LeafEscortArt={};
  for(let i=1;i<=3;i++){
   await talk(g.LeafEscort.marker(g.MAPS[p.map]).x);
   assert.equal(a.escort.i,i);assert.equal(a.escort.paid.length,i);
  }
  delete g.LeafEpisodes;
  const third=patrol(3);
  assert.equal(a.step,4);assert(p.level>=target,job+' blocked at '+target);
  rows.push({target,first,study:count,third,level:p.level,xp:p.xp,escort:Array.from(a.escort.paid),reportBeforeGuardian:!!a.posted});
  go(4);assert(g.mobs[0]?.finaleBoss);kill();await talk(760);
  assert.equal(a.step,5);if(c)await talk(850);assert(a.posted);
  await talk(650);assert.equal(a.step,6);
 }
 assert(arc.ended);assert.equal(p.level,60);
 return {carry,rows,ended:arc.ended};
}
(async()=>{
 assert(process.env.LEAF_TEST_DIST,'Set LEAF_TEST_DIST to the original resources/dist');
 const carry=carryIn(),results={};
 for(const job of Object.keys(jobs))results[job]=await travel(job,carry[job]);
 console.log(JSON.stringify({scope:'XP ledger. Full 20/30 rescue credit, all seals, captain-first slot sweep. Optional dusk skipped. Dialogues advanced, patrol and escort receipts applied by game.',results},null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
