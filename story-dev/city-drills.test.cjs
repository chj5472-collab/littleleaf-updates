'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const file=path.join(__dirname,'dist/maps/city-drills.js');
const script=new vm.Script(fs.readFileSync(file,'utf8'),{filename:file});

function hall(job){
 const map={width:2220,cityDistrict:'hall',journey:{i:8,job}};
 const hero={map:0,x:535,y:574,hp:41,mp:17,xp:59,coins:243,level:10,job,story:{id:'last',journal:{}},
  equipment:{weapon:({mage:'staff',archer:'shortbow',fighter:'handWrap'})[job]}};
 let resolve,depth=0,created=0,draws=0;
 const g={save(){depth++},restore(){assert.ok(depth>0);depth--},
  translate(...args){assert.ok(args.every(Number.isFinite))},
  scale(...args){assert.ok(args.every(Number.isFinite))},
  fillRect(...args){assert.ok(args.every(Number.isFinite))},
  drawImage(img,...args){draws++;assert.ok(img.width>0&&img.height>0&&args.every(Number.isFinite))}};
 const env={p:hero,MAPS:[map,{}],mobs:[],W:1280,cam:0,activeCharacterSlot:1,
  fieldArtScale:{monster:1.1},started:true,menuOpen:false,leafLoading:false,Story:{paused:false,control:id=>id==='talk'?'F':'Q'},
  document:{createElement(name){assert.equal(name,'canvas');created++;return {setAttribute(){},getContext(){return g}}}},
  LeafRoads:{drawMentor(ctx,id,x,t){assert.equal(ctx,g);assert.equal(id,job);assert.equal(x,535);assert.ok(Number.isFinite(t))}},
  spawn:(x,y)=>({x,y,home:x,base:y,alive:true,hp:1,maxHP:1,touch:88,xp:1234,hurt:0}),
  StoryEvents:{play(steps){
   const step=steps.at(-1);
   assert.equal(step.type,'choice');assert.equal(step.options.length,2);assert.ok(step.prompt);
   assert.equal(step.landscape().width,416);assert.equal(depth,0);
   return new Promise(end=>{resolve=(choice,result='complete')=>{step.select(choice);end(result)}});
  }}};
 env.window=env;
 script.runInNewContext(env);
 const api=env.LeafCityDrills;
 api.enter(map);
 function draw(){
  const tags=[];
  api.draw(g,2,true,(ctx,x,y,label)=>{assert.equal(ctx,g);assert.ok(y<400);tags.push(label)});
  for(const m of env.mobs)assert.equal(api.slime(g,m,2),!!m.cityTarget);
  assert.equal(depth,0);
  return tags.join(' ');
 }
 async function answer(pick=0,result,changed){
  assert.ok(api.talk());
  assert.equal(api.talk(),false);
  changed?.();
  resolve(pick,result);await Promise.resolve();await Promise.resolve();
 }
 return {hero,map,env,g,api,draw,answer,created:()=>created,draws:()=>draws};
}

for(const [job,kind,moves] of [
 ['mage','bolt',[[1060,740],[1496,1120],[882,1120],[1262,1120]]],
 ['archer','arrow',[[1450,980],[1450,1310],[1450,1145]]],
 ['fighter','basic',[[934,874],[934,994],[1390,1450],[1390,1330]]]
]){
 test(job+' · starter attacks, feedback, opt-out, replay, no rewards',async()=>{
  const h=hall(job),{api,env,hero,draw,answer}=h;
  const initial=JSON.stringify(hero);
  assert.equal(api.images().length,0);
  assert.match(draw(),/F/);
  if(job==='archer'){assert.equal(h.draws(),0,'offscreen target is culled');env.cam=480;draw();env.cam=0}
  assert.ok(h.draws()>0);assert.equal(env.mobs.length,0);
  hero.x=656;assert.equal(api.talk(),false);hero.x=535;
  await answer(1);assert.equal(env.mobs.length,0);
  await answer(0,'skip');assert.equal(env.mobs.length,0);
  await answer();
  assert.equal(env.mobs.length,1);
  const first=env.mobs[0];
  await answer();assert.equal(env.mobs[0],first);
  await answer(1);assert.equal(env.mobs.length,0);
  await answer();
  assert.equal(api.hit(first,kind,1),false);
  for(const [index,[target,x]] of moves.entries()){
   assert.equal(env.mobs.length,1);
   const m=env.mobs[0];
   assert.ok(m.alive&&m.cityTarget&&m.trialTarget&&!m.road&&!m.storyMob);
   assert.equal(m.x,target);assert.equal(m.home,target);assert.equal(m.base,574);
   assert.equal(m.touch,0);assert.equal(m.xp,0);assert.equal(m.hp,m.maxHP);
   assert.ok(target>=815&&target<=1645);
   assert.ok(Math.abs(x-target)<({mage:670,archer:530,fighter:105})[job]);
   if(job!=='mage'){
    hero.x=job==='archer'?target-20:target+(target-x);
    assert.equal(api.hit(m,kind,1),false);
    hero.x=x;hero.y=530;
    assert.equal(api.hit(m,kind,1),false);
    hero.y=574;
   }
   hero.x=x;env.cam=Math.max(0,x-env.W/2);
   assert.match(draw(),/Q/);
   assert.equal(api.hit(m,kind,0),false);assert.equal(api.hit(m,'burn',9),false);
   assert.equal(api.hit(m,'rock',9),false);
   assert.equal(api.hit(m,kind,17),true);
   assert.equal(api.hit(m,kind,17),false);
   assert.equal(env.mobs[0],m,'the attack loop still owns this frame');
   draw();api.tick(.04);assert.equal(env.mobs.length,0);draw();
   api.tick(.30);assert.equal(api.hit(m,kind,5),false);
   if(index+1<moves.length)assert.ok(draw().includes((index+1)+' / '+moves.length));
  }
  assert.equal(env.mobs.length,0);assert.match(draw(),/다시 연습/);
  const warmed=h.created();
  for(let i=0;i<25;i++)draw();
  assert.equal(h.created(),warmed,'no new tile canvases on repeat draws');
  api.tick(5.5);hero.x=535;env.cam=0;
  assert.equal(JSON.stringify(hero),initial);
  assert.match(draw(),/다시 연습/);await answer();assert.equal(env.mobs[0].x,moves[0][0]);
 });
}
test('stale choice cannot start a lesson after a slot change, map change or re-entry',async()=>{
 for(const change of [
  h=>h.env.activeCharacterSlot++,
  h=>h.env.p={...h.hero},
  h=>h.hero.map++,
  h=>h.api.enter(h.map),
  h=>h.env.mobs=[],
  h=>h.hero.story={}
 ]){
  const h=hall('mage');
  await h.answer(0,'complete',()=>change(h));assert.equal(h.env.mobs.length,0);
 }
});
test('no foreign roster cleanup or credits on map exit, pause, or character change',async()=>{
 const h=hall('mage'),{env,api}=h;
 const other={alive:true};env.mobs.push(other);
 await h.answer();
 const m=env.mobs[1];
 assert.equal(api.slime(h.g,other,0),false);
 env.Story.paused=true;assert.equal(api.hit(m,'bolt',9),false);env.Story.paused=false;
 env.activeCharacterSlot++;assert.equal(api.hit(m,'bolt',9),false);
 api.tick(.02);assert.deepEqual(env.mobs,[other]);
 api.enter(h.map);await h.answer();
 const old=env.mobs[1];h.hero.map=1;
 assert.equal(api.hit(old,'bolt',9),false);
 api.enter(env.MAPS[1]);assert.deepEqual(env.mobs,[other]);
 assert.equal(api.talk(),false);
});
test('only the matching first-job hall can offer a drill',()=>{
 for(const job of ['warrior','mage','archer','fighter']){
  const h=hall(job);
  if(job==='warrior')assert.equal(h.api.talk(),false);
  for(const map of [{cityDistrict:'market',journey:{i:8,job}},{cityDistrict:'hall',journey:{i:0,job}},
   {cityDistrict:'hall',journey:{i:8,job:job==='mage'?'fighter':'mage'}},{}]){
   h.env.MAPS[0]=map;h.api.enter(map);
   assert.equal(h.api.talk(),false);assert.equal(h.draw(),'');assert.equal(h.env.mobs.length,0);
  }
 }
});

test('첫 맹세 직후 대화 키가 선택 훈련으로 넘어가지 않고 보고 안내가 먼저 보인다',()=>{
 for(const job of ['mage','archer','fighter']){
  const {api,env,draw,map}=hall(job);
  let now=500;
  env.performance={now:()=>now};env.advancementStarted=now;api.enter(map);
  assert.equal(draw(),'');assert.equal(api.talk(),false);
  env.advancementStarted=null;now+=1700;
  assert.equal(draw(),'');
  now+=2301;assert.match(draw(),/F +선택 훈련/);
  api.enter(map);assert.match(draw(),/선택 훈련/);
 }
});
