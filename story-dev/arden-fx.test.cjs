'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {setup}=require('./harvest-maps.test.cjs'),{dimensions}=require('./check-map.cjs');
const flush=()=>new Promise(resolve=>setImmediate(resolve));
function arena(decode=async bytes=>bytes){
 const calls=[],loads=[],stops=[],gain={value:1};
 const param={setValueAtTime(){},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){}};
 const node={connect(){},disconnect(){}};
 const ac={state:'running',currentTime:0,decodeAudioData:decode,
  createGain:()=>({...node,gain:{...param}}),
  createOscillator:()=>({...node,frequency:param,start(){},stop(){}}),
  createBufferSource:()=>({...node,start(at,offset,len){calls.push([offset,len])},stop(){stops.push(this.buffer)}})};
 const c=setup({document:{hidden:false},leafSound:{storyBus:()=>({ac,out:{gain}})},
  fetch:async url=>{loads.push(url);return {ok:true,arrayBuffer:async()=>url}}});
 const fx=c.LeafArdenFX,r=c.LeafRoads;
 const enter=id=>{const map=c.go(id);fx.enter(map);return map};
 function spawn(){
  c.p.level=25;c.p.story.journal.harvest={i:19,kills:0,accepted:true,sites:[],paid:[]};
  r.tick(.02);assert.equal(c.mobs.length,1);
  return c.mobs[0];
 }
 function step(m,dt=.02){ac.currentTime+=dt;r.tick(dt);return r.strike(m,dt)}
 function kill(m){m.hp=0;m.alive=false;r.killed(m)}
 return {c,fx,r,ac,gain,loads,calls,stops,enter,spawn,step,kill};
}
test('Arden • assets are local to the keep and all 48 sprite cells fit the sheets',async()=>{
 const {loads,enter,c}=arena();
 const prev=enter('ag_span');
 assert(!prev.leafField.images().some(i=>i.src?.includes('arden-fx/')));
 assert.equal(loads.length,0);
 const keep=enter('ag_keep');
 const images=keep.leafField.images().filter(i=>i.src?.includes('arden-fx/'));
 assert.deepEqual(Array.from(images,i=>dimensions(__dirname+'/dist/'+i.src)),[[832,640],[832,832],[832,832]]);
 assert.equal(loads.length,1);
 assert.equal(fs.readFileSync(__dirname+'/dist/'+loads[0]).toString('ascii',0,4),'OggS');
 const {LeafRoads:r}=c;
 r.tick(.2);assert.equal(c.mobs.length,0);
});
test('Arden • one cue per transition, no telegraph retarget, pause and exact half threshold',async()=>{
 const {c,r,fx,enter,spawn,step,calls,kill}=arena();
 enter('ag_keep');await flush();
 const m=spawn();fx.start(m);
 assert.deepEqual(calls,[[0,1.6]]);
 for(let i=0;i<132;i++)step(m);
 const cast=m.duel,warning=JSON.stringify(cast.events);
 assert(!cast.late);
 m.hp=m.maxHP/2;c.p.x-=280;
 c.Story.paused=true;const age=m.age;
 step(m,.6);assert.equal(m.age,age);
 c.Story.paused=false;step(m);
 assert.equal(m.duel,cast);assert.equal(JSON.stringify(cast.events),warning);
 assert.equal(calls.length,1);
 for(let n=0;n<300&&m.duel===cast;n++)step(m);
 assert(m.duel.late);assert.equal(m.duel.t,0);
 assert.equal(m.ardenFX.lateAt,m.age);assert.equal(m.duel.title,'철창 교대');
 assert.deepEqual(calls.at(-1),[1.6,1.4]);
 for(let i=0;i<800;i++)step(m);
 assert.equal(calls.length,2);
 kill(m);r.killed(m);assert.equal(m.death,2);
 assert.deepEqual(calls,[[0,1.6],[1.6,1.4],[3,2.2]]);
 assert.equal(c.events.filter(e=>e.type==='leaf:arden-clear').length,1);
 assert.equal(c.p.story.journal.harvest.i,19);assert.equal(c.p.story.journal.harvest.kills,1);
 const face=m.ardenFX.face;c.p.x=m.x-500*face;
 for(const [t,pose] of [[0,13],[.4,14],[.9,15],[1.96,15]]){
  m.death=m.fallTime-t;
  assert.equal(c.LeafHarvestCombat.pose(m,t),pose);
  assert.equal(m.ardenFX.face,face);assert(!r.strike(m,.01));
 }
 m.death=0;r.tick(.05);assert.equal(c.mobs.length,0);
});
test('Arden • early clear cancels the entrance and never invents a phase. Leaving stops sound',async()=>{
 const {enter,spawn,calls,stops,kill}=arena();
 enter('ag_keep');await flush();
 const m=spawn();kill(m);
 assert.deepEqual(calls,[[0,1.6],[3,2.2]]);assert.equal(stops.length,1);
 enter('ag_span');assert.equal(stops.length,2);
});
test('Arden • loading race, late decode, re-entry and silent mode',async()=>{
 for(const reason of ['leave','late','swap','muted','hidden','normal']){
  let finish;
  const {c,ac,gain,enter,spawn,calls}=arena(()=>new Promise(resolve=>{finish=resolve}));
  enter('ag_keep');await flush();
  if(reason==='muted')gain.value=0;
  if(reason==='hidden')c.document.hidden=true;
  spawn();ac.currentTime=reason==='late'?.6:.11;
  const release=finish;
  if(reason==='leave')enter('ag_span');
  if(reason==='swap')enter('ag_keep');
  gain.value=1;c.document.hidden=false;release({});await flush();
  assert.deepEqual(calls,reason==='normal'?[[.11,1.6-.11]]:[],reason);
 }
});
