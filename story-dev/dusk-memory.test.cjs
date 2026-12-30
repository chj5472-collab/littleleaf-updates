'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');

function bridge(step,receipt){
 const books=Array.from({length:6},()=>({step:6,boss:1,posted:true}));
 const a=books[5],f={chapter:5,ended:step===6,books},m={min:58,name:'첫 잎의 다리',storyId:'finale_5_3',finale:{chapter:5,stage:3},localLinks:[]};
 Object.assign(a,{step,boss:step>=5?1:0});if(receipt)a.dusk=receipt;
 const p={x:2560,y:574,map:3,level:60,hp:300,xp:0,coins:2700,job:'archer',secondJob:'mechanic',story:{journal:{finale:f}}};
 const v={p,started:true,menuOpen:false,activeCharacterSlot:0,GROUND:574,MAPS:[{name:'거점'},,,m],
  Story:{ids:{finale_5_3:3,finale_5_4:4,...Object.fromEntries(books.map((_,i)=>['finale_'+i+'_0',0]))}},
  xpToNextLevel:()=>8275,gainXP:n=>{p.xp+=n},save:()=>!v.fail,msg:()=>{}};
 v.MAPS[4]={name:'수호자'};v.window=v;
 vm.createContext(v);
 for(const name of ['last-leaf','dusk','finale'])vm.runInContext(fs.readFileSync(path.join(__dirname,'dist/events',name+'.js'),'utf8'),v);
 v.LeafEpisodes={active:()=>false,open:async(c,{episode},check,_,field)=>{
  assert.equal(c,5);assert(check());
  const scene=field.scene,env={key:'Space'},s=episode.state??=scene.initial();
  if(v.pause){scene.act(s,'right',env);return false}
  if(episode.won)return true;
  for(let t=0;t<10;t++){
   const hint=scene.hint(s,env),move=hint.match(/(왼쪽|오른쪽) (\d+)칸/);
   if(move)for(let j=0;j<Number(move[2]);j++)scene.act(s,move[1]==='왼쪽'?'left':'right',env);
   scene.act(s,hint.includes('뛰기')?'up':'down',env);
   if(scene.act(s,'use',env).won){episode.won=true;return true}
  }
  throw Error('Could not solve '+field.area);
 }};
 const api=v.LeafDusk,act=async()=>{
  assert(api.talk(async(steps,commit)=>{assert(steps[0].lines.length);commit();return true},()=>null));
  await new Promise(resolve=>setImmediate(resolve));
 };
 return {v,p,f,a,m,api,act,read:()=>v.LeafFinale.log().at(-1),pins:()=>v.LeafFinale.miniMarkers(m)};
}
const clone=x=>JSON.parse(JSON.stringify(x));
test('Dusk interrupted after guardian, resumed after credits without paying again',async()=>{
 const paid=[1655,1655,.5,0];
 const first=bridge(5,{v:1,i:4,paid:[...paid]});
 assert.equal(first.read().status,'ready');
 assert.match(first.read().description,/첫 잎의 다리.*해가 지는 쪽 5\/6/);
 assert(first.pins().some(q=>q.x===2560&&q.name.includes('회상')));
 assert.equal(first.api.offer(5,first.a),undefined);
 await first.act();
 assert.deepEqual(clone(first.a.dusk.paid),[...paid,0]);
 first.v.pause=true;await first.act();
 assert.equal(first.a.dusk.episode.state.x,2);
 const done=bridge(6,clone(first.a.dusk));
 assert.equal(done.read().status,'completed');
 assert.match(done.read().description,/해가 지는 쪽 6\/6/);
 assert.equal(done.api.marker(done.m).xp,0);
 done.v.fail=true;await done.act();
 assert.equal(done.a.dusk.i,5);assert(done.a.dusk.episode.won);
 done.v.fail=false;await done.act();
 assert.deepEqual(clone(done.a.dusk.paid),[...paid,0,0]);
 assert.deepEqual([done.p.coins,done.p.xp,done.a.step,done.a.boss,done.f.ended],[2700,0,6,1,true]);
 assert(!done.api.marker(done.m));assert(!done.api.talk());
 assert(!done.pins().some(q=>q.name.includes('해가 지는 쪽')));
 assert.doesNotMatch(done.read().description,/해가 지는 쪽/);
});
test('Old ending, paid ending, invalid journal and normal paid rehearsal stay separate',async()=>{
 const old=bridge(6);
 assert.equal(old.a.dusk,undefined);assert.equal(old.api.marker(old.m).i,0);
 assert.equal(old.a.dusk,undefined,'Viewing a marker cannot create a receipt');
 old.p.level=59; // the memory path must not depend on the XP cap
 for(let i=0;i<6;i++)await old.act();
 assert.equal(old.p.xp,0);assert.deepEqual(clone(old.a.dusk.paid),Array(6).fill(0));
 for(const record of [{v:1,i:6,paid:[1655,1655,1655,1655,1655,.5]},{v:1,i:4,paid:[]}]){
  const q=bridge(6,clone(record));assert(!q.api.marker(q.m));assert(!q.api.talk());assert.deepEqual(q.a.dusk,record);
 }
 const live=bridge(4);live.p.level=58;
 assert(!live.api.memory(5,live.a));assert.equal(live.api.marker(live.m).reward,1655);
 await live.act();assert.equal(live.p.xp,1655);assert.deepEqual(clone(live.a.dusk.paid),[1655]);
});

test('A single remaining point or fractional cap is the actual next scene reward',async()=>{
 for(const left of [1,.5,1656]){
  const q=bridge(4);q.p.level=59;q.p.xp=8450-left;
  q.v.xpToNextLevel=l=>l===59?8450:8275;
  q.a.trail=[0,40,40,40];
  const plan=q.read().preparation,next=Math.min(1655,left);
  assert.equal(plan.left,left);assert.equal(plan.dusk.steps,left>1655?2:1);
  assert.equal(plan.dusk.xp,left);assert.equal(plan.dusk.next,next);
  assert.equal(plan.tasks[0].xp,next);assert.match(plan.tasks[0].hint,/다음 장면/);
  await q.act();assert.equal(q.a.dusk.paid[0],next);
 }
});
