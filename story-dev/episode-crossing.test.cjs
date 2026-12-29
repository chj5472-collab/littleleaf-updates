'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const scenes=new Map();
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'dist/events/episode-crossing.js'),'utf8'),{
 window:{LeafEpisodes:{register(chapter,spec){scenes.set(chapter,spec)}}}
});
const actions={X:'use',L:'left',R:'right',U:'up',D:'down'};
const jobs=['warrior','mage','archer','fighter'];
const one='RXLXRULXRRXLDLX',three='XRXRXDDXXRXRXLXXRRXRX';
const clone=value=>JSON.parse(JSON.stringify(value));
function play(id,job){
 const scene=scenes.get(id),env={job,key:'Space',time:0,elapsed:1,advised:false,prior:[]};
 let state=clone(scene.initial(env));
 function run(keys){
  let result;
  for(const key of keys){
   const action=actions[key]||key;
   const step=state.step;
   // Persist every step, just as a close/reopen would.
   state=clone(state);result=scene.act(state,action,env);
   assert.ok(state.step>=step&&state.step<=step+1&&state.step<scene.goals.length);
   assert.ok(!result.won||state.step===scene.goals.length-1);
   assert.ok(result.note.length<=50,result.note);
  }
  return result;
 }
 return {run,get s(){return state},scene,env};
}
test('locks and evacuation remain solvable on every class, on both paths, across saves',()=>{
 for(const job of jobs){
  const game=play(0,job);
  assert.equal(game.run(one+'RUXLXRDLX').won,true);
  for(const path of ['UXRRXRX','DXRXRXRX']){
   const escort=play(2,job);assert.equal(escort.run(three+path).won,true);
   assert.equal(escort.s.path,path[0]==='U'?-1:1);
  }
 }
});
test('rope, shallow crossing and leaking gate do not consume water, steps or player resources',()=>{
 for(const job of jobs){
  const g=play(0,job);
  assert.equal(g.run('X').fx,'bad');
  assert.equal(g.run('RU').fx,'bad');
  assert.equal(g.run('XLXX').fx,'bad');assert.equal(g.s.step,1);
  g.run('RURXLLX RDLX'.replace(' ',''));
  assert.equal(g.s.step,2);assert.equal(g.s.tied,false);
  assert.equal(g.run('RULX').fx,'bad');
  assert.deepEqual(g.s.levels,[3,1,2]);
  g.run('RD');
  const assist=g.run('X');
  if(job==='warrior'||job==='archer'){
   assert.equal(assist.fx,'good');assert.ok(g.s.tied);
   assert.ok(g.run('ULXRDLX').won);
  }else{
   assert.equal(assist.fx,'bad');assert.ok(!g.s.tied);
   assert.ok(g.run('UXLXRDLX').won);
  }
 }
});
test('only the evidence intersection advances the convoy, by cursor or by mouse',()=>{
 for(let i=0;i<12;i++){
  const g=play(2,'mage');
  g.run('XRXRX');
  assert.equal(g.s.step,0);
  const action=g.scene.click(g.s,94+(i%4)*160,109+Math.floor(i/4)*102,g.env);
  g.run([action]);assert.equal(g.s.at,i+3);
  const result=g.run([action]);
  assert.equal(g.s.step,i===6?1:0);
  assert.equal(result.fx,i===6?'good':'bad');
 }
});
test('returning never drags the cart backwards and no board can be taken from an unsecured slope',()=>{
 const g=play(2,'fighter');
 g.run('RRDDX');assert.equal(g.s.step,1);
 assert.equal(g.run('RX').fx,'bad');
 g.run('LXRXRL');
 assert.equal(g.run('X').fx,'bad');assert.equal(g.s.plank,1);assert.ok(g.s.passed);
 g.run('RXLXXRRXRLL');assert.ok(g.s.crossed);assert.equal(g.s.wedge,2);
 g.run('RRX');assert.equal(g.s.step,2);
 assert.equal(g.run('URR').fx,'bad');assert.equal(g.s.at,1);
 assert.equal(g.run('D').note.includes('왼쪽'),true);
 g.run('LXDR');assert.equal(g.s.path,1);assert.equal(g.s.tool,0);
 assert.equal(g.run('X').fx,'bad');
 g.run('LXRXRXRL');assert.ok(g.s.crossed);
 assert.equal(g.run('RX').won,true);
 const archer=play(2,'archer');assert.ok(archer.run(three+'DXXRRXRX').won);
 const warrior=play(2,'warrior');assert.ok(warrior.run('RRDDXXRXRLXXRRXRXUXRRXRX').won);
});
test('every reachable crossing checkpoint has a path to the ending without undo',()=>{
 for(const id of [0,2])for(const job of jobs){
  const {scene,s,env}=play(id,job),pack=JSON.stringify;
  const pending=new Set([pack(s)]),edges=new Map(),complete=new Set();
  for(const json of pending){
   assert.ok(pending.size<500);
   const frozen=JSON.parse(json);
   const text=scene.hint(frozen,env),help=scene.help(frozen,env);
   assert.ok(text&&text.length<=50,text);assert.ok(help&&help.length<=42,help);
   assert.equal(pack(frozen),json);
   for(const action of Object.values(actions)){
    const state=JSON.parse(json),result=scene.act(state,action,env);
    if(result.won){complete.add(json);continue}
    if(id===0)assert.equal(state.levels.reduce((a,b)=>a+b),state.step?6:4);
    const next=pack(state);
    pending.add(next);
    if(!edges.has(next))edges.set(next,new Set());
    edges.get(next).add(json);
   }
  }
  for(const end of complete)for(const prev of edges.get(end)||[])complete.add(prev);
  assert.ok(pending.size>20);
  assert.equal(complete.size,pending.size,'unwinnable checkpoint '+id+' '+job);
 }
});
test('drawing both routes and a rewound checkpoint keeps all captions on stage, outside the ferry wake',()=>{
 const finite=(...coords)=>{if(!coords.every(Number.isFinite))assert.fail('invalid pixel coordinate')};
 const g={save(){},restore(){},translate:finite,scale:finite,fillRect:finite};
 for(const [id,path] of [[0,one+'RUXLXRDLX'],[2,three+'UXRRXRX'],[2,three+'DXRXRXRX']]){
  const game=play(id,'mage'),scene=game.scene;
  function draw(s,p,action,elapsed,advised){
   const before=JSON.stringify(s);
   scene.draw(g,s,{...game.env,action,elapsed,advised,prev:p,time:1.4,
    actor(x,y,dir,walk,size){finite(x,y,dir,walk,size);assert.ok(x>=0&&x<960&&y>=0&&y<376)},
    label(text,x,y){
     assert.ok(x>0&&x<960&&y>0&&y<376,text);
     if(id===0&&/^(왼쪽|오른쪽) +1칸$/.test(text))assert.ok(x<130||x>830,'one-notch label under the boat');
    }
   });
   assert.equal(JSON.stringify(s),before);
  }
  for(const key of path){
   const p=clone(game.s);game.run(key);
   draw(game.s,p,actions[key],.14,false);
   draw(game.s,p,actions[key],1.5,true);
   draw(p,game.s,'undo',.18,false);
  }
 }
});
