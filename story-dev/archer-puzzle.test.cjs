'use strict';
const assert=require('node:assert/strict'),{test}=require('node:test'),vm=require('node:vm'),fs=require('node:fs');
const scenes={},inputs={R:'right',L:'left',U:'up',D:'down',S:'use'};
const solutions={
 pinewatch:['RRRUUS','RRRDDS','LLLUUUS'],
 reedveil:['RURU','RURDRU','URDLDRURU'],
 saltflight:['URDRURDLS','URDRURDLS','URDRURDRURDRURDLS'],
 nightpine:['RRRSLSLLS','RRDSLLUS','RDDSRUSLSRUSLLS']
};
const file=fs.existsSync(__dirname+'/archer-puzzle.js')?__dirname+'/archer-puzzle.js':__dirname+'/dist/events/archer-puzzle.js';
vm.runInNewContext(fs.readFileSync(file,'utf8'),{window:{LeafRoadCases:{register(k,s){assert(!scenes[k]);scenes[k]=s}}}});
const copy=x=>JSON.parse(JSON.stringify(x));
const env={time:2,elapsed:1,action:'',prev:null,job:'archer',key:'Space',label(t,x,y,c,size=18){
 assert(x>=0&&x<960&&y>0&&y<376&&size>=17,t);
},actor(){}};
const g={fillRect(...v){assert(v.every(Number.isFinite));assert(v[2]>0&&v[3]>0)}};
function advance(sc,s,k){
 const prev=copy(s),r=sc.act(s,k,env)||{};
 assert(s.step>=prev.step&&s.step<=prev.step+1&&s.step<=2);
 assert((r.note||'').length<=50,r.note);assert(JSON.stringify(s).length<8000);
 return r;
}
for(const [key,parts] of Object.entries(solutions)){
 test(key+' · three manual solutions, resume after every command, click, undo, canvas and final chime',()=>{
  const sc=scenes[key];let s=sc.initial(env);
  assert.equal(sc.goals.length,3);
  for(const [i,text] of parts.entries()){
   assert.equal(s.step,i);assert(!s.done);
   assert(sc.help(s,env).length<=42,sc.help(s,env));
   const before=copy(s);
   sc.draw(g,s,env);
   let found=false;
   for(let x=10;x<960;x+=29)for(let y=35;y<376;y+=27){
    const k=sc.click(s,x,y,env);if(!k)continue;
    found=true;advance(sc,copy(s),k);
   }
   assert(found);assert.deepEqual(copy(s),before);
   for(const [j,k] of [...text].entries()){
    const old=copy(s),cmd=inputs[k],r=advance(sc,s,cmd);
    assert.notEqual(r.fx,'bad',key+' '+i+' '+r.note);
    assert.equal(!!r.won,i===2&&j===text.length-1);
    if(r.won)assert.equal(r.fx,'chime');
    const replay=copy(old);advance(sc,replay,cmd);assert.deepEqual(copy(s),copy(replay));
    const saved=copy(s);
    sc.draw(g,s,{...env,action:cmd,prev:old,elapsed:.16,advised:true});
    assert.deepEqual(copy(s),saved);s=saved;
   }
  }
  assert.equal(s.step,2);assert(s.done);assert(!sc.act(s,'use',env)?.won);
 });
 test(key+' · hints solve each checkpoint after wrong moves without a restart',()=>{
  const sc=scenes[key],s=sc.initial(env);let seed=923;
  for(let attempt=0;attempt<25;attempt++){
   const state=copy(s);
   for(let i=0;i<attempt&&!state.done;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    advance(sc,state,Object.values(inputs)[seed%5]);
   }
   for(let i=0;i<165&&!state.done;i++){
    const hint=sc.hint(state,env);
    assert(hint&&hint.length<=50,hint);
    const symbol=hint.match(/[←→↑↓]/)?.[0];
    let cmd=({'→':'right','←':'left','↑':'up','↓':'down'})[symbol]||'use';
    if(key==='pinewatch'&&symbol){
     const dest=Number(hint.match(/(\d+)칸/)[1])-1;
     assert.notEqual(dest,cmd==='right'||cmd==='left'?state.pull:state.aim);
    }
    advance(sc,state,cmd);
   }
   assert(state.done,'unsolved '+JSON.stringify(state)+' '+sc.hint(state,env));
  }
 });
}
test('blocked shots, reed nets and unverified bids do not overwrite progress',()=>{
 for(const [key,action] of [['pinewatch','use'],['reedveil','down'],['saltflight','use']]){
  const sc=scenes[key],s=sc.initial(env),before=copy(s);
  assert.equal(sc.act(s,action,env).fx,'bad');assert.deepEqual(copy(s),before);
 }
 const sc=scenes.reedveil,s=sc.initial(env);s.at=0;
 assert.equal(sc.act(s,'down',env).fx,'move');
 sc.act(s,'use',env);assert.equal(s.at,32);
 s.at=8;assert.equal(sc.act(s,'right',env).fx,'bad');assert.equal(s.at,8);
});
