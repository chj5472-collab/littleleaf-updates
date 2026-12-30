'use strict';
// LEAF_TEST_DIST=<v1.0.675 resources/dist> node story-dev/checks/continuity/pace/vow-cost.cjs
// VOW_COST lines are JSON. A disagreement with the live quest guide fails the run.
// No browser, combat timing, external writes, or modified save. All paths fork
// from the same main-only route immediately after its last campaign report.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
assert(process.env.LEAF_TEST_DIST,'Set LEAF_TEST_DIST to v1.0.675 resources/dist');
const {world,journey,nativeXP,flush}=require('../../../second-sim.cjs');
const {hist}=require('./inputs.json');
const {harvest,war}=require('./harvest.cjs');
const jobs=['warrior','mage','archer','fighter'];
const copy=x=>JSON.parse(JSON.stringify(x));
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const value=rows=>sum(rows.map(q=>q.reward.xp));
const state=c=>[c.p.level,c.p.xp];
function gap(c){
 let exp=-c.p.xp;
 for(let n=c.p.level;n<30;n++)exp+=c.xpToNextLevel(n);
 for(let n=30;n<c.p.level;n++)exp-=c.xpToNextLevel(n);
 return exp; // negative when surplus XP carries past level 30
}
// Mirror audit.cjs before the warrior's eastern road. The 15+15 camp rabbits
// precede the promotion. Harvest assumes flour and gears obtained by kill 50.
function warriorStart(){
 const p=war.p,w={arrivedJob:'warrior',palaceStep:17,patrol:{stage:1,count:0,paid:{}}};
 Object.assign(p,{job:null,level:10,xp:hist.carry.mage,story:{journal:{windhaven:w}}});
 for(const lv of [11,12])for(let i=0;i<15;i++)
  war.gainXP(Math.max(1,Math.round(war.xpToNextLevel(lv)*.45/(5*lv+5))));
 p.job='warrior';
 const earlier=[],kill=()=>war.gainXP(war.LeafChapter.fieldXP(10));
 for(const stage of [1,2,5,6,7]){
  w.patrol.stage=stage;
  const quest=war.LeafChapter.patrol();
  for(let n=0;n<(quest.total||60);n++)kill();
  war.gainXP(quest.xp);
  if(stage===2||stage===7){
   let n=0;while(p.level<(stage===2?13:15)){assert(++n<600);kill()}
   earlier.push(n);
  }
 }
 const grain=harvest({side:false,spawnXP:p.xp});assert.equal(grain.hp,25);
 return {xp:grain.xp,priorTraining:earlier.concat(grain.extra)};
}
const start=warriorStart();
// Keep real field input and payment code. Replace only the dialogue and
// puzzle windows. Use the scene's own hint for each action, never assign XP.
function activities(c){
 const moves={};
 const load=name=>{
  const file=path.resolve(__dirname,'../../../dist',name+'.js');
  vm.runInContext(fs.readFileSync(file,'utf8'),c,{filename:file});
 };
 for(const name of ['gear/materials','events/wayboard','events/dispatch'])load(name);
 if(c.p.job!=='warrior')load('events/dispatch-'+c.p.job);
 c.StoryEvents.play=async steps=>{
  for(const s of steps)if(s.type==='choice')s.select(0);
  return 'complete';
 };
 const arrow={'←':'left','→':'right','↑':'up','↓':'down'};
 c.LeafEpisodes={open:async(id,{episode},valid,_,{scene})=>{
  const env={job:c.p.job,key:'Space',time:1,elapsed:.1,prev:null,advised:true,action:''};
  let s=scene.initial(env);
  for(let n=1;n<=160;n++){
   assert(valid(),id+' expired');
   const hint=scene.advice?null:scene.hint(s,env);
   const cmd=scene.advice?scene.advice(s):hint.startsWith(env.key)?'use':arrow[hint[0]];
   assert(cmd,id+' has no action for '+hint);
   const next=copy(s),result=scene.act(next,cmd,env);
   assert(!scene.valid||scene.valid(next),id);
   assert(next.step>=0&&next.step<scene.goals.length);
   episode.state=copy(next);episode.won=!!result?.won;
   if(episode.won){assert(!moves[id]);moves[id]=n;return true}
   env.prev=s;env.action=cmd;s=next;
  }
  throw Error('No solution within 160 inputs: '+id);
 }};
 return moves;
}
const here=c=>c.MAPS[c.p.map];
async function talk(c,x){
 assert(Number.isFinite(x));Object.assign(c.p,{x,y:c.GROUND});
 assert(c.LeafRoads.talk(),'Interaction unavailable '+here(c).storyId+' @'+x);
 await flush();
}
async function maren(c){
 const desk=c.LeafJobChapters.archive();
 assert.equal(desk.mark,'report');
 const before=gap(c),amount=value(desk.ready);
 await talk(c,desk.x);assert.equal(before-gap(c),amount);
 const done=c.LeafJobChapters.archive();
 assert(!done.mark);assert.equal(done.ready.length,0);
 return amount;
}
// Collect in two different hunting areas and take the rubbing in the story
// area. Walk back through the portals without entering the guardian's room.
async function survey(c,walk,key,dispatch=false){
 const r=c.LeafRoads,j=c.LeafJobChapters;
 assert.equal(here(c).storyId,key);
 const maps=c.MAPS.filter(m=>m?.journey?.key===key&&m.journey.i>=1&&m.journey.i<=5)
  .sort((a,b)=>a.journey.i-b.journey.i);
 assert.equal(maps.length,5);
 let gathered=0,records=0;
 const before=gap(c);
 for(const map of maps){
  walk(map.storyId);
  if(map.journey.story){
   const site=j.archive();assert.equal(site.key,key);await talk(c,site.x);assert(!j.archive());
  }else{
   if(gathered<2){
    const [node]=r.gatherNodes(map);
    await talk(c,node.x);
    for(let n=0;n<12;n++)r.tick(.25);
    assert(c.p.story.gathering?.cooldowns?.[node.id],node.id);gathered++;
   }
   if(dispatch){
    const site=c.LeafDispatch.spot();assert(site?.field,map.storyId);
    await talk(c,site.x);
    assert(site.book.marks[site.field.i]?.won);records++;
   }
  }
 }
 for(let i=3;i>=0;i--)walk(maps[i].storyId);
 walk(key);
 assert.equal(gathered,2);assert.equal(records,dispatch?4:0);assert.equal(gap(c),before);
 const ready=j.archive().ready;
 assert.equal(ready.length,2);assert(ready.every(q=>q.id.startsWith('survey:'+key+':')));
 return maren(c);
}
async function local(c,walk,key){
 const contract=c.LeafDispatch.client(key);
 assert.equal(!!contract,c.p.job!=='warrior');
 if(contract){
  assert.equal(contract.mark,'sideOffer');
  await talk(c,contract.x);assert(c.LeafDispatch.client(key).book);
 }
 const surveyXP=await survey(c,walk,key,!!contract);
 let dispatchXP=0;
 if(contract){
  const ready=c.LeafDispatch.log();assert(ready.length===4&&ready.every(q=>q.status==='ready'));
  dispatchXP=value(ready);const before=gap(c);
  await talk(c,contract.x);assert.equal(before-gap(c),dispatchXP);
  assert(c.LeafDispatch.log().every(q=>q.claimed));
 }
 const b=c.LeafWayboard,boardXP=b.estimate(),before=gap(c);
 for(let n=0;b.spot();n++){
  assert(n<4);const {x}=b.spot();assert.equal(b.spot().mark,'sideOffer');
  await talk(c,x);assert.equal(b.spot().mark,'report');
  await talk(c,x);
 }
 assert.equal(b.log().length,contract?4:2);
 assert(b.log().every(q=>q.claimed));assert.equal(before-gap(c),boardXP);
 return {surveyXP,dispatchXP,boardXP};
}

// Simulate cooldowns, positions and credits in isolated copies of the same
// character. No kill in one fork affects other choices. The bounds hold the
// preceding main-quest fights fixed and vary only the last field's species.
function hunt(job,player,field,mode){
 const c=world(job);nativeXP(c);Object.assign(c.p,copy(player));
 const p=c.p,r=c.LeafRoads;
 c.loadMap(p.map);
 for(let n=0;here(c).storyId!==field;n++){
  assert(n<5,field);const door=r.gates().find(d=>d.x===150);
  Object.assign(p,{x:door.x,y:c.GROUND});assert(r.portal());
 }
 const slots=here(c).journey.hunt.slots;p.x=120;
 for(let i=0;i<=slots.length;i++)r.tick(.2);
 assert.equal(c.mobs.length,slots.length);
 const levels=c.mobs.map(m=>m.level);
 const fixed=mode==='high'?Math.max(...levels):Math.min(...levels);
 const lanes=c.mobs.filter(m=>mode==='cycle'||m.level===fixed).map(m=>m.lane);
 const before=gap(c);let kills=0;
 while(p.level<30){
  assert(kills<3000,'No promotion '+field);
  r.tick(5);
  const lane=lanes[kills%lanes.length],m=c.mobs.find(m=>m.alive&&m.lane===lane);
  assert(m&&!m.roadBoss,'Missing lane '+lane);
  m.alive=false;m.death=0;r.killed(m);assert(m.paid);
  kills++;
 }
 assert.equal(c.p.kills-player.kills,kills);
 return {kills,earned:before-gap(c),carry:p.xp};
}
function cost(c,key,field,initial){
 const left=gap(c),q=c.LeafJobChapters.log().find(q=>q.id==='vow:'+key);
 const plan=q?.oathPlan;
 if(left>0)assert(plan,'Missing oathPlan '+key);
 else assert(!plan,'Oath guide remained active after Lv.30');
 if(plan){
  assert.equal(plan.target,30);assert.equal(plan.left,Math.max(0,left));
  assert.equal(c.MAPS[plan.fieldMap]?.storyId,field);assert.equal(plan.area,c.MAPS[plan.fieldMap].name);
 }
 const run=mode=>left>0?hunt(c.p.job,c.p,field,mode):{kills:0,earned:0,carry:c.p.xp};
 const {kills,earned}=run('cycle'),low=run('high').kills,high=run('low').kills;
 assert(low<=kills&&kills<=high);
 const forecast=c.LeafRoads.trainingKills(c.Story.ids[field]);
 assert.equal(forecast,kills,key+' forecast before further reports');
 return {state:state(c),paid:initial-left,left:Math.max(0,left),surplus:Math.max(0,-left),kills,range:[low,high],huntXP:earned,forecast,
  guide:plan?{left:plan.left,immediate:plan.immediate,local:plan.local,other:plan.other,kills:plan.kills}:null};
}
async function compare(job){
 const c=world(job);nativeXP(c);c.p.xp=job==='warrior'?start.xp:hist.carry.mage;
 const r=await journey(c,0,{survey:false,train:false});
 const j=c.LeafJobChapters,key=j.active().key,route=Array.from(j.paths[job]),field=j.active().current().training;
 assert.equal(here(c).storyId,key);assert(field);
 const moves=activities(c),initial=gap(c),cases=[];
 const announced=j.log().find(q=>q.id==='vow:'+key)?.oathPlan;
 assert(announced,'Missing first forecast '+job);
 const afterRecords=c.LeafRoads.trainingKills(announced.fieldMap,announced.immediate);
 const record=()=>cases.push(cost(c,key,field,initial));
 const stamp=()=>JSON.stringify([c.p.kills,c.p.story.journal.pilgrimage]);
 const saved=stamp();record();
 const desk=j.archive();assert.equal(desk.mark,'sideOffer');
 await talk(c,desk.x);assert.equal(gap(c),initial);
 const immediate=await maren(c);record();
 const details=await local(c,r.walk,key);
 const localXP=sum(Object.values(details));record();
 let other=0;
 for(let i=route.length-2;i>=0;i--){
  const town=route[i];r.walk(town);
  other+=await survey(c,r.walk,town);
 }
 for(const town of route.slice(1))r.walk(town);
 assert.equal(here(c).storyId,key);assert.equal(saved,stamp());
 record();
 for(const [idx,row]of cases.entries()){
  const plan=row.guide;if(!plan)continue;
  assert.equal(plan.immediate,idx===0?immediate:0,key+' immediate');
  assert.equal(plan.local,idx<2?localXP:0,key+' local');
  assert.equal(plan.other,idx<3?other:0,key+' other');
  assert.equal(plan.kills,idx<3?cases[2].kills:row.kills,key+' residual hunt');
 }
 assert.equal(afterRecords,cases[1].kills,key+' forecast after existing records');
 assert.equal(cases[3].paid,immediate+localXP+other);
 assert.equal(Object.keys(moves).length,job==='warrior'?2:8);
 return {job,key,field,priorTraining:job==='warrior'?start.priorTraining:[],chapters:r.beforeTraining,
  cases,receipts:{immediate,...details,other},moves};
}
(async()=>{
 console.log('부두 Lv.10 '+hist.carry.mage+' EXP · 전사 이전 13/15/20/25레벨 보충 사냥 '+start.priorTraining.join('/')+'마리 제외 · 밀가루와 톱니 각 50마리 기준');
 console.log('최종 보고 후 갈래별 누적 의뢰 EXP, Lv.30 부족·초과 EXP, 마지막 사냥터 스폰 지점 순환 처치 수 [최고·최저 레벨만 선택한 경우], 사냥 지급 EXP');
 console.log('메인 토벌 순서는 audit.cjs와 동일. 의뢰는 일반 지급 로직, 대화는 자동 진행, 퍼즐은 힌트 사용. 이동·시간·실전 피해량은 측정하지 않음.');
 const labels=['① 사냥만','② 누적 기록 보고','③ ② + 마지막 마을 조사·지역 부탁·작전판','④ ③ + 이전 마을 조사'];
 for(const job of jobs){
  const row=await compare(job);
  console.log(job,row.field,row.receipts);
  for(let i=0;i<4;i++){
   const q=row.cases[i];
   console.log(labels[i],'+ '+q.paid+' / 부족 '+q.left+' / 초과 '+q.surplus+' / '+q.kills+'마리 ['+q.range.join('~')+'] / 사냥 +'+q.huntXP);
  }
  console.log('VOW_COST '+JSON.stringify(row));
 }
})().catch(e=>{console.error(e);process.exitCode=1});
