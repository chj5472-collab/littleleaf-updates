'use strict';
// Final road reports, the live journal and the portal hint must agree on where to go next.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const {world,flush,nativeXP}=require('./second-sim.cjs');
const routes={mage:'vowelspring',archer:'nightpine',fighter:'openhand',warrior:'dawnwall'};
const caldeon=['side:rowen-lunch','side:tomas-letters','side:rose-barley'];
function setup(job){
 const c=world(job),j=c.p.story.journal,route=c.LeafJobChapters.paths[job],key=routes[job];
 Object.assign(c.p,{job,level:29,hp:150,x:1440,y:574,coins:100});
 Object.assign(j,{entries:{},pins:[],muted:[],pilgrimage:{}});
 for(const town of route)j.pilgrimage[town]={step:town===key?12:13,count:0,seen:[]};
 // Install the destination IDs even in non-warrior saves. Missing map data
 // would mask leaked commissions in the public journal.
 for(const storyId of ['caldeonCity','eastCaravan','dewbrookMeadow','barleyFields','cloverMeadow','dandelionWay'])
  c.Story.ids[storyId]=c.MAPS.push({storyId,name:storyId})-1;
 Object.assign(c.Story,{current:()=>null,stages:[]});
 c.LeafChapter={log:()=>[],on:()=>false};
 vm.runInContext(fs.readFileSync(__dirname+'/dist/events/quest-log.js','utf8'),c,{filename:'quest-log.js'});
 c.loadMap(c.Story.ids[key]);
 return c;
}
const log=c=>c.LeafQuestLog.snapshot();
// Use the real field and journal renderers without opening a browser window.
function cards(c){
 c.LeafEpisodes={};
 for(const name of ['dispatch','dispatch-mage','dispatch-archer','dispatch-fighter','wayboard'])
  vm.runInContext(fs.readFileSync(__dirname+'/dist/events/'+name+'.js','utf8'),c,{filename:name+'.js'});
 const js=fs.readFileSync(__dirname+'/dist/gear/journal.js','utf8');
 return vm.runInContext('(()=>{const hud={},summary={},ico=()=>"",symbol=()=>"";'+
  js.slice(js.indexOf(' const escape='),js.indexOf(' const supplies='))+
  js.slice(js.indexOf(' function opportunities('),js.indexOf(' function showDetail('))+
  js.slice(js.indexOf(' function splitHud('),js.indexOf(' function renderHud('))+
  'return (v,q)=>{splitHud(v.tracked.map(id=>v.quests.find(q=>q.id===id)),"Q",v);return {hud:hud.innerHTML,card:preparation(q)}}})()',c);
}
function next(c,key,goal,kind){
 const view=log(c),active=view.quests.filter(q=>q.type==='main'&&q.status!=='completed');
 assert.equal(active.length,1);
 const row=active[0];
 assert.equal(row.id,'vow:'+key);
 assert(view.tracked.includes(row.id));
 assert.equal(row.targetRegionId,goal);assert.equal(row.map,c.Story.ids[goal]);
 assert.equal(row.objectives[0].kind,kind);assert.equal(row.reward,null);
 return row;
}
function follow(c,dest){
 const r=c.LeafRoads,d=r.gates().at(-1),hint=r.guidance();
 assert.equal(c.MAPS[d.to].storyId,dest,'highlighted portal');
 assert.equal(hint[2],d.x,'arrow and portal agree');
 c.p.x=d.x;assert(r.portal());assert.equal(c.p.map,c.Story.ids[dest]);
}
for(const [job,key] of Object.entries(routes)){
 test(job+' · oath choices, report links and hunting guidance do not change a receipt or another slot',()=>{
  const c=setup(job),{p,LeafQuestLog:l}=c,render=cards(c);
  p.level=25;p.xp=0;p.story.journal.pilgrimage[key].step=13;
  const id='vow:'+key,read=()=>{
   const v=log(c),q=v.quests.find(r=>r.id===id);
   return {v,q,plan:q.oathPlan,...render(v,q)};
  };
  const before=JSON.stringify(p),{v,q,plan,card,hud}=read(),field=plan.fieldMap;
  const text=n=>n.toLocaleString('ko-KR');
  assert.equal(plan.left>plan.immediate+plan.local,true);
  assert(hud.includes(text(plan.left)+' EXP 남음 · Q 전직 준비'));
  assert(hud.includes(plan.next.label)&&hud.includes('data-offer="'+plan.next.id+'"'));
  assert(card.includes('data-prep-map="'+field+'"')&&card.includes('data-hunt="'+field+'" aria-pressed="false"'));
  assert(card.includes('약 '+text(plan.kills)+'마리'));
  assert.equal((card.match(/class="jroffer"/g)||[]).length,plan.tasks.length);
  for(const t of plan.tasks){
   assert(v.quests.some(r=>r.id===t.id&&r.type==='side'&&!r.claimed));
   assert(card.includes('data-offer="'+t.id+'"')&&card.includes(t.hint));
  }
  const record=v.quests.find(r=>r.id===plan.next.id);
  assert.equal(record.status,'available');assert.equal(record.objectives[0].count,record.objectives[0].total);
  if(job==='warrior')assert(!card.includes('이전 지역 미완'));
  else{
   assert(card.includes('data-offer="'+plan.earlier+'"')&&card.includes('이전 지역 미완'));
   assert(!plan.earlier.includes(':'+key+':'));
   const entry=v.quests.find(r=>r.id===plan.earlier);
   assert(entry.objectives[0].count<entry.objectives[0].total);
  }
  const mixed=render(v,{...q,oathPlan:{...plan,kills:null}}).card;
  assert(mixed.includes(text(plan.left-plan.immediate-plan.local)+' EXP 필요'));
  assert(!mixed.includes('도달할 수 있어요'));
  assert(!l.prioritizeHunt(id,field,true,1));
  assert(!l.prioritizeHunt(id,p.map,true,0));
  assert(!l.prioritizeHunt(record.id,field,true,0));
  assert(l.prioritizeHunt(id,field,true,0));
  const only=read();
  assert(only.card.includes('사냥만 하면 약 '+text(only.plan.huntOnly)+'마리'));
  assert(only.card.includes('aria-pressed="true"')&&!only.hud.includes(plan.next.label));
  assert(only.plan.huntOnly>plan.kills);
  c.activeCharacterSlot=1;assert(!l.prefersHunt(field));c.activeCharacterSlot=0;
  c.p=JSON.parse(before);assert(!l.prefersHunt(field));c.p=p;
  assert(l.prioritizeHunt(id,field,false,0));assert.equal(read().card,card);
  assert.equal(JSON.stringify(p),before);
 });
 test(job+' · shared desk favours reports, then the current road, without replacing a manual pin',async()=>{
  const c=setup(job),{p,LeafQuestLog:l,LeafRoads:r}=c,render=cards(c),j=p.story.journal;
  p.level=25;p.xp=0;j.pilgrimage[key].step=13;p.x=1070;
  const side=()=>log(c).tracked[1];
  assert(r.talk());await flush();
  assert.equal(log(c).quests.find(q=>q.id===side()).status,'ready');
  assert(r.talk());await flush();
  assert(side().startsWith('survey:'+key+':'));
  const pinned=side();
  j.wayboard={[key]:[{won:true}]};
  const board='wayboard:'+key+':0';
  assert.equal(side(),board);
  const v=log(c),{hud}=render(v,v.quests.find(q=>q.id==='vow:'+key));
  assert(hud.includes('작전판에 결과 보고')&&!hud.includes('작전판에게 보고'));
  assert(l.track(pinned,true,0));assert.equal(side(),pinned);
  c.loadMap(c.Story.ids[key+'_1']);assert.equal(side(),pinned);
  assert(l.track(pinned,false,0));assert.notEqual(side(),pinned);
  c.loadMap(c.Story.ids[key]);assert.equal(side(),board);
  assert(!j.pins.length&&j.muted.includes(pinned));
 });
 test(job+' · final report, Maren or training, then mentor at 30 without reopening the map',async()=>{
  const c=setup(job),{p,LeafRoads:r,LeafJobChapters:j}=c;
  nativeXP(c);
  const report=Math.round(c.xpToNextLevel(29)*.2);
  p.xp=c.xpToNextLevel(29)-report-1;
  assert.equal(j.active().current().id,'vow:'+key+':12');
  assert(r.talk());await flush();
  assert.equal(p.story.journal.pilgrimage[key].step,13);
  assert.equal(p.level,29);assert.equal(p.xp,c.xpToNextLevel(29)-1);
  assert.equal(j.promotionReady(),false);
  const hunt=key+'_5',row=next(c,key,key,'level'),plan=row.oathPlan;
  assert.equal(plan.fieldMap,c.Story.ids[hunt]);
  assert.equal(plan.left,1);
  assert.match(plan.next.label,/마렌/);
  assert.equal(r.guidance()[2],plan.next.x);
  const route=on=>assert(c.LeafQuestLog.prioritizeHunt(row.id,plan.fieldMap,on,0));
  route(true);
  const level=next(c,key,hunt,'level').objectives[0];
  assert.equal(level.count,29);assert.equal(level.total,30);
  follow(c,key+'_1');
  route(false);
  assert.equal(next(c,key,key,'level').oathPlan.next.id,plan.next.id);
  const back=r.routeGate(c.MAPS[c.Story.ids[key]]);
  assert.equal(back.to,c.Story.ids[key]);
  assert.equal(r.guidance()[2],back.x);
  p.x=back.x;assert(r.portal());assert.equal(p.map,c.Story.ids[key]);
  assert.equal(r.guidance()[2],plan.next.x);
  route(true);
  for(let i=1;i<=5;i++)follow(c,key+'_'+i);
  assert(c.MAPS[p.map].journey.hunt);
  route(false);
  assert.equal(r.guidance()[2],r.routeGate(c.MAPS[c.Story.ids[key]]).x);
  route(true);
  assert.equal(next(c,key,hunt,'level').oathPlan.next,null);
  assert.notEqual(r.guidance()?.[0],'talk');
  r.tick(.25);
  const mob=c.mobs.find(m=>m.alive&&m.road&&!m.roadBoss);
  assert(mob,'the highlighted training field must keep spawning enemies');
  mob.alive=false;mob.hp=0;mob.death=0;r.killed(mob);
  assert(mob.paid);assert.equal(p.level,30);assert.equal(p.map,c.Story.ids[hunt]);
  const teacher=next(c,key,key,'talk');
  assert(!teacher.oathPlan&&!c.LeafQuestLog.prefersHunt(plan.fieldMap));
  assert(!c.LeafQuestLog.prioritizeHunt(row.id,plan.fieldMap,true,0));
  assert.equal(teacher.npc,j.teachers[job]);assert.equal(j.promotionReady(),false);
  for(let i=4;i>=0;i--)follow(c,i?key+'_'+i:key);
  p.x=c.MAPS[p.map].width/2;
  assert.equal(r.guidance()[0],'talk');assert(j.promotionReady());
  assert(r.miniMarkers().some(m=>m.kind==='questNpc'&&m.name===teacher.npc&&m.x===p.x));
  const before=p.xp;
  assert(r.talk());await flush();
  assert.equal(c.menuOpen,'secondJob');assert.equal(p.xp,before);
  assert.equal(p.story.journal.pilgrimage[key].step,13);
 });
 test(job+' · Caldeon offers follow access and preserve old active and paid entries',()=>{
  const c=setup(job),{p}=c,j=p.story.journal;
  const errands=()=>Array.from(log(c).quests).filter(q=>caldeon.includes(q.id));
  const offers=()=>errands().filter(q=>q.status==='available').map(q=>q.id).sort();
  if(job==='warrior'){
   p.level=12;assert.equal(errands().length,0);
   p.level=13;assert.deepEqual(offers(),[...caldeon].sort());
  }else{
   assert.equal(errands().length,0);
   assert(!log(c).quests.some(q=>q.id==='side:milly-bracelet'));
   j.windhaven.cityIntro=true;assert.deepEqual(offers(),[...caldeon].sort());
   delete j.windhaven.cityIntro;
  }
  j.entries[caldeon[0]]={counts:[2],mask:0};
  j.entries[caldeon[1]]={counts:[0],receipt:{xp:100,coins:50}};
  j.pins=[caldeon[0],caldeon[1]];
  p.story=JSON.parse(JSON.stringify(p.story));
  const before=JSON.stringify(p.story.journal),all=errands(),view=log(c);
  const taken=all.find(q=>q.id===caldeon[0]),paid=all.find(q=>q.id===caldeon[1]);
  assert.equal(taken.status,'active');assert.equal(taken.objectives[0].count,2);
  assert.equal(taken.targetRegionId,'dewbrookMeadow');assert(view.tracked.includes(taken.id));
  assert.equal(paid.status,'completed');assert(paid.claimed);assert(view.completedIds.includes(paid.id));
  assert(!view.tracked.includes(paid.id));assert.equal(paid.objectives[0].count,5);
  assert.deepEqual(offers(),job==='warrior'?[caldeon[2]]:[]);
  assert.equal(JSON.stringify(p.story.journal),before);assert.equal(c.xp,0);assert.equal(p.coins,100);
 });
}

// Isolate the hand-off. The puzzle suites cover the individual moves, so only
// mark the puzzle won here. Acceptance, reporting, routing and XP use live code.
function handoff(job,key,episode){
 const c=setup(job);
 cards(c);nativeXP(c);
 c.p.story.journal.pilgrimage[key].step=13;
 c.LeafRoads={...c.LeafRoads,caseArt:()=>({})};
 c.StoryEvents.play=async steps=>{
  for(const s of steps)if(s.type==='choice')s.select(0);
  return 'complete';
 };
 c.LeafEpisodes.open=async(id,owner,valid)=>{
  assert.equal(id,episode);assert(valid());
  owner.episode.won=true;
  return true;
 };
 return c;
}
async function checkMentorAfterReport(c,key,amount){
 const {p,LeafRoads:r}=c;
 assert.equal(p.level,30);assert.equal(p.xp,amount-1);
 const main=next(c,key,key,'talk'),x=c.MAPS[p.map].width/2;
 assert(!main.oathPlan);assert.equal(main.npc,c.LeafJobChapters.teachers[p.job]);
 assert.equal(r.guidance()?.[2],x,'show the teacher immediately at the payment position');
 p.x=x;assert.equal(r.guidance()?.[0],'talk');
 assert(r.talk());await flush();
 assert.equal(c.menuOpen,'secondJob');assert.equal(p.xp,amount-1);
}
for(const [job,key] of Object.entries(routes)){
 if(job!=='warrior')test(job+' · field errand takes priority over a town drill until the site is done',async()=>{
  const id='dispatch:'+key+':1',c=handoff(job,key,id);
  const {p,LeafRoads:r,LeafDispatch:d}=c;
  const last=c.xpToNextLevel(29)-1;
  p.xp=last-next(c,key,key,'level').oathPlan.immediate;
  assert(p.xp>=0);
  p.x=c.LeafJobChapters.archive().x;
  assert(r.talk());await flush();assert(r.talk());await flush();
  assert.equal(p.level,29);assert.equal(p.xp,last);
  p.x=d.client(key).x;assert(r.talk());await flush();
  assert(c.LeafWayboard.spot(),'a competing practice page is still available');
  const field=key+'_1',door=r.routeGate(c.MAPS[c.Story.ids[field]]);
  p.x=door.x;assert(r.portal());assert.equal(p.map,c.Story.ids[field]);
  const site=d.spot();assert.equal(site.field.i,1);
  assert.equal(log(c).tracked[1],id);
  next(c,key,field,'level');
  assert.equal(r.guidance()?.[2],site.x,'point to the object, not the gate back to town');
  p.x=site.x;assert.equal(r.guidance()?.[2],site.x);
  assert(r.talk());await flush();
  assert.equal(p.xp,last);assert(!d.spot());
  const report=log(c).quests.find(q=>q.id===id);
  assert.equal(report.status,'ready');assert(!report.claimed);
  next(c,key,key,'level');
  follow(c,key);
  p.x=d.client(key).x;assert.equal(d.spot().mark,'report');
  assert(r.talk());await flush();
  assert.equal(p.story.journal.dispatch[key].paid[1],report.reward.xp);
  await checkMentorAfterReport(c,key,report.reward.xp);
 });
 test(job+' · earning level 30 at the board points at the mentor despite a second page',async()=>{
  const id='wayboard:'+key+':0',c=handoff(job,key,id);
  const {p,LeafRoads:r,LeafWayboard:w}=c;
  const last=c.xpToNextLevel(29)-1;
  p.xp=last;p.x=w.spot().x;
  assert.equal(w.spot().i,0);
  assert(r.talk());await flush();
  const report=log(c).quests.find(q=>q.id===id);
  assert.equal(report.status,'ready');assert(!report.claimed);
  assert.equal(p.level,29);assert.equal(p.xp,last);
  assert.equal(w.spot().mark,'report');assert(r.talk());await flush();
  assert.equal(p.story.journal.wayboard[key][0].paid,report.reward.xp);
  assert.equal(w.spot().i,1);assert.equal(w.spot().mark,'sideOffer');
  assert.equal(p.x,w.spot().x);
  await checkMentorAfterReport(c,key,report.reward.xp);
 });
}

for(const [job,key] of Object.entries(routes)){
 test(job+' · a skipped survey can be recovered without mandatory hunts, preserving a hunt override',async()=>{
  const c=setup(job),render=cards(c),{p,LeafRoads:r,LeafQuestLog:l}=c;
  nativeXP(c);
  const town=job==='warrior';
  p.story.journal.pilgrimage[key].step=13;
  p.level=town?29:27;p.xp={warrior:1062.5,mage:860.5,archer:706.5,fighter:734.5}[job];
  const entries={};
  for(const k of c.LeafJobChapters.paths[job])
   for(const m of r.monsterBook().filter(m=>m.key===k&&m.kind==='field').slice(0,4))
    entries[m.id]={kills:1,seen:true};
  p.story.monsterBook={version:1,entries};
  const read=()=>{
   const v=log(c),q=v.quests.find(r=>r.id==='vow:'+key);
   return {id:q.id,plan:q.oathPlan,...render(v,q)};
  };
  const before=JSON.stringify(p),{id,plan:a,card,hud}=read();
  assert.equal(a.path.townOnly,town);
  assert(a.path.noHunt);assert.equal(a.path.rounds,town?2:4);
  assert.equal(a.immediate,town?1150:2978);
  assert.equal(a.path.road+a.path.drills,a.local);
  assert.equal(a.path.requests,town?0:4);
  assert.equal(a.path.collect,2);assert(a.path.rubbing);
  assert.equal(a.next.x,1070);
  assert(card.includes('data-recommended="true"'));
  assert(card.includes(town?'작전판 실습 2건':'주민 부탁 4건'));
  assert(hud.includes(town?'마을에서':'추가 토벌 없이'));
  assert.equal(JSON.stringify(p),before);
  assert(l.prioritizeHunt(id,a.fieldMap,true,0));
  assert(read().card.includes('사냥만 하면 약'));
  assert(l.prioritizeHunt(id,a.fieldMap,false,0));
  p.x=1070;assert(r.talk());await flush();assert(r.talk());await flush();
  const later=read().plan;
  assert.equal(later.immediate,0);assert.equal(later.left,a.left-a.immediate);
  assert.equal(later.next.x,town?2480:1830);
  assert.equal(r.guidance()[2],later.next.x);
 });
 test(job+' · F8 page order, earned but not reported, and claimed lesson XP remain disjoint',()=>{
  const c=setup(job),{p}=c;
  cards(c);nativeXP(c);
  const j=p.story.journal;
  j.pilgrimage[key].step=13;p.level=27;p.xp=0;
  const board=c.LeafWayboard;
  const pages=board.remaining(),n=pages.length;
  assert.equal(n,job==='warrior'?2:4);
  const total=board.estimate(),last=pages.at(-1);
  const plan=()=>log(c).quests.find(q=>q.oathPlan).oathPlan;
  const first=plan();
  assert(!first.path.noHunt,'missing observations cannot guarantee a no-combat route');
  j.labFirstId='wayboard:'+key+':'+last.i;
  assert.equal(board.estimate(),total);
  assert.equal(board.remaining()[0].i,last.i);
  j.wayboard={[key]:{[last.i]:{won:true}}};
  const ready=plan();
  assert.equal(ready.immediate,first.immediate+last.xp);
  assert.equal(ready.path.drills,total-last.xp);
  assert.equal(ready.local+ready.immediate,first.local+first.immediate);
  j.wayboard[key][last.i].paid=last.xp;
  assert.equal(board.estimate(),total-last.xp);
  assert.deepEqual(Array.from(board.remaining(),r=>r.i),Array.from(pages.slice(0,-1),r=>r.i));
  const paid=plan();
  assert.equal(paid.immediate,first.immediate);assert.equal(paid.local,ready.local);
 });
}
