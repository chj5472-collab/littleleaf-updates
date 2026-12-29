'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const register=new Map(),context={window:{LeafRoadCases:{register(k,s){assert(!register.has(k));register.set(k,s)}}}};
vm.runInNewContext(fs.readFileSync(__dirname+'/dist/events/mage-puzzle.js','utf8'),context);
const copy=a=>JSON.parse(JSON.stringify(a));
const arrows={'→':'right','←':'left','↑':'up','↓':'down','SPACE':'use'};
const env={key:'SPACE',elapsed:1,time:3,job:'mage',advised:true,errors:0};
function hint(scene,s){
 const text=scene.hint(s,env);assert(!text.includes('undefined')&&text.length<90,text);
 const k=String(text.match(/↑|↓|←|→|SPACE/)?.[0]);assert(arrows[k],text);return arrows[k];
}
function mock(scene,state){
 const check=(...a)=>a.forEach(n=>assert(Number.isFinite(n)));
 const labels=[];
 const g={fillRect(x,y,w,h){check(x,y,w,h);assert(w>0&&h>0)}};
 const e={...env,label(t,x,y,c,size){check(x,y,size);assert(t&&!String(t).includes('undefined'));assert(x>=0&&x<=960&&y>=0&&y<=376);labels.push(t)},actor(x,y,d,v,s){check(x,y,d,v,s)}};
 const before=JSON.stringify(state);
 scene.draw(g,state,e);
 assert(before===JSON.stringify(state));assert(labels.length>=3);
}
function move(scene,s,input,paint){
 const next=copy(s),answer=scene.act(next,input,env)||{};
 assert(next.step>=0&&next.step<scene.goals.length&&next.step>=s.step&&next.step-s.step<=1);
 assert(JSON.stringify(next).length<=8000);
 if(answer.won)assert(next.done&&next.step===scene.goals.length-1);
 if(paint)mock(scene,next);
 return [copy(next),answer];
}
function point(id,s,key){
 if(id==='stillwater'){const w=s.step+4;return [480-65*w+130*(s.p%w)+65,120+Math.floor(s.p/w)*127]}
 if(id==='unbound'){const w=s.step+3;return [480-44*w+88*(s.p%w)+44,99+Math.floor(s.p/w)*88]}
 if(id==='wordfall')return key==='use'?[452,343]:[480+(s.p-(s.v.length-1)/2)*129,key==='up'?130:234];
 return s.look?[480,343]:[285+130*s.p,225];
}
function solve(id,scene,start,click=false,paint=false){
 let s=copy(start);const script=[[],[],[]],steps=new Set();
 for(let i=0;i<270;i++){
  steps.add(s.step);
  const key=hint(scene,s);let command=key;
  if(click&&(key==='use'||id==='wordfall'&&['up','down'].includes(key))){
   command=scene.click(s,...point(id,s,key),env);assert(command);
  }
  script[s.step].push(key);
  const [n,r]=move(scene,s,command,paint);
  assert(!r.won||s.step===2);
  assert(JSON.stringify(n)!==JSON.stringify(s),id+' stuck at '+JSON.stringify([s,key,r]));
  if(r.won)return {steps,script};
  s=n;
 }
 assert.fail(id+' hints did not reach completion');
}
test('4개 장, 12개 단계와 대사 분량',()=>{
 const c={window:{}};
 vm.runInNewContext(fs.readFileSync(__dirname+'/dist/events/road-voices.js','utf8'),c);
 const lines=Object.fromEntries([...register.keys()].map(id=>[id,c.window.LeafRoadVoices[id]]));
 assert.deepEqual([...register.keys()],Object.keys(lines));assert.equal(register.size,4);
 for(const [id,chapter] of Object.entries(lines)){
  assert.equal(register.get(id).goals.length,3);
  for(const [name,[low,high]] of Object.entries({open:[6,8],middle:[6,8],close:[6,10],bridge:[4,6]})){
   const a=chapter[name];assert(a.length>=low&&a.length<=high&&a.length%2===0);
   for(const t of a)assert(t.trim()===t&&t.length>0&&[...t].length<=65,t);
  }
 }
});
for(const [id,scene] of register){
 test(id+' 전 단계 키보드·클릭·저장 복원·그리기',()=>{
  const initial=scene.initial(env);mock(scene,initial);
  const keys=solve(id,scene,initial,false,true),mouse=solve(id,scene,initial,true,true);
  assert.deepEqual(keys,mouse);assert.equal(keys.steps.size,3);
  const signs={up:'↑',left:'←',down:'↓',right:'→',use:'S'};
  console.log(id,keys.script.map(ks=>ks.map(k=>signs[k]).join('')).join(' / '));
 });
 test(id+' 잘못된 조작과 중간 재개 후 힌트만으로 복구',()=>{
  let seed=63,rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  let s=scene.initial(env);
  const nexts=['left','right','up','down','use','use','use'];
  const tested=new Set();
  for(let m=0;m<270;m++){
   if(!tested.has(s.step)){
    tested.add(s.step);
    for(let i=0;i<24;i++){
     let state=copy(s);
     for(let n=0;n<20;n++){
      const k=nexts[Math.floor(rand()*nexts.length)];
      const [q,answer]=move(scene,state,k);if(answer.won)break;
      state=q;
     }
     solve(id,scene,state);
    }
   }
   const [n,r]=move(scene,s,hint(scene,s));if(r.won)break;s=n;
  }
  assert.equal(tested.size,3);
 });
}
test('틀린 두 권은 함께 남고 다음 클릭으로 다시 시작',()=>{
 const a=register.get('stillwater'),s=a.initial(env);
 a.act(s,'use',env);a.act(s,'right',env);assert.equal(a.act(s,'use',env).fx,'bad');assert.equal(s.matched,0);assert.equal(s.other,1);
 a.act(s,a.click(s,545,117,env),env);assert.equal(s.other,-1);assert.equal(s.up,2);
});
test('노래를 틀리거나 대본을 다시 봐도 부른 대사는 그대로',()=>{
 const a=register.get('vowelspring'),s=a.initial(env);
 a.act(s,'use',env);a.act(s,'use',env);assert.equal(a.act(s,'use',env).fx,'bad');a.act(s,'up',env);assert(s.look);assert.equal(s.sung,1);
});
