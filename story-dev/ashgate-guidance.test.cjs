'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const {world,nativeXP}=require('./second-sim.cjs');
const {setup}=require('./harvest-maps.test.cjs');
const read=name=>fs.readFileSync(__dirname+'/dist/'+name+'.js','utf8');
const copy=value=>JSON.parse(JSON.stringify(value));
function snapshot(i=19,level=23){
 const c=setup(),{p}=c;
 nativeXP(c);c.Story.here=()=>true;
 Object.assign(p,{level,xp:1068});
 const s=p.story.journal.harvest={i,paid:[],kills:0,items:0,sites:[],accepted:i!==19};
 for(const q of c.LeafHarvest.debugStages()){
  if(q.i===i)break;
  s.paid[q.i]=Math.round(c.xpToNextLevel(q.level)*.2);
 }
 c.go('ashgate');
 return c;
}
// Run the shipped, patched level check. The save first resolves story.place
// and only then applies the generic over-level field fallback.
let levelCheck;
function restore(c,id){
 if(!levelCheck){
  const base=process.env.LEAF_TEST_DIST||__dirname+'/../overlay/dist';
  let source=fs.readFileSync(base+'/game.js','utf8');
  for(const [f,a,b] of require('./rules.json'))if(f==='game.js'){
   assert.equal(source.split(a).length,2,a.slice(0,50));
   source=source.replace(a,()=>b);
  }
  const start=source.indexOf('if(p.level<MAPS[p.map].min',source.indexOf('function initializeCharacterState('));
  const end=source.indexOf('p.map=0;',start);
  assert(start>0&&end>start);
  levelCheck=new vm.Script(source.slice(start,end+8));
 }
 const map=c.MAPS.findIndex(m=>m.storyId===id);
 assert(map>0,id);
 c.p.story.place=id;c.p.map=0;
 const journal=JSON.stringify(c.p.story.journal);
 c.LeafRoads.restore();assert.equal(c.p.map,map,id+' recovered by name');
 levelCheck.runInContext(c);
 assert.equal(JSON.stringify(c.p.story.journal),journal);
 return c.p.map;
}
test('권장 레벨보다 이른 보리여울·잿빛 관문 방문도 수확제 전사의 재접속 위치를 유지한다',()=>{
 const c=snapshot();
 for(const id of c.LeafHarvestMaps.route.slice(2)){
  const idx=c.Story.ids[id];
  c.p.level=Math.max(15,c.MAPS[idx].min-1);
  assert.equal(restore(c,id),idx,id);
 }
 c.p.level=19;c.p.story.journal.windhaven.patrol.stage=8;
 assert.equal(restore(c,'boarGlen'),0,'unissued patrol is not a harvest pass');
 c.p.story.journal.windhaven.patrol.stage=9;c.p.secondJob='darkKnight';
 assert.equal(restore(c,'boarGlen'),0,'unfinished book with second job is invalid');
});
for(const job of ['mage','archer','fighter','warrior'])test(job+' 직업 본편의 열린 사냥터와 조사·보스 구역은 권장 레벨 전에도 복귀한다',()=>{
 const c=world(job),j=c.p.story.journal,route=c.LeafJobChapters.paths[job];
 c.p.job=job;j.pilgrimage={};
 for(const [i,k] of route.entries()){
  j.pilgrimage[k]={step:1,count:0,seen:[]};
  assert(c.LeafJobChapters.eligible(k));
  const fields=c.MAPS.filter(m=>m.journey?.key===k&&m.journey.i>=1&&m.journey.i<=6);
  assert.equal(fields.length,6);
  for(const m of fields){
   c.p.level=Math.max(10,m.min-1);
   assert.equal(restore(c,m.storyId),c.MAPS.indexOf(m),m.storyId);
  }
  j.pilgrimage[k].step=13;
 }
});
function render(c,q){
 const js=read('gear/journal');
 const view=vm.runInContext('(()=>{const hud={},summary={},ico=()=>"",symbol=()=>"";'+
  js.slice(js.indexOf(' const escape='),js.indexOf(' const supplies='))+
  js.slice(js.indexOf(' function opportunities('),js.indexOf(' function showDetail('))+
  js.slice(js.indexOf(' function splitHud('),js.indexOf(' function renderHud('))+
  'return q=>{splitHud([q],"Q",{split:true,tracked:[q.id]});return {hud:hud.innerHTML,card:preparation(q)}}})()',c);
 return view(q);
}
test('수확제 전에는 멧돼지를 잡고, 20레벨 수련은 여울목 숲길을 거쳐 촌장에게 돌아간다',()=>{
 const c=snapshot(23,19),{p,LeafHarvest:h,LeafRoads:r,Story:{ids}}=c;
 c.LeafWindhaven={list:()=>[]};
 vm.runInContext(read('events/chapter'),c);
 c.go('boriyeoul');
 const quest=()=>h.log().at(-1);
 assert.equal(quest().map,ids.boarGlen);
 assert.match(quest().description,/숲갈기멧돼지 50마리/);
 Object.assign(p.story.journal.harvest,{i:11,accepted:false});
 for(const [i,kills] of [945,789,618,432,230].entries()){
  p.level=i+15;p.xp=0;
  const q=quest();
  assert.equal(q.id,'harvest:12');assert.equal(q.map,ids.brookwoodTrail);
  assert.equal(q.requestMap,ids.boriyeoul);
  assert.deepEqual(copy(r.academyHunt(q.map,20)),{mob:'밤송이고슴도치',kills});
  assert(kills<r.academyHunt(ids.boarGlen,20).kills);
 }
 p.xp=17.5;
 assert.equal(r.academyHunt(quest().map,20).kills,228);
 p.xp=113.5;
 Object.assign(p.story,{barleyXPRemainder:110,barleyXPRemainderGoal:230});
 c.go('boarGlen');assert.match(h.guidance()[1],/여울목 숲길/);
 c.go('brookwoodTrail');assert.deepEqual(copy(h.guidance()),[]);
 const before=JSON.stringify(p);
 assert.equal(r.academyHunt(ids.boarGlen,20).kills,270);
 const count=r.academyHunt(quest().map,20).kills;
 assert.equal(count,215);assert.equal(JSON.stringify(p),before);
 for(let i=0;i<count;i++){
  assert.equal(p.level,19);
  if(!c.mobs.some(m=>m.alive))c.go('brookwoodTrail');
  r.tick(.2);
  const mob=c.mobs.find(m=>m.alive);
  assert(mob);mob.hp=0;mob.alive=false;mob.death=0;r.killed(mob);
 }
 assert.equal(p.level,20);
 assert.equal(quest().map,ids.boriyeoul);
 assert.equal(quest().targetNpcId,'barley_howard');
 assert.equal(r.academyHunt(ids.brookwoodTrail,20),undefined);
});
test('아르덴 수련 중 빠뜨린 등불만 안내하고 지도·보고 목적지는 그대로 둔다',()=>{
 const c=snapshot(),h=c.LeafHarvest,j=c.p.story.journal;
 const before=JSON.stringify(c.p),q=h.log().at(-1),{tasks,beacons}=q.fieldPlan;
 assert.equal(q.map,c.Story.ids.ag_span);
 assert.deepEqual(copy(beacons),{done:0,count:6,total:2556,left:3612,preparing:true});
 const {card,hud}=render(c,q);assert.match(hud,/등불 6곳/);
 assert.match(card,/3,612 EXP/);assert.match(card,/2,556 EXP/);
 assert.equal(JSON.stringify(c.p),before);
 const names=['ag_road','ag_roost','ag_wall','ag_lock','ag_kennel','ag_span'];
 assert.equal(tasks.length,6);
 for(const [i,id] of names.entries()){
  c.go(id);const a=h.signal(),task=tasks[i];
  assert(a.ready);
  assert.equal(task.map,c.p.map);assert.equal(task.area,c.MAPS[c.p.map].name);
  assert.equal(task.name,a.action);assert.equal(task.value,'+'+a.award+' EXP');
  assert(card.includes('data-prep-map="'+task.map+'"'));assert(card.includes(task.area));
  assert(h.log().slice(0,-1).every(q=>!q.fieldPlan));
 }
 c.go('ag_road');
 const a=h.signal();Object.assign(c.p,{x:a.x,y:a.y,dir:1});
 assert(h.talk());assert.equal(c.p.xp,1068);
 c.p=copy(c.p);
 const task=h.log().at(-1).fieldPlan.tasks[0];
 assert(task.name.includes(h.signal().action));assert.match(task.name,/이어서/);
 c.p.x=h.signal().x;assert(h.talk());assert.equal(c.p.xp,1438);
 const later=h.log().at(-1);
 assert.equal(later.fieldPlan.tasks.length,5);assert(!later.fieldPlan.tasks.some(t=>t.map===c.p.map));
 assert.equal(later.fieldPlan.beacons.total,2186);assert.equal(later.fieldPlan.beacons.left,3242);
 assert.equal(later.map,c.Story.ids.ag_span);
 assert.deepEqual(copy(c.p.story.journal.harvest),copy(j.harvest));
 for(const id of names)c.p.story.journal.ashgateSignals[id]={paid:1};
 assert(!h.log().at(-1).fieldPlan);
 delete c.p.story.journal.ashgateSignals;c.p.level=25;
 assert(!h.log().at(-1).fieldPlan);assert.equal(h.log().at(-1).map,c.Story.ids.ashgate);
});
test('수락 중인 현장에서는 그 사냥터 등불만 소개하고 첫 처치·이전 저장·수령 기록과 맞춘다',()=>{
 for(const i of [24,25,26,15,27,18]){
  const c=snapshot(i),h=c.LeafHarvest,j=c.p.story.journal,field=h.debugStages().find(q=>q.i===i).field;
  const id=c.Story.ids[field];c.go(field);
  const q=()=>h.log().at(-1),plan=()=>q().fieldPlan;
  assert.equal(plan().tasks.length,1);assert.equal(plan().tasks[0].map,id);
  assert.match(plan().tasks[0].hint,/처치 후 금빛/);
  j.harvest.accepted=false;assert(!plan());j.harvest.accepted=true;
  j.harvest[i===15?'items':'kills']=1;
  assert.doesNotMatch(plan().tasks[0].hint,/처치 후/);
  j.ashgateSignals={[field]:{paid:1}};
  assert(!plan());assert.equal(q().map,id);
 }
});
