'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const actions=Object.fromEntries(Object.entries(require('./hearth-routes.json')).filter(([k])=>["pinewatch","reedveil","saltflight"].includes(k))),read=()=>fs.readFileSync(path.join(__dirname,'dist/events/hearth-archer.js'),'utf8');
function load(){
 const data={};
 vm.runInNewContext(read(),{window:{LeafHearth:{register(k,s){assert(!data[k]);data[k]=s}}}});
 return data;
}
const packs=load(),copy=v=>JSON.parse(JSON.stringify(v)),noop=()=>{};
const env={time:1.1,elapsed:.2,prev:null,action:'',errors:0,key:'Space',label:noop,actor:noop};
const ctx={save:noop,restore:noop,fillRect(x,y,w,h){assert([x,y,w,h].every(Number.isFinite))},translate:noop,scale:noop};
for(const [key,r] of Object.entries(packs)){
 test(key+' · keyboard and checkpoint after every key',()=>{
  assert(r.token.length<=9);
  for(const [ll,lo,hi] of [[r.intro,6,10],[r.ending,6,10],[r.after,3,5],[r.brief,2,3]])assert(ll.length>=lo&&ll.length<=hi&&ll.every(t=>typeof t==='string'&&t.length));
  r.icon(ctx);const q=r.scene,path=actions[key];
  let s=q.initial(env),again=load()[key].scene,restored=copy(s);
  const seen=new Set();
  for(let i=0;i<path.length;i++){
   const k=path[i];assert(['up','down','right','left','use'].includes(k));
   seen.add(s.step);
   const snapshot=JSON.stringify(s);q.draw(ctx,s,env);assert(q.help(s,env));assert(q.hint(s,env));assert.equal(JSON.stringify(s),snapshot);
   const out=q.act(s,k,env)||{};
   assert.equal(!!out.won,i===path.length-1);
   const result=again.act(restored,k,env)||{};
   assert.deepEqual(copy(s),copy(restored));assert.deepEqual(copy(result),copy(out));restored=copy(restored);
   assert(Number.isInteger(s.step)&&s.step<q.goals.length&&JSON.stringify(s).length<8000);
  }
  q.draw(ctx,s,env);assert.equal(seen.size,q.goals.length);
 });
 test(key+' · pointer route, accidental action and restart',()=>{
  const q=r.scene,s=q.initial(env),before=copy(s);
  const wrong=key==='pinewatch'?'left':'use';
  assert.equal(q.act(s,wrong,env).fx,'bad');assert.deepEqual(before,copy(s));
  assert(!q.click(s,-10,-10,env));
  const pointer={
   pinewatch:actions.pinewatch.map(k=>[({left:253,right:707,use:480})[k],345]),
   reedveil:[[297,93],[730,318],[181,209],[730,318],[181,93],[730,318],[355,209],[730,318]],
   saltflight:actions.saltflight.map(k=>k==='use'?[480,342]:[({left:186,up:480,right:774})[k],175])
  }[key];
  const seq=pointer.map(([x,y])=>q.act(s,q.click(s,x,y,env),env)?.won||false);
  assert.equal(seq.indexOf(true),seq.length-1);
 });
 test(key+' · no dead ends after valid inputs',()=>{
  const q=r.scene,seen=new Set(),todo=[copy(q.initial(env))];
  for(let n=0;n<todo.length;n++){
   const a=todo[n],snap=JSON.stringify(a);if(seen.has(snap))continue;seen.add(snap);
   assert(n<4000);let b=copy(a),won=false;
   for(let j=0;j<64&&!won;j++){
    const text=q.hint(b,env);
    const k=({'←':'left','→':'right','↑':'up','↓':'down'})[text[0]]||'use';
    won=!!q.act(b,k,env)?.won;
   }
   assert(won,snap);
   for(const k of ['left','right','up','down','use']){
    const dest=copy(a);
    if(!q.act(dest,k,env)?.won&&JSON.stringify(dest)!==snap)todo.push(dest);
   }
  }
  assert(seen.size>8);
 });
}

