'use strict';
// LEAF_TEST_DIST=/path/to/verified/v1.0.675/resources/dist node checks/continuity/pace/dusk-count.cjs
// Stdout is JSON. No browser, no timed play and no changes to audit.cjs.
// Simulates only the last book, starting with the actual previous book's
// carry for each job. The reports branch uses the same input policy as audit.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(process.env.PACE_ROOT||path.join(__dirname,'../../..'));
const {world,nativeXP,flush}=require(path.join(root,'second-sim.cjs'));
const source=id=>fs.readFileSync(path.join(root,'dist/events',id+'.js'),'utf8');
const jobNames={warrior:'darkKnight',mage:'druid',archer:'shadowArcher',fighter:'qigong'};
function baseline(main){
 const env={...process.env,FIRST_ROUTE:'skill',MAIN_JOURNEY:main?'1':'0',OUTPUT:'-',WAYBOARD:'0',EARLY_REPORT:'0',ESCORT:'0',PACE_LEGACY:'0'};
 const text=cp.execFileSync(process.execPath,['--expose-internals',path.join(root,'checks/continuity/pace/audit.cjs')],{env,encoding:'utf8',maxBuffer:5e6});
 return JSON.parse(text).jobs;
}
// Drive the real scenes from their hint strings. The native callback issues
// each receipt and applies the level cap before a new interaction is possible.
async function solve(chapter,{episode},live,background,{scene}){
 assert.equal(chapter,5);assert(live());
 const env={key:'SPACE'},s=episode.state=scene.initial(env);
 for(let i=0;i<180;i++){
  const hint=scene.hint(s,env),arrow=hint.match(/[←→↑↓]/)?.[0];
  const cmd=arrow?({'←':'left','→':'right','↑':'up','↓':'down'})[arrow]:
    hint.startsWith('오른쪽')?'right':hint.startsWith('왼쪽')?'left':'use';
  const r=scene.act(s,cmd,env);assert.notEqual(r.fx,'bad',hint);
  if(r.won){episode.won=true;return true}
 }
 throw Error('No route through '+scene.title);
}
function game(job){
 const ctx=world(job);nativeXP(ctx);
 Object.assign(ctx,{MAPS:[],mobs:[],Story:{ids:{},here:()=>true,scatter(){}},leafSound:{sfx(){},setTheme(){}},
  spawn:(x,y)=>({x,y,base:y,home:x,alive:true}),
  loadMap(map){ctx.p.map=map;ctx.p.story.place=ctx.MAPS[map].storyId;ctx.LeafFinale.enter()}});
 for(const name of ['last-leaf','finale','escort','dusk']){
  const code=source(name).replace('return {absorb,extras,install','return {patrolCredit,absorb,extras,install');
  vm.runInContext(code,ctx,{filename:name+'.js'});
 }
 ctx.LeafFinale.install(ctx.MAPS,ctx.Story.ids);return ctx;
}
async function run(ctx,job,carry,{study=0,letters='none',rescue=false,escort=false},dusk){
 const {p,LeafFinale:f,LeafDusk:d}=ctx;
 delete ctx.LeafEpisodes;
 const a={step:0,boss:0,first:0,last:0,clues:[]},arc={chapter:5,books:[{},{},{},{},{response:0},a]};
 Object.assign(p,{x:360,y:574,level:55,xp:carry,story:{journal:{finale:arc}},job,secondJob:jobNames[job],hp:100,kills:0});
 const left=()=>{let n=-p.xp;for(let i=p.level;i<60;i++)n+=ctx.xpToNextLevel(i);return Math.max(n,0)};
 const go=i=>ctx.loadMap(ctx.Story.ids['finale_5_'+i]);
 const talk=async(x,y=574)=>{Object.assign(p,{x,y});assert(f.talk());await flush()};
 // Same slot sweep and captain priority as audit.cjs. This is an XP ledger,
 // so cooldown, respawn time and the speed of the player are deliberately absent.
 const slots=new Set();
 function kill(){
  if(!slots.size)ctx.mobs.forEach((_,i)=>slots.add(i));
  const leader=ctx.mobs.findIndex(m=>m.alive&&m.echo),index=leader>=0?leader:slots.values().next().value;
  slots.delete(index);
  const m=ctx.mobs[index];assert(m?.alive&&!m.paid);m.alive=false;
  f.killed(m);m.t=0;f.tick(.02);
  assert(p.kills<1500,'No growth');
 }
 function patrol(k,credit){
  slots.clear();const before=p.kills;
  if(rescue)f.patrolCredit(arc,5,a,k,credit);
  while(a.step===k)kill();
  assert.equal(a.step,k+1);
  return p.kills-before;
 }
 go(0);await talk(650);if(letters!=='none')await talk(850);
 go(1);const first=patrol(1,20);
 go(2);slots.clear();for(let i=0;i<study;i++)kill();
 if(letters!=='none'){
  for(const b of ctx.MAPS[p.map].platforms.filter(b=>b.y>434).slice(0,3))await talk(b.x+b.w/2,b.y);
  assert.equal(a.seals.length,3);
 }
 for(const x of [740,1590,2430])await talk(x);
 assert.equal(a.step,3);
 if(letters==='early'){go(1);go(0);await talk(850);assert(a.posted);go(1);go(2)}
 go(3);ctx.LeafEpisodes={active:()=>false,open:solve};ctx.LeafEscortArt={};
 if(escort){
  for(let i=0;i<3;i++){
   await talk(ctx.LeafEscort.marker(ctx.MAPS[p.map]).x);assert.equal(a.escort.i,i+1);
  }
 }
 const third=patrol(3,30),entry={level:p.level,xp:p.xp,left:left()};
 const before=p.kills;
 assert.equal(a.step,4);assert.equal(a.boss,0);
 if(dusk){
  for(let i=0;i<6;i++){
   const m=d.marker(ctx.MAPS[p.map]),expected=Math.min(left(),d.reward());
   assert.equal(m.i,i);await talk(m.x,m.y);
   // Reload only the new journal entry. Fractional XP can end the adventure
   // halfway through the six scenes. The next receipt should then be zero.
   a.dusk=JSON.parse(JSON.stringify(a.dusk));
   assert.equal(d.progress(a),i+1,JSON.stringify({job,carry,study,letters,rescue,escort,i,entry,paid:a.dusk.paid}));
   assert.equal(a.dusk.paid[i],expected);
  }
  assert(!d.offer(5,a));assert(!d.marker(ctx.MAPS[p.map]));
 }
 const receipts=Array.from(a.dusk?.paid||[]),granted=receipts.reduce((n,x)=>n+x,0),missing=left();
 assert.equal(granted,Math.min(entry.left,dusk?6*d.reward():0));
 assert.equal(a.step,4);assert.equal(a.boss,0);assert.equal(p.kills,before);
 assert.equal(entry.left-missing,granted);
 while(p.level<60)kill();
 const extra=p.kills-before;
 assert.equal(a.step,4);go(4);assert(ctx.mobs.some(m=>m.finaleBoss&&m.alive));
 return {first,third,entry,receipts,granted,missing,extra,thirdTotal:third+extra,allKills:first+study+third+extra};
}
const paths=[
 {name:'main'},
 {name:'study20',study:20},
 {name:'study40',study:40},
 {name:'escort',escort:true},
 {name:'resident-clues',letters:'deferred'},
 {name:'resident-early',letters:'early'},
 {name:'study40-rescue-clues',study:40,rescue:true,letters:'deferred'},
 {name:'study40-rescue-early',study:40,rescue:true,letters:'early'},
 {name:'study40-rescue-early-escort',study:40,rescue:true,letters:'early',escort:true}
];
async function main(){
 assert(process.env.LEAF_TEST_DIST,'LEAF_TEST_DIST must point to the original resources/dist');
 const out={scope:'XP only, chapter 6. Main and reports identify chapters 1–5. Field 2 count is study. Deferred reports pay no XP before the guardian. Rescue assumes full 20/30 credit. No boss XP counted.',jobs:{}};
 for(const route of ['main','reports']){
  const jobs=baseline(route==='main');
  for(const [job,ledger] of Object.entries(jobs)){
   const ctx=game(job),carry=ledger.arr[4].carry,unit=ctx.LeafDusk.reward(),rows=[];
   for(const plan of route==='main'?paths:paths.slice(-3)){
    const a=await run(ctx,job,carry,plan,false),b=await run(ctx,job,carry,plan,true);
    assert.deepEqual(a.entry,b.entry);assert.equal(a.first,b.first);assert.equal(a.third,b.third);assert(b.extra<=a.extra);
    if(plan.name==='study40')assert.equal(a.extra,ledger.secondary.fieldStudyOnly.extra[5]);
    if(!rows.length){
     assert.equal(ledger.arr[5].extra,a.extra);
     assert.deepEqual(ledger.arr[5].kills,[a.first,plan.study||0,a.thirdTotal]);
    }
    rows.push({plan,first:a.first,third:a.third,entry:a.entry,skipped:{granted:a.granted,missing:a.missing,extra:a.extra,thirdTotal:a.thirdTotal,allKills:a.allKills},
     completed:{receipts:b.receipts,granted:b.granted,missing:b.missing,extra:b.extra,thirdTotal:b.thirdTotal,allKills:b.allKills},saved:a.extra-b.extra});
   }
   (out.jobs[job]??={})[route]={carry,unit,maxXP:unit*6,rows};
  }
 }
 console.log(JSON.stringify(out,null,2));
}
main().catch(e=>{console.error(e);process.exitCode=1});
