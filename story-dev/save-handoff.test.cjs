'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),vm=require('node:vm'),fs=require('node:fs');
const {world,nativeXP,flush}=require('./second-sim.cjs');
const copy=value=>JSON.parse(JSON.stringify(value));

// Use the real quest handoffs, patched XP curve, prompts and final-town maps.
// The backing slot is isolated. Stage only the field marks before a report.
function setup(job,kind,level=29){
 const c=world(job);
 nativeXP(c);
 const j=c.p.story.journal,keys=c.LeafJobChapters.paths[job],key=keys.at(-1);
 Object.assign(c.p,{job,level,xp:level===60?0:c.xpToNextLevel(level)-1,hp:23,mp:12});
 j.pilgrimage=Object.fromEntries(keys.map(k=>[k,{step:13,count:0,seen:[]}]));
 j.rubbings={[key]:true};
 for(const id of ['wayboard','dispatch',...(job==='warrior'?[]:['dispatch-'+job])]){
  vm.runInContext(fs.readFileSync(__dirname+'/dist/events/'+id+'.js','utf8'),c,{filename:id});
 }
 c.loadMap(c.Story.ids[key]);
 const station=()=>kind==='surveys'?c.LeafJobChapters.archive():
  kind==='dispatch'?c.LeafDispatch.spot():c.LeafWayboard.spot();
 c.LeafEpisodes={open:async()=>{io.opens++;return false}};
 c.p.x=station().x;
 const io={writes:0,opens:0,slot:copy(c.p)};
 c.StoryEvents.play=async steps=>{
  for(const step of steps)if(step.type==='choice')step.select(0);
  return io.cancel?'cancel':'complete';
 };
 c.save=()=>{
  io.writes++;
  if(io.fail==='throw')throw Error('storage unavailable');
  if(io.fail==='full')return false;
  io.slot=copy(c.p);return true;
 };
 c.msg=t=>io.notice=t;
 const talk=async()=>{io.writes=0;io.notice='';assert(c.LeafRoads.talk());await flush()};
 const ready=()=>kind==='surveys'?c.LeafJobChapters.archive().ready:
  (kind==='dispatch'?c.LeafDispatch:c.LeafWayboard).log().filter(row=>row.status==='ready');
 function finish(){
  if(kind==='dispatch'){
   for(const f of c.LeafDispatch.debugFields(key))j.dispatch[key].marks[f.i]={version:1,won:true};
  }else if(kind==='wayboard'){
   Object.assign(j.wayboard[key][0],{state:{step:2,n:44,dir:1,open:true},won:true});
  }
  io.slot=copy(c.p);
 }
 return {c,j,io,key,talk,finish,ready,station};
}

for(const job of ['warrior','mage','archer','fighter']){
 for(const kind of ['surveys','wayboard',...(job==='warrior'?[]:['dispatch'])]){
  test(job+' · '+kind+' 수락·보고 저장 실패 시 장부와 레벨을 함께 복원하고 재시도는 한 번만 반영한다',async()=>{
   const {c,j,io,talk,finish,ready,station}=setup(job,kind);
   const p=c.p;
   for(const report of [false,true]){
    if(report)finish();
    const original=copy(p),prior=j[kind],xp=ready().reduce((n,q)=>n+q.reward.xp,0);
    assert.equal(xp>0,report);
    io.cancel=true;await talk();io.cancel=false;
    assert.equal(io.writes,0);assert.deepEqual(copy(p),original);
    for(const fail of ['full','throw']){
     io.fail=fail;c.levelUpPending=fail==='throw';
     await talk();assert.equal(io.writes,1);
     assert.match(io.notice,/저장/);assert.equal(j[kind],prior);
     assert.deepEqual(copy(p),original);assert.deepEqual(io.slot,original);
     assert.equal(c.levelUpPending,fail==='throw');
     assert.equal(station().mark,report?'report':'sideOffer');
     if(!report)assert.equal(io.opens,0);
    }
    c.levelUpPending=false;io.fail=null;
    await talk();assert.equal(io.writes,1);
    assert.deepEqual(io.slot,copy(p));
    if(!report){
     assert(j[kind]);assert.equal(p.level,29);assert(!c.levelUpPending);
     if(kind==='wayboard')assert.equal(io.opens,1);
    }else{
     assert.equal(p.level,30);assert.equal(p.xp,xp-1);
     assert.equal(p.hp,c.maxHP());assert.equal(p.mp,c.maxMP());assert(c.levelUpPending);
     assert.equal(ready().length,0);
     c.p=copy(io.slot);c.loadMap(c.p.map);
     assert.equal(ready().length,0);assert.notEqual(station()?.mark,'report');
     assert.equal(c.p.xp,xp-1);
    }
   }
  });
 }
}

for(const kind of ['surveys','dispatch','wayboard'])test('만렙 '+kind+' · 지급액 0에서도 저장 실패 후 다시 보고한다',async()=>{
 const {c,io,talk,finish,ready,station}=setup('mage',kind,60);
 await talk();finish();
 assert(ready().length>0);assert(ready().every(q=>q.reward.xp===0));
 io.fail='full';await talk();assert.equal(io.writes,1);assert.equal(station().mark,'report');
 assert.deepEqual(copy(c.p),io.slot);
 io.fail=null;await talk();assert.equal(io.writes,1);
 assert.equal(ready().length,0);assert.equal(c.p.xp,0);assert.equal(c.p.level,60);
 assert.deepEqual(copy(c.p),io.slot);
});

test('기존 직접 경험치 지급은 레벨업 유무와 관계없이 종전대로 저장한다',()=>{
 const {c,io}=setup('mage','surveys');
 c.p.xp=0;c.gainXP(5);assert.equal(io.writes,1);assert.equal(io.slot.xp,5);
 c.gainXP(c.xpToNextLevel(29));assert.equal(io.writes,2);
 assert.equal(io.slot.level,30);assert.equal(io.slot.xp,5);assert(c.levelUpPending);
});
