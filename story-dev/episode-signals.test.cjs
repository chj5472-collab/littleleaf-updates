'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const scenes=new Map();
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'dist/events/episode-signals.js'),'utf8'),{
 window:{LeafEpisodes:{register(i,scene){assert(!scenes.has(i));scenes.set(i,scene)}}}
});
const copy=v=>JSON.parse(JSON.stringify(v));
const controls=['left','up','down','right','use'];
const letter=[
 'up use left up use',
 'down right up',
 'right up up left use right down right right down use up up right right use'
];
const wall=['use right use right use','use left use up use left down down use','up down use up use'];
const actions=(spec,s,seq,e={job:'warrior'})=>seq.split(' ').map(k=>spec.act(s,k,e)).at(-1);
const mail=scenes.get(1),light=scenes.get(3);
const env={key:'Z',job:'warrior',prior:[1,0,1],advised:false,elapsed:.05,time:.21};
test('피오와 에다 · 모든 직업의 키 입력, 각 단계 저장 복원, 직업 정보와 퀘스트 진행값 분리',()=>{
 for(const job of ['warrior','mage','archer','fighter']){
  for(const [scene,stages] of [[mail,letter],[light,wall]]){
   const e={...env,job};
   let s=scene.initial(e);
   assert.equal(s.step,0);
   for(const [i,seq] of stages.entries()){
    const before=copy(s),commands=seq.split(' ');
    assert.match(scene.help(s,e),/Z/);
    for(let j=0;j<commands.length;j++){
     assert.equal(s.step,i);
     const output=scene.act(s,commands[j],e);
     assert(output.note?.length&&output.note.length<=50);
     assert.equal(!!output.won,i===2&&j===commands.length-1);
     s=copy(s);
    }
    assert.equal(s.step,Math.min(i+1,2));
    assert.notDeepEqual(s,before);
   }
   assert.deepEqual(e,{...env,job});
   assert.equal(scene.initial(e).step,0);
  }
 }
});
test('반송함 · 다른 집, 잘못된 방향, 소인 없는 길, 중복 소인 모두 되돌아갈 수 있다',()=>{
 const s=mail.initial(env);
 actions(mail,s,letter.slice(0,2).join(' '));
 assert.equal(s.step,2);
 assert.equal(actions(mail,s,'left').fx,'bad');assert.equal(s.cell,18);
 assert.equal(actions(mail,s,'right up right right').fx,'bad');assert.equal(s.cell,14);
 assert.equal(actions(mail,s,'up left up use').fx,'bad');assert.equal(s.cell,1);
 actions(mail,s,'down left use use');assert.equal(s.seals,1);
 assert.equal(actions(mail,s,'right down right right up right').fx,'bad');assert.equal(s.cell,9);
 assert(actions(mail,s,'down down use up up right right use').won);
 assert.equal(s.seals,3);assert.equal(s.cell,11);
});
test('성벽 · 잘못된 기록을 제외하고 관측 순서와 증거 수집 순서가 달라도 답신 가능',()=>{
 const s=light.initial(env);
 assert.equal(actions(light,s,'right use').fx,'bad');assert.equal(s.seen,0);
 actions(light,s,'left use left use left use');
 assert.equal(s.seen,7);assert.equal(s.step,1);
 assert.equal(actions(light,s,'right use').fx,'bad');assert.equal(s.proof,0);
 actions(light,s,'down use use');assert.equal(s.proof,8);
 actions(light,s,'right down down use down use right use');assert.equal(s.proof,15);
 assert.equal(s.step,2);assert.equal(actions(light,s,'use').fx,'bad');
 assert.equal(actions(light,s,'up use').fx,'bad');
 actions(light,s,'down use');assert(s.sent);
 assert.equal(actions(light,s,'down use').fx,'bad');assert(!s.received);
 assert(actions(light,s,'down use').won);assert(s.received);
});
test('마우스만으로 봉투에서 편지 배달까지, 시험 불부터 답신까지 완주',()=>{
 function play(spec,clicks){
  const s=spec.initial(env);
  for(let j=0;j<clicks.length;j++){
   const a=spec.click(s,...clicks[j],env);
   assert(a,'클릭 불가 '+clicks[j]);
   const reply=spec.act(s,a,env);
   assert.equal(!!reply.won,j===clicks.length-1);
  }
 }
 play(mail,[
  [150,265],[746,140],[480,160],[419,265],[214,142],
  [217,233],[472,185],[481,145],
  [236,277],[236,217],[236,157],[132,157],[809,266],
  [236,157],[236,217],[340,217],[444,217],[444,277],[444,277],
  [444,217],[444,157],[548,157],[652,157],[807,266]
 ]);
 play(light,[
  [152,154],[480,130],[480,130],[808,144],[808,144],
  [808,144],[480,130],[480,130],[704,250],[480,130],[152,154],[408,250],[152,154],
  [251,250],[697,250],[480,250],[251,250],[480,250]
 ]);
});
// Retain only reachable, serialized game states. A hint must make a player
// finish from *each* state without requiring restart, undo or outside data.
test('혼자서 막힌 경우 · 도달 가능한 모든 중간 저장에서 힌트만 따라가도 완료',()=>{
 for(const scene of [mail,light]){
  const graph=new Map(),queue=new Set([JSON.stringify(scene.initial(env))]);
  const dirs={'←':'left','↑':'up','↓':'down','→':'right'};
  for(const here of queue){
   const hint=scene.hint(JSON.parse(here),env);
   assert(hint?.length&&hint.length<=50);
   const action=dirs[hint[0]]||'use';
   for(const key of controls){
    const s=JSON.parse(here);
    const reply=scene.act(s,key,env);
    const next=reply.won?null:JSON.stringify(s);
    if(key===action)graph.set(here,next);
    if(next)queue.add(next);
   }
   assert(queue.size<2000);
  }
  assert(graph.size>150);
  for(const start of graph.keys()){
   const visited=new Set();
   let s=start;
   while(s!==null){
    assert(!visited.has(s),'반복되는 힌트 '+s);
    assert(graph.has(s));
    visited.add(s);s=graph.get(s);
   }
  }
 }
});
test('두 현장 · 모든 직업의 직전 동작, 도움 표시와 완료 화면을 그려도 상태 불변',()=>{
 const g={
  save(){},restore(){},beginPath(){},clip(){},rect(){},
  fillRect(x,y,w,h){assert(Number.isFinite(x+y+w+h))},
  createRadialGradient(){return {addColorStop(){}}}
 };
 for(const [scene,stages] of [[mail,letter],[light,wall]]){
  const s=scene.initial(env);
  for(const k of stages.join(' ').split(' ')){
   const prev=copy(s);
   scene.act(s,k,env);
   const saved=copy(s);
   for(const job of ['warrior','mage','archer','fighter']){
    const tags=[];
    scene.draw(g,s,{...env,job,prev,advised:job==='mage'||job==='archer',label(v,x,y){
     assert(x>=0&&x<960&&y>=0&&y<376);
     assert(!String(v).includes('undefined'));
     tags.push(v);
    }});
    assert(tags.length>3);
    assert.deepEqual(copy(s),saved);
   }
  }
 }
});
