'use strict';
// Run with LEAF_TEST_DIST set to the installed resources/dist. No save or DOM.
// Reuse the main-route ledger for the starting XP and the warrior-only arc.
// Stop after ordinary reports. Only turn in records the story already earned.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),cp=require('node:child_process');
const {world,nativeXP,journey,flush}=require('../../../second-sim.cjs');
const env={...process.env,FIRST_ROUTE:'skill',PASSAGE_RUN:'skip',MAIN_JOURNEY:'1',OUTPUT:'-',PACE_LEGACY:'0',WAYBOARD:'0',ESCORT:'0',EARLY_REPORT:'0'};
const main=JSON.parse(cp.execFileSync(process.execPath,['--expose-internals',path.join(__dirname,'audit.cjs')],{env,encoding:'utf8',maxBuffer:5e6}));
const {launchXP,city,grain}=main.inputs,sum=values=>values.reduce((a,b)=>a+b,0);
async function simulate(job,mode){
 const c=world(job);nativeXP(c);const {p,LeafJobChapters:j}=c;
 p.xp=job==='warrior'?grain.xp:launchXP;
 const state=()=>[p.level,p.xp,c.xpToNextLevel(p.level)],zones=[],stage={};
 const missing=()=>{let n=-p.xp;for(let l=p.level;l<30;l++)n+=c.xpToNextLevel(l);return Math.max(0,n)};
 const {kills,extra,levels}=await journey(c,4,{
  circuit:true,survey:false,trainingCap:3000,
  get train(){return !!j.active()?.current()?.promotion},
  async reload(q){
   if(q.kind!=='talk'||!q.id.endsWith(':12'))return;
   const key=q.map,plan=j.paths[job];
   assert(plan.includes(key));
   const start=state(),desk=j.archive(),rows=desk.rows.filter(q=>q.id.startsWith('survey:'+key+':'));
   const recorded=rows.filter(q=>q.objectives[0].count===q.objectives[0].total);
   const z={key,title:c.MAPS[c.p.map].name,main:start,recorded:recorded.map(r=>[r.id,r.reward.xp]),missingBefore:missing()};
   if(mode==='pair'||mode==='late'&&j.active()?.current()?.promotion){
    assert.equal(desk.mark,'sideOffer');p.x=desk.x;assert(j.speak());await flush();
    const offer=j.archive();assert.equal(offer.mark,'report');
    assert(offer.ready.every(q=>/:0$|:3$/.test(q.id)));
    z.ids=offer.ready.map(q=>q.id);
    z.paid=sum(offer.ready.map(q=>q.reward.xp));
    p.x=offer.x;assert(j.speak());await flush();
    assert.equal(missing(),Math.max(z.missingBefore-z.paid,0));
   }
   z.post=state();z.left=missing();zones.push(z);
  },
  hit(m,i,q){
   if(j.active()?.current()?.promotion){
    const s=stage[p.level]??={start:state(),kills:0,sum:0};s.kills++;
    const before=missing();m.alive=false;m.death=0;c.LeafRoads.killed(m);s.sum+=before-missing();return;
   }
   m.alive=false;m.death=0;c.LeafRoads.killed(m);
  }
 });
 assert.equal(zones.length,j.paths[job].length);
 if(mode==='main')assert.equal(main.jobs[job].e.extra.at(-1),extra.at(-1));
 for(const z of zones){assert.equal(z.recorded.length,2);if(mode==='pair')assert.equal(z.ids.length,2)}
 return {job,mode,zones,extra,stage,kills,final:levels.at(-1)};
}
(async()=>{
 const res=[];
 for(const mode of ['main','pair','late'])for(const job of ['warrior','mage','archer','fighter']){
  const r=await simulate(job,mode);res.push(r);console.log(job,mode,r.zones.map(z=>[z.title,z.main,z.post,z.recorded.length,z.paid||0]),'left',r.zones.at(-1).left,'extra',r.extra.at(-1),'29',r.stage[29]?.kills);
 }
 const result={launchXP,city,grain,res};
 if(process.env.OUTPUT)fs.writeFileSync(process.env.OUTPUT,JSON.stringify(result,null,2)+'\n');
})().catch(e=>{console.error(String(e).slice(0,300));console.error(e.stack.split('\n').filter(x=>x.startsWith('    at ')).slice(0,6));process.exitCode=1});
