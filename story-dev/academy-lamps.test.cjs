'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const {setup}=require('./harvest-maps.test.cjs');
const read=name=>fs.readFileSync(__dirname+'/dist/'+name+'.js','utf8');
const journal=read('gear/journal');
const fragment=(a,b)=>journal.slice(journal.indexOf(a),journal.indexOf(b));
function gate(){
 const c=setup(),{p,LeafHarvest:h}=c;
 // The live 20–25 thresholds, including the half point carried into Ashgate.
 c.xpToNextLevel=level=>[1850,1990,2130,2270,2410,2550][level-20]||level*100;
 c.Story.here=()=>true;c.LeafWindhaven={list:()=>[]};
 vm.runInContext(read('events/chapter'),c);
 Object.assign(p,{level:23,xp:1071.5});
 const s=p.story.journal.harvest={i:19,paid:[],kills:0,items:0,sites:[],accepted:false};
 for(const q of h.debugStages()){
  if(q.i===19)break;
  s.paid[q.i]=Math.round(c.xpToNextLevel(q.level)*.2);
 }
 const render=vm.runInContext('(()=>{const hud={},summary={},ico=()=>"",symbol=()=>"";'+
   fragment(' const escape=',' const supplies=')+
   fragment(' function opportunities(',' function showDetail(')+
   fragment(' function splitHud(',' function renderHud(')+
   'return q=>{splitHud([q],"J",{split:true,tracked:[q.id]});return {hud:hud.innerHTML,card:academyPreparation(q,[])}}})()',c);
 function edda(){
  c.go('ashgate');p.x=1350;
  const before=JSON.stringify(p);
  let lines;
  c.StoryEvents.play=steps=>{lines=steps[0].lines};
  assert(h.talk());
  assert(lines.every(l=>l.npcId==='edda'&&l.expression==='serious'));
  assert.equal(JSON.stringify(p),before);
  return lines.map(l=>l.line).join(' ');
 }
 c.go('ashgate');
 return {c,p,h,s,edda,view:()=>render(h.log().at(-1))};
}
test('아르덴 수련 중 에다, HUD와 Q가 같은 미수령 등불 보상과 사냥량을 안내한다',()=>{
 const {c,p,h,edda,view}=gate();
 const before=JSON.stringify(p),q=h.log().at(-1),{hud,card}=view();
 assert.equal(q.fieldPlan.beacons.left,3608.5);
 assert.match(hud,/3,608\.5 EXP 남음 · J 수련 안내/);
 assert.match(hud,/등불 6곳.*2,556 EXP.*다음 · 수레바퀴 고개 \+370 EXP/);
 assert.match(card,/460마리.*136마리/);
 assert.equal(JSON.stringify(p),before);
 assert.match(edda(),/25레벨.*수레바퀴 고개.*금빛 표식.*등불은 6곳.*마지막 구름다리.*사슬기병 136마리/);
 assert.equal(q.map,c.Story.ids.ag_span);
});
test('지나온 곳과 앞쪽의 등불을 구분하고, 중간 저장과 보고 지점을 유지한다',()=>{
 const {c,p,h,view,edda}=gate();
 p.story.journal.ashgateSignals={ag_road:{paid:370},ag_roost:{started:true},ag_kennel:{paid:454}};
 assert.match(edda(),/까마귀 망루.*등불은 4곳.*사슬기병 242마리/);
 assert.match(view().hud,/등불 4곳.*1,732 EXP/);
 c.go('ag_roost');
 assert.match(view().hud,/현재 · 까마귀 망루 \+398 EXP/);
 assert.match(h.log().at(-1).fieldPlan.tasks[0].name,/이어서/);
 c.go('ag_under');assert.match(view().hud,/다음 · 마지막 구름다리 \+482 EXP/);
 p.story.journal.ashgateSignals.ag_span={paid:482};
 assert.match(view().hud,/다음 · 옛 권양소 \+426 EXP/);
 assert.equal(h.log().at(-1).map,c.Story.ids.ag_span);
});
test('필요한 등불만으로 25레벨이 되면 추가 사냥을 권하지 않고, 전부 수령한 뒤에는 안내를 지운다',()=>{
 const {c,p,h,edda,view}=gate();
 Object.assign(p,{level:24,xp:2040});
 assert.match(edda(),/1곳만 밝혀도 25레벨/);
 p.xp=2039.5;
 assert.match(edda(),/2곳만 밝혀도 25레벨/);
 assert.match(view().card,/추가 사냥 없이 달성/);
 p.story.journal.ashgateSignals=Object.fromEntries(c.LeafHarvestMaps.gateFields.map(id=>[id,{paid:1}]));
 assert.doesNotMatch(edda(),/등불|사슬기병/);
 assert.doesNotMatch(view().hud,/등불/);
 delete p.story.journal.ashgateSignals;
 p.level=25;
 assert.doesNotMatch(view().hud,/등불|수련 안내/);
 assert.equal(h.log().at(-1).map,c.Story.ids.ashgate);
});

test('여섯 곳의 등불을 모두 밝히면 아르덴 의뢰를 받을 때만 구조대의 귀환을 전한다',async()=>{
 for(const lit of [0,3,5,6]){
  const {c,p,h,s}=gate();p.level=25;p.x=1350;
  const book=p.story.journal.ashgateSignals={};
  for(const m of c.LeafHarvestMaps.gateFields.slice(0,lit))book[m]={paid:370};
  const before=JSON.stringify(book),xp=p.xp;let lines,mode='cancel';
  c.StoryEvents.play=steps=>{lines=steps[0].lines;return mode};
  assert(h.talk());await Promise.resolve();
  assert.equal(s.accepted,false);assert.equal(lines.length,lit===6?6:1);
  assert.match(lines.at(-1).line,/문지기의 심장.*아르덴/);
  if(lit===6){
   assert.match(lines[0].line,/구조대가 전부 돌아왔다/);
   assert.match(lines[3].line,/아르덴 경도 돌아오셔야죠/);
   assert.equal(lines[3].expression,'serious');
  }
  mode='complete';assert(h.talk());await Promise.resolve();
  assert.equal(s.accepted,true);assert.equal(s.i,19);assert.equal(p.xp,xp);
  assert.equal(JSON.stringify(book),before);
  assert.equal(h.log().at(-1).map,c.Story.ids.ag_keep);
 }
});
