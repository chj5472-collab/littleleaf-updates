'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync(__dirname+'/dist/'+f,'utf8');
function setup(c,job='warrior',choice=0){
 const books=Array.from({length:c+1},(_,i)=>({step:i<c?6:4,patrols:true,first:210,last:260,clues:[0,1,2],trail:[0,132,12,188],boss:i<c?1:0,response:choice}));
 const current=books[c];current.seals=[0];
 const arc={version:1,chapter:c,books,ended:false};
 const g={MAPS:[],GROUND:574,Story:{ids:{},stages:[],current:()=>null,control:()=> 'SPACE'},Windhaven:{data:{springs:{}}},
  LeafChapter:{log:()=>[]},LeafJobChapters:{log:()=>[]},LeafMilly:{quest:()=>null},LeafErrands:{quests:()=>[]},
  p:{hp:300,job,secondJob:'chosen',level:33+c*5,xp:1027,story:{chapter:1,status:'done',journal:{finale:arc,entries:{},pins:[],muted:[]}}},
  xpToNextLevel:l=>3200+175*(l-29),started:true,activeCharacterSlot:0,menuOpen:false};
 g.window=g;vm.createContext(g);
 for(const f of ['last-leaf','afterword','return-road','finale','quest-log'])vm.runInContext(read('events/'+f+'.js'),g);
 g.LeafFinale.install(g.MAPS,g.Story.ids);
 const go=(k,i=c)=>g.p.map=g.Story.ids['finale_'+i+'_'+k];go(3);
 const source=read('gear/journal.js');
 const display=vm.runInContext('(()=>{const hud={},summary={},ico=()=>"",symbol=()=>"",escape=String,number=n=>n.toLocaleString("ko-KR");'+
  source.slice(source.indexOf(' function splitHud('),source.indexOf(' function renderHud('))+
  'return v=>{splitHud(v.tracked.map(k=>v.quests.find(q=>q.id===k)));return hud.innerHTML}})()',g);
 const readView=()=>{
  const v=g.LeafQuestLog.snapshot(),q=v.quests.find(r=>r.id==='lastleaf:'+c);
  assert(v.split);assert.deepEqual(Array.from(v.tracked),[q.id,'lastleaf:post:'+c]);
  return {q,html:display(v)};
 };
 return {g,go,readView,current};
}
for(let chapter=0;chapter<6;chapter++)test('원정 '+(chapter+1)+'장 · 조사 보상과 전갈을 함께 표시하고 본래 경로 유지',()=>{
 for(const job of ['warrior','mage','fighter','archer']){
  const {g,go,readView,current}=setup(chapter,job,chapter%2),save=JSON.stringify(g.p);
  const {q,html}=readView(),target=35+chapter*5;
  const xp=Math.round(g.xpToNextLevel(target-3)*.2),needed=g.xpToNextLevel(target-2)+g.xpToNextLevel(target-1)-g.p.xp;
  assert.equal(q.map,g.Story.ids['finale_'+chapter+'_3']);assert.equal(q.objectives[0].kind,'level');assert.equal(q.objectives[0].total,target);
  assert.equal(q.surveyTip.area,g.LastLeaf.rows[chapter].places[2]);assert.equal(q.surveyTip.xp,xp);
  assert(q.description.includes(needed.toLocaleString('ko-KR')+' EXP 남음'));
  assert.equal((html.match(/생태 조사/g)||[]).length,1);
  assert.equal((html.match(/전갈/g)||[]).length,chapter?1:0);
  assert(html.includes('선택 · '+q.surveyTip.area+' 생태 조사'));
  assert(html.includes('12/20마리'));assert(html.includes('+'+xp.toLocaleString('ko-KR')+' EXP'));
  assert.equal(JSON.stringify(g.p),save);
  current.trail[2]=20;assert(readView().html.includes('20/40마리'));
  current.trail[2]=40;let after=readView();assert(!after.q.surveyTip);assert(!after.html.includes('생태 조사'));assert.equal(after.html.includes('전갈'),!!chapter);
  current.trail[2]=25;g.p.level=target;after=readView();assert.equal(after.q.objectives[0].kind,'kill');assert(!after.q.surveyTip);
  assert(!after.q.description.includes('EXP 남음'));assert.equal(after.html.includes('전갈'),!!chapter);
  go(2);current.step=3;g.p.level=target-2;
  const next=readView();assert.equal(next.q.map,g.Story.ids['finale_'+chapter+'_3']);
  assert(next.html.includes('25/40마리'));assert(next.html.includes(q.surveyTip.area+' 생태 조사'));assert(!next.html.includes('전갈'));
  go(3);current.trail[3]=0;const local=readView();
  assert(!local.q.surveyTip);assert.equal((local.html.match(/생태 조사/g)||[]).length,1);
  assert(local.html.includes('0/20마리'));assert(!local.html.includes(q.surveyTip.area+' 생태 조사'));
 }
});
test('현재 지역의 미완료 조사 우선, 이전 저장 데이터와 후일담 방문 중 안내 보호',()=>{
 const {g,readView,current,go}=setup(1);
 current.trail=[0,17,40,42];assert.equal(readView().q.surveyTip.area,g.LastLeaf.rows[1].places[1]);
 current.trail[3]=36;assert.equal(readView().q.surveyTip.area,g.LastLeaf.rows[1].places[3]);
 delete current.trail;delete current.patrols;
 go(0);assert.equal(readView().q.surveyTip.n,0);assert(!current.trail);
 current.openedRoad=true;go(0,0);const visit=readView();
 assert.match(visit.q.survey,/0\/3/);assert(!visit.q.surveyTip);assert(!visit.html.includes('생태 조사'));
 go(3);current.step=3;current.patrols=true;
 g.LeafFieldRescue={hint:()=>({active:true,short:'피난길 돕기',long:'주민을 안전한 곳으로 안내하세요.'})};
 const rescue=readView();assert(rescue.html.includes('피난길 돕기'));assert(!rescue.q.surveyTip);
});

test('수호자 이름은 토벌 목표와 지역·도감 원본에서 같고, 기억의 단서는 첫 전투 전에만 표시한다',()=>{
 const names=['종을 삼킨 고목','활자지기','산길의 문지기','왕관의 잔향','겨울의 정원사','기록관 이안'];
 const words=['물결','봉투','바퀴','불씨','햇살','새싹'];
 for(const [i,name] of names.entries()){
  const {g,current,readView}=setup(i);
  const area=g.MAPS[g.Story.ids['finale_'+i+'_4']];
  assert.equal(area.mob,name);
  assert.equal(g.LastLeaf.rows[i].monsters.length,4);
  assert(!readView().q.description.includes('1.5초'));
  g.p.level=35+i*5;
  const {q,html}=readView();
  assert.equal(q.objectives[0].label,name+' 저지');
  assert.equal(q.level,area.min);
  assert(!html.includes('1마리'));
  assert(q.description.includes(words[i])&&q.description.includes('1.5초'));
  assert(html.includes(name+' 저지')&&!html.includes('1.5초'));
  current.boss=1;current.step=5;
  const entry=g.LeafFinale.log().find(v=>v.id==='lastleaf:'+i);
  assert(!entry.description.includes('1.5초'));
 }
});
test('원정 권장 레벨은 현재 목표를 따르고 수호자 보고 때에도 되돌아가지 않는다',()=>{
 for(let c=0;c<6;c++){
  const {g,current}=setup(c);
  for(const [step,offset] of [0,0,2,3,5,5,5].entries()){
   current.step=step;
   const q=g.LeafFinale.log().find(v=>v.id==='lastleaf:'+c);
   assert.equal(q.level,30+5*c+offset);
   if(step===4)assert.equal(q.objectives[0].kind,'level');
  }
 }
});

test('0.5 경험치가 남을 때 잔량을 지키고 만렙 보고 보상은 코인만 표기한다',()=>{
 for(let c=0;c<6;c++){
  const {g,current}=setup(c);
  g.p.level=34+5*c;g.p.xp=g.xpToNextLevel(g.p.level)-.5;
  const row=()=>g.LeafFinale.log().at(-1);
  assert(row().description.includes('0.5 EXP 남음'));
  assert.equal(row().reward.xp,c===5?0:Math.round(g.xpToNextLevel(35+c*5)*.2));
  g.p.level=60;g.p.xp=0;
  assert.equal(row().reward.xp,0);assert(!row().description.includes('첫 수호자 처치 시'));
  current.step=5;assert.equal(row().reward.xp,0);assert.equal(row().reward.coins,600+200*c);
  current.step=6;current.reportAtCap=true;assert.equal(row().reward.xp,0);
  delete current.reportAtCap;
  assert.equal(row().reward.xp,c===5?0:Math.round(g.xpToNextLevel(35+c*5)*.2));
 }
});

test('여섯 수호자의 준비 안내는 미지급 보상과 남은 조사 경계만 세고 저장과 추적을 건드리지 않는다',()=>{
 for(let c=0;c<6;c++){
  const {g,current:b}=setup(c);
  vm.runInContext(read('events/escort.js'),g);
  const get=()=>g.LeafFinale.log().find(q=>q.id==='lastleaf:'+c).preparation;
  const goal=35+5*c,exp=g.xpToNextLevel,unit=Math.round(exp(goal-2)*.2);
  const before=JSON.stringify(g.p),d=get();
  assert.equal(d.left,exp(goal-2)+exp(goal-1)-1027);
  assert.equal(d.tasks.length,3);
  assert.equal(d.optional,2*Math.round(exp(goal-3)*.15)+Math.round(exp(goal-3)*.2)+unit*3);
  assert.equal(d.tasks[2].xp,Math.round(exp(goal-3)*.2));assert.equal(JSON.stringify(g.p),before);
  b.seals=[0,1,2];b.escort={v:1,i:2,paid:[unit,unit]};
  assert.equal(get().optional,Math.round(exp(goal-3)*.2)+unit);
  b.posted=true;b.escort={v:1,i:3,paid:[unit,unit,unit]};
  g.p.level=goal-1;
  for(const modern of [true,false])for(const n of [0,18,19,20,39,40,41]){
   b.patrols=modern;b.trail[3]=n;
   const each=Math.ceil(exp(goal-2)/(modern?145+c*14:58+c*5));
   for(const missing of [.5,each,each*2,unit+each,2*unit+each*39,exp(goal-1)]){
    g.p.xp=exp(goal-1)-missing;
    let h=0,paid=0;
    while(paid<missing){h++;paid+=each+([20,40].includes(h+n)?unit:0)}
    const q=get();assert.equal(q.kills,h);assert.equal(q.optional,0);
    assert.equal(q.tasks.length,n<40?2:1);
   }
  }
  g.p.level=goal;assert(!get());g.p.level=goal-1;b.step=5;assert(!get());
 }
});

for(let chapter=0;chapter<6;chapter++)test('원정 '+(chapter+1)+'장 · 출발할 때부터 현장의 선택 활동과 다음 보상 안내',()=>{
 for(const job of ['warrior','mage','fighter','archer']){
  const {g,go}=setup(chapter,job);
  for(const id of ['field-rescue','escort'])vm.runInContext(read('events/'+id+'.js'),g);
  const book=g.p.story.journal.finale.books[chapter],j=g.p.story.journal;
  const q=()=>g.LeafQuestLog.snapshot().quests.find(o=>o.id==='lastleaf:'+chapter);
  const plan=()=>q().fieldPlan?.tasks||[];
  const side='lastleaf:post:'+chapter;
  const enter=k=>{
   go(k);g.LeafFieldRescue.enter(g.MAPS[g.p.map],book,g.LeafFinale.goal(chapter,k));
  };
  const amount=(stage,pct)=>Math.round(g.xpToNextLevel(30+chapter*5+stage)*pct);
  const prize=n=>'+'+n.toLocaleString('ko-KR')+' EXP';
  g.mobs=[];g.p.x=350;g.p.y=g.GROUND;
  Object.assign(book,{step:1,first:0,last:0,trail:[0,0,0,0],clues:[]});delete book.seals;
  go(0);
  const before=JSON.stringify(j);
  assert.equal(plan()[0].offer,side);assert.equal(plan()[0].value,'합계 '+prize(3*amount(2,.15)+amount(2,.2)));
  assert.equal(q().map,g.Story.ids['finale_'+chapter+'_1']);assert.equal(JSON.stringify(j),before);
  j.muted.push(side);assert.equal(plan().length,0);
  j.muted=[];enter(1);
  assert.equal(plan().length,2);assert.equal(plan()[0].value,'토벌 최대 20점');
  assert(plan()[0].hint.includes('에게 말 걸기'));assert(q().survey.includes('피난길'));g.p.x=800;assert(q().survey.includes('생태 조사'));
  book.first=g.LeafFinale.goal(chapter,1)-4;assert.equal(plan()[0].value,'토벌 최대 4점');
  book.rescue={1:{v:1,step:0,ready:false,points:0}};assert(q().survey.includes('피난길'));
  book.step=2;book.first+=4;book.seals=[2];book.trail[2]=20;enter(2);
  assert.equal(plan()[0].offer,side);assert.equal(plan()[0].value,prize(amount(2,.15)));
  assert(plan()[0].hint.includes('1/3'));assert(plan()[1].hint.includes('20/40마리'));
  assert.equal(plan()[1].value,prize(amount(2,.2)));
  g.LeafPassage={hint:()=>'',log:()=>({survey:''})};assert(!q().fieldPlan);delete g.LeafPassage;
  book.seals=[2,1,0];book.trail[2]=40;
  assert.equal(plan().length,chapter===5?1:0);
  go(0);assert.equal(plan()[0].value,prize(amount(2,.2)));
  book.posted=true;book.step=3;enter(3);
  assert.equal(plan().length,2);assert.equal(plan()[0].value,'토벌 최대 30점');assert(plan()[0].hint.includes('에게 말 걸기'));
  assert.equal(plan()[1].value,prize(amount(3,.2)));assert(plan()[1].hint.includes('1/3'));
  book.escort={v:1,i:2,paid:[1,1]};assert(plan()[1].hint.includes('3/3'));
  book.escort={v:1,i:3,paid:[1,1,1]};assert.equal(plan()[1].name,'생태 조사');
  book.trail[3]=40;assert.equal(plan().length,1);
  book.patrols=false;assert.equal(plan().length,0);
  book.patrols=true;book.step=4;book.last=g.LeafFinale.goal(chapter,3);book.posted=false;
  j.muted.push(side);assert(!q().fieldPlan);assert(q().preparation);assert.equal(q().preparation.optional,0);
  g.p.level=60;book.step=3;book.last=0;assert(!q().fieldPlan);
  book.step=6;assert(!q().fieldPlan);
 }
});
