'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const read=file=>fs.readFileSync(__dirname+'/dist/'+file+'.js','utf8');
const source=read('gear/journal');
function field(chapter=0){
 const a={step:3,patrols:true,first:95+chapter*10,last:0,boss:0,clues:[0,1,2],trail:[0,82,0,0],seals:[0,1,2]};
 const books=Array.from({length:chapter},()=>({...a,step:6,boss:1,posted:true})).concat(a);
 const journal={finale:{version:1,chapter,books},muted:[],pins:[]};
 const p={job:'mage',secondJob:'druid',x:2390,y:574,hp:300,level:31+chapter*5,xp:100,story:{journal}};
 const g=vm.createContext({p,GROUND:574,MAPS:[],Story:{ids:{},control:()=> 'SPACE'},Windhaven:{data:{springs:{}}},
  xpToNextLevel:l=>3200+175*(l-29),started:true,activeCharacterSlot:0,menuOpen:false});
 g.window=g;
 for(const name of ['last-leaf','finale'])vm.runInContext(read('events/'+name),g);
 g.LeafFinale.install(g.MAPS,g.Story.ids);
 const map=k=>g.Story.ids['finale_'+chapter+'_'+k];
 p.map=map(2);
 const render=vm.runInContext('(()=>{const hud={},summary={},ico=()=>"",symbol=()=>"",escape=String,number=n=>n.toLocaleString("ko-KR");'+
  source.slice(source.indexOf(' function splitHud('),source.indexOf(' function renderHud('))+
  'return q=>{splitHud([q]);return hud.innerHTML}})()',g);
 const view=()=>{
  const before=JSON.stringify(p),q=g.LeafFinale.log().at(-1),html=render(q);
  assert.equal(JSON.stringify(p),before);
  assert.equal(q.map,map(a.step));
  return {q,html};
 };
 return {a,journal,p,g,view,map};
}
test('원정 두 번째 사냥터 · 선택 권장은 조사 보상과 같은 줄에 표시하고 메인 핀을 유지',()=>{
 for(const [c,count] of [40,40,20,20,20,0].entries()){
  const {a,view}=field(c),{q,html}=view();
  assert.equal(q.surveyTip.recommend,count||undefined);
  assert.equal((html.match(/생태 조사/g)||[]).length,1);
  assert(html.includes('선택 · '+q.surveyTip.area+' 생태 조사'));
  assert.equal(html.includes('마리 추천'),!!count);
  if(count){
   assert(html.includes('누적 '+count+'마리 추천'));
   const task=q.fieldPlan.tasks.find(t=>t.name==='생태 조사');
   assert(task.hint.includes('누적 '+count+'마리 추천'));
   a.trail[2]=count;assert(!view().html.includes('마리 추천'));
  }
 }
});
test('베티 선보고 · 실시간 보상, 발판 우선, 원격 보고와 숨긴 의뢰 및 재방문 제외',()=>{
 const {a,p,g,journal,view,map}=field();
 a.trail[2]=40;
 const expected=()=>Math.round(g.xpToNextLevel(32)*.2);
 const report=()=>view().html.includes('선택 · ← 베티에게 먼저 보고 · +'+expected().toLocaleString('ko-KR')+' EXP');
 assert(report());
 const original=g.xpToNextLevel;
 g.xpToNextLevel=l=>l===32?4125:original(l);assert(report());
 const task=view().q.fieldPlan.tasks[0];assert.equal(task.map,map(0));assert.equal(task.offer,'lastleaf:post:0');
 assert.equal(task.value,'+825 EXP');
 journal.muted.push(task.offer);assert(!report());journal.muted=[];
 a.seals.pop();assert(!report());assert(view().html.includes('낮은 발판'));a.seals.push(2);
 a.posted=true;assert(!report());a.posted=false;
 a.last=1;assert(!report());a.last=0;
 a.step=2;assert(!report());a.step=3;
 a.patrols=false;assert(!report());a.patrols=true;
 p.map=map(3);assert(!report());
});
test('수호자 요구 레벨을 충족했거나 다음 토벌만으로 충분할 때 추가 권장 없음',()=>{
 const {p,a,view}=field();
 for(const level of [34,35,38]){
  p.level=level;
  for(const n of [0,20,40]){
   a.trail[2]=n;
   const {q,html}=view();
   assert(!q.surveyTip?.recommend);
   assert(!q.fieldPlan?.tasks.some(t=>/먼저 보고|마리 추천/.test(t.hint)));
   assert(!/먼저 보고|마리 추천|생태 조사/.test(html));
  }
 }
});
