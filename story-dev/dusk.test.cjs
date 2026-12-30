'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const read=n=>fs.readFileSync(__dirname+'/dist/events/'+n+'.js','utf8');
const need=l=>3200+(l-29)*175;
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const env={key:'Space',errors:0};
function solve(scene,s=scene.initial()){
 let count=0;
 while(!s.done){
  assert(++count<=6);
  const hint=scene.hint(s,env),dx=hint.match(/^(왼쪽|오른쪽) (\d+)칸/);
  if(dx){
   assert(Number(dx[2])<=2);
   for(let j=0;j<Number(dx[2]);j++)scene.act(s,dx[1]==='왼쪽'?'left':'right',env);
  }else assert.match(hint,/제자리/);
  scene.act(s,hint.includes('뛰기')?'up':'down',env);
  const end=scene.act(s,'use',env);
  assert.equal(!!end.won,s.done);assert.notEqual(end.fx,'bad');
 }
 return count;
}
function setup(job='warrior'){
 const b={step:4,last:190,trail:[0,145,20,190]},arc={chapter:5,books:[{},{},{},{},{},b]};
 const p={job,secondJob:'test',x:2560,y:574,vy:0,map:0,hp:2,mp:1,level:58,xp:0,story:{journal:{finale:arc}}};
 const text=[],book=[],snapshots=[],alerts=[],field={storyId:'finale_5_3',finale:{field:{}}};
 const g=vm.createContext({p,activeCharacterSlot:0,started:true,immune:0,levelUpPending:false,
  MAPS:[field,{}],GROUND:574,xpToNextLevel:need,msg:t=>alerts.push(t),
  save(){snapshots.push(JSON.parse(JSON.stringify(p)));return true},
  gainXP(n){p.xp+=n;while(p.level<60&&p.xp>=need(p.level)){p.xp-=need(p.level);p.level++;p.hp=p.mp=200;g.levelUpPending=true}if(p.level===60)p.xp=0;g.save()}
 });
 g.window=g;for(const id of ['last-leaf','dusk'])vm.runInContext(read(id),g);
 const api=g.LeafDusk;
 const play=async(steps,commit)=>{text.push(...steps[0].lines);commit();return true};
 g.LeafEpisodes={active:()=>false,open:async(c,a,live,_,view)=>{
  assert(live());assert.equal(c,5);
  const m=a.episode;
  if(!m.won){m.state=m.state||view.scene.initial();book.push(solve(view.scene,m.state));m.won=true}
  return true;
 }};
 const talk=()=>api.talk(play,()=>null);
 return {g,b,p,arc,talk,text,alerts,snapshots,book,field,api};
}
for(const [job,origin] of Object.entries({warrior:'칼데온',mage:'아르카나',archer:'솔바람 초소',fighter:'청운도'})){
 test(job+' · 다리의 여섯 기억은 한 번씩만 지급하고 이전 토벌·도감에 손대지 않는다',async()=>{
  const {api,b,talk,field,text,p,book,snapshots}=setup(job);
  const before=JSON.stringify(b);
  assert.equal(api.offer(4,b),undefined);assert.equal(api.reward(),1655);assert.equal(api.progress(b),0);
  assert.equal(api.marker(field).i,0);assert.equal(JSON.stringify(b),before);
  for(let i=0;i<6;i++){
   assert(talk());assert(talk());await tick();
   assert.equal(api.progress(b),i+1);
   assert.equal(snapshots.at(-1).story.journal.finale.books[5].dusk.paid.length,i+1);
   b.dusk=JSON.parse(JSON.stringify(b.dusk));
   assert.equal(b.dusk.paid.reduce((a,x)=>a+x,0),1655*(i+1));
  }
  assert.deepEqual(book,[4,4,5,5,5,6]);assert.equal(talk(),false);
  assert(text.some(r=>r.line.includes(origin)));
  assert(text.every(r=>r.line&&['happy','neutral'].includes(r.expression)));
  assert.equal(p.level,59);assert.equal(p.xp,1655);
  assert.equal(api.marker(field),undefined);
  const {dusk,...other}=b;assert.equal(JSON.stringify(other),before);
 });
}
test('만렙까지 0.5가 남은 저장에서 나머지 이야기를 끝낼 수 있다',async()=>{
 const {g,p,b,api,talk}=setup();p.level=59;p.xp=need(59)-.5;
 for(let i=0;i<6;i++){assert(talk());await tick();b.dusk=JSON.parse(JSON.stringify(b.dusk))}
 assert.equal(api.progress(b),6);assert.deepEqual(b.dusk.paid,[.5,0,0,0,0,0]);assert.equal(p.level,60);assert.equal(p.xp,0);
 assert.equal(g.immune,1.5);
});
test('입장 거리·체력·선행 조건·잘못된 영수증을 확인하고 완료 기록을 새로 덮어쓰지 않는다',()=>{
 const {api,p,b,arc,talk}=setup();
 for(const [o,k,v] of [[b,'step',3],[b,'step',5],[b,'boss',1],[arc,'ended',true],[arc,'chapter',2],
  [p,'map',1],[p,'secondJob',null],[p,'hp',0],[p,'y',520],[p,'x',2730]]){
  const old=o[k];o[k]=v;assert.equal(talk(),false);o[k]=old;
 }
 for(const paid of [[-1],[1656],[NaN],['0'],[],[3,6]]){
  b.dusk={v:1,i:1,paid};assert.equal(api.progress(b),-1);assert.equal(talk(),false);assert.equal(b.dusk.paid,paid);
 }
});
test('사망·슬롯 전환·맵 이동·불러오기로 다른 캐릭터가 되면 보상을 보내지 않는다',async()=>{
 for(const change of [w=>w.g.activeCharacterSlot=1,w=>w.p.hp=0,w=>w.p.map=1,w=>w.g.p={...w.p},w=>w.g.leafLoading=true]){
  const w=setup(),open=w.g.LeafEpisodes.open;
  w.g.LeafEpisodes.open=async(...args)=>{await open(...args);change(w);return true};
  w.talk();await tick();assert.equal(w.p.xp,0);assert.equal(w.api.progress(w.b),0);assert.equal(w.snapshots.length,0);
 }
});
test('마지막 대화 저장이 실패하면 레벨과 지급 전 상태를 복원하고 재시도는 한 번만 지급',async()=>{
 const {g,p,b,book,alerts,talk}=setup();p.xp=need(58)-1;
 const save=g.save;g.save=()=>false;talk();await tick();
 assert.equal(p.level,58);assert.equal(p.xp,need(58)-1);assert.equal(p.hp,2);assert.equal(p.mp,1);assert.equal(g.levelUpPending,false);
 assert.equal(b.dusk.i,0);assert(b.dusk.episode.won);assert.match(alerts.at(-1),/저장/);
 g.save=save;talk();await tick();assert.equal(p.level,59);assert.equal(p.xp,1654);assert.equal(b.dusk.i,1);assert.deepEqual(book,[4]);
});
test('틀린 자리와 세 칸 이동은 거부하고 불가능한 중간 위치는 현재 장면에서만 복원',async()=>{
 const {api,b,talk,book}=setup();
 const s=api.scene(0,{}),v=s.initial();assert.equal(s.act(v,'use',env).fx,'bad');
 for(let n=0;n<2;n++)s.act(v,'right',env);
 assert.equal(s.act(v,'right',env).fx,'bad');assert.equal(v.x,4);
 b.dusk={v:1,i:2,paid:[1655,1655],episode:{won:true,state:{step:4,done:true,jump:false,x:0}}};
 talk();await tick();assert.deepEqual(book,[5]);assert.equal(api.progress(b),3);
});
test('캔버스 속 점프는 직업 동작을 사용하고 렌더링 예외가 나도 필드 속도는 그대로다',()=>{
 const {api,p}=setup();const scene=api.scene(4,{}),s=scene.initial();s.jump=true;
 const brush=new Proxy({},{get:(_,k)=>k==='createLinearGradient'?()=>({addColorStop(){}}):()=>{}});
 p.vy=37;let drew;
 assert.throws(()=>scene.draw(brush,s,{prev:scene.initial(),time:.1,elapsed:.11,label(){},actor(x,y){drew=[x,y,p.vy];throw Error('renderer')}}),/renderer/);
 assert.deepEqual(drew,[280,247,-370]);assert.equal(p.vy,37);
});
