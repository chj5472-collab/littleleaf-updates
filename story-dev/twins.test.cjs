'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function fixture(c=0,step=2,job='fighter'){
 const books=Array.from({length:c+1},(_,i)=>({step:i===c?step:6,clues:i===c?[0]:[0,1,2],response:1}));
 const p={x:330,y:574,map:0,coins:10,hp:80,job,secondJob:'any',level:60,dir:1,story:{journal:{finale:{chapter:c,books}}}};
 const map={finale:{chapter:c,twins:true,stage:7},storyId:'twins_'+c,width:5400};
 let saved,drawn;
 const u={p,GROUND:574,StoryCamera:{left:()=>0,lift:()=>0},W:1280,started:true,menuOpen:false,activeCharacterSlot:0,
  MAPS:[map],Story:{ids:{['twins_'+c]:0}},StoryEvents:{active:()=>false},LeafTwinInk:{draw:(_,t,data)=>drawn=data},
  maxHP:()=>200,hud(){},msg(){},save(){saved=JSON.parse(JSON.stringify(p));return true}};
 u.window=u;vm.createContext(u);
 for(const f of ['last-leaf','twin-roads','twin-voices','twins'])vm.runInContext(fs.readFileSync(__dirname+'/dist/events/'+f+'.js','utf8'),u);
 const api=u.LeafTwins,r=u.LeafTwinRoads.layout(c).rooms;
 api.enter(map);
 const ctx={save(){},restore(){},translate(){},fillRect(){},strokeRect(){},fillText(){},measureText(){return {width:100}}};
 const draw=()=>{api.draw(ctx,0);return drawn};
 function go(q,play=(_,commit)=>{commit();u.save()}){
  p.x=q.x;p.y=q.y||574;api.tick(.03);return api.talk(play);
 }
 return {p,b:books[c],u,map,r,api,go,draw,last:()=>saved};
}
test('기록 전에도 양쪽 문은 그대로, 의뢰를 받기 전에는 이야기를 열지 않는다',()=>{
 const {go,api,p,b}=fixture(0,0);
 assert(!go({x:330}));assert(!api.log().length);assert.equal(b.twins,undefined);
 assert.equal(p.coins,10);
});
test('중단하거나 슬롯을 교체한 대화의 지연된 콜백은 기록하지 않는다',()=>{
 const {go,api,b,u,map}=fixture();let cb;
 go({x:330},(_,fn)=>cb=fn);assert(!b.twins);
 u.activeCharacterSlot=2;cb();assert(!b.twins);
 u.activeCharacterSlot=0;api.enter(map);cb();assert(!b.twins);
 go({x:330});assert(b.twins.on);
});
for(let c=0;c<6;c++)test('원정 '+(c+1)+' · 순서와 역순, 잘못된 짝, 재접속, 획득과 회복 한도',()=>{
 const {p,b,go,r,api,map,draw,last}=fixture(c,6,['warrior','mage','archer','fighter'][c%4]);
 for(let n=0;n<3;n++){
  const a=r[n],q=a.blue.length;
  assert(go({x:a.start}));assert.equal(b.twins.n,n);
  const seq=n===2?[2,0,1]:[0,1];
  for(const [j,i] of seq.entries()){
   go(a.blue[i]);assert.equal(b.twins.blue.length,j+1);go(a.blue[i]);assert.equal(b.twins.blue.length,j+1);
  }
  assert.equal(draw().stage,'answer');assert(draw().echo);
  for(let i=0;i<500;i++)api.tick(.05);
  if(n===1)seq.reverse();
  assert.equal(draw().echo.x,a.blue[seq[0]].x);
  api.enter(map);assert.equal(draw().echo.x,a.blue[seq[0]].x);
  let end;
  for(const [j,k] of seq.entries()){
   const slot=(k+q-1-(n===2?c%2:0))%q;
   assert(go(a.gold[(slot+1)%q]));assert.equal(b.twins.gold,j);
   if(j===q-1){
    assert(go(a.gold[slot],(_,cb)=>end=cb));end();end();
   }else{
    go(a.gold[slot]);assert.equal(last().story.journal.finale.books[c].twins.gold,j+1);api.enter(map);
   }
  }
  assert.equal(b.twins.n,n+1);
 }
 assert.equal(p.coins,460+90*c);assert.equal(b.step,6);assert.deepEqual(b.clues,[0]);assert.equal(b.response,1);
 assert.equal(api.log().at(-1).status,'completed');
 assert(!('track' in b.twins));assert(JSON.stringify(b.twins).length<90);
 const boss={alive:true,finaleBoss:true};
 map.finale.stage=4;api.aid(c,boss);assert.equal(p.hp,80);
 p.hp=70;api.aid(c,{...boss,deep:true});assert.equal(p.hp,70);
 api.aid(c,boss);assert.equal(p.hp,120);p.hp=5;api.aid(c,boss);assert.equal(p.hp,5);
 p.hp=0;api.aid(c,{alive:true,finaleBoss:true});assert.equal(p.hp,0);
});
test('탐험 도감은 복원한 방만 읽고 선택과 지급 기록을 바꾸지 않는다',()=>{
 const {api,b,p}=fixture(5,6,'archer');
 assert.equal(api.memories(p,5).length,0);
 for(const n of [1,2,3]){
  b.twins={v:1,n,on:false,blue:[],gold:0};
  const before=JSON.stringify(p),chapters=api.memories(p,5);
  assert.equal(chapters.length,n);assert.equal(chapters[0].lines.length,2);
  if(n===2)assert(JSON.stringify(chapters[1]).includes('리안 교관님'));
  if(n<3)assert(!JSON.stringify(chapters).includes('마중꾼의 자리'));
  chapters[0].lines.length=0;
  assert.equal(api.memories(p,5)[0].lines.length,2);
  assert.equal(JSON.stringify(p),before);
 }
 b.twins.blue=[1];assert(!api.memories(p,5).length);
});
test('손상된 이전 기록은 덮어쓰지 않으며 재지급하지 않는다',()=>{
 const {go,map,api,b,p}=fixture();
 const old=b.twins={v:1,n:2,on:true,blue:[0,0,1],gold:0};
 api.enter(map);assert(!go({x:3870}));assert(!api.log().length);
 assert.equal(b.twins,old);assert.equal(p.coins,10);
});
