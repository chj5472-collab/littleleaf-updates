'use strict';
// A failed slot write must not pay the step, remember the choice, or
// consume the interaction. The retry uses the same button in the same room.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {world,flush,nativeXP}=require('./second-sim.cjs');
const copy=o=>JSON.parse(JSON.stringify(o));
function scene(job,step){
 const c=world(job);nativeXP(c);
 for(const id of ['road-voices','witnesses','field-stories','trek','first-trails','reunion','voices-near','voices-far'])
  vm.runInContext(fs.readFileSync(__dirname+'/dist/events/'+id+'.js','utf8'),c);
 const {p,LeafJobChapters:j,LeafRoads:r}=c,key=j.paths[job][0],book=p.story.journal;
 Object.assign(c,{time:1,action:null});
 Object.assign(p,{job,level:14,xp:c.xpToNextLevel(14)-1,hp:53,mp:17,x:700,y:c.GROUND,vx:0,vy:0,dir:1});
 const row={step,count:0,seen:[]};book.pilgrimage={[key]:row};
 const q=j.active().current();
 row.count=q.kind==='kill'?q.total:0;
 c.loadMap(c.Story.ids[q.map]);p.x=c.MAPS[p.map].width/2;
 const io={slot:copy(p),writes:0,error:true,line:'',sounds:0};
 c.StoryEvents.play=async steps=>{
  for(const x of steps)if(x.type==='choice')x.select(1);
  return 'complete';
 };
 c.leafSound.play=()=>io.sounds++;
 c.save=()=>{
  io.writes++;
  if(io.error==='throw')throw new Error('disk full');
  if(io.error)return false;
  io.slot=copy(c.p);return true;
 };
 c.msg=v=>io.line=v;
 async function talk(){
  io.writes=0;io.line='';r.talk();await flush();
  if(io.error)assert.match(io.line,/저장/);
 }
 function reconnect(){c.p=copy(io.slot);c.loadMap(c.p.map)}
 return {c,key,book,row,p,q,io,talk,reconnect};
}
for(const job of ['mage','archer','fighter']){
 test(job+' · 조사·선택·과녁·도움 요청을 저장한 뒤에만 다음 행동으로 넘어간다',async()=>{
  const {c,p,q,row,io,talk,book,reconnect}=scene(job,2),field=c.LeafFieldStories;
  await talk();assert.equal(row.count,0);assert.equal(row.seen.length,0);assert(!book.witnesses);
  // Store the inspection itself, then fail at the following choice.
  row.count=1;row.seen=[q.target+'_1'];io.slot=copy(p);
  io.error='throw';await talk();assert(!book.witnesses);assert.equal(c.p.level,14);
  io.error=false;await talk();assert.equal(book.witnesses[q.id].pick,1);
  const a=field.field(),t=field.target(a),dir=t.turn||1;
  p.x=t.cx-67*dir;p.y=t.y;p.dir=dir;
  const hit=()=>job==='fighter'?field.hand(dir,105):field.projectile({kind:job==='archer'?'arrow':'bolt',dir,x:t.cx+20*dir,y:t.cy,life:1},t.cx-40*dir,t.cy);
  const sounds=io.sounds;io.error=true;assert(!hit());assert.equal(io.sounds,sounds);assert.equal(field.field().mark.hits,0);
  assert.equal(io.slot.story.journal.witnesses[q.id].hits,0);
  io.error=false;assert(hit());assert.equal(io.sounds,sounds+1);assert.equal(field.field().mark.hits,1);
  p.x=c.MAPS[p.map].width/2;p.y=c.GROUND;
  io.error=true;await talk();assert.equal(row.step,2);assert(!field.field().mark.assisted);
  io.error=false;await talk();reconnect();
  assert.equal(c.p.story.journal.pilgrimage[a.key].step,3);assert.equal(c.p.level,15);
 });
 test(job+' · 첫 탐험 보상과 기억을 한 슬롯에 함께 저장하고 재접속한다',async()=>{
  const {c,p,key,row,book,io,talk,reconnect}=scene(job,1);
  row.trek={v:1,pick:0,step:0,reply:false,short:true,help:false};
  io.slot=copy(p);const expected=copy(p);
  await talk();assert.deepEqual(copy(p),expected);assert.equal(io.writes,1);
  assert(!book.firstTrails);assert(!c.levelUpPending);assert.deepEqual(io.slot,expected);
  io.error=false;await talk();assert.equal(io.writes,1);reconnect();
  const j=c.p.story.journal;
  assert.equal(j.firstTrails[key].pick,0);assert.equal(j.pilgrimage[key].step,2);
  assert.equal(c.p.xp,Math.round(c.xpToNextLevel(10)*.2)-1);
 });
 test(job+' · 수호자 뒤의 선택과 답을 저장 실패 뒤에도 정확히 한 번만 보고한다',async()=>{
  const {c,p,key,row,book,io,talk,reconnect}=scene(job,11);
  await talk();assert(!row.reunion);assert.equal(row.step,11);
  io.error=false;await talk();assert.equal(row.reunion.pick,1);
  const first=copy(row.reunion);
  io.error=true;await talk();assert.deepEqual(copy(row.reunion),first);
  row.reunion={...first,help:true};io.slot=copy(p);
  io.error='throw';await talk();assert.equal(row.step,11);assert(!book.roadAnswers);
  assert.equal(p.level,14);assert.equal(p.hp,53);assert.equal(p.mp,17);assert(!c.levelUpPending);
  io.error=false;await talk();assert.equal(io.writes,1);reconnect();
  const saved=c.p.story.journal;
  assert.equal(saved.roadAnswers[key],1);assert.equal(saved.pilgrimage[key].step,12);
  assert.equal(c.p.xp,Math.round(c.xpToNextLevel(14)*.2)-1);
 });
}
