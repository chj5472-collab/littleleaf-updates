'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const code=id=>fs.readFileSync(__dirname+'/dist/events/'+id+'.js','utf8');
const need=l=>3200+175*(l-29);
const paid=(i,xp)=>({v:1,i,paid:Array(i).fill(xp)});
function town(c,job='fighter'){
 const books=Array.from({length:c+1},(_,i)=>({step:i<c?6:4,patrols:true,boss:i<c?1:0,clues:[0,1,2],
  first:95+i*10,last:115+i*15,trail:[0,98,13,120],seals:[1],posted:i<c}));
 const p={level:34+5*c,hp:430,x:350,y:574,xp:0,job,secondJob:({mage:'druid',warrior:'darkKnight',archer:'shadowArcher',fighter:'qigong'})[job],
  story:{journal:{muted:[],pins:['twins:'+c],finale:{version:1,chapter:c,ended:false,books}}}};
 const g=vm.createContext({MAPS:[],p,GROUND:574,xpToNextLevel:need,started:true,activeCharacterSlot:0,
  Story:{ids:{},control:()=> 'V'},Windhaven:{data:{springs:{}}}});
 g.window=g;
 for(const k of ['last-leaf','escort','dusk','finale'])vm.runInContext(code(k),g);
 g.LeafFinale.install(g.MAPS,g.Story.ids);
 const go=(k,x=350,y=574)=>{p.map=g.Story.ids['finale_'+c+'_'+k];p.x=x;p.y=y;return g.MAPS[p.map]};
 const read=()=>{
  const before=JSON.stringify(p),q=g.LeafFinale.log().at(-1);
  assert.equal(JSON.stringify(p),before);
  return q;
 };
 const gap=x=>p.xp=need(p.level)-x;
 return {g,p,go,read,gap,a:books[c],target:35+c*5};
}
for(const c of [0,1,2,3,4,5])test('원정 '+(c+1)+'장 · 가까운 단서와 동행, 현재 부족량만큼의 선택 안내',()=>{
 for(const job of ['warrior','mage','archer','fighter']){
  const {g,p,go,gap,read,a,target}=town(c,job);
  const field=go(3),m=g.LeafEscort.marker(field),unit=g.LeafEscort.reward(c);
  gap(unit+.5);
  assert.equal(read().survey,'선택 · → 기록 속 아이 · 2구간이면 Lv.'+target);
  assert.equal(read().map,p.map);
  assert.match(read().preparation.tasks.find(t=>t.name==='기록 속 아이').hint,/2구간이면/);
  gap(unit);p.x=m.x;assert.match(read().survey,/V 기록 속 아이 · 1구간/);
  p.y=462;assert.match(read().survey,/↓ 기록 속 아이/);
  p.x=m.x+170;assert.match(read().survey,/← 기록 속 아이/);
  const second=go(2),point=second.platforms[0],bonus=Math.round(.15*need(target-3));
  p.x=point.x+point.w/2;gap(bonus+.5);
  assert.equal(read().survey,'선택 · ↑ 낮은 발판 2곳이면 Lv.'+target);
  p.y=point.y;gap(bonus);assert.match(read().survey,/V 낮은 발판 1곳이면/);
  a.step=3;assert.match(read().survey,/V 낮은 발판/);assert.equal(read().map,g.MAPS.indexOf(field));
  p.story.journal.muted.push('lastleaf:post:'+c);
  assert(!read().survey.includes('낮은 발판'));
  p.story.journal.muted=[];a.step=4;a.seals=[0,1,2];a.escort=paid(3,unit);
  if(c===5)a.dusk=paid(6,unit);
  go(3);gap(.5);assert.match(read().survey,/보고하면 Lv\./);
  a.posted=true;assert(!read().survey.includes('보고하면'));
  p.level=target;p.xp=0;
  assert.equal(read().preparation,undefined);assert.equal(read().map,g.Story.ids['finale_'+c+'_4']);
 }
});
test('마지막 다리 · 2차 기술과 무관하게 현재 위치에서 끝낼 수 있는 장면과 남은 구간 표시',()=>{
 const {g,p,go,gap,read,a}=town(5,'archer'),unit=g.LeafDusk.reward();
 go(3,2500);gap(unit+.5);
 assert.equal(read().survey,'선택 · V 검은 잎 · 2장면이면 Lv.60');
 a.dusk=paid(5,unit);p.x=2100;
 assert.match(read().survey,/← 기록 속 아이 · 2구간/);
 a.escort=paid(3,unit);assert.match(read().survey,/→ 검은 잎 · \+1,655 EXP/);
 a.dusk=paid(6,unit);assert.match(read().survey,/낮은 발판 1\/3/);
 go(4);assert(!read().survey.includes('낮은 발판'));
});
test('6장 미보고 의뢰가 있어도 다리에서 진행할 수 있는 두 활동을 모두 보여 준다',()=>{
 const {g,go,read,a}=town(5,'warrior');
 go(3);a.step=3;a.last=0;a.seals=[0,1,2];
 g.LeafFieldRescue={hint:()=>({short:'피난길',long:'출발',title:'피난길',points:30,active:true})};
 const q=read();assert.equal(q.survey,'피난길');
 assert.deepEqual(Array.from(q.fieldPlan.tasks,t=>t.name),['피난길','기록 속 아이']);
 go(0);assert.equal(read().fieldPlan.tasks[0].offer,'lastleaf:post:5');
});


test('59레벨 · 0.5 EXP만 남으면 조사와 동행, 저녁, 주민 보고의 실제 한도를 표시',()=>{
 const {a,p,read,go,g,gap}=town(5);
 go(3);gap(.5);
 const q=read();
 assert(q.preparation.tasks.length===4);
 for(const t of q.preparation.tasks)assert.equal(t.xp,.5);
 assert.equal(q.surveyTip.xp,.5);
 const resident=()=>g.LeafFinale.extras().find(r=>r.id==='lastleaf:post:5');
 assert.equal(resident().reward.xp,0);
 assert.match(resident().description,/0\.5 EXP/);
 a.step=2;go(2);const tasks=read().fieldPlan.tasks;
 assert.equal(tasks.length,2);for(const row of tasks)assert.equal(row.value,'+0.5 EXP');
 a.seals=[0,1,2];assert.equal(resident().reward.xp,.5);
 p.level=60;p.xp=0;assert.equal(resident().reward.xp,0);
 // A paid receipt in an older save refers to the original quest amount.
 a.posted=true;assert.equal(resident().reward.xp,1620);
 a.postAtCap=true;assert.equal(resident().reward.xp,0);
});
test('동행 완료 문구만 실제 획득량을 표시하고 원래의 지급 및 저장 형식을 유지',async()=>{
 const {a,g,go,gap,p}=town(5);go(3);gap(.5);
 const messages=[],grants=[];
 g.msg=s=>messages.push(s);g.gainXP=x=>{grants.push(x);p.level=60;p.xp=0};
 g.LeafEpisodes={open:async(c,page,check,bg,field)=>{
  assert(check());const s=page.episode.state=field.scene.initial();
  for(let i=0;i<50;i++){
   const move=field.scene.hint(s).match(/[←→↑↓]/)?.[0];
   if(field.scene.act(s,{'←':'left','→':'right','↑':'up','↓':'down'}[move]).won){page.episode.won=true;return true}
  }
  throw Error('Unsolved board');
 }};
 vm.runInContext(code('escort').replace('return Object.freeze({talk','return Object.freeze({run,talk'),g);
 await g.LeafEscort.run(async(_,commit)=>{commit();return true});
 assert.match(messages.at(-1),/\+0\.5 EXP/);
 assert.deepEqual(grants,[1655]);assert.deepEqual([...a.escort.paid],[1655]);
});

