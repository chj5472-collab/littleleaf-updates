'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),test=require('node:test'),vm=require('node:vm');
const source=path.join(__dirname,'dist/events/hearth-mage.js'),actions=Object.fromEntries(Object.entries(require('./hearth-routes.json')).filter(([k])=>['stillwater','wordfall','unbound'].includes(k)));
const env={key:'Space',time:.725,elapsed:.4,label(v,x,y,c,size=18){
 assert.ok(typeof String(v)==='string'&&x>=0&&x<960&&y>=0&&y<376&&size>=15);
},actor(){}};
const g={fillRect(x,y,w,h){assert.ok([x,y,w,h].every(Number.isFinite)&&w>0&&h>0)}};
const copy=s=>JSON.parse(JSON.stringify(s));
function load(){
 const row={};vm.runInNewContext(fs.readFileSync(source,'utf8'),{window:{LeafHearth:{
  register(k,a){assert.ok(!row[k]);row[k]=a}
 }}},{filename:source});return row;
}
const all=load(),arrows=['←','↑','→','↓'],keys=['left','up','right','down','use'];
test('Hearth mage · unique chapters, optional path, tokens and speakers',()=>{
 assert.deepEqual(Object.keys(all),['stillwater','wordfall','unbound']);
 for(const a of Object.values(all)){
  assert.ok(a.ask&&a.accept&&a.token.length<=9);a.icon(g);a.icon(g,3);
  for(const [key,n,m] of [['intro',6,10],['ending',6,10],['after',3,5],['brief',2,3]]){
   const lines=a[key];assert.ok(lines.length>=n&&lines.length<=m,key);
   assert.ok(lines.every(t=>t.trim().length>1&&t.length<=65));
   assert.ok(lines.some(t=>t.startsWith('@'))&&lines.some(t=>!t.startsWith('@')));
  }
 }
});
function check(s,scene){
 assert.ok(Number.isInteger(s.step)&&s.step>=0&&s.step<scene.goals.length);
 const before=JSON.stringify(s);assert.ok(before.length<8000);
 scene.draw(g,s,env);assert.ok(scene.help(s,env));assert.ok(scene.hint(s,env));
 assert.equal(JSON.stringify(s),before);
}
for(const [name,a] of Object.entries(all)){
 const scene=a.scene;
 test(name+' · keyboard route, fresh VM and JSON after every input',()=>{
  let s=scene.initial(env),won=false;const visited=new Set();
  for(const k of actions[name]){
   assert.ok(keys.includes(k));assert.ok(!won);
   visited.add(s.step);check(s,scene);
   const resumed=load()[name].scene,next=copy(s),again=copy(s);
   const result=resumed.act(next,k,env),same=scene.act(again,k,env);
   assert.deepEqual(copy(next),copy(again));assert.deepEqual(copy(result),copy(same));
   won=!!result.won;s=copy(next);
  }
  assert.ok(won);assert.equal(visited.size,3);check(s,scene);
 });
 test(name+' · every reachable mistake recoverable by following hints',()=>{
  const todo=[copy(scene.initial(env))],seen=new Set();
  for(const start of todo){
   const hash=JSON.stringify(start);if(seen.has(hash))continue;
   seen.add(hash);assert.ok(seen.size<1500);
   for(const k of keys){
    const s=copy(start),result=scene.act(s,k,env);
    if(!result.won)todo.push(s);
   }
   const s=copy(start);
   let solved=false;
   for(let i=0;i<42&&!solved;i++){
    const hint=scene.hint(s,env);
    const k=hint.startsWith(env.key)?'use':keys[arrows.indexOf(hint[0])];
    assert.ok(k,hint);solved=!!scene.act(s,k,env).won;
   }
   assert.ok(solved,hash);
  }
 });
 test(name+' · mouse only on the painted controls',()=>{
  const s=copy(scene.initial(env));
  const plans={
   stillwater:[[33,5,6,'D'],[0,3,24,27,6,'D'],[31,17,14,7,9,2,6,'D']].flat().map(i=>i==='D'?[868,275]:[220+i%7*84,91+Math.floor(i/7)*58]),
   wordfall:[0,2,4,0,1,3,4,0,2,3,4].map(i=>i===4?[843,140]:[291+i*181,301]),
   unbound:[0,2,3,0,0,2,3,1,1,2,2,3].map(i=>i===3?[838,321]:[494+i*151,175])
  };
  let won=false;
  for(const [x,y] of plans[name]){
   const input=scene.click(s,x,y,env);assert.ok(input,x+','+y);
   assert.ok(!won);won=!!scene.act(s,input,env).won;
  }
  assert.ok(won);assert.equal(s.step,2);
 });
}