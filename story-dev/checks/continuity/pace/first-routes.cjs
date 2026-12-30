'use strict';
// LEAF_TEST_DIST=<v1.0.675 resources/dist> node story-dev/checks/continuity/pace/first-routes.cjs
// The existing journey owns all quest kills and main receipts. No practice
// kill, duplicated guardian, developer grant, synthetic entry or save edits.
// Compare the route through each town to a traveler catching up at the last
// desk. An isolated copy of an actual save is used to try the wayboard.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=process.env.FIRST_STORY_ROOT||path.resolve(__dirname,'../../..');
const {world,journey,nativeXP,flush}=require(path.join(root,'second-sim.cjs'));
const {hist}=require(path.join(root,'checks/continuity/pace/inputs.json'));
const clone=x=>JSON.parse(JSON.stringify(x)),area=c=>c.MAPS[c.p.map];
const sum=rows=>rows.reduce((a,b)=>a+b.reward.xp,0);
const state=c=>[c.p.level,c.p.xp];
assert.equal(hist.carry.mage,hist.carry.archer);
const jobs=['mage','archer','fighter'];
function left(c){
 let delta=-c.p.xp;
 for(let i=c.p.level;i<30;i++)delta+=c.xpToNextLevel(i);
 for(let i=30;i<c.p.level;i++)delta-=c.xpToNextLevel(i);
 return delta;
}
function make(job,save){
 const c=world(job);nativeXP(c);
 c.save=()=>true;
 c.StoryEvents.play=async steps=>{
  for(const s of steps)if(s.type==='choice')s.select(0);
  return 'complete';
 };
 const arrow={'←':'left','→':'right','↑':'up','↓':'down'};
 c.LeafEpisodes={open:async(id,{episode},valid,_,{scene})=>{
  const env={job,key:'Space',time:1,elapsed:.1,prev:null,advised:true,action:''};
  let s=scene.initial(env);
  for(let n=0;n<160;n++){
   assert(valid(),id+' expired');
   const hint=scene.advice?null:scene.hint(s,env);
   const cmd=scene.advice?scene.advice(s):hint.startsWith(env.key)?'use':arrow[hint[0]];
   assert(cmd,id+' hint '+hint);
   const next=clone(s),result=scene.act(next,cmd,env);
   assert(!scene.valid||scene.valid(next),id);
   assert(next.step>=0&&next.step<scene.goals.length);
   episode.state=clone(next);episode.won=!!result?.won;
   if(episode.won)return true;
   env.prev=s;env.action=cmd;s=next;
  }
  throw Error('Puzzle did not finish '+id);
 }};
 for(const name of ['gear/materials','events/life','events/dispatch','events/dispatch-'+job,'events/wayboard']){
  const file=path.join(root,'dist',name+'.js');
  vm.runInContext(fs.readFileSync(file,'utf8'),c,{filename:name});
 }
 if(save){Object.assign(c.p,clone(save));c.loadMap(c.p.map)}
 else c.p.xp=hist.carry.mage;
 return c;
}
async function talk(c,x,amount=0){
 assert(Number.isFinite(x));
 const before=left(c),kills=c.p.kills;
 Object.assign(c.p,{x,y:c.GROUND});
 assert(c.LeafRoads.talk(),area(c).storyId+' @'+x);
 await flush();
 assert.equal(before-left(c),amount,area(c).storyId+' @'+x+' EXP');
 assert.equal(c.p.kills,kills);
}
async function sign(c){
 const j=c.LeafJobChapters,a=j.archive();
 assert.equal(a.mark,'sideOffer',a.key);await talk(c,a.x);
 assert(!j.archive().offered.length);
}
async function maren(c,n){
 const j=c.LeafJobChapters,a=j.archive(),xp=sum(a.ready);
 assert.equal(a.mark,'report');assert.equal(a.ready.length,n,a.key);
 await talk(c,a.x,xp);assert.equal(j.archive().ready.length,0);
 return xp;
}
async function gather(c){
 const r=c.LeafRoads,map=area(c),node=r.gatherNodes(map)[0],old=left(c),kills=c.p.kills;
 assert(map.journey.hunt&&node);
 await talk(c,node.x);for(let i=0;i<12;i++)r.tick(.25);
 assert(c.p.story.gathering?.cooldowns?.[node.id],node.id);
 assert.equal(left(c),old);assert.equal(c.p.kills,kills);
}
async function copyClue(c){
 const a=c.LeafJobChapters.archive();assert(area(c).journey.story&&a);
 await talk(c,a.x);assert(!c.LeafJobChapters.archive());
}
async function request(c){
 const d=c.LeafDispatch,desk=d.spot();assert.equal(desk?.mark,'sideOffer');
 await talk(c,desk.x);assert(d.spot().book);
}
async function solve(c){
 const d=c.LeafDispatch,task=d.spot();assert(task?.field,area(c).storyId);
 await talk(c,task.x);assert(task.book.marks[task.field.i]?.won);
}
async function pay(c,n){
 const d=c.LeafDispatch,ready=d.log().filter(r=>r.status==='ready');
 assert.equal(ready.length,n);assert(c.p.level>=25);
 const xp=sum(ready);
 await talk(c,d.spot().x,xp);assert.equal(d.log().filter(r=>r.claimed).length,n);
 return xp;
}
// No extra monster is fought. Use the live guide's counter (real lanes,
// routeCarry and hero-level adjustment) only as a what-if measurement.
function forecast(c){
 const j=c.LeafJobChapters,key=j.paths[c.p.job].at(-1),map=c.Story.ids[j.active().plan().rows[9].map];
 const missing=Math.max(0,left(c)),kills=c.LeafRoads.trainingKills(map);
 const plan=j.log().find(q=>q.id==='vow:'+key)?.oathPlan;
 if(missing){
  assert(plan);assert.equal(plan.fieldMap,map);assert.equal(plan.left,missing);
  assert.equal(plan.huntOnly,kills);
  assert.equal(plan.kills,c.LeafRoads.trainingKills(map,plan.immediate+plan.local));
 }else{assert.equal(plan,undefined);assert.equal(kills,0)}
 return {state:state(c),missing,kills,extra:Math.max(0,-left(c))};
}
async function boards(source){
 const c=make(source.p.job,source.p),b=c.LeafWayboard,rows=[forecast(c)];
 while(c.p.level<30&&b.spot()){
  const site=b.spot(),row=b.log().at(-1);
  assert.equal(site.i,rows.length-1);assert.equal(site.mark,'sideOffer');
  await talk(c,site.x);assert.equal(b.spot().mark,'report');
  await talk(c,site.x,row.reward.xp);assert(b.log().find(q=>q.id===row.id).claimed);
  rows.push({...forecast(c),paid:row.reward.xp});assert(rows.length<=5);
 }
 assert.equal(c.p.kills,source.p.kills);
 return rows;
}
// Accept before leaving each town and report on the way back, after the
// guardian and before the final main dialogue. Gather on the way to the
// single clue in two cleared fields. The position of the quiet map varies by job.
// A completed town always advances the main story, with no extra hunt.
async function route(job,mode,take){
 const c=make(job),j=c.LeafJobChapters,key=j.paths[job].at(-1);
 const catchup=mode==='late',wantHerbs=mode==='all'||mode==='gather',wantClue=mode==='all'||mode==='rubbing';
 const bosses=[],reports=[];let collected=0,contracts=0;
 const r=await journey(c,0,{survey:false,train:false,async start(q){
  const m=area(c),here=m.journey,home=here.key===key;
  if(q.kind==='kill'&&q.total===1)bosses.push(c.p.level);
  if(catchup)return;
  if(q.id.endsWith(':0')){
   collected=0;await sign(c);if(home&&take)await request(c);
  }else if(q.id.endsWith(':12')){
   assert.equal(collected,wantHerbs?2:0);
   reports.push(await maren(c,2+Number(wantClue)+Number(wantHerbs)));
  }else if(q.kind==='inspect'&&q.total===3){
   if(wantClue)await copyClue(c);
  }else if(q.kind==='inspect'&&here.hunt){
   if(wantHerbs&&collected<2){await gather(c);collected++}
   if(home&&contracts<take){await solve(c);contracts++}
  }
  c.p.x=m.width/2;
 }});
 assert.equal(area(c).storyId,key);
 assert.equal(r.kills,1204);assert.equal(c.p.kills,r.kills);assert.equal(r.extra.reduce((a,b)=>a+b,0),0);
 const info={mode,bosses,chapters:r.levels,mainKills:r.kills,reports};
 if(catchup){
  info.storyOnly=forecast(c);
  await sign(c);reports.push(await maren(c,8));
  if(!take)info.recordOnly=await boards(c);
  // Return along the last road once. The first two different hunting
  // fields plus one rubbing and all four errands require no repeated kill.
  if(take)await request(c);
  const fields=j.active().plan().rows.filter((_,i)=>i>0&&i<11&&i%2).map(q=>q.map);
  for(const id of fields){
   r.walk(id);
   if(area(c).journey.story)await copyClue(c);
   else{
    if(collected<2){await gather(c);collected++}
    if(contracts<take){await solve(c);contracts++}
   }
  }
  for(let i=3;i>=0;i--)r.walk(fields[i]);r.walk(key);
  assert.equal(collected,2);reports.push(await maren(c,2));
 }
 assert.equal(contracts,take);assert.equal(c.p.kills,r.kills);
 info.beforeResidents=forecast(c);
 info.residentXP=take?await pay(c,take):0;
 info.resident=await boards(c);
 assert.equal(info.resident[0].missing-info.resident[0].extra,info.beforeResidents.missing-info.beforeResidents.extra-info.residentXP);
 assert.equal(c.p.kills,r.kills);
 return info;
}
(async()=>{
 console.log('Lv.10 선착장 '+hist.carry.mage+' EXP · 필수 토벌 1,200 + 수호자 4 · 추가 사냥 없이 집계');
 console.log('late는 마지막 마을에서 기록 일괄 보고 후 그 지역 채집과 탁본만 보충합니다. 다른 경로는 각 마을에서 차례로 보고합니다.');
 console.log('작전판은 0~4회까지 차례대로 보고하고 Lv.30이면 중단. 숫자는 실제 추가 토벌이 아닌 마지막 사냥터 스폰 순환 시 필요한 마릿수 추정.');
 console.log('주민은 마지막 마을 사냥터 순으로 N건을 마치고 일괄 보고합니다. 대화 자동, 퍼즐은 힌트 사용. 이동·실제 전투 시간·화면은 측정하지 않습니다.');
 for(const job of jobs){
  const data=[];
  for(const mode of ['late','records','rubbing','gather','all']){
   const counts=a=>a.map(r=>r.kills).join('/');
   const result=await route(job,mode,0);
   const {resident:noResident,residentXP, ...summary}=result;
   const variants=[{tasks:0,xp:residentXP,boards:noResident}];
   if(mode==='late')console.log(job,'메인만',summary.storyOnly.kills,'이전 기록 8건 보고 + 작전판',counts(summary.recordOnly));
   const label={late:'마렌 일괄 + 마지막 지역 조사',records:'처치만',rubbing:'처치 + 탁본',gather:'처치 + 채집',all:'마렌 전부'}[mode];
   for(const n of mode==='late'||mode==='all'?[1,2,3,4]:[4]){
    // Run the actual quest separately. No fabricated marks for partial reports.
    const v=await route(job,mode,n);
    assert.deepEqual(v.beforeResidents,result.beforeResidents);
    assert.deepEqual(v.reports,result.reports);
    assert.deepEqual(v.chapters,result.chapters);
    variants.push({tasks:n,xp:v.residentXP,boards:v.resident});
   }
   console.log(job,label,'보스 도전 Lv.',result.bosses.join('/'),variants.map(v=>'주민 '+v.tasks+'건 '+counts(v.boards)).join(' · '));
   data.push({...summary,variants});
  }
  console.log('FIRST_ROUTES '+JSON.stringify({job,data}));
 }
})().catch(e=>{console.error(e);process.exitCode=1});
