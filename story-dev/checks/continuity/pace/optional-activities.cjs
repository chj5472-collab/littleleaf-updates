'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm');
// Run earned-notes.cjs first with OUTPUT pointing to a temporary JSON file.
// Set EARNED to that file, OUTPUT to a different file, and LEAF_TEST_DIST
// to the original resources/dist. c = rubbing, g = two gathers, d = field
// requests, b = wayboard. "pair" reports only the two records earned in combat.
// Replays quest data and payouts, without timing or persistent player data.
const game=path.resolve(__dirname,'../../../dist'),read=f=>fs.readFileSync(f,'utf8');
const {world,nativeXP,journey,flush}=require('../../../second-sim.cjs');
const {launchXP,grain,res:baseline}=JSON.parse(read(process.env.EARNED));
function init(job){
 const c=world(job);nativeXP(c);
 Object.assign(c,{save:()=>true,immune:0,custom:{gender:'female'}});
 Object.assign(c.p,{coins:0,xp:job==='warrior'?grain.xp:launchXP});
 c.StoryEvents.play=async steps=>{for(const s of steps)if(s.type==='choice')s.select(0);return 'complete'};
 for(const id of ['gear/materials','events/guild','events/life','events/dispatch','events/dispatch-archer','events/dispatch-mage','events/dispatch-fighter','events/wayboard']){
  const data=read(game+'/'+id+'.js');vm.runInContext(data,c,{filename:id});
 }
 c.LeafRoads={...c.LeafRoads,caseArt:()=>({})};c.puzzles=[];
 c.LeafEpisodes={open:async(id,a,valid,_,{scene})=>{
  assert(valid());
  const env={job,key:'Enter',time:1.4,elapsed:.12,advised:true,prev:null,action:''};
  const s=scene.initial(env);
  for(let i=1;i<=140;i++){
   const key=scene.advice?.(s)||({'←':'left','→':'right','↑':'up','↓':'down'}[scene.hint(s,env)[0]]||'use');
   const r=scene.act(s,key,env)||{};
   if(r.won){a.episode.state=s;a.episode.won=true;c.puzzles.push({id,moves:i});return true}
  }
  assert.fail('hint loop '+id)
 }};
 return c;
}
async function run(job,mode){
 const c=init(job),{p,LeafJobChapters:j,LeafRoads:r,LeafDispatch:d,LeafWayboard:b}=c;
 const book={},zones=[],last=j.paths[job].at(-1),gather=mode.includes('g'),copy=mode.includes('c'),dispatch=mode.includes('d')&&job!=='warrior',board=mode.includes('b');
 const state=()=>[p.level,p.xp],left=()=>{let n=-p.xp;for(let i=p.level;i<30;i++)n+=c.xpToNextLevel(i);return Math.max(0,n)};
 const touch=async (api,x)=>{p.x=x;assert(api.talk(),api===b?'board':'dispatch');await flush()};
 const result=await journey(c,4,{
  circuit:true,survey:false,trainingCap:3000,get train(){return !!j.active()?.current()?.promotion},
  async start(q){
   const m=c.MAPS[p.map],a=m.journey,key=a.key;
   const before=p.x,z=book[key]??={key,entered:state(),gathers:[],copy:0,dispatch:[]};
   if(q.id.endsWith(':0')&&dispatch&&key===last){const offer=d.client(key);assert(offer);await touch(d,offer.x);assert(p.story.journal.dispatch[key]);z.acceptAt=state()}
   if(a.hunt&&q.kind==='kill'&&q.total>1){
    const site=d.spot();
    if(site?.field&&dispatch){
     await touch(d,site.x);assert(site.book.marks[site.field.i]?.won);z.dispatch.push(m.storyId);
    }
    if(gather&&z.gathers.length<2){
     const node=r.gatherNodes(m).at(-1);
     p.x=node.x;assert(r.beginGather(q));
     for(let i=0;i<24;i++)r.tick(.25);
     assert(p.story.gathering.cooldowns[node.id],node.id);
     z.gathers.push({id:node.id,time:node.seconds});
    }
   }
   if(copy&&a.story&&q.kind==='inspect'&&q.total===3){
    const note=j.archive();p.x=note.x;assert(j.speak());await flush();assert(p.story.journal.rubbings[key]);z.copy++;
   }
   p.x=before;
  },
  async reload(q){
   if(q.kind!=='talk'||!q.id.endsWith(':12'))return;
   const key=q.map,z=book[key];z.before=state();
   if(mode!=='main'){
    const desk=j.archive();assert.equal(desk.mark,'sideOffer');
    p.x=desk.x;assert(j.speak());await flush();
    const next=j.archive();assert.equal(next.mark,'report');z.receipts=next.ready.map(r=>r.id);
    assert.equal(z.receipts.length,2+Number(copy)+Number(gather));
    p.x=next.x;assert(j.speak());await flush();
   }
   z.maren=state();z.afterMaren=left();
   if(dispatch&&key===last){
    assert.equal(z.dispatch.length,4);
    await touch(d,d.client(key).x);
    assert.equal(Object.keys(p.story.journal.dispatch[key].paid).length,4);
   }
   z.afterDispatch=left();z.end=state();
   if(board&&key===last){
    z.board=[];
    while(p.level<30&&b.client(key)){
     const x=b.client(key).x;await touch(b,x);await touch(b,x);
     z.board.push(state());assert(z.board.length<=4);
    }
   }
   z.finalLeft=left();zones.push(z);
  }
 });
 const ending=zones.at(-1),extra=result.extra.at(-1);
 if(mode==='main'||mode==='pair')assert.equal(extra,baseline.find(e=>e.job===job&&e.mode===mode).extra.at(-1));
 const count=zones.map(z=>z.gathers.length+z.copy+z.dispatch.length).reduce((a,b)=>a+b);
 console.log(job,mode,'add',count,'zones',JSON.stringify(zones.map(z=>z.end)),'after notes',ending.afterMaren,'left',ending.finalLeft,'kills',extra,'board',ending.board?.length||0);
 return {job,mode,zones,puzzles:c.puzzles,extra,kills:result.kills,final:result.levels.at(-1)};
}
(async()=>{
 const out=[];
 for(const job of ['mage','archer','fighter','warrior'])for(const mode of ['main','pair','c','g','cg','cgd','cgdb','b','cgb','db','cdb','gdb']){
  out.push(await run(job,mode));
 }
 if(process.env.OUTPUT)fs.writeFileSync(process.env.OUTPUT,JSON.stringify(out,null,2)+'\n');
})().catch(e=>{console.error(e.stack.slice(0,600));process.exitCode=1})
