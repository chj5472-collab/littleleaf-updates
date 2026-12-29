'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const shipped=__dirname+'/dist/events/dispatch-fighter.js';
const script=fs.existsSync(shipped)?shipped:__dirname+'/fighter.js';
const keys=['left','right','up','down','use'];
const pathFile=__dirname+'/fighter-paths.cjs',published=fs.existsSync(pathFile)?require(pathFile):null;
const src=new vm.Script(fs.readFileSync(script,'utf8'),{filename:script});
const clone=x=>JSON.parse(JSON.stringify(x));
function read(){
 let result;
 src.runInNewContext({window:{LeafDispatch:{register(id,pack){
  assert.equal(id,'openhand');assert(!result);result=pack;
 }}}});
 return result;
}
const task=read(),pack2=read();
const here=(pack,i)=>pack.fields.find(f=>f.i===i).scene;
const env={time:1.7,elapsed:.09,prev:null,job:'fighter',key:'Enter',advised:true,action:'',
 actor(x,y,d,walk,scale){
  assert([x,y,d,walk,scale].every(Number.isFinite));
  assert(x>=0&&x<=960&&y>=0&&y<=376&&Math.abs(d)===1&&scale>0);
 },
 label(str,x,y,c,n){
  assert(!String(str).includes('undefined')&&String(str).length>0);
  assert(x>=0&&x<=960&&y>=0&&y<=376&&n>=15&&typeof c==='string',[str,x,y,n].join(','));
 }
};
function draw(scene,s,prev){
 const old=JSON.stringify(s),before=JSON.stringify(prev);
 let rects=0;
 scene.draw({fillRect(x,y,w,h){
  assert(Number.isInteger(x)&&Number.isInteger(y)&&w>0&&h>0&&Number.isFinite(w+h));
  assert(x>-10&&x+w<981&&y>=0&&y+h<=376,[x,y,w,h].join(','));
  rects++;
 }},s,{...env,prev});
 assert(rects>100);assert.equal(JSON.stringify(s),old);assert.equal(JSON.stringify(prev),before);
}
function apply(scene,from,k){
 const s=clone(from),r=scene.act(s,k,env);
 assert(scene.valid(s),JSON.stringify({s,k,from}));assert(JSON.stringify(s).length<8000);
 if(r.won)assert.equal(s.step,2);
 return {s:clone(s),r:clone(r)};
}
function advice(scene,s){
 const before=JSON.stringify(s),h=scene.hint(s,env);
 assert.equal(typeof h,'string');assert(!/undefined|NaN/.test(h));assert(scene.help(s,env).length>8);
 const k=h.startsWith(env.key)?'use':({'←':'left','→':'right','↑':'up','↓':'down'})[h[0]];
 assert(k,h);assert.equal(before,JSON.stringify(s),'hint mutated checkpoint');return k;
}
function pointer(i,s,k,n){
 const cap=[480,342];
 if(k==='use')return cap;
 if(i===1){
  const w=s.step===0?8:9;
  const at=s.at+({up:-w,down:w,right:1,left:-1})[k]*(s.leap?2:1);
  return [78+at%w*804/(w-1),87+90*Math.floor(at/w)];
 }
 if(i===2)return k==='up'?[216,342]:k==='down'?[744,342]:[136+172*n.at,181];
 if(i===4){
  const m=s.heat.length,x=m===3?208:154,at=k==='left'||k==='right'?n.at:s.at;
  return [x+(960-2*x)*at/(m-1),k==='down'?275:144];
 }
 if(k==='left'||k==='right')return [k==='left'?192:768,185];
 return [s.side==='a'?192:768,258-41*s[s.side]+(k==='up'?-22:22)];
}
test('수련생 아루의 의뢰는 네 사냥터에만 있고 각자 이어서 할 수 있다',()=>{
 assert.equal(task.npc,'수련생 아루');assert(task.title.length<=12);
 assert.deepEqual(clone(task.fields.map(f=>f.i)),[1,2,4,5]);
 assert(task.intro.length>=6&&task.intro.length<=10&&task.ending.length>=5&&task.ending.length<=9);
 for(const f of task.fields){
  assert(f.object.length>0&&f.object.length<=8);
  assert.equal(f.scene.goals.length,3);
  for(const a of [f.lead,f.done])assert(a.length>=3&&a.length<=5);
 }
 for(const a of [task.intro,task.ending,...task.fields.flatMap(f=>[f.lead,f.done])]){
  assert(a.some(x=>x.startsWith('@'))&&a.some(x=>!x.startsWith('@')));
  for(const line of a)assert(line.trim().length>1&&line.length<=50,line);
 }
});
for(const {scene,i} of task.fields){
 test(scene.title+' · 표시된 힌트로 끝까지, 좌표 입력, 저장 후 재개, 직전 행동 되돌리기',()=>{
  let s=clone(scene.initial(env)),prev=null;
  const seen=new Set(),visited=[0,0,0],commands=[];
  while(!s.done&&commands.length<115){
   const stamp=JSON.stringify(s);assert(!seen.has(stamp),'hint loop '+stamp);seen.add(stamp);
   visited[s.step]++;draw(scene,s,prev);
   const k=advice(scene,s),fresh=here(pack2,i);
   assert.equal(advice(fresh,JSON.parse(stamp)),k);
   const out=apply(scene,s,k);assert.notEqual(out.r.fx,'bad');
   const [x,y]=pointer(i,s,k,out.s),click=fresh.click(s,x,y,env);
   assert.equal(click,k,JSON.stringify({i,k,s,x,y}));
   assert.deepEqual(apply(fresh,JSON.parse(stamp),click),out);
   // LeafEpisodes keeps old plain records on its undo stack. Replay after
   // restoring that record must not depend on hidden counters or RNG.
   assert.equal(JSON.stringify(s),stamp);assert.deepEqual(apply(scene,s,k),out);
   assert.equal(out.r.won===true,out.s.done===true);
   prev=s;s=out.s;commands.push(k);
  }
  assert(s.done);assert(visited.every(v=>v>=8));draw(scene,s,prev);
  if(published)assert.deepEqual(commands,published[i]);
  for(const k of keys)assert.deepEqual(apply(scene,s,k),{s,r:{}});
 });
 test(scene.title+' · 오답, 다른 순서, 낡은 저장, 힌트 복구',()=>{
  const fresh=here(pack2,i);
  let seed=8237+i,errors=0;
  for(let step=0;step<3;step++){
   const invalid={step,at:999};
   assert(!scene.valid(invalid));draw(scene,invalid,null);advice(scene,invalid);
   assert.deepEqual(apply(scene,invalid,'left').s,clone(scene.stage(step)));
   for(let attempt=0;attempt<9;attempt++){
    let s=clone(scene.stage(step));
    for(let n=0;n<21&&!s.done&&s.step===step;n++){
     seed=(seed*48271)%2147483647;
     const k=keys[seed%5],out=apply(scene,s,k);
     if(out.r.fx==='bad')errors++;
     s=out.s;
    }
    // Simulate leaving midway, wiping all undo history and reopening from
    // JSON, then accept only hints until this stage changes or finishes.
    const visited=new Set();
    for(let n=0;!s.done&&s.step===step&&n<80;n++){
     const sig=JSON.stringify(s);assert(!visited.has(sig),'stranded '+sig);
     visited.add(sig);s=apply(fresh,JSON.parse(sig),advice(fresh,s)).s;
    }
    assert(s.done||s.step===step+1,'could not recover '+JSON.stringify(s));
   }
  }
  assert(errors>0);
 });
}
test('서로 다른 두 슬롯에서 키와 힌트를 번갈아 써도 상대 저장을 바꾸지 않는다',()=>{
 const a=here(task,1),b=here(task,4),sa=clone(a.initial()),sb=clone(b.initial()),persist=JSON.stringify(sb);
 for(let j=0;j<17;j++)a.act(sa,advice(a,sa),env);
 assert.equal(JSON.stringify(sb),persist);
 assert.deepEqual(clone(a.initial()),clone(here(read(),1).initial()));assert.equal(sa.step,1);
});
