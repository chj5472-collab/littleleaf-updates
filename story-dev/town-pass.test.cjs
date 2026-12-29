'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const actions=['left','right','up','down','use'];
const copy=x=>JSON.parse(JSON.stringify(x));
const finite=(...numbers)=>assert.ok(numbers.every(Number.isFinite));
const art={
 panel(g,x,y,w,h){finite(x,y,w,h)},
 person(g,id,x,y,h,dir,time){finite(x,y,h,dir,time);assert.ok(id==='ren'||id==='edda')},
 gem(g,x,y){finite(x,y)}
};
const env={key:'Space',elapsed:.18,time:2,actor:(...coords)=>finite(...coords),
 label(value,x,y,color,size){finite(x,y,size);assert.equal(typeof value,'string');assert.ok(x>=0&&x<960&&y>=0&&y<376)}};
const ctx={fillRect:finite};
const scenes={};
const window={LeafTownDays:{register(c,scene){assert.ok(!scenes[c]);scenes[c]=scene}}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'dist/events/town-pass.js'),'utf8'),{window});
window.LeafTownDays.art=art;
assert.deepEqual(Object.keys(scenes),['2','3']);
const cart=scenes[2],roster=scenes[3];

function move(scene,s,cmd){
 const next=copy(s);
 const result=scene.act(next,cmd,env);
 assert.ok(scene.valid(next),JSON.stringify(next));
 assert.ok(next.step>=s.step&&next.step<=s.step+1);
 assert.ok(next.step<scene.goals.length);
 return {state:copy(next),won:!!result?.won};
}
function follow(scene,start,draw=false){
 let state=copy(start);
 const seen=new Set();
 const path=[];
 for(let i=0;i<90;i++){
  assert.ok(scene.valid(state));
  const snapshot=JSON.stringify(state);
  assert.ok(!seen.has(snapshot),'Repeated advice at '+snapshot);
  seen.add(snapshot);
  path.push(state);
  const cmd=scene.advice(state);
  assert.ok(actions.includes(cmd));
  assert.ok(scene.hint(state,env));
  if(draw){
   assert.ok(scene.help(state,env));
   scene.draw(ctx,state,{...env,response:i%3===2?undefined:i%2});
  }
  assert.equal(JSON.stringify(state),snapshot,'Advice/display is read-only');
  const {state:next,won}=move(scene,state,cmd);
  if(draw)scene.draw(ctx,next,{...env,prev:state,action:cmd,response:i%2});
  state=next;
  if(won){
   assert.equal(state.step,2);
   assert.equal(scene.advice(state),'use');
   assert.equal(move(scene,state,'left').won,true);
   assert.ok(scene.outro(state).length>=5);
   assert.ok(scene.keepsake(state).length>=2&&scene.keepsake(state).length<=8);
   return {path,state};
  }
 }
 assert.fail('No solution found at '+JSON.stringify(state));
}
for(const [c,scene] of Object.entries(scenes)){
 test('Town '+c+' · full keyboard route, previews and restored checkpoints',()=>{
  const s=scene.initial(env);
  const {path,state}=follow(scene,s,true);
  assert.ok(path.length>=20&&path.length<=50);
  assert.deepEqual([...new Set(path.map(x=>x.step))],[0,1,2]);
  for(const checkpoint of path)assert.deepEqual(follow(scene,checkpoint).state,state);
  assert.deepEqual(copy(scene.initial(env)),copy(s));
  for(const bad of [undefined,null,[],{}, {...s,step:-1},{...s,step:3},{...s,step:1.5}])assert.equal(scene.valid(bad),false);
 });
 test('Town '+c+' · recover from arbitrary inputs on all three shifts',()=>{
  const {path}=follow(scene,scene.initial(env));
  let seed=32743;
  const rand=n=>((seed=(1664525*seed+1013904223)>>>0)>>>7)%n;
  for(let trial=0;trial<80;trial++){
   let s=path[rand(path.length)];
   const count=rand(50);
   for(let k=0;k<count;k++){
    const next=move(scene,s,actions[rand(5)]);
    if(next.won)break;
    s=next.state;
   }
   follow(scene,s);
  }
 });
}
test('Ridge · invalid departures stay put, both keepsakes accessible by mouse',()=>{
 const start=cart.initial(env);
 assert.deepEqual(move(cart,start,'use').state,copy(start));
 for(const extra of [{i:4},{i:-1},{speed:3},{speed:0},{load:-3},{load:3}])assert.equal(cart.valid({...start,...extra}),false);
 const zones={left:[650,132],right:[888,132],up:[888,180],down:[651,182],use:[781,230]};
 const run=pace=>{
  let s=copy(start);
  const press=k=>move(cart,s,cart.click(s,...zones[k]));
  for(let i=0;i<60;i++){
   if(s.step===2&&s.i===5)s=press(pace).state;
   const next=press(cart.advice(s));
   s=next.state;
   if(next.won)return cart.keepsake(s);
  }
  assert.fail('Mouse route failed');
 };
 assert.notEqual(run('up'),run('down'));
});
test('Duty roster · cancel a pick, swap with mouse, get either ending',()=>{
 const start=copy(roster.initial(env));
 for(const extra of [{held:-2},{cursor:4},{order:'0133'},{order:'01234'},{order:123}])assert.equal(roster.valid({...start,...extra}),false);
 const select=(s,i)=>move(roster,s,roster.click(s,318+226*(i%2),(s.step===0?88:54)+105*(i>>1)+47));
 assert.deepEqual(select(select(start,0).state,0).state,start);
 const last=follow(roster,start).path.find(s=>s.step===2);
 const run=swaps=>{
  let state=copy(last),won=false;
  for(const [a,b] of swaps){
   assert.equal(won,false);
   ({state,won}=select(select(state,a).state,b));
  }
  assert.ok(won);
  return roster.keepsake(state);
 };
 assert.notEqual(run([[1,2],[2,5],[3,4]]),run([[0,3],[1,2],[2,5],[3,4]]));
});

test('Six town souvenirs · distinct opaque art within 80 px at all movement extremes',()=>{
 const stamps=new Set();
 for(const [scene,variants] of [[cart,[{speed:1},{speed:2}]],[roster,[{order:'450132'},{order:'350142'}]]]){
  for(const s of [null,...variants]){
   for(let i=0;i<16;i++){
    const pixels=new Map();
    scene.souvenir({fillRect(x,y,w,h){
     assert.match(this.fillStyle,/^#[0-9a-f]{6}$/i);
     assert.ok(x>=8&&y>=8&&x+w<=88&&y+h<=88,'outside centre 80px');
     for(let v=y;v<y+h;v++)for(let u=x;u<x+w;u++)pixels.set(v*96+u,this.fillStyle);
    }},s,i*Math.PI/8);
    assert.ok(pixels.size>1100);
    if(i===0)stamps.add(JSON.stringify([...pixels]));
   }
  }
 }
 assert.equal(stamps.size,6);
});

