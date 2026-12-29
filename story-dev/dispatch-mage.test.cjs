'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const shipped=path.join(__dirname,'dist/events/dispatch-mage.js');
const source=fs.existsSync(shipped)?shipped:path.join(__dirname,'mage.js');
function create(){
 let adventure;
 vm.runInNewContext(fs.readFileSync(source,'utf8'),{window:{LeafDispatch:{
  register(key,pack){assert.equal(key,'vowelspring');assert(!adventure);adventure=pack}
 }}},{filename:source});
 return adventure;
}
const pack=create(),fresh=create();
const copy=s=>JSON.parse(JSON.stringify(s));
const decode=h=>({'←':'left','→':'right','↑':'up','↓':'down'}[h[0]]||'use');
const keyboard=['left','right','up','down','use'];
const env={time:.371,elapsed:.08,key:'Enter',job:'mage',advised:true,prev:null,
 actor(x,y){assert(Number.isFinite(x+y))},label(v,x,y){
  assert(v!==''&&v!=null,'empty label');assert(x>=0&&x<960&&y>=0&&y<376,[x,y,v].join(', '));
 }
};
const canvas={fillRect(...v){assert(v.every(Number.isFinite))}};
const here=path.join(__dirname,'mage-paths.cjs');
const solutions=fs.existsSync(here)?require(here):null;
function run(scene,s,k){
 const state=copy(s),result=scene.act(state,k,env)||{};
 assert(scene.valid(state),'invalid after '+k+' '+JSON.stringify(state));
 assert(JSON.stringify(state).length<8000);
 return {state:copy(state),result};
}
function exercise(i,scene,s,mouse,keys){
 const visited=new Set([s.step]);
 for(let n=0;n<140;n++){
  const h=scene.hint(s,env),k=decode(h);
  if(keys)assert.equal(keys[n],k,'published script diverged');
  assert(h&&scene.help(s,env));
  const prior=copy(s);
  scene.draw(canvas,s,env);
  assert.deepEqual(s,prior);
  let input=k;
  if(mouse){
   const t=run(scene,s,k).state;
   if(i===1||i===3){
    // Touch places a whole stamp or picks a group in one tap.
    let q=s,idx=0;
    while(decode(scene.hint(q,env))!=='use'&&idx++<10)q=run(scene,q,decode(scene.hint(q,env))).state;
    assert(idx<10);
    const w=i===1?s.step+5:s.step+4;
    input=scene.click(s,480+(q.p%w-(w-1)/2)*63,93+Math.floor(q.p/w)*61,env);
   }else if(i===2){
    const [x,y]=({left:[439,193],right:[521,193],up:[480,146],down:[480,240],use:[480,292]})[k];
    input=scene.click(s,x,y,env);
   }else{
    const [x,y]=k==='use'?[866,289]:k==='up'||k==='down'?[521,91+67*t.row]:[136+263*t.spell,288];
    input=scene.click(s,x,y,env);
   }
   assert(input,'tap outside controls '+i+' '+k);
  }
  const {state,result}=run(scene,s,input);
  assert.notDeepEqual(state,s,'stuck at '+i+' '+h);
  env.prev=prior;env.action=input;
  s=state;visited.add(s.step);
  if(result.won){
   assert.equal(s.done,true);assert.equal(s.step,2);if(keys)assert.equal(n+1,keys.length);
   scene.draw(canvas,s,env);return visited;
  }
 }
 assert.fail('no solution '+i+' '+JSON.stringify(s));
}
test('꼭두 · 독립 의뢰 네 곳, 무음 극장 제외, 처음과 끝 대화',()=>{
 assert.equal(pack.npc,'인형사 토리');assert(pack.title.length<=12);
 assert.deepEqual(Array.from(pack.fields,f=>f.i),[1,2,3,5]);
 assert(pack.intro.length>=6&&pack.intro.length<=10&&pack.ending.length>=5&&pack.ending.length<=9);
 const lines=[pack.intro,pack.ending];
 for(const f of pack.fields){
  assert(f.object&&f.object.length<=8);
  for(const group of [f.lead,f.done]){
   assert(group.length>=3&&group.length<=5);lines.push(group);
  }
 }
 for(const group of lines)group.forEach((line,n)=>{
  assert.equal(line.startsWith('@'),n%2===1,line);assert(line.length<=65);
  assert(!/자네|구먼|볼 텐가/.test(line),line);
 });
});
for(const {i,scene} of pack.fields){
 test('꼭두 '+i+' · 세 장면의 키보드·마우스 해법과 재접속 복구',()=>{
  assert.equal(scene.goals.length,3);
  const again=fresh.fields.find(f=>f.i===i).scene;
  for(const mouse of [false,true]){
   const s=copy(scene.initial(env));assert(scene.valid(s));
   assert.equal(exercise(i,scene,s,mouse,mouse?null:solutions?.[i]).size,3);
  }
  const s=copy(scene.initial(env)),command=decode(scene.hint(s,env));
  const saved=run(scene,s,command).state;
  assert(again.valid(saved));
  assert.deepEqual(run(again,copy(s),command).state,saved);
  exercise(i,again,copy(saved),false);
  assert.equal(scene.valid(null),false);
  for(const bad of [{step:0},{step:-1},{step:3},{...s,p:-1,a:50,row:-1,marks:[99]}])assert.equal(scene.valid(bad),false);
  assert(scene.valid(run(scene,{step:0},'left').state));
 });
 test('꼭두 '+i+' · 중간 실수·되돌리기·힌트 복구',()=>{
  let s=copy(scene.initial(env)),stage=-1,n=0;
  while(++n<130&&!s.done){
   if(s.step!==stage){
    stage=s.step;
    const recorded=copy(s);
    for(let j=0;j<13;j++)s=run(scene,s,keyboard[(3*j+stage+2)%5]).state;
    if(!s.done)exercise(i,scene,copy(s),false);
    s=recorded;
   }
   const k=decode(scene.hint(s,env)),undo=copy(s),next=run(scene,s,k);
   assert.deepEqual(run(scene,undo,k).state,next.state);
   s=next.state;
  }
  assert(s.done&&stage===2);
 });
}
