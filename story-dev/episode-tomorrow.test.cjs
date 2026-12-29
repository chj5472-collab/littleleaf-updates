'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const {route}=require('./episode-play.cjs');
function setup(){
 const c=vm.createContext({});c.window=c;
 for(const f of ['last-leaf','episodes','episode-crossing','episode-signals','episode-tomorrow'])
  vm.runInContext(fs.readFileSync(__dirname+'/dist/events/'+f+'.js','utf8'),c,{filename:f+'.js'});
 return c.LeafEpisodes;
}
const keys={L:'left',R:'right',D:'down',U:'up',X:'use'};
const clone=x=>JSON.parse(JSON.stringify(x));
const api=setup();
for(const job of ['warrior','mage','archer','fighter'])test(job+' • all six field investigations, prior choices, missing reports and saved checkpoints',()=>{
 for(const pick of [1,0,null])for(let c=0;c<6;c++){
  const a={episode:api.begin(c),clues:[0,1],step:2};
  assert.equal(api.spec(c,{}),null);
  assert.equal(api.title(c,a),'');
  a.episode.discovered=true;
  const scene=api.spec(c,a),env={job,chapter:c,prior:Array(c).fill(pick),key:'Space',time:1,elapsed:1};
  assert.ok(api.title(c,a).includes(scene.title));
  const lines=api.dialogue(c,scene.intro.concat(scene.outro)).lines;
  assert.ok(lines.every(l=>l.speaker&&l.npcId&&l.line&&!/^[+*@#]/.test(l.line)));
  if(c===5)assert.equal(lines.at(-2).npcId,'ian');
  const steps=route(c,pick!==1,pick===1);assert.equal(steps.length,scene.goals.length);
  let s=scene.initial(env),done=false;
  for(let i=0;i<steps.length;i++){
   assert.equal(s.step,i);
   for(const k of steps[i]){
    assert(!done);const prev=JSON.stringify(s);
    assert(scene.help(s,env));assert(scene.hint(s,env));
    assert.equal(prev,JSON.stringify(s));
    const res=scene.act(s,keys[k],env)||{};
    done=!!res.won;s=clone(s);
    assert(JSON.stringify(s).length<2000);
   }
  }
  assert(done,'chapter '+c+' / '+JSON.stringify(s));
  if(c===4)assert(s.extra);
  if(c===5)assert.equal(s.route,pick===1?2:1);
 }
});
for(const c of [4,5])test('investigation '+(c+1)+' • every reachable checkpoint has a solution without undo',()=>{
 for(const job of ['warrior','archer']){
  const env={job,chapter:c,prior:[null,1,0,job==='archer'?1:0,0]};
  const scene=api.spec(c,{episode:api.begin(c)}),adj=new Map(),done=new Set();
  const id=s=>JSON.stringify(s),visit=new Set([id(scene.initial(env))]);
  for(const v of visit){
   assert(visit.size<3000);
   for(const key of Object.values(keys)){
    const s=JSON.parse(v),r=scene.act(s,key,env)||{};
    if(r.won){done.add(v);continue}
    const n=id(s);visit.add(n);
    if(!adj.has(n))adj.set(n,new Set());
    adj.get(n).add(v);
   }
  }
  for(const v of done)for(const p of adj.get(v)||[])done.add(p);
  assert.equal(visit.size,done.size);
 }
});
