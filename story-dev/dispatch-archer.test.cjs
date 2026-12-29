'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const shipped=__dirname+'/dist/events/dispatch-archer.js';
const source=fs.existsSync(shipped)?shipped:__dirname+'/archer.js';
function create(){
 let book;
 vm.runInNewContext(fs.readFileSync(source,'utf8'),{window:{LeafDispatch:{
  register(key,p){assert.equal(key,'nightpine');assert(!book);book=p}
 }}},{filename:source});
 return book;
}
const book=create(),resume=create(),copy=o=>JSON.parse(JSON.stringify(o));
const keys=['left','up','right','down','use'];
const sample=__dirname+'/archer-paths.cjs',solutions=fs.existsSync(sample)?require(sample):null;
const g={fillRect(x,y,w,h){if(!Number.isFinite(x+y+w+h)||w<=0||h<=0)assert.fail('Invalid pixel')}};
const env={time:2.5,elapsed:.17,action:'',prev:null,job:'archer',key:'Enter',advised:true,
 actor(x,y){assert(Number.isFinite(x+y))},
 label(v,x,y){assert(v!==undefined&&v!==null&&v!=='');assert(x>=0&&x<960&&y>=0&&y<376)}
};
function move(sc,s,k){
 const p=copy(s),r=sc.act(p,k,env)||{};
 assert(sc.valid(p),k+' -> '+JSON.stringify(p));assert(JSON.stringify(p).length<8000);
 return {p:copy(p),r:copy(r)};
}
function guide(sc,s){
 const h=sc.hint(s,env);
 assert(h&&h.length<70);
 if(h.startsWith(env.key))return 'use';
 const k={'←':'left','→':'right','↑':'up','↓':'down'}[h[0]];
 assert(k,'No next action for '+h);return k;
}
function touch(i,k,s,p){
 if(i===1)return {left:[374,346],right:[578,346],down:[142,346],use:[812,346]}[k];
 if(i===2){
  const x=234+(p.at+.5)*689/s.beats.length;
  return k==='use'?[800,345]:[x,k==='up'?80:k==='down'?283:183];
 }
 if(i===4)return k==='use'?[815,271]:k==='left'||k==='right'?[141+p.at*83,340]:[747+p.angle*67,212];
 if(i===5)return {left:[376,345],right:[591,345],use:[820,345]}[k]||[84+(p.aim+1)*74,345];
}
test('밤솔섬 · 해솔의 부두 의뢰와 네 곳의 대화',()=>{
 assert.equal(book.npc,'전령 해솔');assert(book.title.length<=12);
 assert.deepEqual(copy(book.fields.map(v=>v.i)),[1,2,4,5]);
 function lines(arr,min,max){
  assert(arr.length>=min&&arr.length<=max);
  arr.forEach((v,j)=>{assert(v.length>1&&v.length<=65,v);assert.equal(v.startsWith('@'),j%2===1)});
 }
 lines(book.intro,6,10);lines(book.ending,5,9);
 for(const f of book.fields){assert(f.object.length<=8);lines(f.lead,3,5);lines(f.done,3,5);assert.equal(f.scene.goals.length,3)}
});
for(const {i,scene:sc} of book.fields){
 const reload=resume.fields.find(f=>f.i===i).scene;
 test(sc.title+' · 키보드와 마우스, 세 단계 재접속과 한 수 되돌리기',()=>{
  let s=copy(sc.initial(env)),stages=[],path=[];
  for(let step=0;step<100;step++){
   const before=copy(s);
   if(stages.at(-1)!==s.step)stages.push(s.step);
   assert(sc.valid(s));assert(sc.help(s,env).includes(env.key));
   sc.draw(g,s,env);
   const k=guide(sc,s);path.push(k);
   const {p,r}=move(sc,s,k);
   const [x,y]=touch(i,k,s,p);
   const click=reload.click(s,x,y,env);assert(click,'missed click '+[x,y]);
   const mouse=move(reload,s,click);
   assert.deepEqual(mouse.p,p);assert.equal(mouse.r.won,r.won);
   sc.draw(g,p,{...env,prev:s,action:k});
   reload.draw(g,s,{...env,prev:p,action:'undo'});
   assert.deepEqual(s,before);
   assert.deepEqual(move(reload,before,k),{p,r});
   s=p;
   if(r.won){assert.equal(r.fx,'chime');break}
  }
  assert.deepEqual(stages,[0,1,2]);assert(s.done);
  assert(!move(reload,s,'use').r.won,'duplicate victory');
  if(solutions)assert.deepEqual(path,solutions[i]);
 });
 test(sc.title+' · 각 단계에서 잘못 조작해도 힌트만으로 복구',()=>{
  let seed=i,phase=copy(sc.initial(env));
  for(let level=0;level<3;level++){
   assert.equal(phase.step,level);
   for(let attempt=0;attempt<12;attempt++){
    let s=copy(phase);
    for(let j=0;j<20&&!s.done;j++){
     seed=(Math.imul(seed,1664525)+1013904223)>>>0;
     s=move(sc,s,keys[seed%5]).p;
    }
    for(let j=0;j<120&&!s.done;j++)s=move(reload,s,guide(reload,s)).p;
    assert(s.done,'hint loop '+JSON.stringify(s));
   }
   if(level<2)for(let j=0;j<60&&phase.step===level;j++)phase=move(sc,phase,guide(sc,phase)).p;
  }
 });
 test(sc.title+' · 손상된 현장 데이터만 초기화',()=>{
  const first=copy(sc.initial(env)),bad={1:{trail:[0,0]},2:{beats:[1,'2',1]},4:{lines:[99]},5:{course:[2,2]}}[i];
  for(const s of [{step:1},{...first,done:true},{...first,...bad}]){
   assert(!sc.valid(s));sc.draw(g,s,{...env,prev:s});guide(sc,s);
   const {p,r}=move(sc,s,'use');assert.deepEqual(p,first);assert(!r.won);
  }
 });
}
