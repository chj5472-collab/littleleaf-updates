'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const vm=require('node:vm');

const scenes=[];
const checkDraw=(...args)=>{for(const n of args)if(typeof n==='number')assert.ok(Number.isFinite(n))};
const art={panel:checkDraw,gem:checkDraw,person:checkDraw};
const window={LeafTownDays:{register(c,d){
 assert.ok((c===0||c===1)&&!scenes[c]);scenes[c]=d;
},art}};
const path=join(__dirname,'dist/events/town-river.js');
vm.compileFunction(readFileSync(path,'utf8'),['window'],{filename:path})(window);
const controls=['left','right','up','down','use'];
const copy=s=>JSON.parse(JSON.stringify(s));
const env={key:'Space',time:1.125,elapsed:1,actor:checkDraw,label:checkDraw};
const g={save(){},restore(){},fillRect:checkDraw};
function guide(scene,mark,mouse=false){
 let s=copy(mark);
 for(let n=1;n<=64;n++){
  const command=scene.advice(s);
  assert.ok(controls.includes(command));
  if(mouse){
   const cx=s.deck?260+110*s.at:484+(s.at%(s.step===2?4:3)-(s.step===2?1.5:1))*92;
   const cy=s.deck?221:203+(Math.floor(s.at/(s.step===2?4:3))-(s.step===0?.5:1))*83;
   const dx=command==='left'?-100:command==='right'?100:0;
   const dy=command==='up'?-83:command==='down'?83:0;
   assert.equal(scene.click(s,cx+dx,cy+dy),command);
  }
  const before=copy(s);
  assert.ok(scene.help(s,env)&&scene.hint(s,env));
  scene.draw(g,s,env);assert.deepEqual(s,before);
  const result=scene.act(s,command,env);
  s=copy(s);
  assert.ok(scene.valid(s)&&s.step>=0&&s.step<scene.goals.length);
  if(result.won){
   assert.equal(s.step,2);assert.ok(scene.keepsake(s).length<=8);
   assert.ok(scene.outro(s).length>=4);
   return n;
  }
 }
 assert.fail('Guide loop '+JSON.stringify(mark));
}
for(const c of [0,1])test(['막배','유리등 소식지'][c]+' · keyboard, mouse, random moves, save and resume',()=>{
 const scene=scenes[c];
 assert.ok(scene.intro.length>=4);
 assert.equal(guide(scene,scene.initial(env),true),c?37:31);
 let seed=431+c;
 const pick=n=>((seed=Math.imul(1664525,seed)+1013904223>>>0)>>>2)%n;
 for(let run=0;run<24;run++){
  let s=scene.initial(env);
  for(let i=0;i<run*2;i++){
   const command=pick(3)?scene.advice(s):controls[pick(5)];
   if(scene.act(s,command,env).won)break;
  }
  guide(scene,s);
 }
 for(const v of [null,{},[],{step:0,at:0},{...scene.initial(env),at:-1}])assert.equal(scene.valid(v),false);
});
test('All reachable board layouts can recover, including a single isolated square and a completely unbalanced deck',()=>{
 for(const c of [0,1]){
  const d=scenes[c];
  // The order of previously placed woodcuts never affects an action.
  function key(s){return JSON.stringify(c?{...s,prints:s.prints.slice().sort((a,b)=>a-b)}:s)}
  const initial=d.initial(env),states=new Map([[key(initial),initial]]),next=new Map(),ends=new Set();
  for(const [id,start] of states){
   const cmd=d.advice(start);
   for(const input of controls){
    const s=copy(start),result=d.act(s,input,env);
    assert.ok(d.valid(s));
    const to=key(s);
    if(result.won)ends.add(d.keepsake(s));
    if(!states.has(to))states.set(to,s);
    if(cmd===input)next.set(id,result.won?null:to);
   }
  }
  const solved=new Set();
  for(let id of states.keys()){
   const path=[];
   while(id!==null&&!solved.has(id)){
    assert.ok(path.length<64&&next.has(id),'guide failed at '+id);
    path.push(id);id=next.get(id);
   }
   for(const stop of path)solved.add(stop);
  }
  assert.equal(states.size,c?4155:4634);
  assert.equal(ends.size,c?2:3);
 }
});
test('Invalid parcel duplicates, overlapping type, off-page pairs and pasted seals are rejected',()=>{
 const ferry=scenes[0],press=scenes[1];
 for(const waiting of [[1,1],[1,'2'],[3,4]])assert.equal(ferry.valid({...ferry.initial(),waiting}),false);
 for(const prints of [[0,0],[0,2],[4],[11]])assert.equal(press.valid({...press.initial(),prints}),false);
 assert.equal(press.valid({...press.initial(),step:1,prints:[8]}),false);
});
test('재접속 후에도 세 단계 모두 확정 전에 짐과 목판을 다시 배치할 수 있다',()=>{
 for(const c of [0,1]){
  const d=scenes[c],seen=[],s=d.initial(env);
  for(let n=0;n<64;n++){
   const cmd=d.advice(s),saved=copy(s),result=d.act(s,cmd,env);
   if(s.step===saved.step&&!result.won)continue;
   seen.push(saved.step);
   assert.match(d.help(saved,env),/↓ 마지막/);
   const labels=[];
   d.draw(g,saved,{...env,label:t=>labels.push(t)});
   assert.match(labels.join(' '),/↓ 마지막/);
   if(result.won){
    labels.length=0;
    d.draw(g,s,{...env,prev:saved,action:cmd,label:t=>labels.push(t)});
    assert.doesNotMatch(labels.join(' '),/↓ 마지막|밧줄 풀기|인쇄하기/);
   }
   const mouse=d.click(saved,...(c?[104,331]:[289,56]));
   assert.equal(mouse,'down');
   for(const input of ['down',mouse]){
    const edit=copy(saved);
    assert.ok(!d.act(edit,input,env).won);
    assert.ok(d.valid(edit));assert.equal(edit.step,saved.step);
    if(c)assert.deepEqual(edit.prints,saved.prints.slice(0,-1));
    else{
     assert.deepEqual(edit.waiting,[saved.deck[saved.at]]);
     assert.equal(edit.deck[saved.at],0);
    }
    assert.doesNotMatch(d.help(edit,env),/↓ 마지막/);
    guide(d,edit,true);
   }
   if(result.won)break;
  }
  assert.deepEqual(seen,[0,1,2]);
 }
});
test('Both stands and every final variant use distinct opaque art inside the 80px safe area',()=>{
 const designs=new Set();
 const variants=[
  [[1,4,3,0,2],[2,4,1,0,3],[3,2,0,4,1]].map(deck=>({step:2,at:0,deck,waiting:[]})),
  [[2,9,11,13,15],[2,9,10,15,18]].map(prints=>({step:2,at:1,held:false,prints}))
 ];
 for(const c of [0,1])for(const s of [null,...variants[c]]){
  const scene=scenes[c];
  if(s){assert.ok(scene.valid(s));assert.ok(scene.act(copy(s),'use',env).won)}
  const before=copy(s),pixels=[];
  const ctx={fillRect(x,y,w,h){
   assert.match(this.fillStyle,/^#[0-9a-f]{6}$/i);
   assert.ok([x,y,w,h].every(Number.isInteger)&&w>0&&h>0&&x>=8&&y>=8&&x+w<=88&&y+h<=88);
   pixels.push([this.fillStyle,x,y,w,h]);
  }};
  scene.souvenir(ctx,s,1.125);assert.deepEqual(s,before);
  assert.ok(pixels.length>25);designs.add(JSON.stringify(pixels));
 }
 assert.equal(designs.size,7);
});
